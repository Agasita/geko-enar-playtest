/* FX: ゲームの「演出」だけを受けもつ、独立モジュール(PoC)。
   ・ゲームの判定・パズルの成立条件には いっさい さわらない。受けとるのは「イベント名 + 座標」だけ。
   ・演出は JSON プリセット(steps の配列)。steps は at(秒)で 時間差再生。種類: particles / shake / flash / hitstop / ripple / zoom / tone / noise
   ・ゲーム側とは bind() で つなぐ(shake・flash・hitstop・音)。つなぎかたを変えれば Effect Studio でも同じ処理が動く。
   ・粒子は 固定サイズのプールで つかいまわす(GCを出さない・数に上限)。終わった演出・粒子は すぐ 回収する。 */
(function () {
  'use strict';
  const MAX_P = 700;          // 粒子の上限(低スペック対策)
  const MAX_R = 24;           // 同時に 出せる 波紋の上限
  const E = {                 // イージング(Tween用)
    linear: (t) => t, inQuad: (t) => t * t, outQuad: (t) => 1 - (1 - t) * (1 - t),
    outCubic: (t) => 1 - Math.pow(1 - t, 3), inOutQuad: (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    inCubic: (t) => t * t * t, inOutCubic: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), outQuart: (t) => 1 - Math.pow(1 - t, 4),
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)), inBack: (t) => { const c = 1.70158; return (c + 1) * t * t * t - c * t * t; },
    outElastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * 2.0944) + 1),
  };
  // 演出専用の乱数(シードできる。ゲームロジックの Math.random には さわらない)
  let rs = (Date.now() ^ 0x85EBCA6B) >>> 0;
  const rand = () => { rs = (rs + 0x6D2B79F5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rnd = (a, b) => a + rand() * (b - a);
  const pair = (v, d) => (Array.isArray(v) ? v : [v === undefined ? d : v, v === undefined ? d : v]);

  const FX = {
    config: { enabled: true, intensity: 1, allowHitstop: true }, // 演出の ON/OFF と 強さ(0〜2)。allowHitstop=false で、ゲーム時間を止める演出(hitstop)だけ 無効
    presets: {}, events: {},
    hooks: { hitstop() {}, tone() {}, noise() {}, isBlock() { return true; } },   // isBlock(tx,ty) = そのマスに ブロックが あるか(読むだけ。セルの波が ブロックだけを ひからせる)
    //   // hitstop = ゲーム時間を止める(ほかは 見た目・音だけ)
    shake: 0, flash: 0,                                // 画面の ゆれ・フラッシュの 現在値(描画側が 読む。演出時間で 減る)
    seed(n) { rs = n >>> 0; },
    stats: { particles: 0, ripples: 0, timelines: 0, tweens: 0, waves: 0, frames: 0, maxParticles: MAX_P, maxRipples: MAX_R },
    tintA: 0, tintCol: '#FFCD6E', squash: 0,    // 画面の色あい(描画側が 読む) / エナーの つぶれ・のび(描画側が 読む。+ つぶれ / - のび)
    zoom: 1,                                   // 画面ズーム(描画側が 読む)。1 = なし
  };
  let P = [], free = [];            // 粒子(生きている / つかいまわし)
  let R = [];                       // 波紋
  let TL = [];                      // 再生中の 演出(タイムライン)
  let TW = [];                      // Tween
  let W = [];                       // セルの波(ブロックを 近い順に ひからせる)
  let FR = [];                      // セル選択枠(Excelの ありの行進)

  // ---- Tween: obj[key] を dur 秒で to へ。ほかの 演出の部品としても つかう ----
  FX.tween = function (obj, to, dur, ease, done) {
    const from = {}; for (const k in to) from[k] = obj[k];
    TW.push({ obj, from, to, dur: Math.max(1e-3, dur), t: 0, ease: E[ease] || E.outQuad, done });
  };
  FX.ease = E;

  FX.bind = function (h) { Object.assign(FX.hooks, h); };
  FX.load = function (json) { // {presets:{名前:{steps:[]}}, events:{イベント名:プリセット名 | [名前,...]}}
    const d = typeof json === 'string' ? JSON.parse(json) : json;
    FX.presets = d.presets || {}; FX.events = d.events || {}; return FX;
  };

  // ---- 演出の発火 ----
  FX.emit = function (event, at, opt) { // ゲームイベント → プリセット(複数も可)
    let m = FX.events[event]; if (!m) return; if (!Array.isArray(m)) m = [m];
    for (const n of m) FX.play(n, at, opt);
  };
  FX.play = function (name, at, opt, depth) {
    if (!FX.config.enabled || FX.config.intensity <= 0) return null;
    const pr = typeof name === 'string' ? FX.presets[name] : name; if (!pr || !pr.steps) return null;
    if (TL.length > 40) return null; // 演出の 積みすぎ(連打)を ふせぐ
    const tl = { x: (at && at.x) || 0, y: (at && at.y) || 0, color: at && at.color, t: 0, steps: pr.steps.map(s => ({ s, done: false })), opt: opt || {}, depth: depth || 0 };
    TL.push(tl); FX._run(tl, 0); return tl;
  };
  FX.reset = function () { // ステージの やりなおし・きりかえで、演出の 状態を ぜんぶ 初期化
    for (const p of P) free.push(p); P = []; R = []; TL = []; TW = []; W = []; FR = []; FX.tintA = 0; FX.squash = 0; FX.zoom = 1; FX.shake = 0; FX.flash = 0;
  };

  // ---- 各 step の実行 ----
  function emitParticles(tl, s) {
    const I = FX.config.intensity, pw = tl.opt.power, pk = (s.byPower && pw !== undefined) ? .5 + pw : 1, n = Math.round((s.count === undefined ? 8 : s.count) * I * (tl.opt.scale || 1) * pk);
    const sp = pair(s.speed, 60), li = pair(s.life, .5), sz = pair(s.size, 2), an = pair(s.angle, 0), cols = s.colors && s.colors.length ? s.colors : [tl.color || '#fff'];
    const sa = s.angle === undefined ? [0, 360] : an, rad = s.radius || 0;
    for (let i = 0; i < n && P.length < MAX_P; i++) {
      const a = rnd(sa[0], sa[1]) * Math.PI / 180, v = rnd(sp[0], sp[1]);
      let c = cols[(rand() * cols.length) | 0]; if (c === '@') c = tl.color || '#fff'; // '@' = ゲームから 渡された いろ(ブロックの いろ)
      const q = free.pop() || {};
      q.life = q.max = rnd(li[0], li[1]);
      if (s.inward) { // データの再構成: まわりから 中心へ あつまる(つくところで ちょうど 中心)
        const dist = rnd(rad * .5, rad || 20); q.x = tl.x + Math.cos(a) * dist; q.y = tl.y + Math.sin(a) * dist; q.vx = -Math.cos(a) * dist / q.life; q.vy = -Math.sin(a) * dist / q.life; q.g = 0; q.drag = 0;
      } else {
        q.x = tl.x + (rad ? rnd(-rad, rad) : 0); q.y = tl.y + (rad ? rnd(-rad, rad) : 0);
        q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.g = s.gravity === undefined ? 200 : s.gravity; q.drag = s.drag || 0;
      } q.s = Math.max(1, Math.round(rnd(sz[0], sz[1]))); q.col = c; q.shrink = s.shrink !== false; q.fz = s.freeze !== false;
      P.push(q);
    }
  }
  FX._run = function (tl, dt) {
    tl.t += dt; let live = 0;
    for (const st of tl.steps) {
      if (st.done) continue; const s = st.s;
      if (tl.t + 1e-6 < (s.at || 0)) { live++; continue; }
      st.done = true; const I = FX.config.intensity, pw = tl.opt.power;
      if (pw !== undefined && ((s.minPower !== undefined && pw < s.minPower) || (s.maxPower !== undefined && pw >= s.maxPower))) continue; // 着地の強さ などで、この部品を つかうか きめる
      switch (s.type) {
        case 'particles': emitParticles(tl, s); break;
        case 'shake': FX.shake = Math.max(FX.shake, (s.amp === undefined ? 4 : s.amp) * I * ((s.byPower && pw !== undefined) ? .5 + pw : 1)); break;
        case 'flash': FX.flash = Math.max(FX.flash, (s.value === undefined ? .2 : s.value) * Math.min(1, I)); break;
        case 'hitstop': if (FX.config.allowHitstop) FX.hooks.hitstop((s.sec === undefined ? .06 : s.sec) * Math.min(1, I)); break; // ← ゲーム時間を止める唯一の step
        case 'ripple': if (R.length < MAX_R) R.push({ x: tl.x, y: tl.y, r0: s.from || 2, r1: (s.radius || 20) * (.6 + .4 * I), t: 0, dur: s.dur || .35, col: s.color === '@' || !s.color ? (tl.color || '#fff') : s.color, w: s.width || 1, ry: s.ratio || 1, ease: E[s.ease] || E.outCubic, fz: s.freeze !== false }); break;
        case 'zoom': FX.zoom = 1; FX.tween(FX, { zoom: 1 + (s.amount || .05) * I }, (s.dur || .1) * .4, s.ease || 'outQuad', () => FX.tween(FX, { zoom: 1 }, (s.dur || .1) * .6, 'inOutQuad')); break;
        case 'wave': if (W.length < 8) W.push({ cx: Math.floor(tl.x / 16) + (s.ox || 0), cy: Math.floor(tl.y / 16) + (s.oy || 0), t: 0, speed: s.speed || 20, dur: s.dur || .35, col: s.color === '@' || !s.color ? (tl.color || '#fff') : s.color, a: (s.alpha === undefined ? .5 : s.alpha) * Math.min(1, I), metric: s.metric || 'euclid', r: s.radius || 6, ry: s.radiusY || s.radius || 6, blocks: s.blocks !== false, mode: s.mode || 'fill', fz: s.freeze !== false }); break;
        case 'frame': if (FR.length < 8) FR.push({ x: Math.floor(tl.x / 16) + (s.ox || 0), y: Math.floor(tl.y / 16) + (s.oy || 0), w: s.w || 1, h: s.h || 1, fx: (s.from && s.from[0]) || 0, fy: (s.from && s.from[1]) || 0, move: s.move || 0, t: 0, dur: s.dur || .5, col: s.color === '@' || !s.color ? (tl.color || '#fff') : s.color, grow: s.grow || 0, ease: E[s.ease] || E.outCubic, fz: s.freeze !== false }); break;
        case 'tint': { const a = (s.alpha === undefined ? .1 : s.alpha) * Math.min(1, I); FX.tintCol = s.color || '#FFCD6E'; FX.tween(FX, { tintA: a }, s.in || .3, 'outQuad', () => FX.tween(FX, { tintA: a }, s.hold || 1, 'linear', () => FX.tween(FX, { tintA: 0 }, s.out || .6, 'inQuad'))); break; }
        case 'squash': { FX.squash = (s.amount === undefined ? .3 : s.amount) * Math.min(1, I) * ((s.byPower && pw !== undefined) ? .5 + pw : 1); FX.tween(FX, { squash: 0 }, s.dur || .35, s.ease || 'outElastic'); break; }
        case 'call': if ((tl.depth || 0) < 3 && s.preset && FX.presets[s.preset]) { const c = FX.play(s.preset, { x: tl.x, y: tl.y, color: tl.color }, tl.opt, (tl.depth || 0) + 1); } break; // 別のプリセットを よぶ(入れ子。3段まで)
        case 'tone': FX.hooks.tone(s.f0 || 440, s.f1 || s.f0 || 440, s.dur || .1, s.wave || 'square', s.vol === undefined ? .05 : s.vol, s.pitchVar === undefined ? .04 : s.pitchVar); break;
        case 'noise': FX.hooks.noise(s.dur || .08, s.vol === undefined ? .04 : s.vol); break;
      }
    }
    return live > 0;
  };

  // ---- 毎フレーム ----
  // dt = 演出時間(ゲームの実時間)。frozen = いま ゲーム時間が 止まっている(ヒットストップ)。止まる指定(freeze)の 粒・波紋だけ いっしょに 止まる
  FX.update = function (dt, frozen) {
    if (FX.shake > 0) FX.shake = Math.max(0, FX.shake - 30 * dt);
    if (FX.flash > 0) FX.flash = Math.max(0, FX.flash - dt);
    if (TL.length) { const keep = []; for (const tl of TL) if (FX._run(tl, dt)) keep.push(tl); TL = keep; }
    if (TW.length) { const keep = []; for (const w of TW) { w.t += dt; const k = Math.min(1, w.t / w.dur), e = w.ease(k); for (const key in w.to) w.obj[key] = w.from[key] + (w.to[key] - w.from[key]) * e; if (k >= 1) { if (w.done) w.done(); } else keep.push(w); } TW = keep; }
    let n = 0;
    for (let i = 0; i < P.length; i++) {
      const q = P[i]; if (frozen && q.fz) { P[n++] = q; continue; } q.life -= dt;
      if (q.life <= 0) { free.push(q); continue; }
      if (q.drag) { const d = Math.max(0, 1 - q.drag * dt); q.vx *= d; q.vy *= d; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; P[n++] = q;
    }
    P.length = n;
    if (R.length) { const keep = []; for (const r of R) { if (!(frozen && r.fz)) r.t += dt; if (r.t < r.dur) keep.push(r); } R = keep; }
    if (W.length) { const keep = []; for (const w of W) { if (!(frozen && w.fz)) w.t += dt; if (w.t < Math.max(w.r, w.ry) / w.speed + w.dur) keep.push(w); } W = keep; }
    if (FR.length) { const keep = []; for (const f of FR) { if (!(frozen && f.fz)) f.t += dt; if (f.t < f.dur) keep.push(f); } FR = keep; }
    FX.stats.waves = W.length; FX.stats.frames = FR.length;
    FX.stats.particles = P.length; FX.stats.ripples = R.length; FX.stats.timelines = TL.length; FX.stats.tweens = TW.length;
  };

  // ---- 描画: ゲームと おなじ座標(ワールドpx)。cx,cy = カメラ(整数)。ドットのまま fillRect だけ ----
  FX.draw = function (ctx, cx, cy) {
    if (W.length) { // セルの波: 起点から ちかい順に、ブロックの マスが ひとつずつ ひかる(ひとつ ひとつの マスは 計算で出す)
      const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16), tx1 = Math.floor((cx + ctx.canvas.width) / 16), ty1 = Math.floor((cy + ctx.canvas.height) / 16), a0 = ctx.globalAlpha;
      for (const w of W) {
        ctx.fillStyle = ctx.strokeStyle = w.col;
        for (let ty = Math.max(ty0, w.cy - w.ry); ty <= Math.min(ty1, w.cy + w.ry); ty++) for (let tx = Math.max(tx0, w.cx - w.r); tx <= Math.min(tx1, w.cx + w.r); tx++) {
          const dx = Math.abs(tx - w.cx), dy = Math.abs(ty - w.cy), d = w.metric === 'cheb' ? Math.max(dx, dy) : w.metric === 'manh' ? dx + dy : w.metric === 'x' ? dx : w.metric === 'y' ? dy : Math.hypot(dx, dy);
          const age = w.t - d / w.speed; if (age < 0 || age > w.dur) continue; if (w.blocks && !FX.hooks.isBlock(tx, ty)) continue;
          const k = 1 - age / w.dur, X = tx * 16 - cx, Y = ty * 16 - cy; ctx.globalAlpha = a0 * w.a * k * k;
          if (w.mode === 'frame') { ctx.fillRect(X, Y, 16, 1); ctx.fillRect(X, Y + 15, 16, 1); ctx.fillRect(X, Y + 1, 1, 14); ctx.fillRect(X + 15, Y + 1, 1, 14); }
          else if (w.mode === 'dot') ctx.fillRect(X + 6, Y + 6, 4, 4);
          else ctx.fillRect(X, Y, 16, 16);
        }
      }
      ctx.globalAlpha = a0;
    }
    for (const f of FR) { // セル選択枠: Excelの 「ありの行進」(点線が ながれる)。しだいに うすく
      const k = f.t / f.dur, mv = f.move ? f.ease(Math.min(1, f.t / f.move)) : 1, ox = f.fx * 16 * (1 - mv), oy = f.fy * 16 * (1 - mv), g = Math.round(f.grow * k), a0 = ctx.globalAlpha;
      const x = f.x * 16 - cx + Math.round(ox) - g, y = f.y * 16 - cy + Math.round(oy) - g, w = f.w * 16 + g * 2, h = f.h * 16 + g * 2, sh = Math.floor(f.t * 24) % 4;
      ctx.globalAlpha = a0 * (k < .6 ? 1 : 1 - (k - .6) / .4); ctx.fillStyle = f.col;
      for (let i = 0; i < w; i++) if (((i + sh) % 4) < 2) { ctx.fillRect(x + i, y, 1, 1); ctx.fillRect(x + w - 1 - i, y + h - 1, 1, 1); }
      for (let i = 0; i < h; i++) if (((i + sh) % 4) < 2) { ctx.fillRect(x + w - 1, y + i, 1, 1); ctx.fillRect(x, y + h - 1 - i, 1, 1); }
      ctx.globalAlpha = a0;
    }
    for (let i = 0; i < P.length; i++) {
      const q = P[i], s = q.shrink && q.life < q.max * .3 && q.s > 1 ? q.s - 1 : q.s;
      ctx.fillStyle = q.col; ctx.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), s, s);
    }
    for (const r of R) { // 波紋: 1ドットの 円(ドット絵に なじむよう 角を 丸めた 点の輪)
      const k = r.ease(r.t / r.dur), rad = r.r0 + (r.r1 - r.r0) * k, n = Math.max(8, Math.round(rad * 2.2 * (r.ry < 1 ? 1.6 : 1))), a = ctx.globalAlpha;
      ctx.globalAlpha = a * (1 - r.t / r.dur); ctx.fillStyle = r.col;
      for (let j = 0; j < n; j++) { const t = j / n * 6.2832; ctx.fillRect(Math.round(r.x - cx + Math.cos(t) * rad), Math.round(r.y - cy + Math.sin(t) * rad * r.ry), r.w, r.w); }
      ctx.globalAlpha = a;
    }
  };
  window.FX = FX;
})();
