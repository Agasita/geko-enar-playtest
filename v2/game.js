/* ゲコ＆エナー v2 — ほんたい。320x180 のドットをせいすうばいに拡大してひょうじする(すべてのドットがおなじ大きさ)。 */
(function () {
  'use strict';
  const W = 288, H = 180, T = 16, DT = 1 / 60;
  const TL = { EMPTY: 0, STONE: 1, STEEL: 2, CRACK: 3, GLASSED: 6, MAGNET: 7, BASE: 8 }; // GLASSED = いろをつけたガラス(いろのちからは、ふつうのブロックとおなじ。もとガラスのしるしがつく)
  const LOCK_ID = { PLAYER: 1, LINKA: 2 }; // G.lock の 数: 1=「シートをまもる」で まもったマス、2=リンカちゃんが つくった ほんものの マス(へんしゅうの たいしょうに ならない)
  const CH2TILE = { '.': 0, '#': 1, 'S': 2, 'c': 3, '^': 5, 'M': 7, 'B': 8 };
  // ブロックのいろ(＝Excelのセルのいろ)。いろにはちからがある。
  const COLORS = [
    { n: '茶色', hex: '#C9A15E', hi: '#E8CFA0', lo: '#735630', fx: '普通のブロック' },
    { n: '赤', hex: '#E8563F', hi: '#F7A08F', lo: '#A8403F', fx: '熱い。触れるとダメージ' },
    { n: '青', hex: '#6FD6E8', hi: '#D5F6FC', lo: '#3F9DB5', fx: '滑る床（氷）' },
    { n: '緑', hex: '#58B368', hi: '#8FD18A', lo: '#3F8F52', fx: '跳ねる床（バネ）' },
    { n: 'ひび割れ', hex: '#8C6A3A', hi: '#C9A15E', lo: '#4A3318', fx: '乗ると約0.5秒で崩れる（旧・黄色ブロックと同じもの）' },
    { n: 'ガラス', hex: '#DCEBF3', hi: '#FFFFFF', lo: '#9DB9C8', fx: '色のないセル。色コピーで性質をつけられる' },
    { n: 'リフト', hex: '#B79BE0', hi: '#E4D6F7', lo: '#5B3A8C', fx: '単体では ふつうの足場。2つ以上を一列に「結合」すると、その範囲を往復するリフトになる（試験実装）' },
  ];
  const GLASS = 5, LIFTB = 6; // LIFTB = リフトブロックの いろ(試験実装。ステージに おくときは、いろ6の ブロック)
  let LIFT_MODE = /[?&]liftmode=A/i.test(location.search) ? 'A' : 'B', LIFT_FORCED = /[?&]liftmode=/i.test(location.search); // 結合リフトが ブロックに ふれたとき: B(ふつう)=おして はこぶ・もろいものは つぶす(ステージの リフトと おなじ) / A=とまる(おさない・つぶさない)
  let LIFT_RULE = ((/[?&]liftrule=(purple|core|free)/i.exec(location.search) || [])[1] || '').toLowerCase(), LIFTJ = /[?&]liftjudge=0/.test(location.search) ? 0 : (/[?&]liftjudge=(1|all)/.test(location.search) ? 1 : null); // 結合のルール(purple/core/free)と、判定セルが リフトの あしばを「ブロックが ある」と かぞえるか(0=かぞえない)
  const liftRule = () => LIFT_RULE || (G.level && G.level.liftrule) || 'free', liftJudge = () => LIFTJ !== null ? !!LIFTJ : !(G.level && G.level.liftjudge === false);
  const liftMode = () => (!LIFT_FORCED && G.level && G.level.liftmode) || LIFT_MODE; // URLや開発用の指定が なければ、ステージごとの きめ(level.liftmode)を つかう
  const TABS = [{ id: 'home', name: 'ホーム' }, { id: 'cell', name: 'セル' }, { id: 'data', name: 'データ' }, { id: 'view', name: '表示' }];
  // Excelのきのうを、世界のなおすにてんようしたどうぐ。なにもないところにブロックは生まれない(うごかす・ならべる・いろ・隠す・けす、だけ)。
  const TOOLS = [
    { id: 'painter', tab: 'home', name: 'いろコピー', mode: 'painter', cost: 2, help: '①色をコピーするブロックをタップ ②ガラスの範囲をドラッグ。ガラスにだけ色がつく' },
    { id: 'transform', tab: 'cell', name: 'かたち', mode: 'rect', cost: 8, help: '選んだ範囲を反転・回転する。90°回転は正方形で選ぶ' },
    { id: 'merge', tab: 'cell', name: 'セルの結合', mode: 'rect', cost: 6, help: '一列に並んだ「リフトブロック」（紫）を選ぶと、結合して、その範囲を往復するリフトになる。たて＝上下・よこ＝左右。結合した数−1マス ぶん動く' },
    { id: 'unmerge', tab: 'cell', name: '結合の解除', mode: 'rect', cost: 4, help: 'リフトが通る範囲を選ぶと、結合をほどいて、もとの数のリフトブロックに戻る。エナーや敵・ブロックが範囲にあるときは、ほどけない' },
    { id: 'sort', tab: 'data', name: 'ならべかえ', mode: 'rect', cost: 10, help: '範囲内のブロックを一方向に寄せる。保護ブロックと鋼で区切られる' },
    { id: 'filter', tab: 'data', name: 'フィルター', mode: 'instant', cost: 8, help: '残す色を選ぶ。ほかの色は通り抜けられる' },
    { id: 'protect', tab: 'view', name: 'シートをまもる', mode: 'rect', cost: 4, help: '範囲内のブロックを保護する。保護したブロックは編集できない' },
    { id: 'unprotect', tab: 'view', name: 'まもりをはずす', mode: 'rect', cost: 6, help: '選んだ範囲の保護を解除する' },
    { id: 'printarea', tab: 'view', name: '印刷範囲の設定', mode: 'rect', cost: 6, help: '範囲を選ぶと、そこが青い枠のまま、ずっと見えるようになる（いまの見える範囲に、重ねて選ぶ。40マスまで・3か所まで）' },
    { id: 'peek', tab: 'view', name: '小窓', mode: 'rect', cost: 6, help: '範囲を選ぶと、その場所が小さな窓になって、画面のすみに映る（動いているところが見える）。窓は1つだけ。選びなおすと、入れかわる。見るだけで、窓の中は直せない' },
    { id: 'splitv', tab: 'view', name: '上下分割', mode: 'instant', cost: 8, help: '押すたびに、上と下のどちらを固定するか入れかわる。固定した半分は、いま見えている画面のまま動かず、もう半分がエナーを追う' },
    { id: 'splith', tab: 'view', name: '左右分割', mode: 'instant', cost: 8, help: '押すたびに、左と右のどちらを固定するか入れかわる。固定した半分は、いま見えている画面のまま動かず、もう半分がエナーを追う' },
    { id: 'zoom', tab: 'view', name: 'ズーム', mode: 'instant', cost: 4, help: '「ズームする」を押すと、数秒だけ、見える範囲が2倍に広がる（その間は、なおせない）' },
  ];
  const TOOL_BY = {}; TOOLS.forEach(t => { TOOL_BY[t.id] = t; });
  // なおす道具の アイコン(Excelのリボンの絵に ちかい、フラットな16px)。ひとつの目で 何の道具か わかるように
  const SVG = (b) => '<svg class="ti" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + b + '</svg>';
  const ICON = {
    splitv: SVG('<rect x="1.5" y="2" width="13" height="12" rx="1" fill="#fff" stroke="#7F7F7F"/><path d="M1.5 8h13" stroke="#4472C4" stroke-width="1.6"/>'),
    splith: SVG('<rect x="1.5" y="2" width="13" height="12" rx="1" fill="#fff" stroke="#7F7F7F"/><path d="M8 2v12" stroke="#4472C4" stroke-width="1.6"/>'),
    merge: SVG('<rect x="1.5" y="3" width="13" height="10" rx="1" fill="#E4D6F7" stroke="#5B3A8C"/><path d="M8 1.5v3M8 11.5v3M5 8h6" stroke="#5B3A8C" stroke-width="1.4"/><path d="M6.5 6.5L8 8l-1.5 1.5M9.5 6.5L8 8l1.5 1.5" fill="none" stroke="#5B3A8C" stroke-width="1"/>'),
    unmerge: SVG('<rect x="1.5" y="3" width="5.5" height="10" rx="1" fill="#E4D6F7" stroke="#5B3A8C"/><rect x="9" y="3" width="5.5" height="10" rx="1" fill="#E4D6F7" stroke="#5B3A8C"/><path d="M8 1.5v13" stroke="#7F7F7F" stroke-width="1" stroke-dasharray="1.6 1.4"/>'),
    peek: SVG('<rect x="1.5" y="2" width="13" height="12" rx="1" fill="#fff" stroke="#7F7F7F"/><path d="M8 2v12M1.5 8h13" stroke="#4472C4" stroke-width="1.2"/><rect x="9" y="3" width="5" height="4" fill="#F5C842"/>'),
    painter: SVG('<path d="M13 2.5L8 8" stroke="#7F7F7F" stroke-width="2.2" stroke-linecap="round"/><path d="M8.2 7.2l1.6 1.6c-.4 2.6-2.4 4.4-6 4.4 1.2-1 .8-2.2 1.2-3.2.5-1.2 2-2.2 3.2-2.8z" fill="#F2B100"/>'),
    transform: SVG('<path d="M1 12.5L6.2 3.5v9z" fill="#4472C4"/><path d="M15 12.5L9.8 3.5v9z" fill="#B4C7E7" stroke="#4472C4" stroke-width=".8"/><path d="M8 1.5v13" stroke="#7F7F7F" stroke-width="1" stroke-dasharray="1.6 1.4"/>'),
    sort: SVG('<path d="M1.5 1.5v13" stroke="#4472C4" stroke-width="1.5"/><rect x="3.5" y="3" width="11" height="2.6" fill="#8FAADC"/><rect x="3.5" y="6.9" width="6.5" height="2.6" fill="#8FAADC"/><rect x="3.5" y="10.8" width="9" height="2.6" fill="#8FAADC"/>'),
    alignL: SVG('<path d="M1.5 1.5v13" stroke="#4472C4" stroke-width="1.5"/><rect x="3.5" y="3" width="11" height="2.6" fill="#8FAADC"/><rect x="3.5" y="6.9" width="6.5" height="2.6" fill="#8FAADC"/><rect x="3.5" y="10.8" width="9" height="2.6" fill="#8FAADC"/>'), alignR: SVG('<path d="M14.5 1.5v13" stroke="#4472C4" stroke-width="1.5"/><rect x="1.5" y="3" width="11" height="2.6" fill="#8FAADC"/><rect x="6" y="6.9" width="6.5" height="2.6" fill="#8FAADC"/><rect x="3.5" y="10.8" width="9" height="2.6" fill="#8FAADC"/>'), alignU: SVG('<path d="M1.5 1.5h13" stroke="#4472C4" stroke-width="1.5"/><rect x="3" y="3.5" width="2.6" height="11" fill="#8FAADC"/><rect x="6.9" y="3.5" width="2.6" height="6.5" fill="#8FAADC"/><rect x="10.8" y="3.5" width="2.6" height="9" fill="#8FAADC"/>'), alignD: SVG('<path d="M1.5 14.5h13" stroke="#4472C4" stroke-width="1.5"/><rect x="3" y="1.5" width="2.6" height="11" fill="#8FAADC"/><rect x="6.9" y="6" width="2.6" height="6.5" fill="#8FAADC"/><rect x="10.8" y="3.5" width="2.6" height="9" fill="#8FAADC"/>'),
    filter: SVG('<path d="M1 2.5h14L9.7 8.6V14l-3.4-1.6V8.6z" fill="#4472C4"/><path d="M3 4h10" stroke="#B4C7E7" stroke-width="1"/>'),
    protect: SVG('<path d="M5 7.5V5a3 3 0 0 1 6 0v2.5" fill="none" stroke="#7F7F7F" stroke-width="1.7"/><rect x="2.8" y="7" width="10.4" height="7.5" rx="1.2" fill="#F2B100"/><circle cx="8" cy="10.6" r="1.1" fill="#7F5F00"/>'),
    unprotect: SVG('<path d="M5 7.5V5a3 3 0 0 1 5.8-1" fill="none" stroke="#7F7F7F" stroke-width="1.7" stroke-linecap="round"/><rect x="2.8" y="7" width="10.4" height="7.5" rx="1.2" fill="#B4C7E7" stroke="#4472C4" stroke-width=".8"/><circle cx="8" cy="10.6" r="1.1" fill="#2F5597"/>'),
    printarea: SVG('<path d="M3 1.5h7l3 3v10H3z" fill="#fff" stroke="#7F7F7F"/><rect x="5" y="6" width="6" height="6" fill="#DDEBF7" stroke="#4472C4" stroke-width="1" stroke-dasharray="1.6 1"/>'),
    zoom: SVG('<circle cx="6.5" cy="6.5" r="4.4" fill="#DDEBF7" stroke="#4472C4" stroke-width="1.6"/><path d="M10 10l4.6 4.6" stroke="#7F7F7F" stroke-width="2.2" stroke-linecap="round"/><path d="M4.6 6.5h3.8M6.5 4.6v3.8" stroke="#4472C4" stroke-width="1.1"/>'),
    pan: '<span class="ti g">✋</span>',
    write: SVG('<path d="M2 14l1-3.6 8-8 2.6 2.6-8 8z" fill="#F2B100"/><path d="M11 2.4l1.3-1 2.6 2.6-1 1.3z" fill="#C00000"/><path d="M2 14l1-3.6 2.6 2.6z" fill="#7F7F7F"/>'),
    undo: '<span class="ti g">↶</span>', redo: '<span class="ti g">↷</span>', done: '<span class="ti g">✔</span>',
  };
  // ?ui=new: 画像生成AIが作った、新しい道具のアイコン(assets/enar32/ui_icons_new.png。32px×24個の1列)に さしかえる。せっていで えらべる
  if (/[?&]ui=new/.test(location.search)) {
    document.body.classList.add('ui-new');
    const NEWI = { painter: 0, transform: 1, sort: 2, filter: 3, protect: 4, unprotect: 5, printarea: 6, peek: 7, splitv: 8, splith: 9, zoom: 10, undo: 13, pan: 15, write: 16 };
    Object.keys(NEWI).forEach((k) => { ICON[k] = '<span class="nic" style="background-position:-' + NEWI[k] * 16 + 'px 0"></span>'; });
  }
  function newEdit(lv) {
    const first = lv && lv.tools.length ? TOOL_BY[lv.tools[0]] : TOOLS[0];
    return { on: false, tab: first.tab, tool: first.id, opts: { liftK: 1, liftStart: 'lo', liftAxis: 'auto', color: 1, tf: 'flipH', sort: 'D', from: 1, to: 2, axis: 'row', fcolor: 2 },
      step: 0, src: null, srcCell: null, sel: null, hover: null, kb: null, undo: [], redo: [], pan: false, cursor: [0, 0], msg: '' };
  }
  const $ = (s) => document.querySelector(s);
  const cv = $('#cv'); let ctx = cv.getContext('2d'); const mainCtx = ctx;
  ctx.imageSmoothingEnabled = false;

  // ===== ドットえ =====
  const sprCache = {};
  function sprite(name, idx, flip) {
    const key = name + ':' + idx + ':' + (flip ? 1 : 0);
    if (sprCache[key]) return sprCache[key];
    const rows = (SPRITES[name][idx] || SPRITES[name][0]);
    const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x]; if (ch === '.') continue;
      g.fillStyle = PAL[ch] || '#f0f'; g.fillRect(flip ? rows[y].length - 1 - x : x, y, 1, 1);
    }
    return (sprCache[key] = c);
  }
  function heroSprite(name, flip) {
    const key = 'hero:' + name + ':' + (flip ? 1 : 0);
    if (sprCache[key]) return sprCache[key];
    const rows = SPRITES.hero[name];
    const c = document.createElement('canvas'); c.width = 16; c.height = 16;
    const g = c.getContext('2d');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const ch = rows[y][x]; if (ch === '.') continue;
      g.fillStyle = PAL[ch]; g.fillRect(flip ? 15 - x : x, y, 1, 1);
    }
    return (sprCache[key] = c);
  }

  // 3x5 のドットフォント(数字と一部の記号)
  const FONT = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
    '5': '111100111001111', '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111',
    ':': '000010000010000', '/': '001001010100100', '.': '000000000000010', '-': '000000111000000', 'x': '000101010101000',
  };
  function text(str, x, y, col) {
    ctx.fillStyle = col || '#fff';
    for (const ch of String(str)) {
      const g = FONT[ch];
      if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(x + (i % 3), y + ((i / 3) | 0), 1, 1);
      x += 4;
    }
  }
  const HEART = ['.1.1.', '11111', '11111', '.111.', '..1..'];
  const GEM = ['..1..', '.121.', '12221', '.121.', '..1..'];
  const BOLT = ['..11.', '.11..', '1111.', '..11.', '.1...'];
  function icon(rows, x, y, c1, c2) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const v = rows[j][i]; if (v === '.') continue;
      ctx.fillStyle = v === '2' ? (c2 || '#fff') : c1; ctx.fillRect(x + i, y + j, 1, 1);
    }
  }

  // 見た目・音だけに つかう乱数(ロジックの Math.random とは べつの列。演出の ON/OFF や数で、ゲームの乱数列が ずれない)
  let _vs = (Date.now() ^ 0x9E3779B9) >>> 0;
  const vr = () => { _vs = (_vs + 0x6D2B79F5) >>> 0; let t = _vs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ===== おと(WebAudio) =====
  let ac = null, muted = false;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = false; } }
    if (ac && ac.state === 'suspended' && !document.hidden) { try { ac.resume(); } catch (e) { /* ignore */ } }
    return ac;
  }
  // BGM・ジングル(music.js)。どこかをさわった/キーを押した さいしょの瞬間に、音を ゆるしてもらう（スマホ対策）
  const BGM = window.BGM || { attach() {}, want() {}, jingle() {}, duck() {}, intensity() {}, sfxIn() { return null; } };
  let bgmOff = false; // Effect Studio の「ゲームで試す」では、BGMだけ止める(効果音は ならす)
  BGM.attach(() => ac || null, () => muted || bgmOff);
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => audio(), { passive: true }));
  // 効果音の出口: BGMと おなじ リバーブ(music.js)に すこし かける。ピッチも 毎回 ちょっと ゆらして、同じ音の くりかえしを ぬけさせる
  const jit = (f) => f * (1 + (vr() - .5) * .06);
  const out = (a) => BGM.sfxIn(a) || a.destination;
  function tone(f0, f1, dur, type, vol, nj) {
    const a = audio(); if (!a || muted) return;
    if (!nj) { f0 = jit(f0); f1 = jit(f1); }
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol || .06, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(out(a)); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol) {
    const a = audio(); if (!a || muted) return;
    const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (vr() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(), g = a.createGain(); g.gain.value = vol || .05; s.buffer = b; s.connect(g); g.connect(out(a)); s.start();
  }
  let gemCombo = 0, gemLast = 0, introUntil = 0; // introUntil: ステージ紹介(ジングル)が おわるじこく。BGMは そのあとから はじまる
  const SFX = {
    jump() { tone(280, 520, .12, 'square', .04); }, land() { tone(120, 70, .06, 'triangle', .05); },
    swing() { noise(.08, .04); }, melt() { noise(.35, .05); tone(900, 300, .3, 'triangle', .03); }, hit() { tone(200, 60, .12, 'sawtooth', .06); noise(.06, .05); },
    gem() { // つづけて とるほど 音が たかくなる(1.6びょうのうちに)
      const now = performance.now(); gemCombo = now - gemLast < 1600 ? Math.min(gemCombo + 1, 7) : 0; gemLast = now; const m = Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][gemCombo] / 12);
      tone(660 * m, 990 * m, .1, 'square', .05, 1); setTimeout(() => tone(990 * m, 1320 * m, .14, 'square', .05, 1), 70); setTimeout(() => tone(1980 * m, 1980 * m, .18, 'sine', .025, 1), 130); },
    spark() { tone(880, 1200, .07, 'triangle', .04); },
    editOn() { tone(500, 200, .18, 'sine', .06); }, editOff() { tone(200, 500, .18, 'sine', .06); },
    place() { tone(440, 660, .06, 'square', .04); }, bad() { tone(140, 100, .1, 'square', .04); },
    hurt() { tone(300, 90, .25, 'sawtooth', .07); }, die() { BGM.jingle('miss'); },
    win() { BGM.jingle('clear'); }, perfect() { BGM.jingle('perfect'); }, check() { BGM.jingle('check'); },
    bounce() { tone(200, 700, .18, 'sine', .07); }, dash() { noise(.1, .05); tone(400, 200, .1, 'square', .03); },
    freeze() { tone(900, 300, .25, 'triangle', .06); }, stage() { BGM.jingle('stage'); },
  };

  // ===== 「なおす」演出の 効果音(単純な ピコ音より 道具ごとに つくりわけ)。音の高さは 音階にのせる =====
  const EV = 2.6; // 「なおす」演出の 音量ばいりつ(もとの音が小さかったので)
  function band(dur, f0, f1, vol, q) { // 帯域ノイズを スイープ(すっと はしる「しゅっ」)
    const a = audio(); if (!a || muted) return;
    const n = Math.max(1, Math.floor(a.sampleRate * dur)), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (vr() * 2 - 1) * Math.sin(Math.PI * Math.min(1, i / n * 1.15));
    const sr = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
    f.type = 'bandpass'; f.Q.value = q || 4; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
    g.gain.value = (vol || .06) * EV; sr.buffer = b; sr.connect(f); f.connect(g); g.connect(out(a)); sr.start(t);
  }
  function tick(f, vol) { tone(f, f * .55, .03, 'square', (vol || .04) * EV, 1); noise(.02, (vol || .04) * .6 * EV); } // 「カチッ」
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const EFX = {
    land(i, pop) { const m = Math.pow(2, PENT[i % PENT.length] / 12); // ならんだ ブロックが ひとつずつ ついて、ドレミ(ペンタトニック)と のぼっていく
      if (pop) { tone(480 * m, 900 * m, .07, 'sine', .05 * EV, 1); return; }
      tone(330 * m, 300 * m, .09, 'triangle', .06 * EV, 1); tone(660 * m, 640 * m, .05, 'sine', .025 * EV, 1); noise(.025, .025 * EV); },
    sortStart(dir) { if (dir === 'L' || dir === 'U') band(.32, 2200, 450, .07, 3); else band(.32, 450, 2200, .07, 3); },
    flip() { band(.14, 900, 2400, .05, 5); tick(1500, .035); setTimeout(() => tick(1100, .035), 90); },
    paintStart() { band(.1, 3200, 1400, .035, 6); },
    paintHit(c) { const m = Math.pow(2, PENT[(c | 0) % PENT.length] / 12); tone(900 * m, 380 * m, .09, 'sine', .06 * EV, 1); setTimeout(() => tone(500 * m, 1100 * m, .06, 'sine', .03 * EV, 1), 40); },
    lock() { tick(2600, .045); setTimeout(() => { tone(1100, 760, .08, 'square', .035 * EV, 1); tone(2200, 1500, .05, 'sine', .02 * EV, 1); }, 55); },
    unlock() { tone(700, 1500, .09, 'triangle', .04 * EV, 1); setTimeout(() => tick(3000, .03), 70); },
    merge(add) { if (add) { tone(260, 820, .13, 'triangle', .06 * EV, 1); setTimeout(() => { tick(1400, .045); tone(1320, 1320, .16, 'sine', .035 * EV, 1); }, 110); } else { tone(900, 260, .14, 'triangle', .06 * EV, 1); setTimeout(() => { noise(.05, .04 * EV); tone(520, 700, .06, 'sine', .03 * EV, 1); }, 120); } },
    vanish() { noise(.12, .04 * EV); tone(520, 110, .14, 'sine', .05 * EV, 1); },
    print() { for (let i = 0; i < 4; i++) setTimeout(() => tick(1700 + i * 120, .03), i * 55); setTimeout(() => tone(1760, 1760, .2, 'sine', .04 * EV, 1), 240); },
    filter() { [0, 4, 7, 12].forEach((k, i) => setTimeout(() => tone(520 * Math.pow(2, k / 12), 520 * Math.pow(2, k / 12), .14, 'sine', .035 * EV, 1), i * 45)); },
    zoom() { band(.3, 300, 1800, .05, 3); tone(180, 360, .3, 'sine', .04 * EV, 1); },
    split() { band(.12, 3500, 600, .06, 5); setTimeout(() => tick(900, .04), 80); },
    peek() { tone(420, 840, .08, 'sine', .05 * EV, 1); setTimeout(() => tone(1260, 1260, .14, 'sine', .03 * EV, 1), 70); },
  };
  // ===== 演出モジュール(fx/fx_core.js)との つなぎ。?fx=1 のときだけ 有効(PoC)。ゲームの判定には さわらず、見た目・音だけを 出す =====
  const FXON = !!window.FX && /[?&]fx=1/.test(location.search);
  // ===== しあげレイヤー(look.js)。?look=1 のときだけ。影・光・きらめき(見た目だけ。判定・乱数・時間には さわらない) =====
  const LOOKON = !!window.LOOK && /[?&]look=1/.test(location.search);
  if (LOOKON) { try { $('#cv').style.filter = 'saturate(1.16) contrast(1.05)'; } catch (e) { /* ignore */ } } // 色を ほんの少し あざやかに(GPUの フィルター。ゲームの絵の データは かえない)
  if (FXON) FX.bind({
    hitstop(s) { G.hitstop = Math.max(G.hitstop, s); }, // 唯一、ゲーム時間を止める演出。FX.config.allowHitstop で ひとまとめに 無効にできる
    tone(f0, f1, d, w, v, pv) { const j = 1 + (vr() - .5) * 2 * pv; tone(f0 * j, f1 * j, d, w, v, true); }, noise(d, v) { noise(d, v); },
    isBlock(tx, ty) { return !!G.level && inb(tx, ty) && G.front[ty][tx] !== 0; }, // 読むだけ(セルの波が ブロックだけを ひからせる)
  });
  // Effect Studio で「ブラウザに保存」し、「ゲームで使う」を ONにしていれば、その内容を ゲームでも つかう(コードを さわらずに 調整できる)。足りない演出は 初期のもので おぎなう
  if (FXON && !/[?&]fxdef=1/.test(location.search)) { try { if (localStorage.getItem('fx_studio_use') === '1') { const d = JSON.parse(localStorage.getItem('fx_studio_data') || 'null'), B = window.FX_DATA; if (d && d.presets && B) FX.load({ events: Object.assign({}, B.events, d.events), presets: Object.assign({}, B.presets, d.presets) }); } } catch (e) { /* 読めなければ 初期のまま */ } }
  const fxEmit = (ev, x, y, color, legacy, opt) => { if (FXON) FX.emit(ev, { x, y, color }, opt); else legacy(); }; // FXが 有効なら プリセットで、無効なら これまでの 演出

  // ===== 保存 =====
  const DEMO = window.DEMO || null; // 体験版(demo/index.html): ステージを しぼり、ステージ作成・テストは なし
  const SAVE_KEY = DEMO ? 'geko-enar-v2-demo' : 'geko-enar-v2';
  let save = { levels: {}, muted: false };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.levels) save = s; } catch (e) { /* ほぞんできなくても遊べる */ }
  const PRACTICE_KEY = SAVE_KEY + '-practice';
  let practice = false; try { practice = localStorage.getItem(PRACTICE_KEY) === '1'; } catch (e) { /* ignore */ }
  const setPractice = (v) => { practice = v; try { localStorage.setItem(PRACTICE_KEY, v ? '1' : '0'); } catch (e) { /* ignore */ } };
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  muted = !!save.muted;
  // 自作ステージ(ステージさくせいページで保存したもの)を、ステージ一覧のおわりに足す
  const CUSTOM_KEY = 'geko-enar-v2-custom';
  function normalizeCustom(l) {
    const w = l.w | 0, h = Array.isArray(l.front) ? l.front.length : 0;
    if (w < 20 || w > 160 || h < 12 || h > 60 || !Array.isArray(l.color) || l.color.length !== h) throw new Error('bad level');
    if (Array.isArray(l.gems) && l.gems.length > 5) l = Object.assign({}, l, { gems: l.gems.slice(0, 5) });
    return Object.assign({ world: 9, hints: [], solution: [], bg: '#9ADBC0', bg2: '#86CEB0', par: 0, sparks: [], keys: [], lifts: [], switches: [], doors: [], judges: [], checks: [], gems: [], ents: [], start: [2, 9], flag: [w - 4, 9], custom: true },
      l, { w, h, energy: l.energy | 0, tools: (l.tools || []).filter(id => TOOL_BY[id]), lock: l.lock || l.front.map(() => new Array(w).fill(0)), hints: l.hint ? [{ x: 0, text: l.hint }] : (l.hints || []) });
  }
  (function loadCustomLevels() {
    if (DEMO) { const keep = DEMO.levels, picked = keep.map(id => LEVELS.find(l => l.id === id)).filter(Boolean); LEVELS.splice(0, LEVELS.length, ...picked); return; }
    let arr = []; try { arr = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]'); } catch (e) { arr = []; }
    // エディタの「試しに遊ぶ」(?from=editor)では、保存していない下書きを、同じ番号のステージとして遊ぶ
    if (/[?&]from=editor/.test(location.search)) { try { const r = JSON.parse(localStorage.getItem('geko-editor-draft') || 'null'); if (r && r.data) arr = arr.filter(l => l.id !== r.data.id).concat([r.data]); } catch (e) { /* ignore */ } }
    arr.forEach(l => { try { LEVELS.push(normalizeCustom(l)); } catch (e) { /* こわれたデータはむし */ } });
  })();

  // ===== 状態 =====
  const G = {
    mode: 'title', level: null, levelIdx: 0, paused: false, t: 0, frame: 0,
    front: null, back: null, p: null, enemies: [], bullets: [], parts: [], pick: [], checks: [], flag: null,
    cam: { x: 0, y: 0 }, shake: 0, hitstop: 0, energy: 0, gems: 0, deaths: 0, hits: 0, time: 0,
    edit: null,
    hintShown: {}, respawn: null, flash: 0,
  };
  // しゅじんこうはエナー（ドローンのような鳥）。そうさは ◀ ▶ と「はばたき」だけ。ジャンプでとび、くうちゅうで押し続けると、すこしのあいだ「ふわり」とおちるのがゆっくりになる。
  // 攻撃とダッシュはない（てきは、うえからふんで たおす）。もとのゲコは ?hero=gekko で遊べる。
  const ENER = ((/[?&]hero=(\w+)/.exec(location.search) || [])[1]) !== 'gekko';
  // 操作感の数値。パネル(操作感チューニング)から リアルタイムに かえられる。もとの値は TUNE_DEF
  const TUNE_DEF = { RUN: 105, ACC: 1000, AIR: 720, FRIC: 1400, AIRF: 200, GRAV: 1100, FALLM: 1.45, JUMP: 300, MAXFALL: 420, CUT: 2.6, COYOTE: .1, JBUF: .11,
    HOVER_T: .35, HOVER_VY: 36, BOUNCE: 440, DASH_V: 235, DASH_T: .17, ICE_ACC: 260, ICE_FRIC: 70,
    WIN_FLIP: .6, WIN_PERIOD: 1.6, WIN_CLOSED: 1 };
  const TU = Object.assign({}, TUNE_DEF);
  if (window.GFXX) window.GFXX.tune = TU; // 窓のくるりの速さも、パネルから
  if (ENER) document.body.classList.add('ener');
  const input = { left: false, right: false, down: false, up: false, jumpHeld: false, jumpP: false, atkP: false, dashP: false, editP: false };
  GameInput.attach(input, () => G.mode === 'play' && !!G.edit && !G.edit.on && !(G.xpl && G.xpl.on)); // 操作できる(ゲーム内時間が すすむ)状態か

  // ===== レベル読み込み =====
  function loadLevel(i) {
    const lv = LEVELS[i]; G.levelIdx = i; G.level = lv;
    G.front = lv.front.map(r => Array.from(r).map(c => CH2TILE[c] || 0));
    G.col = lv.color.map(r => r.slice()); G.lock = lv.lock.map(r => r.slice());
    G.front.forEach((r, y) => r.forEach((t, x) => { if (t === TL.CRACK) { r[x] = TL.STONE; G.col[y][x] = 4; } })); // 旧「ひび割れ壁」('c')は、ひび割れ色のブロックと おなじもの
    G.hideRow = new Set(); G.hideCol = new Set(); G.filter = null; G.regen = lv.regen || 0; G.maxE = lv.regen ? 100 : lv.energy; // じっけんシートいがいは、ステージごとの「コストじょうげん」だけ。かいふくしない
    G.fog = lv.fog || null; G.areas = []; G.zoomT = 0; G.inset = null; G.split = null;
    G.enemies = lv.ents.map((e, k) => makeEnemy(e, k)); G.fakes = G.enemies.filter(e => e.type === 'fake');
    const LS = unifyLifts(lv.lifts || []); G.lifts = LS.filter(l => !l.merged).map(l => makeLift(l)).concat(LS.filter(l => l.merged).map(l => makeCmbLift(liftToCmb(l)))); G.railMemo = {}; G.crumb = {}; G.mgs = []; G.under = {}; // 結合ずみ(merged)の リフトは、ふつうの リフトの うしろに つける(保存の ならびが ずれない)
    G.switches = (lv.switches || []).map(s => ({ x: s[0], y: s[1], id: s[2] || 0, on: false }));
    G.doors = (lv.doors || []).map(d => ({ x: d[0], y: d[1], w: d[4] === 'h' ? d[2] : 1, h: d[4] === 'h' ? 1 : d[2], hz: d[4] === 'h', id: d[3] || 0, open: false, anim: 0, latched: false }));
    G.judges = (lv.judges || []).map(j => ({ x: j[0], y: j[1], type: j[2], color: j[3] || 0, id: j[4] || 0, on: false })); G.idOn = {};
    G.pick = [];
    lv.gems.forEach((g, k) => G.pick.push({ type: 'gem', x: g[0] * T + 4, y: g[1] * T + 4, w: 8, h: 8, k, got: false }));
    if (lv.regen) lv.sparks.forEach((g, k) => G.pick.push({ type: 'spark', x: g[0] * T + 4, y: g[1] * T + 4, w: 8, h: 8, k, got: false }));
    (lv.keys || []).forEach((g, k) => G.pick.push({ type: 'key', x: g[0] * T + 4, y: g[1] * T + 4, w: 8, h: 8, k, got: false })); G.keysGot = 0; G.keysTotal = (lv.keys || []).length; G.keyMsgT = 0; // カギ: ぜんぶ とらないと ゴールが ひらかない
    G.checks = lv.checks.map(c => ({ x: c[0] * T, y: c[1] * T, on: false }));
    G.flag = { x: lv.flag[0] * T, y: lv.flag[1] * T - 16, w: 16, h: 32 };
    G.respawn = { x: lv.start[0] * T + 3, y: lv.start[1] * T + 2 };
    G.bullets = []; G.parts = []; if (FXON) FX.reset(); GameInput.reset();
    G.spent = 0; G.assisted = false; G.energy = lv.energy; G.gems = 0; G.deaths = 0; G.hits = 0; G.time = 0; G.hintShown = {};
    if (!practice && lv.tools.length && !lv.regen && save.fails && (save.fails[lv.id] || 0) >= 3 && !EDITOR_TEST) { G.maxE = G.energy = Math.ceil(lv.energy * 1.5); G.assisted = true; }
    if (G.xpl && G.xpl.on) setExplain(false);
    G.edit = newEdit(lv); G.edit.cursor = [lv.start[0], lv.start[1]]; G.editFx = null;
    G.p = newPlayer(G.respawn.x, G.respawn.y);
    G.cam.x = 0; G.cam.y = 0; snapCam();
    G.cleared = false; G.clearT = 0;
    $('#editbar').classList.add('hide'); document.body.classList.remove('editing'); $('#touch').classList.remove('hide');
    UI.refresh();
  }
  function newPlayer(x, y) {
    return { x, y, w: 10, h: 14, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, jbuf: 0, dashT: 0, dashAvail: true, atkT: 0, atkCd: 0, atkHit: null,
      inv: 0, hp: 3, squash: 0, anim: 0, wasGround: false, dead: 0, stun: 0, pogo: false, hurtT: 0 };
  }
  function makeEnemy(e, k) {
    if (e.type === 'guard' || e.type === 'moji') e = Object.assign({}, e, { type: 'walker' }); // かたいこうら・しろい文字は なくなった。むかしの ステージは セルくんに おきかえる
    const base = { type: e.type, x: e.x * T, y: e.y * T, k, dead: false, frozen: 0, t: Math.random() * 6, flash: 0, stun: 0 };
    if (e.type === 'walker') return Object.assign(base, { w: 12, h: 12, ox: 2, oy: 4, vx: -28, hp: 1, dir: -1, spdc: e.spdc || 0, lim: e.lim || null, x: base.x + 2, y: base.y + 4 });
    if (e.type === 'flyer') return Object.assign(base, { w: 12, h: 10, ox: 2, oy: 5, hp: 1, bx: base.x + 2, by: base.y + 5, range: e.range || 30, axis: e.axis === 'y' ? 'y' : 'x', x: base.x + 2, y: base.y + 5 });
    if (e.type === 'bucket') return Object.assign(base, { w: 14, h: 13, ox: 1, oy: 2, vx: -24, hp: 1, spdc: e.spdc || 0, ptime: e.ptime || 1, dir: e.dir || -1, c: e.c === undefined ? 0 : e.c, lim: e.lim || null, painted: [], pt: 0, x: base.x + 1, y: base.y + 2 }); // いろづけ師: あるきながら、足もとの ガラスを 1マスずつ ぬる。たおすと、ぬった ガラスは もとに もどる
    if (e.type === 'turret') return Object.assign(base, { w: 12, h: 12, ox: 2, oy: 2, hp: 3, cd: 1.6, tele: 0, x: base.x + 2, y: base.y + 2 });
    // ---- Excelの こまった きどう ----
    if (e.type === 'div0') return Object.assign(base, { w: 12, h: 11, ox: 2, oy: 5, vx: -18, hp: 999, dir: -1, x: base.x + 2, y: base.y + 5 }); // ゼロジョさん: ふめない・たおせない。ゆっくり おうふく
    if (e.type === 'autofill') return Object.assign(base, { w: 12, h: 12, ox: 2, oy: 4, hp: 1, cd: 1.5, made: 0, cap: e.cap === undefined ? 1e9 : e.cap, max: e.max === undefined ? 1e9 : e.max, reach: e.reach || 12, rate: e.rate || 2.2, c: e.c, dir: e.d || 1, d: e.d || 1, x: base.x + 2, y: base.y + 4 }); // フィラーマン: ゆかを どんどん ふやす
    if (e.type === 'fake') return Object.assign(base, { w: 14, h: 14, ox: 1, oy: 2, hp: 1, look: 0, c: e.c || 0, rx: e.rx, ry: e.ry, dir: 1, gx: Math.round(base.x / T), gy: Math.round(base.y / T), mv: 0, x: base.x + 1, y: base.y + 2 }); // リンカちゃん: ブロックに ぎたい。ブロックでは ないので なおす(へんしゅう)が きかず、へんしゅう中も しょうたいは わからない
    // ---- ざんりの Excel てき ----
    const rg = (def) => (e.ranges && e.ranges.length ? e.ranges : [def]).map(r => ({ x0: Math.min(r[0], r[2]), y0: Math.min(r[1], r[3]), x1: Math.max(r[0], r[2]), y1: Math.max(r[1], r[3]) }));
    if (e.type === 'condfmt') return Object.assign(base, { w: 14, h: 12, ox: 1, oy: 2, hp: 1, every: e.every || 4.2, cd: Math.min(2.4, e.every || 4.2), step: 0, seq: e.seq && e.seq.length ? e.seq : [0, 1, 2], ranges: rg([e.x - 2, e.y + 1, e.x + 2, e.y + 2]), tele: 0, dir: 1, x: base.x + 1, y: base.y + 2 }); // しょしき屋: はんいの ブロックの いろを かってに かえる
    if (e.type === 'shuffler') return Object.assign(base, { w: 12, h: 12, ox: 2, oy: 2, hp: 2, every: e.every || 4.2, cd: Math.min(2.4, e.every || 4.2), sdir: e.dir || (e.axis === 'y' ? -1 : 1), axis: e.axis || 'x', ranges: rg([e.x - 3, e.y + 1, e.x + 3, e.y + 1]), tele: 0, x: base.x + 2, y: base.y + 2 }); // とりかえ職人: はんいの ブロックを かたほうへ よせて ならべなおす
    if (e.type === 'circ') { const lp = rg([e.x, e.y, e.x + 3, e.y + 2])[0]; if (lp.x1 === lp.x0) lp.x1++; if (lp.y1 === lp.y0) lp.y1++; return Object.assign(base, { w: 12, h: 12, ox: 2, oy: 2, hp: 999, spdc: e.spdc || 0, loop: lp, dir: 1, t: 0, x: lp.x0 * T + 2, y: lp.y0 * T + 2 }); } // ルーパールーパー: マスに そって、直角に まがりながら ぐるぐる まわる。たおせない
    return base;
  }
  // 画面分割(上下/左右)の ときの、エナーの画面と、もう1つの画面の 大きさと 場所
  function splitGeom(forEdit) {
    const S = G.split; if (!S || (G.edit.on && !forEdit)) return null;
    const v = S.dir === 'v', A = { ox: 0, oy: 0 }, B = v ? { ox: 0, oy: H / 2 } : { ox: W / 2, oy: 0 }, fa = S.fix !== 'b';
    return { pw: v ? W : W / 2, ph: v ? H / 2 : H, a: A, b: B, o: fa ? A : B, e: fa ? B : A };
  }
  function camTarget() {
    const lv = G.level, g = splitGeom(), vw = g ? g.pw : W, vh = g ? g.ph : H;
    return { x: clamp(G.p.x - vw / 2 + G.p.face * 22, 0, Math.max(0, lv.w * T - vw)), y: clamp(G.p.y - vh * .6, 0, Math.max(0, lv.h * T - vh)) };
  }
  function snapCam() {
    const t = camTarget(); G.cam.x = Math.round(t.x); G.cam.y = Math.round(t.y);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ✋で画面を うごかせる はんい。ステージに pan(マス) が あれば、エナーが いる ところの 画面から、その マスぶんまで。ないときは ぜんたい
  function panBounds() {
    const lv = G.level, p = G.p, N = lv.pan, b = { lx: 0, hx: Math.max(0, lv.w * T - W), ly: 0, hy: Math.max(0, lv.h * T - H) };
    if (typeof N === 'number' && N >= 0) {
      const bx = clamp(p.x - W / 2, 0, b.hx), by = clamp(p.y - H * .6, 0, b.hy);
      b.lx = Math.max(b.lx, bx - N * T); b.hx = Math.min(b.hx, bx + N * T); b.ly = Math.max(b.ly, by - N * T); b.hy = Math.min(b.hy, by + N * T);
    }
    return b;
  }
  const panLimited = () => typeof G.level.pan === 'number' && G.level.pan >= 0;

  // ===== 衝突 =====
  const inb = (tx, ty) => tx >= 0 && ty >= 0 && tx < G.level.w && ty < G.level.h;
  function tileAt(tx, ty) { if (tx < 0 || tx >= G.level.w || ty < 0) return TL.STEEL; if (ty >= G.level.h) return 0; return G.front[ty][tx]; }
  const isWallT = (t) => t === TL.STEEL || t === TL.BASE; // 編集できない かべ(はがね・ワールドの きじゅんブロック)
  const isBlockT = (t) => t === TL.STONE || t === TL.CRACK || t === TL.GLASSED || t === TL.MAGNET;
  // ぎょう・れつの非ひょうじとフィルターの結果、いま実際に「ある」ブロックか
  function blockVisible(tx, ty) { if (G.front[ty][tx] === TL.MAGNET) return !(G.hideRow.has(ty) || G.hideCol.has(tx)); if (G.lock[ty][tx]) return true; if (G.hideRow.has(ty) || G.hideCol.has(tx)) return false; return G.filter === null || G.col[ty][tx] === G.filter; }
  function solidCell(tx, ty) {
    if (tx < 0 || tx >= G.level.w || ty < 0) return true; if (ty >= G.level.h) return false;
    if (G.doors) for (const d of G.doors) if (!d.open && tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h) return true;
    if (G.mgs) for (const m of G.mgs) for (const c of m.cells) if (tx === c[0] + m.dx && ty === c[1] + m.dy) return true;
    if (G.fakes) for (const f of G.fakes) if (!f.hidden && !f.empty && !f.magOn && !f.crkOn && !f.rlOn && tx === f.gx && ty === f.gy) return true; // リンカちゃんは かべ
    const t = G.front[ty][tx]; if (isWallT(t)) return true;
    return isBlockT(t) && blockVisible(tx, ty);
  }
  function colorAt(tx, ty) { return inb(tx, ty) && isBlockT(G.front[ty][tx]) && blockVisible(tx, ty) ? G.col[ty][tx] : -1; }
  const isFragile = (tx, ty) => { if (!inb(tx, ty) || !blockVisible(tx, ty)) return false; const t = G.front[ty][tx]; return t === TL.CRACK || ((t === TL.STONE || t === TL.GLASSED) && G.col[ty][tx] === 4); };
  // ---- リフト: きまったみち(レール)を、きまったくりかえしていったりきたりするあしば。なおすではどうかせない ----
  function makeLift(l) {
    const hc = l.h || 1, w = l.w * T, ax = l.x * T, ay = l.y * T, bx = (l.x + l.dx) * T, by = (l.y + l.dy) * T;
    return { col: l.col || 0, ctl: l.ctl === undefined ? -1 : l.ctl, stand: 0, gone: 0, ax, ay, bx, by, w, h: hc * T, period: l.period || 7, t: (l.phase || 0) * (l.period || 7), x: ax, y: ay,
      rail: { x0: Math.min(l.x, l.x + l.dx), y0: Math.min(l.y, l.y + l.dy), x1: Math.max(l.x, l.x + l.dx) + l.w - 1, y1: Math.max(l.y, l.y + l.dy) + hc - 1 }, vert: l.dy !== 0 };
  }
  // ---- 結合リフト(試験実装): ブロックの はんい(a列×b行)を 結合 → その範囲(レール)を 往復する あしば。あしばの 幅=範囲の 幅、うごく むきの あつさ=k(1〜長さ-1)。
  // 移動距離 = (うごく むきの 長さ - k)マス。たて=したから(コアが うえなら うえから)・よこ=ひだりから(コアが みぎなら みぎから) スタート。
  // レールの マスは「からっぽ」(ブロックではない)。結合を とくと、はんいの a×b この ブロック(しゅるい・いろ)が もとの マスへ もどる。
  function makeCmbLift(c, t) {
    const len = c.vert ? c.b : c.a, d = len - c.k, lo = c.start !== 'hi', period = c.period || Math.max(2.4, d * T / 12); // 往復の はやさ: おおよそ 24px/s(もとの リフトと おなじ くらい)。period が きまっていれば それを つかう
    const l = c.vert ? { x: c.x0, y: lo ? c.y0 + c.b - c.k : c.y0, w: c.a, h: c.k, dx: 0, dy: lo ? -d : d, period, col: c.col, ctl: c.ctl }
      : { x: lo ? c.x0 : c.x0 + c.a - c.k, y: c.y0, w: c.k, h: c.b, dx: lo ? d : -d, dy: 0, period, col: c.col, ctl: c.ctl };
    const L = makeLift(l); L.cmb = c; L.mark = !!c.mark; L.rail = { x0: c.x0, y0: c.y0, x1: c.x0 + c.a - 1, y1: c.y0 + c.b - 1 }; L.vert = !!c.vert; L.lock = c.lock || 0; L.push = c.push; L.judge = c.judge; L.legacy = !!c.legacy; // lock: 0=なし 1=プレイヤーの まもり(はずせる) 2=さくしゃの こてい(はずせない)。push/judge: ふつうの リフトと おなじ ふるまいに そろえる ための きめ(未指定=ステージの きめに したがう)
    L.t = t === undefined ? (c.phase || 0) * L.period : (t || 0); const q = liftAt(L, L.t); L.x = q.x; L.y = q.y; return L;
  }
  // ステージデータの「結合ずみリフト」(lifts[i].merged)を、結合リフトの 記述子に する。ふつうの リフトと おなじ x,y,w,h,dx,dy,period,phase,col,ctl で かける(たて=dy≠0)
  // cells(元ブロック)は、なければ「リフトの いろの 石」で うめる。core:true なら、でばの はしの 1マスを コア(紫)にする(ルール core で 結合しなおせるように)
  function liftToCmb(l) {
    const h = l.h || 1, dx = l.dx || 0, dy = l.dy || 0, vert = !!dy, a = vert ? l.w : l.w + Math.abs(dx), b = vert ? h + Math.abs(dy) : h, k = vert ? h : l.w;
    const x0 = vert ? l.x : Math.min(l.x, l.x + dx), y0 = vert ? Math.min(l.y, l.y + dy) : l.y, start = (vert ? dy < 0 : dx > 0) ? 'lo' : 'hi', col = l.col || 0, lo = start === 'lo';
    const cells = [], core = l.core ? (vert ? { x: x0, y: lo ? y0 + b - 1 : y0 } : { x: lo ? x0 : x0 + a - 1, y: y0 }) : null;
    for (let y = y0; y < y0 + b; y++) for (let x = x0; x < x0 + a; x++) cells.push({ x, y, t: TL.STONE, c: core && core.x === x && core.y === y ? LIFTB : col });
    return { x0, y0, a, b, n: a * b, vert, k, start, col, mark: !!l.mark, cells, core, period: l.period || undefined, phase: l.phase || 0, ctl: l.ctl >= 0 ? l.ctl : undefined, lock: l.fixed ? 2 : 0, push: l.push, judge: l.judge, legacy: !!l.legacy };
  }
  // 通常リフトを、結合リフトの しくみに そろえる(試験: ステージの liftunify か ?lu=1)。うごきかた・おしかた・判定・色は 以前と おなじ(legacy)。たて/よこ だけ 変換する(ななめは そのまま)
  let UNIFY_URL = /[?&]lu=1/.test(location.search);
  function unifyLifts(ls) { if (!(UNIFY_URL || (G.level && G.level.liftunify))) return ls; return ls.map(l => (!l.merged && ((l.dx || 0) === 0) !== ((l.dy || 0) === 0)) ? Object.assign({}, l, { merged: true, fixed: true, push: true, judge: liftJudgeAll() ? undefined : false, legacy: true }) : l); }
  const memoKey = (c) => [c.x0, c.y0, c.a, c.b, c.vert ? 1 : 0].join(',');
  const cmbCells = (c) => { const r = []; for (let y = c.y0; y < c.y0 + c.b; y++) for (let x = c.x0; x < c.x0 + c.a; x++) r.push([x, y]); return r; };
  function liftAt(L, t) { const s = .5 - .5 * Math.cos(2 * Math.PI * t / L.period); return { x: L.ax + (L.bx - L.ax) * s, y: L.ay + (L.by - L.ay) * s }; }
  const liftOn = (L) => !L.gone && (G.filter === null || L.col === G.filter); // フィルターでいろがちがうリフトは、とおりぬけられる(うすくなる)
  function onLift(L) { const p = G.p; return liftOn(L) && p.ground && p.x + p.w > L.x && p.x < L.x + L.w && Math.abs(p.y + p.h - L.y) <= 2.5; }
  const ONLIFT = { walker: 1, div0: 1, bucket: 1, turret: 1 }; // リフトに のって、いっしょに はこばれる てき(重さのある ある行の てき)
  // ---- リフトは、ぶつかった ブロックを どうするか: もろい=おしつぶす / 編集で うごかせる=おして はこぶ / それ以外(まもった・はがね・かべ・扉)=とまる ----
  // はこんでいる ブロックは、マスから はずして「リフトの なかま(L.cargo)」にして、リフトの さきに くっつけて うごかす。おろす とき(むきが かわる・とまる・編集)に、ちかい マスへ もどす
  const MAX_CARGO = 30; // 一度に はこべる 数(リフトの はば×だん数 が ふつうに はいる おおきさ)。これを こえると「おもすぎて」とまる
  // b: いまの はこ{x,y,w,h}。(x,y): すすむ さき。戻り値 {hard, soft:[[tx,ty]], push:[[tx,ty]]}。いま すでに かさなっている マス・claimed(もう きまった マス)は むし
  function liftScan(b, x, y, claimed, stopAll) {
    const E = .01, a = [Math.floor((b.x + E) / T), Math.floor((b.x + b.w - E) / T), Math.floor((b.y + E) / T), Math.floor((b.y + b.h - E) / T)];
    const x0 = Math.floor((x + E) / T), x1 = Math.floor((x + b.w - E) / T), y0 = Math.floor((y + E) / T), y1 = Math.floor((y + b.h - E) / T), out = { hard: false, soft: [], push: [] };
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tx >= a[0] && tx <= a[1] && ty >= a[2] && ty <= a[3]) continue;
      if (!solidCell(tx, ty) || (claimed && claimed.has(tx + ',' + ty))) continue;
      if (!inb(tx, ty) || stopAll) out.hard = true; // stopAll=結合リフトの「とまる」モード(A): ブロックは おさない・つぶさない。かさなる ぶんだけ、てまえで とまる
      else if (isFragile(tx, ty) && G.lock[ty][tx] !== LOCK_ID.PLAYER) out.soft.push([tx, ty]); // 「まもる」で まもった ブロックは つぶせない
      else if (isMovable(tx, ty)) out.push.push([tx, ty]);
      else out.hard = true;
    }
    return out;
  }
  const cargoOf = (L) => G.lifts.filter(k => k.par === L);
  function cargoCellFree(tx, ty, k) {
    if (!inb(tx, ty) || G.front[ty][tx] !== 0 || solidCell(tx, ty)) return false;
    const p = G.p; if (!p.dead && overlap(tx * T, ty * T, T, T, p.x, p.y, p.w, p.h)) return false;
    for (const e of G.enemies) if (!e.dead && !(e.type === 'fake' && (e.magOn || e.crkOn || e.rlOn)) && overlap(tx * T, ty * T, T, T, e.x, e.y, e.w, e.h)) return false;
    for (const M of G.lifts) if (M !== k && M !== k.par && M.par !== k.par && liftOn(M) && overlap(tx * T + 2, ty * T + 2, T - 4, T - 4, M.x, M.y, M.w, M.h)) return false;
    return true;
  }
  function dropCargo(k, force) { // はこんでいた ブロックを、ちかい マスへ おろす。おろせなければ(force 以外)そのまま はこびつづける
    const i = G.lifts.indexOf(k); if (i < 0) return true;
    G.lifts.splice(i, 1);
    const bx = Math.round(k.x / T), by = Math.round(k.y / T), c = [[bx, by]];
    if (k.dir[0]) c.push([bx + k.dir[0], by], [bx - k.dir[0], by]); else c.push([bx, by + k.dir[1]], [bx, by - k.dir[1]]);
    if (force) for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) c.push([bx + dx, by + dy]);
    for (const [tx, ty] of c) if (cargoCellFree(tx, ty, k)) {
      G.front[ty][tx] = k.cargo.t; G.col[ty][tx] = k.cargo.c; G.lock[ty][tx] = 0; spawnParts(tx * T + 8, ty * T + 8, 3, '#E4ECF8', 25); return true;
    }
    if (force) { spawnParts(k.x + 8, k.y + 8, 8, '#B07A4F', 60); return true; } // おける ところが ない(めったに ない): ブロックは きえる
    G.lifts.splice(i, 0, k); return false;
  }
  const dropAllCargo = (force) => { for (const k of G.lifts.filter(q => q.cargo)) dropCargo(k, force); };
  // すすむ さきを しらべる。かたい ものが あれば {hard:true}。なければ つぶす マスと、あたらしく はこぶ ブロックを かえす
  function planPush(L, kids, n) {
    const mx = n.x - L.x, my = n.y - L.y, dir = Math.abs(mx) >= Math.abs(my) ? [Math.sign(mx), 0] : [0, Math.sign(my)];
    const bodies = [{ o: L, nx: n.x, ny: n.y }].concat(kids.map(k => ({ o: k, nx: n.x + k.rx, ny: n.y + k.ry }))), claimed = new Set(), soft = [], add = [];
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i], r = liftScan(b.o, b.nx, b.ny, claimed, !!L.cmb && (L.push === undefined ? liftMode() === 'A' : !L.push));
      if (r.hard) return { hard: true };
      for (const s of r.soft) soft.push(s);
      if (r.push.length && !(dir[0] || dir[1])) return { hard: true };
      for (const [tx, ty] of r.push) {
        if (kids.length + add.length >= MAX_CARGO) return { hard: true };
        claimed.add(tx + ',' + ty);
        const isP = b.o === L, rx = dir[0] ? (isP ? (dir[0] > 0 ? L.w : -T) : b.o.rx + dir[0] * T) : tx * T - L.x, ry = dir[1] ? (isP ? (dir[1] > 0 ? L.h : -T) : b.o.ry + dir[1] * T) : ty * T - L.y;
        add.push({ tx, ty, rx, ry, dir });
        bodies.push({ o: { x: L.x + rx, y: L.y + ry, w: T, h: T, rx, ry }, nx: n.x + rx, ny: n.y + ry }); // rx,ry: つぎの ブロックが つながる とき(れんさ)の もとに なる
      }
    }
    return { hard: false, soft, add };
  }
  function updateLifts(dt) {
    const p = G.p;
    for (let li = 0; li < G.lifts.length; li++) {
      const L = G.lifts[li];
      let n;
      if (L.cargo) n = { x: L.par.x + L.rx, y: L.par.y + L.ry }; // はこばれている ブロック: リフトの さきに ついていく
      else {
        const run = L.ctl < 0 || (G.idOn && G.idOn[L.ctl]); // はんていセルで うごかす リフトは、ONの あいだだけ うごく
        let tn = run ? L.t + dt : L.t; n = liftAt(L, tn);
        let kids = cargoOf(L);
        if (kids.length) { const mx = n.x - L.x, my = n.y - L.y; for (const k of kids) if (L.gone || !run || mx * k.dir[0] + my * k.dir[1] <= 1e-6) dropCargo(k, false); kids = cargoOf(L); } // むきが かわる・とまる: おろす
        if (run && !L.gone) {
          const pl = planPush(L, kids, n);
          if (pl.hard) { // かたい ものに ぶつかる: その場で とまる(なくなったら、また うごきだす)
            if (!L.blk) { L.blk = true; const hx = n.x > L.x ? L.x + L.w : n.x < L.x ? L.x : L.x + L.w / 2, hy = n.y > L.y ? L.y + L.h : n.y < L.y ? L.y + 0 : L.y + L.h / 2; spawnParts(hx, hy, 5, '#FFFFFF', 40); }
            tn = L.t; n = { x: L.x, y: L.y };
            for (const k of kids) dropCargo(k, false); // はこびきれない: ブロックは ちかい マスへ おろす
          } else {
            L.blk = false;
            for (const [cx, cy] of pl.soft) breakCrack(cx, cy); // もろい ブロック(ひびわれ・黄色)は、おしつぶして すすむ
            for (const a of pl.add) { // 編集で うごかせる ブロックは、おして はこぶ
              const t = G.front[a.ty][a.tx], c = G.col[a.ty][a.tx]; G.front[a.ty][a.tx] = 0; G.col[a.ty][a.tx] = 0; G.lock[a.ty][a.tx] = 0;
              G.lifts.push({ cargo: { t, c }, par: L, rx: a.rx, ry: a.ry, dir: a.dir, x: L.x + a.rx, y: L.y + a.ry, w: T, h: T, col: c, ctl: -1, stand: 0, gone: 0, t: 0, vert: false });
            }
          }
        } else if (run) L.blk = false;
        L.t = tn;
      }
      const dx = n.x - L.x, dy = n.y - L.y, ride = !p.dead && onLift(L);
      // きいろ(もろい)のリフトは、のると0.5びょうでくずれて、しばらくきえる
      if (L.gone > 0) { L.gone -= dt; if (L.gone <= 0) { L.gone = 0; L.stand = 0; } } else if (L.col === 4) { L.stand = ride ? L.stand + dt : Math.max(0, L.stand - dt); if (L.stand > .5) { L.gone = 2.6; spawnParts(L.x + L.w / 2, L.y + 6, 12, '#F5C842', 60); SFX.hit(); } }
      const riders = liftOn(L) ? G.enemies.filter(e => !e.dead && !e.hidden && ONLIFT[e.type] && e.x + e.w > L.x && e.x < L.x + L.w && Math.abs(e.y + e.h - L.y) <= 2.5) : []; // リフトに のっている てき
      if (ride && dy <= 0) { moveY(p, dy); moveX(p, dx); }
      if (dy <= 0) for (const e of riders) { moveY(e, dy); moveX(e, dx); }
      L.x = n.x; L.y = n.y;
      if (ride && dy > 0) { moveY(p, dy); moveX(p, dx); }
      if (dy > 0) for (const e of riders) { moveY(e, dy); moveX(e, dx); }
      if (!ride && !p.dead && liftOn(L) && overlap(p.x, p.y, p.w, p.h, L.x, L.y, L.w, L.h)) { // よこやしたからあたったら、おしだす
        // あたった ひとを おしだす。おした さきが かべや ゆかの なかなら「はさまれた」: にげばが あっても ミス(1ミス)
        const to = Math.abs(dy) >= Math.abs(dx) ? [p.x, dy < 0 ? L.y - p.h : L.y + L.h] : [dx > 0 ? L.x + L.w : L.x - p.w, p.y];
        if (!boxHitsSolid(to[0], to[1], p.w, p.h)) { p.x = to[0]; p.y = to[1]; } else { p.x = to[0]; p.y = to[1]; killPlayer('crush'); }
      }
    }
  }
  const liftOverCell = (tx, ty) => G.lifts && G.lifts.some(L => liftOn(L) && overlap(tx * T, ty * T, T, T, L.x, L.y, L.w, L.h)); // リフトの いる マス(リンカちゃんは、リフトが とおりすぎるまで かたまらない)
  function boxHitsSolid(x, y, w, h) {
    if (G.lifts) for (const L of G.lifts) if (liftOn(L) && x < L.x + L.w && x + w > L.x && y < L.y + L.h && y + h > L.y) return true;
    const x0 = Math.floor(x / T), x1 = Math.floor((x + w - .001) / T), y0 = Math.floor(y / T), y1 = Math.floor((y + h - .001) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidCell(tx, ty)) return true;
    return false;
  }
  const frozenRects = () => [];
  const overlap = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

  // ===== プレイヤー =====
  // あそびごこちの演出用。ほこり(よこにひろがる)・きらめきのわ・ふきあがる紙ふぶき
  function spawnDust(x, y, n, spd) {
    for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, s = spd * (.4 + vr() * .6); G.parts.push({ x: x + d * 2, y, vx: d * s, vy: -6 - vr() * 14, g: 40, s: 2 + (vr() < .35 ? 1 : 0), life: .28 + vr() * .2, col: vr() < .5 ? '#fff' : '#E4ECF8' }); }
  }
  function spawnRing(x, y, n, spd, col) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; G.parts.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, g: 0, s: 2, life: .35, col }); }
    for (let i = 0; i < 4; i++) G.parts.push({ x: x + (vr() - .5) * 10, y: y + (vr() - .5) * 6, vx: (vr() - .5) * 10, vy: -22 - vr() * 16, g: -10, s: 1, life: .6 + vr() * .3, col: '#fff' });
  }
  const CONFETTI = ['#F5C842', '#E8563F', '#4C9BE8', '#70AD47', '#F29B3A', '#fff'];
  function spawnConfetti(x, y, n) {
    for (let i = 0; i < n; i++) { const a = -1.57 + (vr() - .5) * 2.2, s = 70 + vr() * 110; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 220, s: 2 + (i % 3 === 0 ? 1 : 0), life: 1 + vr() * .7, col: CONFETTI[i % CONFETTI.length] }); }
  }
  function spawnParts(x, y, n, col, sp) {
    for (let i = 0; i < n; i++) { const a = vr() * 6.28, s = (sp || 60) * (.3 + vr()); G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: .35 + vr() * .3, col: col || '#fff' }); }
  }
  function hurtPlayer(src, spike) {
    const p = G.p; if (p.inv > 0 || p.dead || G.cleared) return;
    p.hp--; G.hits++; p.inv = 1.3; G.shake = 6; G.hitstop = .08; SFX.hurt(); spawnParts(p.x + 5, p.y + 7, 10, '#E8563F');
    p.vx = -p.face * 110; p.vy = -190; p.stun = .15;
    if (p.hp <= 0 || spike) killPlayer(spike ? 'spike' : 'hp');
  }
  // ミスの演出: ひとコマ止まって白く光る → しゅじんこうが くるくる まわりながら とびあがって おちていく → 「ミス…」と りゆうを 出す → BGMを 止めて、やりなおすときに BGMも 最初から
  const DEAD_T = 1.8;
  function killPlayer(why) {
    const p = G.p; if (p.dead) return;
    p.dead = DEAD_T; p.deadT = 0; p.why = why || 'hp'; p.rot = 0; p.inv = 0; p.stun = 9; G.deaths++; SFX.die();
    G.shake = 8; G.hitstop = .12; G.flash = .25;
    spawnParts(p.x + 5, p.y + 7, 18, '#F5C842', 90); spawnRing(p.x + 5, p.y + 7, 14, 90, '#E8563F');
    p.vx = (p.face ? -p.face : -1) * 30; p.vy = -230; // ここからは p.x / p.y を、そのまま「とんでいくしゅじんこう」の いちとして うごかす
  }
  const MISS_TEXT = { hp: 'ライフが なくなった…', spike: 'とげに ささった…', fall: 'あなに おちちゃった…', crush: 'はさまれちゃった…' };
  function respawnPlayer() {
    const hp = 3; G.p = newPlayer(G.respawn.x, G.respawn.y); G.p.hp = hp; G.p.inv = 1; G.cam.x = G.cam.x; G.flash = .3;
    GameInput.reset(); BGM.restart(); UI.wipe(null); snapCam(); G.hitstop = .25; // BGMを 頭から ならしなおす
  }
  function updatePlayer(dt) {
    const p = G.p;
    if (!p.dead && !G.cleared) { // かべや ゆかに めりこんだまま うごけなくならない よう、すこし ようすを みて、うえへ にがす(だめなら ミス)
      if (boxHitsSolid(p.x, p.y, p.w, p.h)) { p.emb = (p.emb || 0) + dt; if (p.emb > .2) { let moved = false; for (let up = 1; up <= 40; up++) if (!boxHitsSolid(p.x, p.y - up, p.w, p.h)) { p.y -= up; p.vy = 0; moved = true; break; } p.emb = 0; if (!moved) killPlayer('crush'); } } else p.emb = 0;
    }
    if (p.dead) {
      p.dead -= dt; p.deadT += dt;
      if (p.why !== 'fall') { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += (p.vx < 0 ? -1 : 1) * 10 * dt; }
      if (p.dead <= 0) respawnPlayer();
      return;
    }
    if (p.inv > 0) p.inv -= dt;
    if (p.stun > 0) p.stun = Math.max(0, p.stun - dt);
    p.atkCd -= dt;
    if (ENER) { input.atkP = false; input.dashP = false; }
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir && p.stun <= 0) p.face = dir;
    // 接地判定
    p.wasGround = p.ground;
    p.ground = boxHitsSolid(p.x, p.y + 1, p.w, p.h) && p.vy >= 0;
    if (p.ground) { p.coyote = TU.COYOTE; p.dashAvail = true; p.hover = TU.HOVER_T; } else p.coyote -= dt;
    if (input.jumpP) p.jbuf = TU.JBUF; else p.jbuf -= dt;
    // 足もとのいろ(あお=こおり)
    let onIce = false;
    for (const L of G.lifts) if (L.col === 2 && onLift(L)) onIce = true;
    if (p.ground) { const fy = Math.floor((p.y + p.h + 1) / T); for (let tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 1) / T); tx++) if (colorAt(tx, fy) === 2) onIce = true; }
    // ダッシュ
    if (input.dashP && p.dashAvail && p.dashT <= 0 && p.stun <= 0) { p.dashT = TU.DASH_T; p.dashAvail = false; p.vx = p.face * TU.DASH_V; p.vy = 0; SFX.dash(); spawnParts(p.x + 5, p.y + 12, 5, '#fff', 30); }
    if (p.dashT > 0) {
      p.dashT -= dt; p.vx = p.face * TU.DASH_V; p.vy = 0;
      const px = Math.floor((p.x + (p.face > 0 ? p.w + 2 : -2)) / T), py = Math.floor((p.y + 7) / T); if (isFragile(px, py)) breakCrack(px, py); // もろいブロックはダッシュでこわれる
    } else if (p.stun <= 0) {
      const target = dir * TU.RUN; const a = dir ? (p.ground ? (onIce ? TU.ICE_ACC : TU.ACC) : TU.AIR) : (p.ground ? (onIce ? TU.ICE_FRIC : TU.FRIC) : TU.AIRF);
      const dv = target - p.vx; p.vx += clamp(dv, -a * dt, a * dt);
    }
    // ジャンプ
    if (p.jbuf > 0 && p.coyote > 0 && p.stun <= 0) { p.vy = -TU.JUMP; p.jbuf = 0; p.coyote = 0; p.ground = false; p.squash = -.25; SFX.jump(); spawnParts(p.x + 5, p.y + 14, 4, '#fff', 25); }
    // おもさ(うえ昇なかにボタンを離すと低くなる)
    if (p.dashT <= 0) {
      let g = TU.GRAV; if (p.vy > 0) { g *= TU.FALLM; p.free = false; } else if (!input.jumpHeld && p.vy < -80 && !p.free) g *= TU.CUT;
      p.vy = Math.min(TU.MAXFALL, p.vy + g * dt);
    }
    // ふわり(エナー): くうちゅうでジャンプを押し続けると、すこしのあいだ、おちる速さがおさえられる
    p.hovering = false;
    if (ENER && !window.__noHover && !p.ground && p.vy > 0 && input.jumpHeld && p.hover > 0 && p.stun <= 0) { p.hover -= dt; p.hovering = true; if (p.vy > TU.HOVER_VY) p.vy = TU.HOVER_VY; }
    // 攻撃
    if (input.atkP && p.atkCd <= 0 && p.stun <= 0) { p.atkT = .22; p.atkCd = .3; p.atkHit = new Set(); p.pogo = input.down && !p.ground; SFX.swing(); }
    if (p.atkT > 0) { p.atkT -= dt; if (p.atkT < .17 && p.atkT > .05) doAttack(); }
    // いどうと衝突(x→y)
    p.impact = p.vy; // ちゃくちの つよさ(ほこりの量)に つかう
    moveX(p, p.vx * dt); moveY(p, p.vy * dt);
    // ちゃくち
    p.ground = boxHitsSolid(p.x, p.y + 1, p.w, p.h) && p.vy >= 0;
    if (ENER) { // もろいブロックは、のってから0.45びょうで、くずれる
      const stand = new Set();
      if (p.ground) { const fy = Math.floor((p.y + p.h + 1) / T); for (let tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 1) / T); tx++) if (isFragile(tx, fy) && G.lock[fy][tx] !== LOCK_ID.PLAYER) { const k = tx + ',' + fy; stand.add(k); G.crumb[k] = (G.crumb[k] || 0) + dt; if (G.crumb[k] > .45) { breakCrack(tx, fy); delete G.crumb[k]; } } }
      for (const k of Object.keys(G.crumb)) if (!stand.has(k)) { G.crumb[k] -= dt; if (G.crumb[k] <= 0) delete G.crumb[k]; }
    }
    if (p.ground && !p.wasGround) { p.squash = .3; const hard = Math.min(1, Math.max(0, (p.impact || 0) - 120) / 280); fxEmit('ener.land', p.x + 5, p.y + 15, '#E4ECF8', () => { SFX.land(); spawnDust(p.x + 5, p.y + 14, 4 + Math.round(hard * 6), 28 + hard * 30); if (hard > .6) G.shake = Math.max(G.shake, 1.5); }, { power: hard }); }
    // みどりのブロック=ばね
    if (p.ground && p.vy >= 0 && G.lifts.some(L => L.col === 3 && onLift(L))) { p.vy = -TU.BOUNCE; p.hover = TU.HOVER_T; p.free = true; p.ground = false; p.coyote = 0; p.squash = -.4; SFX.bounce(); spawnParts(p.x + 5, p.y + 14, 8, '#8FD18A', 40); }
    if (p.ground && p.vy >= 0) {
      const ty = Math.floor((p.y + p.h + 1) / T), tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 1) / T);
      for (let tx = tx0; tx <= tx1; tx++) if (colorAt(tx, ty) === 3) { p.vy = -TU.BOUNCE; p.hover = TU.HOVER_T; p.free = true; p.ground = false; p.coyote = 0; p.squash = -.4; SFX.bounce(); spawnParts(p.x + 5, p.y + 14, 8, '#8FD18A', 40); break; }
    }
    // あかいブロック=あつい(さわるとダメージ)
    for (const L of G.lifts) if (L.col === 1 && liftOn(L) && overlap(p.x - 1, p.y - 1, p.w + 2, p.h + 2, L.x, L.y, L.w, L.h)) hurtPlayer(null, false);
    for (let ty = Math.floor((p.y - 1) / T); ty <= Math.floor((p.y + p.h + 1) / T); ty++) for (let tx = Math.floor((p.x - 1) / T); tx <= Math.floor((p.x + p.w + 1) / T); tx++)
      if (colorAt(tx, ty) === 1 && overlap(p.x - 1, p.y - 1, p.w + 2, p.h + 2, tx * T, ty * T, T, T)) hurtPlayer(null, false);
    for (const f of G.fakes || []) if (!f.hidden && !f.empty && !f.rlOn && f.c === 1 && f.rx !== undefined && !f.mag && overlap(p.x - 1, p.y - 1, p.w + 2, p.h + 2, f.gx * T, f.gy * T, T, T)) hurtPlayer(null, false); // マグマを まねした リンカちゃん
    // 落した
    if (p.y > G.level.h * T + 40) { killPlayer('fall'); G.hitstop = 0; G.flash = 0; G.shake = 0; }
    p.anim += dt * (Math.abs(p.vx) > 20 ? 1 : 0.4); if (p.squash) p.squash *= .85; if (Math.abs(p.squash) < .01) p.squash = 0;
    // 手ごたえ: はしるときの小さなほこり、ふわりのときのきらめき
    p.fxT = (p.fxT || 0) - dt;
    if (p.fxT <= 0 && !p.dead) {
      if (p.ground && Math.abs(p.vx) > 70) { p.fxT = .14; G.parts.push({ x: p.x + 5 - p.face * 4, y: p.y + 14, vx: -p.face * (8 + vr() * 10), vy: -4 - vr() * 6, g: 20, s: 1 + (vr() < .3 ? 1 : 0), life: .22 + vr() * .12, col: vr() < .5 ? '#fff' : '#E4ECF8' }); }
      else if (p.hovering) { p.fxT = .06; G.parts.push({ x: p.x + 5 + (vr() - .5) * 6, y: p.y + 14, vx: (vr() - .5) * 8, vy: 10 + vr() * 14, g: 0, s: 1, life: .3 + vr() * .2, col: vr() < .5 ? '#FFF6C8' : '#fff' }); }
    }
  }
  function moveX(e, dx) {
    if (!dx) return;
    const step = Math.sign(dx); let n = Math.abs(dx);
    while (n > 0) {
      const s = Math.min(1, n) * step;
      if (boxHitsSolid(e.x + s, e.y, e.w, e.h)) { e.vx = 0; return true; }
      e.x += s; n -= 1;
    }
    return false;
  }
  function moveY(e, dy) {
    if (!dy) return;
    const step = Math.sign(dy); let n = Math.abs(dy);
    while (n > 0) {
      const s = Math.min(1, n) * step;
      if (boxHitsSolid(e.x, e.y + s, e.w, e.h)) { e.vy = 0; return true; }
      e.y += s; n -= 1;
    }
    return false;
  }
  function attackBox() {
    const p = G.p;
    if (p.pogo) return { x: p.x - 1, y: p.y + p.h - 2, w: p.w + 2, h: 12 };
    return p.face > 0 ? { x: p.x + p.w - 1, y: p.y - 1, w: 20, h: p.h + 2 } : { x: p.x - 19, y: p.y - 1, w: 20, h: p.h + 2 };
  }
  function doAttack() {
    const p = G.p, b = attackBox();
    // ひびわれ・きいろ(もろい)ブロックはこわれる
    const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - 1) / T), y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 1) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isFragile(tx, ty) && G.lock[ty][tx] !== LOCK_ID.PLAYER) breakCrack(tx, ty);
    for (const e of G.enemies) {
      if (e.dead || e.hidden || p.atkHit.has(e)) continue;
      if (!overlap(b.x, b.y, b.w, b.h, e.x, e.y, e.w, e.h)) continue;
      p.atkHit.add(e);
      damageEnemy(e, 1);
      if (p.pogo) { p.vy = -250; p.free = true; p.dashAvail = true; p.pogo = false; }
    }
  }
  function breakLinka(e) { // リンカちゃんが こわれる: 一瞬 おどろいた 顔→ から(てんせん)→ さんしょうさきが ある かぎり すぐ さいせい
    e.crkOn = false; if (G.lock[e.gy][e.gx] === LOCK_ID.LINKA) G.lock[e.gy][e.gx] = 0; e.surp = .45; e.cool = 1.7; e.empty = true; fxEmit('block.break', e.gx * T + 8, e.gy * T + 8, '#B07A4F', () => { SFX.hit(); spawnParts(e.gx * T + 8, e.gy * T + 8, 8, '#B07A4F', 70); G.shake = Math.max(G.shake, 2); });
  }
  function breakCrack(tx, ty) { G.front[ty][tx] = 0; G.col[ty][tx] = 0; fxEmit('block.break', tx * T + 8, ty * T + 8, '#B07A4F', () => { SFX.hit(); spawnParts(tx * T + 8, ty * T + 8, 8, '#B07A4F', 70); G.shake = 3; }); }
  function damageEnemy(e, n) {
    e.hp -= n; e.flash = .15; G.hitstop = .05; G.shake = 3; SFX.hit(); spawnParts(e.x + e.w / 2, e.y + e.h / 2, 7, '#fff', 60);
    if (e.hp <= 0) { e.dead = true; if (e.type === 'bucket') restorePaint(e); spawnParts(e.x + e.w / 2, e.y + e.h / 2, 14, '#F5C842', 90); if (G.regen) G.pick.push({ type: 'spark', x: e.x + 2, y: e.y + 2, w: 8, h: 8, got: false, drop: true }); }
  }

  // ===== てき =====
  const hiddenAt = (cx, cy) => G.hideRow.has(cy) || G.hideCol.has(cx);
  // フィラーマンの「つぎに ふえる セル」: じぶんの足もと(ゆか)の たかさで、むきの さきの、さいしょの あきマス
  function fillTarget(e) {
    const tx0 = Math.floor((e.x + e.w / 2) / T), ty = Math.floor((e.y + e.h / 2) / T) + 1, d = e.d || 1;
    for (let k = 1; k <= (e.reach || 12); k++) {
      const x = tx0 + d * k; if (!inb(x, ty)) return null; const f = G.front[ty][x];
      if (f === 0) return [x, ty];
      if (!isBlockT(f)) return null;
    }
    return null;
  }
  // フィラーマン: ねらう ばんい(reach)の なかに、いま ある ブロックの かず。cap に たっしていると、つくらない(よせて ばんいの そとへ だすと、また つくる)
  function fillWindowCount(e) {
    const tx0 = Math.floor((e.x + e.w / 2) / T), ty = Math.floor((e.y + e.h / 2) / T) + 1, d = e.d || 1; let n = 0;
    for (let k = 1; k <= (e.reach || 12); k++) { const x = tx0 + d * k; if (!inb(x, ty)) break; if (isBlockT(G.front[ty][x])) n++; }
    return n;
  }
  const AF_COL = ['#C9A15E', '#E8563F', '#6FD6E8', '#58B368', '#F5C842', '#DCEBF3'];
  // しょしき屋: はんいの ブロックの いろを かえる(ガラス・鋼・カギは そのまま)
  function formatRange(r, col) {
    let n = 0;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
      if (!inb(x, y) || G.front[y][x] !== TL.STONE || G.lock[y][x] || G.col[y][x] === GLASS || G.col[y][x] === col) continue;
      G.col[y][x] = col; n++; spawnParts(x * T + 8, y * T + 8, 3, ['#C9A15E', '#E8563F', '#6FD6E8', '#58B368', '#F5C842'][col] || '#fff', 40);
    }
    return n;
  }
  // いろづけ師: 足もとの ガラスに いろを ぬる(まもった ガラスは ぬれない)。ぬった マスは おぼえておく
  const paintableAt = (x, y) => inb(x, y) && isBlockT(G.front[y][x]) && !G.lock[y][x] && G.col[y][x] === GLASS;
  function paintCell(e, x, y) { G.front[y][x] = TL.GLASSED; G.col[y][x] = e.c; e.painted.push([x, y]); spawnParts(x * T + 8, y * T + 8, 4, AF_COL[e.c] || '#fff', 40); SFX.place(); }
  // いろづけ師を たおしたら、ぬった ガラスは もとの ガラスに もどる(うごかして その場に ないものは、そのまま)
  function restorePaint(e) {
    let n = 0;
    for (const [x, y] of e.painted || []) {
      if (!inb(x, y) || G.front[y][x] !== TL.GLASSED || G.col[y][x] !== e.c) continue;
      G.front[y][x] = TL.STONE; G.col[y][x] = GLASS; n++; spawnParts(x * T + 8, y * T + 8, 4, '#DCEBF3', 50);
    }
    e.painted = []; if (n) SFX.place();
  }
  // とりかえ職人: はんいの ブロックを、かたほうへ よせて ならべなおす(鋼・磁石・カギ・ひび割れは しきり。ひとや てきの いる ところは そのまま)
  function slideRange(r, axis, dir) {
    const isB = (x, y) => G.front[y][x] === TL.STONE || G.front[y][x] === TL.GLASSED;
    const wall = (x, y) => { const t = G.front[y][x]; return isWallT(t) || t === TL.MAGNET || t === TL.CRACK || !!G.lock[y][x]; };
    const lines = axis === 'x' ? (r.y1 - r.y0 + 1) : (r.x1 - r.x0 + 1), len = axis === 'x' ? (r.x1 - r.x0 + 1) : (r.y1 - r.y0 + 1);
    let moved = 0;
    for (let li = 0; li < lines; li++) {
      const at = (k) => axis === 'x' ? [r.x0 + k, r.y0 + li] : [r.x0 + li, r.y0 + k];
      let k = 0;
      while (k < len) {
        const c0 = at(k); if (!inb(c0[0], c0[1]) || wall(c0[0], c0[1])) { k++; continue; }
        let k1 = k; const seg = [];
        while (k1 < len) { const c = at(k1); if (!inb(c[0], c[1]) || wall(c[0], c[1])) break; seg.push(c); k1++; }
        k = k1;
        const blocks = seg.filter(c => isB(c[0], c[1])).map(c => ({ f: G.front[c[1]][c[0]], c: G.col[c[1]][c[0]] }));
        if (!blocks.length || blocks.length === seg.length) continue;
        if (seg.some(c => cellBlocked(c[0], c[1]) || inCmbRail(c[0], c[1]))) continue;
        const start = dir > 0 ? seg.length - blocks.length : 0, next = seg.map((c, i) => (i >= start && i < start + blocks.length) ? blocks[i - start] : null);
        if (seg.every((c, i) => (next[i] ? (isB(c[0], c[1]) && G.front[c[1]][c[0]] === next[i].f && G.col[c[1]][c[0]] === next[i].c) : !isB(c[0], c[1])))) continue;
        seg.forEach((c, i) => { if (next[i]) { G.front[c[1]][c[0]] = next[i].f; G.col[c[1]][c[0]] = next[i].c; } else { G.front[c[1]][c[0]] = TL.EMPTY; G.col[c[1]][c[0]] = 0; } });
        moved += blocks.length; spawnParts(seg[0][0] * T + 8, seg[0][1] * T + 8, 3, '#ADB9CA', 40);
      }
    }
    return moved;
  }
  // ルーパールーパー: ループの ふちを、マスに そって うごく ばしょ(きょりは px)
  function loopPos(lp, d) {
    const w = (lp.x1 - lp.x0) * T, h = (lp.y1 - lp.y0) * T, per = 2 * (w + h); d = ((d % per) + per) % per;
    let x, y, dir;
    if (d < w) { x = d; y = 0; dir = 1; } else if (d < w + h) { x = w; y = d - w; dir = 1; } else if (d < 2 * w + h) { x = w - (d - w - h); y = h; dir = -1; } else { x = 0; y = h - (d - 2 * w - h); dir = -1; }
    return { x: lp.x0 * T + x, y: lp.y0 * T + y, dir };
  }
  // ===== てき図鑑 =====
  const DEX = [
    ['walker', 'セルくん', 'いろと わくの ついた セルが あるいてくる。いろは ワールドで ちがう。ふちや かべに ぶつかると ひきかえす。上から ふむと たおせる'],
    ['flyer', 'くもがた', 'くもの かたちの ふきだし。ゆかに かんけいなく ふわふわ ただよう。たてや よこに ゆっくり おうふくする。上から ふむと たおせる'],
    ['turret', 'DEL砲台', 'デリートキーの かたち。キーが しずむと たまを うつ。たまは 茶ブロックを ひびわれに、ひびわれブロックを きえさせる。ふめないし、たおせない。キーが しずんだ ときに、たまの みちから はずれよう'],
    ['div0', 'ゼロジョさん', 'ゼロで わられて こまっている ひと。ふめないし、たおせない。ゆっくりだけど、エナーを どこまでも おいかけてくる。はなれて よけよう'],
    ['autofill', 'フィラーマン', 'ゆかを どんどん コピーして ふやす。つくる ブロックの いろは、しゅるいで ちがう（赤や 氷も）。ねらう マスが 光る。ふむと たおせる'],
    ['condfmt', 'しょしき屋', 'ふわふわ ういて、はんいの ブロックの いろを、ときどき かってに かえる。かえる まえに、はんいが ちかちか する。はんいが ふたつ ある ときは、かわる いろが ずれる。ふむと たおせる'],
    ['bucket', 'いろづけ師', 'ゆかを あるいて、ガラスの上で 立ちどまっては、足もとを 1マスずつ ぬっていく。ぬる とき、足もとが ちかちか する。まもった ガラスには ぬれない。ふむと たおせて、ぬった ガラスは ぜんぶ もとに もどる'],
    ['shuffler', 'とりかえ職人', 'はんいの ブロックを、ときどき かたほうへ よせて ならべなおす。よせる まえに、はんいが 光る。たてに よせる なかまも いる。2かい ふむと たおせる'],
    ['circ', 'ルーパールーパー', 'マスに そって、かどで 直角に まがりながら、おなじ ところを ぐるぐる まわる。ふめないし、たおせない。みちすじが うすく 見えるので、タイミングを みて とおりぬけよう'],
    ['fake', 'リンカちゃん', 'ほかの ブロックを さんしょうして、その ブロックと おなじ しゅるいに かわる。エナーが ちかづくと、目が ぱちくり して、さんしょうさきを ひからせて おしえてくれる。さんしょうさきに ブロックが ないときは、てんせんの わくと 目だけに なって、とおりぬけられる。ブロックが できると、かたまる。磁石を さんしょうすると、磁石と おなじ うごき（はがねに ひきよせられる）を する。ひびわれブロックを さんしょうすると ふむと こわれる。DEL砲台の たまが あたっても こわれる。こわれる ときは びっくりした 顔を して、さんしょうさきが ある かぎり、すぐ さいせいする。かべのように 立ちふさがるけれど、ダメージは ない。ふむことも、へんしゅうも コピーも きかない。'],
  ];
  function seeEnemy(type) {
    save.seenEnemies = save.seenEnemies || {}; if (save.seenEnemies[type]) return;
    save.seenEnemies[type] = true; persist();
    const d = DEX.find(x => x[0] === type); if (d && UI.toast) UI.toast('てき図鑑に のったよ：' + d[1], 2600);
  }
  // リンカちゃん: あるかない。とおくでは ただの ブロック→ちかいと とじた目→かなり ちかいと 目が あいて こちらを 目で おう
  function updateFake(e, dt, p) {
    const dx = (p.x + 5) - (e.x + 7), dy = (p.y + 7) - (e.y + 7), d = Math.hypot(dx, dy);
    if (!p.dead && d < 72) e.bt = e.bt == null ? 0 : e.bt + dt; else e.bt = null; // エナーが ちかづいた ときだけ、まばたきする(ちかづいた しゅんかんから)
    e.look = 2; e.ex = dx; e.ey = dy; if (e.rx !== undefined && e.ry !== undefined) { e.ex = (e.rx * T + 8) - (e.x + 7); e.ey = (e.ry * T + 8) - (e.y + 7); } /* ひとみは、まねしている ブロックの ほうを むく */ // いつも 目が あいている(ぱちくりは えがくときに)
    if (e.rx !== undefined && inb(e.rx, e.ry) && (e.rx !== e.gx || e.ry !== e.gy)) { const rt = G.front[e.ry][e.rx]; if (isBlockT(rt) && blockVisible(e.rx, e.ry)) { e.c = rt === TL.CRACK ? 4 : G.col[e.ry][e.rx]; e.mag = rt === TL.MAGNET; e.rtT = 0; } else if (rt === TL.STEEL) { e.rtT = rt; e.mag = false; } }
    if (e.surp > 0) e.surp -= dt;
    if (e.cool > 0) { e.cool -= dt; e.empty = true; if (e.cool <= 0) { e.cool = 0; spawnParts(e.gx * T + 8, e.gy * T + 8, 7, '#FFFFFF', 45); SFX.place(); } } // こわれて いる あいだ(さいせいまち)
    else if (e.crkOn && G.front[e.gy][e.gx] === 0) breakLinka(e); // ひびわれの かたちで ふまれる/ダッシュ/たまで こわれた
    if (e.rx !== undefined && !(e.cool > 0)) { // さんしょうさきに ブロックが なければ、リンカちゃんも 「から」(てんせんの わくと 目だけ。とおりぬけられる)。ブロックが できたら かたまる
      const rT = inb(e.rx, e.ry) ? G.front[e.ry][e.rx] : 0, rC = inb(e.rx, e.ry) ? G.col[e.ry][e.rx] : 0, rSolid = rT === TL.STEEL; // はがねも まねできる
      const has = inb(e.rx, e.ry) && (rSolid || (isBlockT(rT) && blockVisible(e.rx, e.ry)));
      if (has && e.empty && !overlap(e.gx * T, e.gy * T, T, T, p.x, p.y, p.w, p.h) && !liftOverCell(e.gx, e.gy)) e.empty = false; else if (!has) e.empty = true; // ひとが なかに いる あいだは かたまらない
      // 磁石を まねして いる ときは、ほんとうの 磁石(G.frontの MAGNET)に なる。磁石と おなじ うごき(はがねに ひきよせられる)を する
      const refMag = has && G.front[e.ry][e.rx] === TL.MAGNET;
      if (e.magOn && G.front[e.gy][e.gx] !== TL.MAGNET) { e.magOn = false; if (G.lock[e.gy][e.gx] === LOCK_ID.LINKA) G.lock[e.gy][e.gx] = 0; }
      if (e.magOn && !refMag) { G.front[e.gy][e.gx] = 0; G.col[e.gy][e.gx] = 0; G.lock[e.gy][e.gx] = 0; e.magOn = false; }
      else if (!e.magOn && refMag && !e.empty && !e.rlOn && G.front[e.gy][e.gx] === 0 && !overlap(e.gx * T, e.gy * T, T, T, p.x, p.y, p.w, p.h) && !liftOverCell(e.gx, e.gy)) { G.front[e.gy][e.gx] = TL.MAGNET; G.col[e.gy][e.gx] = 0; G.lock[e.gy][e.gx] = LOCK_ID.LINKA; e.magOn = true; }
      // ひびわれブロックを まねして いる ときは、ほんとうの ひびわれブロックに なる(ふんだり ダッシュで こわれる)
      const refCrk = has && (G.front[e.ry][e.rx] === TL.CRACK || ((G.front[e.ry][e.rx] === TL.STONE || G.front[e.ry][e.rx] === TL.GLASSED) && G.col[e.ry][e.rx] === 4));
      if (e.crkOn && !refCrk) { if (G.front[e.gy][e.gx] === TL.STONE) { G.front[e.gy][e.gx] = 0; G.col[e.gy][e.gx] = 0; } G.lock[e.gy][e.gx] = 0; e.crkOn = false; }
      else if (!e.crkOn && refCrk && !e.empty && !e.magOn && !e.rlOn && G.front[e.gy][e.gx] === 0 && !overlap(e.gx * T, e.gy * T, T, T, p.x, p.y, p.w, p.h) && !liftOverCell(e.gx, e.gy)) { G.front[e.gy][e.gx] = TL.STONE; G.col[e.gy][e.gx] = 4; G.lock[e.gy][e.gx] = LOCK_ID.LINKA; e.crkOn = true; }
      // はがね・マグマ(赤)・氷(青)も、ほんとうの ブロックに なる(はがね→磁石を ひきよせる、マグマ→ふれると いたい、赤と氷→となりあうと とける)
      const rlWant = !has ? null : rSolid ? { t: rT, c: 0 } : ((rT === TL.STONE || rT === TL.GLASSED) && (rC === 1 || rC === 2)) ? { t: rT, c: rC } : null, rlKey = rlWant ? rlWant.t + ':' + rlWant.c : '';
      if (e.rlOn && (G.front[e.gy][e.gx] === 0 || G.lock[e.gy][e.gx] !== LOCK_ID.LINKA)) { e.rlOn = false; e.rlK = ''; }
      if (e.rlOn && rlKey !== e.rlK) { if (rlWant) { G.front[e.gy][e.gx] = rlWant.t; G.col[e.gy][e.gx] = rlWant.c; e.rlK = rlKey; } else { G.front[e.gy][e.gx] = 0; G.col[e.gy][e.gx] = 0; G.lock[e.gy][e.gx] = 0; e.rlOn = false; e.rlK = ''; } }
      else if (!e.rlOn && rlWant && !e.empty && !e.magOn && !e.crkOn && G.front[e.gy][e.gx] === 0 && !overlap(e.gx * T, e.gy * T, T, T, p.x, p.y, p.w, p.h) && !liftOverCell(e.gx, e.gy)) { G.front[e.gy][e.gx] = rlWant.t; G.col[e.gy][e.gx] = rlWant.c; G.lock[e.gy][e.gx] = LOCK_ID.LINKA; e.rlOn = true; e.rlK = rlKey; }
    } // さんしょうさきの ブロックと おなじ いろ(しゅるい)に かわる
    // (となりの あつい ブロックで にげる うごきは なくなった)
    const tx0 = e.gx * T + 1, ty0 = e.gy * T + 2;
    { const mvm = e.magOn ? G.mgs.find(m => m.cells.some(c => c[0] === e.gx && c[1] === e.gy)) : null; e.x = tx0 + (mvm ? mvm.dx * mvm.off * T : 0); e.y = ty0 + (mvm ? mvm.dy * mvm.off * T : 0); } // うごく 磁石に ついて いく
    if (e.mv > 0) { e.mv -= dt; const k = Math.max(0, e.mv / .5); if (vr() < dt * 40) { const sd = vr() < .5 ? -1 : 1; G.parts.push({ x: e.x + 7 + sd * 5, y: e.y + 3, vx: sd * (25 + vr() * 35), vy: -50 - vr() * 40, g: 260, s: 2, life: .45 + vr() * .25, col: vr() < .5 ? '#8FD0FF' : '#D6EEFF' }); } e.x = tx0 - e.fdx * T * k; e.y = ty0 - e.fdy * T * k; if (e.mv <= 0) { e.mv = 0; e.x = tx0; e.y = ty0; } }
  }
  function updateEnemies(dt) {
    const p = G.p;
    for (const e of G.enemies) {
      if (e.dead) continue;
      e.hidden = hiddenAt(Math.floor((e.x + e.w / 2) / T), Math.floor((e.y + e.h / 2) / T)); // かくしたぎょう・れつのてきは、そこにいない扱い
      e.t += dt; if (e.flash > 0) e.flash -= dt;
      if (e.hidden) continue;
      if (!save.seenEnemies || !save.seenEnemies[e.type]) { if (Math.abs(p.x - e.x) < 150 && Math.abs(p.y - e.y) < 100) seeEnemy(e.type); } // てき図鑑に のる
      if (e.stun > 0) { e.stun -= dt; continue; }
      if (e.type === 'fake') updateFake(e, dt, p); // リンカちゃん(くわしくは updateFake)
      if (e.type === 'autofill') {
        e.dir = e.d; e.cd -= dt;
        if (e.cd <= 0) { const tg = fillTarget(e); e.cd = e.rate; if (tg && e.made < e.max && fillWindowCount(e) < e.cap && !cellBlocked(tg[0], tg[1]) && !inCmbRail(tg[0], tg[1])) {
          const below = G.front[tg[1]][Math.floor((e.x + e.w / 2) / T)], sc = isBlockT(below) ? G.col[tg[1]][Math.floor((e.x + e.w / 2) / T)] : 0;
          G.front[tg[1]][tg[0]] = TL.STONE; G.col[tg[1]][tg[0]] = e.c !== undefined ? e.c : (sc === GLASS ? 0 : sc); G.lock[tg[1]][tg[0]] = 0; e.made++; SFX.place(); spawnParts(tg[0] * T + 8, tg[1] * T + 8, 6, e.c !== undefined ? AF_COL[e.c] : '#70AD47', 40); } }
      }
      if (e.type === 'walker' || e.type === 'div0' || e.type === 'fake' || e.type === 'bucket') {
        // おもさとあるぎょう(縁やかべで折り返す)
        if (e.type !== 'fake') { e.vy = (e.vy || 0) + 900 * dt; if (moveY(e, e.vy * dt)) e.vy = 0; } // リンカちゃんは その場に ある
        const spd = e.spdc ? e.spdc * T : e.type === 'div0' ? 18 : 28;
        if (e.lim) { const mc = (e.x + e.w / 2) / T; if (mc < e.lim[0] + .5) e.dir = 1; else if (mc > e.lim[1] + .5) e.dir = -1; } // 行ったり来たりの はんい(マス)
        if (e.type === 'div0') { const dxp = (p.x + 5) - (e.x + 6); if (Math.abs(dxp) > 3) e.dir = dxp > 0 ? 1 : -1; } // ゼロジョさんは エナーを おいかける
        const ahead = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
        const floorAhead = solidCell(Math.floor(ahead / T), Math.floor((e.y + e.h + 2) / T)) || G.lifts.some(L => liftOn(L) && ahead >= L.x && ahead < L.x + L.w && Math.abs(e.y + e.h - L.y) <= 4); // リフトの上も ゆか
        const wall = boxHitsSolid(e.x + e.dir * 2, e.y, e.w, e.h - 1);
        const bkx = Math.floor((e.x + e.w / 2) / T), bky = Math.floor((e.y + e.h + 1) / T);
        const bkOn = e.type === 'bucket' && paintableAt(bkx, bky) && Math.abs((e.x + e.w / 2) - (bkx * T + T / 2)) <= 2; // ガラスの まんなかに きたら 立ちどまる
        if (e.type === 'fake') { /* あるかない */ } else if (bkOn) { /* 塗るあいだは 立ちどまる */ } else if (!floorAhead || wall) { if (e.type !== 'moji' && e.type !== 'div0') e.dir = -e.dir; } else moveX(e, e.dir * spd * dt);
        if (e.type === 'bucket') { // 立ちどまって、足もとが ちかちか してから ぬる。ぬりおわったら また すすむ
          if (bkOn) { e.pt += dt; e.ptc = [bkx, bky]; if (e.pt >= e.ptime) { paintCell(e, bkx, bky); e.pt = 0; } } else e.pt = 0;
        }
      } else if (e.type === 'condfmt' || e.type === 'shuffler') {
        e.cd -= dt; e.tele = e.cd < Math.min(1, e.every / 2) ? 1 : 0; e.dir = (p.x + 5 > e.x + 6) ? 1 : -1;
        if (e.cd <= 0) {
          e.cd = e.every; let n = 0;
          if (e.type === 'condfmt') { e.step++; e.ranges.forEach((r, k) => { n += formatRange(r, e.seq[(e.step + k) % e.seq.length]); }); }
          else { e.ranges.forEach(r => { n += slideRange(r, e.axis, e.sdir); }); e.sdir = -e.sdir; }
          if (n) SFX.place();
        }
      } else if (e.type === 'circ') {
        const q = loopPos(e.loop, e.t * (e.spdc ? e.spdc * T : 38)); e.x = q.x + 2; e.y = q.y + 2; e.dir = q.dir;
      } else if (e.type === 'flyer') {
        const px = e.x;
        if (e.axis === 'y') { e.y = e.by + Math.sin(e.t * 1.1) * e.range; e.x = e.bx + Math.sin(e.t * 2.2) * 3; } else { e.x = e.bx + Math.sin(e.t * 1.1) * e.range; e.y = e.by + Math.sin(e.t * 2.2) * 4; } e.dir = e.x > px ? 1 : -1;
      } else if (e.type === 'turret') {
        e.vy = (e.vy || 0) + 900 * dt; if (moveY(e, e.vy * dt)) e.vy = 0; // あしもとが なくなると おちる
        if (e.y > G.level.h * T + 40) { e.dead = true; continue; }
        e.cd -= dt; e.dir = (p.x + 5 > e.x + 6) ? 1 : -1;
        if (e.cd < .5) e.tele = 1; else e.tele = 0; // キーが しずむ = うつ あいず
        if (e.cd <= 0 && Math.abs(p.x - e.x) < 150) { e.cd = 2.2; e.press = .18; SFX.hit(); G.bullets.push({ x: e.x + 6 + e.dir * 8, y: e.y + 4, w: 4, h: 4, vx: e.dir * 85, del: true }); }
        if (e.press > 0) e.press -= dt;
      }
      // 接触ダメージ・ダッシュ攻撃
      if (!p.dead && e.type !== 'fake' && overlap(p.x, p.y, p.w, p.h, e.x, e.y, e.w, e.h)) {
        if (p.dashT > 0 && (e.type === 'walker' || e.type === 'flyer')) { damageEnemy(e, 1); p.dashT = 0; p.vx = -p.face * 60; }
        else if (p.vy > 60 && p.y + p.h - 6 < e.y + 4 && e.type !== 'turret' && e.type !== 'div0' && e.type !== 'circ') { damageEnemy(e, 1); p.vy = -240; p.hover = TU.HOVER_T; p.free = true; p.dashAvail = true; } // ふみつけ
        else hurtPlayer(e);
      }
    }
    for (const b of G.bullets) {
      b.x += b.vx * dt;
      if (b.del) { // DELの たま: 茶ブロック→ひびわれ、ひびわれ→きえる
        const bx = Math.floor((b.x + (b.vx > 0 ? b.w : 0)) / T), by = Math.floor((b.y + 2) / T);
        if (inb(bx, by) && blockVisible(bx, by) && G.lock[by][bx] !== LOCK_ID.PLAYER) {
          if (isFragile(bx, by)) { breakCrack(bx, by); b.dead = true; }
          else if ((G.front[by][bx] === TL.STONE || G.front[by][bx] === TL.GLASSED) && G.col[by][bx] === 0) { G.col[by][bx] = 4; SFX.hit(); spawnParts(bx * T + 8, by * T + 8, 5, '#B07A4F', 50); b.dead = true; }
        }
        if (!b.dead) for (const f of G.fakes || []) if (!f.empty && !f.crkOn && !f.magOn && !f.rlOn && !f.hidden && f.rx !== undefined && !(f.cool > 0) && bx === f.gx && by === f.gy) { breakLinka(f); b.dead = true; } // リンカちゃんに あたると こわれる(さんしょうさきが あれば さいせい)
      }
      if (b.dead) continue;
      if (boxHitsSolid(b.x, b.y, b.w, b.h) || b.x < 0 || b.x > G.level.w * T) b.dead = true;
      if (!G.p.dead && overlap(b.x, b.y, b.w, b.h, p.x, p.y, p.w, p.h)) { b.dead = true; hurtPlayer(null); }
    }
    G.bullets = G.bullets.filter(b => !b.dead);
  }

  // ===== 取得物・ゴール =====
  function updatePickups() {
    const p = G.p; if (p.dead) return;
    for (const k of G.pick) {
      if (k.got || k.gone) continue;
      if (hiddenAt(Math.floor((k.x + 4) / T), Math.floor((k.y + 4) / T))) continue;
      if (overlap(p.x, p.y, p.w, p.h, k.x, k.y, k.w, k.h)) {
        k.got = true;
        if (k.type === 'gem') { G.gems++; SFX.gem(); spawnRing(k.x + 4, k.y + 4, 12, 75, EXCEL ? '#70AD47' : '#7FA2F0'); spawnParts(k.x + 4, k.y + 4, 6, '#fff', 50); G.hitstop = Math.max(G.hitstop, .04); }
        else if (k.type === 'key') { G.keysGot++; SFX.gem(); spawnRing(k.x + 4, k.y + 4, 12, 75, '#F5C842'); spawnParts(k.x + 4, k.y + 4, 8, '#FFE9A0', 55); G.hitstop = Math.max(G.hitstop, .04); const rest = G.keysTotal - G.keysGot; UI.toast(rest > 0 ? 'カギを とった！ あと ' + rest + ' こ' : 'カギが ぜんぶ そろった！ ゴールが ひらいたよ', rest > 0 ? 1600 : 2600); }
        else { G.energy = Math.min(G.maxE, G.energy + 15); SFX.spark(); spawnParts(k.x + 4, k.y + 4, 5, '#F5C842', 40); }
      }
    }
    for (const c of G.checks) {
      if (c.gone) continue;
      if (!c.on && Math.abs(p.x - c.x) < 10 && Math.abs(p.y - c.y) < 24) { c.on = true; G.respawn = { x: c.x + 3, y: c.y + 2 }; SFX.check(); UI.toast('チェックポイント'); }
    }
    const f = G.flag;
    if (!G.cleared && overlap(p.x, p.y, p.w, p.h, f.x, f.y, f.w, f.h)) { if (G.keysGot >= G.keysTotal) winLevel(); else if (!(G.keyMsgT > G.time)) { G.keyMsgT = G.time + 2; UI.toast('カギが あと ' + (G.keysTotal - G.keysGot) + ' こ ひつようだよ', 1800); } }
  }
  // ステージを つくる ページからの テストプレイ(?from=editor): クリアしても きろくを のこさず、すぐ つくる がめんに もどる
  const EDITOR_TEST = /[?&]from=editor/.test(location.search);
  const backToEditor = () => { location.href = 'editor.html?draft=1'; };
  // ランク: Σぜんぶ・ノーミス・ムダなし(つかったコスト ≦ もくひょうコスト)の たっせい数。ムダなしが ないステージ(どうぐなし等)は 2つで はかる
  const parApplies = (lv) => lv.par > 0 && lv.tools.length > 0 && !lv.regen;
  const rankOf = (goals, lv) => { const poss = parApplies(lv) ? 3 : 2, got = (goals[1] ? 1 : 0) + (goals[2] ? 1 : 0) + (parApplies(lv) && goals[3] ? 1 : 0); return ['S', 'A', 'B', 'C'][poss - got]; };
  const RANK_ORD = { S: 0, A: 1, B: 2, C: 3 };
  function winLevel() {
    G.cleared = true; G.clearT = 0; G.confT = 0; if (FXON) FX.emit('stage.clear', { x: G.flag.x + G.flag.w / 2, y: G.flag.y + 6, color: '#F5C842' }); spawnConfetti(G.flag.x + G.flag.w / 2, G.flag.y + 4, 36);
    spawnRing(G.flag.x + G.flag.w / 2, G.flag.y + 6, 16, 80, '#F5C842'); G.hitstop = Math.max(G.hitstop, .08); G.flash = Math.max(G.flash, .18); // ゴールの ぱっと はなやぐ 演出
    setTimeout(() => { if (G.cleared && G.flag) { spawnConfetti(G.flag.x + G.flag.w / 2 - 20, G.flag.y + 8, 18); spawnConfetti(G.flag.x + G.flag.w / 2 + 20, G.flag.y + 8, 18); } }, 350);
    if (EDITOR_TEST) { try { const r = JSON.parse(localStorage.getItem('geko-editor-draft') || 'null'); if (r && r.data && r.data.id === G.level.id) localStorage.setItem('geko-editor-cleared', r.sig); } catch (e) { /* ignore */ } SFX.win(); UI.toast('クリア！ ステージ作成に戻ります', 1500); setTimeout(() => { if (G.cleared) backToEditor(); }, 1300); return; }
    // もくひょう(バッジ)。それぞれ別に記録する: ①クリア ②Σ(ほうせき)を全部 ③ノーミス(ダメージをうけない) ④ムダなし(コストが もくひょう いか)
    const lv = G.level; const hadAll = lv.gems.length > 0 && gemsOf(lv, save.levels[lv.id]) >= lv.gems.length; // はじめて ぜんぶ あつめたか
    const goals = [true, G.gems >= lv.gems.length, G.deaths === 0 && G.hits === 0, parApplies(lv) && G.spent <= lv.par];
    const rank = rankOf(goals, lv); G.lastRank = rank; G.lastGoals = goals; G.newNote = !practice && lv.gems.length > 0 && goals[1] && !hadAll && !!FRAG_NOTES[lv.id];
    if (rank === 'S') SFX.perfect(); else SFX.win();
    if (practice) { setTimeout(() => { if (G.cleared) UI.showResult(goals); }, 800); return; } // れんしゅうモードは、きろくを のこさない
    const prev = save.levels[lv.id] || { goals: [false, false, false, false] };
    const merged = goals.map((v, i) => v || !!(prev.goals && prev.goals[i]));
    const bestRank = prev.rank && RANK_ORD[prev.rank] < RANK_ORD[rank] ? prev.rank : rank;
    save.levels[lv.id] = { goals: merged, rank: bestRank, gemsBest: Math.max(prev.gemsBest || (prev.goals && prev.goals[1] ? lv.gems.length : 0), G.gems), time: Math.min(prev.time || 1e9, Math.round(G.time * 10) / 10) };
    if (save.fails) save.fails[lv.id] = 0; // たすけぶねは、クリアで おわり
    persist();
    setTimeout(() => { if (G.cleared) UI.showResult(goals); }, 800);
  }
  // 3つのもくひょうのバッジ: ✓クリア / Σが3つそろう / ノーミス（ダメージをうけない）
  function badgesHTML(goals, gemsGot, total, big, par) {
    const n = (total === undefined ? 3 : total); let sg = '';
    for (let i = 0; i < Math.min(n, 5); i++) sg += '<i class="sg' + (i < gemsGot ? ' on' : '') + '"></i>';
    return '<span class="bds' + (big ? ' big' : '') + '"><span class="bd ck' + (goals[0] ? ' on' : '') + '">✓</span>' + (n ? '<span class="bd sgs' + (goals[1] ? ' all' : '') + '">' + sg + '</span>' : '') + '<span class="bd pf' + (goals[2] ? ' on' : '') + '">ノーミス</span>' + (par ? '<span class="bd pf' + (goals[3] ? ' on' : '') + '">ムダなし</span>' : '') + '</span>';
  }
  const gemsOf = (lv, s) => (s ? (s.gemsBest !== undefined ? s.gemsBest : (s.goals && s.goals[1] ? lv.gems.length : 0)) : 0);

  // ===== なおす(Excelのしくみ) =====
  const key = (x, y) => x + ',' + y;
  const isBlk = (x, y) => isBlockT(G.front[y][x]);
  const isFixedCell = (x, y) => { const t = G.front[y][x]; return isWallT(t) || !!G.lock[y][x]; }; // はがね・きじゅんブロック・まもったブロック
  const isMovable = (x, y) => isBlk(x, y) && !G.lock[y][x];
  function actorRects() {
    const r = [{ x: G.p.x, y: G.p.y, w: G.p.w, h: G.p.h }];
    for (const L of G.lifts || []) if (liftOn(L)) r.push({ x: L.x + .5, y: L.y + .5, w: L.w - 1, h: L.h - 1 }); // 0.5pxの ふれあいは むし(ブロックに とまった リフトが、すうみりの ずれで マスを ふさがないように)。リフトも、いる ところには ブロックを おけない(通り道ぜんぶは ふさがない)
    for (const e of G.enemies) if (!e.dead && !(e.type === 'fake' && (e.magOn || e.crkOn || e.rlOn))) r.push({ x: e.x, y: e.y, w: e.w, h: e.h }); // 磁石に なった リンカちゃんは、磁石の かたまりの なかま
    return r;
  }
  // てきが つくる/うごかす ブロックは、結合リフトの レール(通り道)には おけない(わりこまれて リフトが とまりつづけないように)。プレイヤーの へんしゅうは そのまま(わりこませて あそべる)
  const inCmbRail = (tx, ty) => G.lifts.some(L => L.cmb && !L.legacy && !L.cargo && tx >= L.rail.x0 && tx <= L.rail.x1 && ty >= L.rail.y0 && ty <= L.rail.y1);
  function cellBlocked(tx, ty) { // ひと・てき・リフトのみちとかさなるマスには、ブロックをおけない
    if (G.doors && G.doors.some(d => tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h)) return true;
    for (const r of actorRects()) if (overlap(tx * T, ty * T, T, T, r.x, r.y, r.w, r.h)) return true;
    return false;
  }
  function normRect(s) { return { x0: Math.min(s.x0, s.x1), y0: Math.min(s.y0, s.y1), x1: Math.max(s.x0, s.x1), y1: Math.max(s.y0, s.y1) }; }
  const fail = (msg, extra) => Object.assign({ ok: false, msg }, extra || {});
  function rectEach(r, fn) { for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (inb(x, y)) fn(x, y); }
  const costOf = (id) => TOOL_BY[id].cost;

  // ---- 計画: 実際に変えるまえに「できるか・費よう・どこが変わるか」を求める ----
  function planMove(src, dx, dy) {
    const cells = [], keys = new Set();
    rectEach(src, (x, y) => { if (isMovable(x, y)) { cells.push({ x, y, t: G.front[y][x], c: G.col[y][x] }); keys.add(key(x, y)); } });
    if (!cells.length) return fail('動かせるブロックがありません');
    const rect = { x0: dx, y0: dy, x1: dx + (src.x1 - src.x0), y1: dy + (src.y1 - src.y0) }, ghost = [];
    for (const c of cells) {
      const tx = c.x - src.x0 + dx, ty = c.y - src.y0 + dy;
      if (!inb(tx, ty)) return fail('範囲からはみ出します', { rects: [rect], ghost });
      ghost.push({ x: tx, y: ty, t: c.t, c: c.c });
      if (!(G.front[ty][tx] === 0 || keys.has(key(tx, ty)))) return fail('ほかのものにぶつかります', { rects: [rect], ghost });
      if (cellBlocked(tx, ty)) return fail('エナーやリフトの通り道が邪魔です', { rects: [rect], ghost });
    }
    if (cells.every(c => c.x - src.x0 + dx === c.x && c.y - src.y0 + dy === c.y)) return fail('移動先が同じです');
    return { ok: true, cost: costOf('move'), rects: [src, rect], ghost, run() {
      for (const c of cells) { G.front[c.y][c.x] = 0; G.col[c.y][c.x] = 0; }
      for (const c of cells) { const tx = c.x - src.x0 + dx, ty = c.y - src.y0 + dy; G.front[ty][tx] = c.t; G.col[ty][tx] = c.c; }
    } };
  }
  function planSwap(a, dx, dy) {
    const w = a.x1 - a.x0, h = a.y1 - a.y0, b = { x0: dx, y0: dy, x1: dx + w, y1: dy + h };
    if (!inb(b.x0, b.y0) || !inb(b.x1, b.y1)) return fail('範囲からはみ出します', { rects: [a, b] });
    if (!(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0)) return fail('ブロックが重なります', { rects: [a, b] });
    const pairs = []; let changed = false;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
      const ax = a.x0 + i, ay = a.y0 + j, bx = b.x0 + i, by = b.y0 + j;
      if ((G.front[ay][ax] !== 0 && isFixedCell(ax, ay)) || (G.front[by][bx] !== 0 && isFixedCell(bx, by))) return fail('動かせないセルが含まれています', { rects: [a, b] });
      if (G.front[ay][ax] !== G.front[by][bx] || G.col[ay][ax] !== G.col[by][bx]) changed = true;
      if (G.front[ay][ax] !== 0 && cellBlocked(bx, by)) return fail('エナーやリフトの通り道が邪魔です', { rects: [a, b] });
      if (G.front[by][bx] !== 0 && cellBlocked(ax, ay)) return fail('エナーやリフトの通り道が邪魔です', { rects: [a, b] });
      pairs.push([ax, ay, bx, by]);
    }
    if (!changed) return fail('入れ替えても変わりません', { rects: [a, b] });
    return { ok: true, cost: costOf('swap'), rects: [a, b], run() {
      for (const [ax, ay, bx, by] of pairs) {
        const ft = G.front[ay][ax], fc = G.col[ay][ax]; G.front[ay][ax] = G.front[by][bx]; G.col[ay][ax] = G.col[by][bx]; G.front[by][bx] = ft; G.col[by][bx] = fc;
      }
    } };
  }
  function planClear(r) {
    const cells = []; rectEach(r, (x, y) => { if (isMovable(x, y)) cells.push([x, y]); });
    if (!cells.length) return fail('消せるブロックがありません', { rects: [r] });
    return { ok: true, cost: costOf('clear'), rects: [r], hl: cells, run() { for (const [x, y] of cells) { G.front[y][x] = 0; G.col[y][x] = 0; } } };
  }
  // ---- 結合・解除(試験実装) ----
  // ルール(ステージごと/設定): purple=紫のリフトブロックだけ(はじめの PoC) / core=コア(紫)1つ＋おなじ ブロック(コアの いちが でばを きめる) / free=おなじ ブロックなら なんでも
  const isLiftBlock = (x, y) => G.front[y][x] === TL.STONE && G.col[y][x] === LIFTB;
  function planMerge(r, o) {
    const a = r.x1 - r.x0 + 1, b = r.y1 - r.y0 + 1, n = a * b, rule = liftRule();
    if (n < 2) return fail('2マス以上を選んでください', { rects: [r] });
    if (r.x0 < 0 || r.y0 < 0 || r.x1 >= G.level.w || r.y1 >= G.level.h) return fail('範囲からはみ出します', { rects: [r] });
    const ax = (o && o.liftAxis) || 'auto', vert = ax === 'v' ? true : ax === 'h' ? false : (a === b ? true : b > a), len = vert ? b : a; // むき: じどう=ながい ほう(正方形は たて) / たて / よこ
    const memo = (G.railMemo || {})[[r.x0, r.y0, a, b, vert ? 1 : 0].join(',')]; // いちど ほどいた レールは、おなじ はんいなら 長くても 結合しなおせる
    if (!memo && (len > 16 || n > 48)) return fail('おおきすぎます（ながさ16・48マスまで）', { rects: [r] });
    if (len < 2) return fail('うごく むきの ながさが 2マス いじょう ひつようです（むきを かえてみてください）', { rects: [r] });
    const k = (o && o.liftK) | 0 || 1; // あしばの ながさ(うごく むきの おおきさ)。ふつうは 1
    if (k < 1 || k > len - 1) return fail('あしばの ながさは 1〜' + (len - 1) + ' です（いま ' + k + '）', { rects: [r] });
    const cells = []; let core = null, base = null;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
      const t = G.front[y][x];
      if (t === 0) return fail('空きセルが あります。ブロックだけを 選んでください', { rects: [r] });
      if (t === TL.MAGNET) return fail('磁石は リフトに できません', { rects: [r] });
      if (t !== TL.STONE && t !== TL.GLASSED) return fail('動かせる ブロックだけを 選んでください', { rects: [r] });
      if (G.lock[y][x]) return fail('動かせない（まもった）ブロックが ふくまれています', { rects: [r] });
      if (G.lifts.some(L => L.cmb && !L.legacy && cmbCells(L.cmb).some(c => c[0] === x && c[1] === y))) return fail('ほかの リフトの レールと かさなります', { rects: [r] });
      const c = G.col[y][x]; cells.push({ x, y, t, c });
      if (rule === 'purple') { if (!isLiftBlock(x, y)) return fail('リフトブロック（紫）だけを 選んでください', { rects: [r] }); }
      else if (rule === 'core' && isLiftBlock(x, y)) { if (core) return fail('コア（紫）は 1つだけです', { rects: [r] }); core = { x, y }; }
      else { if (base && (base.t !== t || base.c !== c)) return fail(rule === 'core' ? 'コア以外は、おなじ ブロックだけに してください' : 'おなじ ブロックだけを 選んでください', { rects: [r] }); base = { t, c }; }
    }
    let col = LIFTB, mark = false, start = (o && o.liftStart) === 'hi' ? 'hi' : 'lo'; // コアが ないときの でばは「はじめの いち」で えらぶ
    if (rule === 'free') { col = base.c; mark = base.t === TL.GLASSED; }
    if (rule === 'core') {
      if (!core) return fail('コア（紫）が ありません。コアを ひとつ ふくめてください', { rects: [r] });
      if (!base) return fail('コアのほかに、ブロックが ひつようです', { rects: [r] });
      const lo = vert ? r.y1 : r.x0, hi = vert ? r.y0 : r.x1, cv = vert ? core.y : core.x; // コアは はし(出発の はし)に
      if (cv !== lo && cv !== hi) return fail('コアは、範囲の はし（たて=上か下・よこ=左か右）に おいてください', { rects: [r] });
      start = cv === lo ? 'lo' : 'hi'; col = base.c; mark = base.t === TL.GLASSED;
    }
    const desc = { x0: r.x0, y0: r.y0, a, b, n, vert, k, start, col, mark, cells, core };
    if (memo) { desc.period = memo.period; desc.ctl = memo.ctl; desc.push = memo.push; desc.judge = memo.judge; } // 周期・稼働条件(判定セル)・ふるまいは、ほどく まえの ものを ひきつぐ
    return { ok: true, cost: costOf('merge'), rects: [r], hl: cells.map(c => [c.x, c.y]), run() {
      for (const c of cells) { G.front[c.y][c.x] = 0; G.col[c.y][c.x] = 0; G.lock[c.y][c.x] = 0; }
      G.lifts.push(makeCmbLift(desc, 0));
    } };
  }
  function planUnmerge(r) {
    const hit = G.lifts.filter(L => L.cmb && !L.legacy && cmbCells(L.cmb).some(c => c[0] >= r.x0 && c[0] <= r.x1 && c[1] >= r.y0 && c[1] <= r.y1));
    if (!hit.length) return fail('ほどける リフトが ありません（リフトの 通る範囲を 選んでください）', { rects: [r] });
    const p = G.p, put = [];
    if (hit.some(L => L.lock === 2)) return fail('かたく とめられた リフトです。ほどけません', { rects: hit.map(L => L.rail) });
    if (hit.some(L => L.lock)) return fail('まもられた リフトです。「まもりを とく」を してから ほどいてください', { rects: hit.map(L => L.rail) });
    for (const L of hit) {
      const rr = { x0: L.rail.x0, y0: L.rail.y0, x1: L.rail.x1, y1: L.rail.y1 };
      for (const [x, y] of cmbCells(L.cmb)) {
        if (G.front[y][x] !== 0) return fail('レールの上に ブロックが あります。ほどくと かさなるので、ほどけません', { rects: [rr] });
        if (G.doors && G.doors.some(d => x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h)) return fail('レールの上に 扉が あります', { rects: [rr] });
        if (!p.dead && overlap(x * T, y * T, T, T, p.x, p.y, p.w, p.h)) return fail('エナーが レールの中に います。ほどくと かさなるので、ほどけません', { rects: [rr] });
        for (const e of G.enemies) if (!e.dead && !(e.type === 'fake' && (e.magOn || e.crkOn || e.rlOn)) && overlap(x * T, y * T, T, T, e.x, e.y, e.w, e.h)) return fail('敵が レールの中に います。ほどくと かさなるので、ほどけません', { rects: [rr] });
        for (const M of G.lifts) if (M !== L && liftOn(M) && overlap(x * T, y * T, T, T, M.x, M.y, M.w, M.h)) return fail('ほかの リフトが レールの中に います', { rects: [rr] });
      }
      for (const c of L.cmb.cells) { let t = c.t, cc = c.c; if (c.c === GLASS && L.col !== GLASS) { t = TL.GLASSED; cc = L.col; } put.push({ x: c.x, y: c.y, t, c: cc }); } // いろコピーで いろを つけた ガラスの リフトは、いろの ついた ガラスに もどる
    }
    return { ok: true, cost: costOf('unmerge'), rects: hit.map(L => ({ x0: L.rail.x0, y0: L.rail.y0, x1: L.rail.x1, y1: L.rail.y1 })), hl: put.map(c => [c.x, c.y]), run() {
      for (const L of hit) { const i = G.lifts.indexOf(L); if (i >= 0) G.lifts.splice(i, 1); G.railMemo = G.railMemo || {}; G.railMemo[memoKey(L.cmb)] = { period: L.period, ctl: L.ctl >= 0 ? L.ctl : undefined, push: L.push, judge: L.judge }; }
      for (const c of put) { G.front[c.y][c.x] = c.t; G.col[c.y][c.x] = c.c; G.lock[c.y][c.x] = 0; }
    } };
  }
  function liftsInRect(r) { return G.lifts.filter(L => L.col === GLASS && !L.gone && (!L.lock || L.legacy) && L.x < (r.x1 + 1) * T && L.x + L.w > r.x0 * T && L.y < (r.y1 + 1) * T && L.y + L.h > r.y0 * T); }
  function planColor(r, c, id) {
    const ls = liftsInRect(r);
    const cells = []; rectEach(r, (x, y) => { if (isMovable(x, y) && G.col[y][x] === GLASS) cells.push([x, y]); }); // いろをつけられるのは、ガラス(いろなし)だけ
    if (!cells.length && !ls.length) return fail('ガラスがありません。色をつけられるのはガラスだけです', { rects: [r] });
    const hl = cells.slice(); for (const L of ls) for (let x = Math.floor(L.x / T); x * T < L.x + L.w; x++) hl.push([x, Math.floor(L.y / T)]);
    return { ok: true, cost: costOf(id), rects: [r], hl, run() { for (const [x, y] of cells) { G.col[y][x] = c; G.front[y][x] = TL.GLASSED; } for (const L of ls) { L.col = c; L.mark = true; } } };
  }
  function planTransform(r, op) {
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
    if ((op === 'rot' || op === 'trans') && w !== h) return fail('正方形で選んでください（現在 ' + w + '×' + h + '）', { rects: [r] });
    const map = (lx, ly) => ({ flipH: [w - 1 - lx, ly], flipV: [lx, h - 1 - ly], rot: [h - 1 - ly, lx], trans: [ly, lx] }[op]);
    const cells = [], vacated = new Set();
    rectEach(r, (x, y) => { if (isMovable(x, y)) { cells.push({ x, y, t: G.front[y][x], c: G.col[y][x] }); vacated.add(key(x, y)); } });
    if (!cells.length) return fail('動かせるブロックがありません', { rects: [r] });
    let changed = false;
    for (const c of cells) {
      const [nx, ny] = map(c.x - r.x0, c.y - r.y0); c.tx = r.x0 + nx; c.ty = r.y0 + ny;
      if (!inb(c.tx, c.ty)) return fail('範囲からはみ出します', { rects: [r] });
      if (!(G.front[c.ty][c.tx] === 0 || vacated.has(key(c.tx, c.ty)))) return fail('動かせないセルにぶつかります', { rects: [r] });
      if (cellBlocked(c.tx, c.ty)) return fail('エナーやリフトの通り道が邪魔です', { rects: [r] });
      if (c.tx !== c.x || c.ty !== c.y) changed = true;
    }
    if (!changed) return fail('形を変えても同じです', { rects: [r] });
    return { ok: true, cost: costOf('transform'), rects: [r], ghost: cells.map(c => ({ x: c.tx, y: c.ty, t: c.t, c: c.c })), run() {
      for (const c of cells) { G.front[c.y][c.x] = 0; G.col[c.y][c.x] = 0; }
      for (const c of cells) { G.front[c.ty][c.tx] = c.t; G.col[c.ty][c.tx] = c.c; }
    } };
  }
  function planSort(r, dir) {
    const horiz = dir === 'L' || dir === 'R';
    const lines = horiz ? r.y1 - r.y0 + 1 : r.x1 - r.x0 + 1, len = horiz ? r.x1 - r.x0 + 1 : r.y1 - r.y0 + 1;
    const assign = []; // {x,y,t,c}
    const barrier = (x, y) => (G.front[y][x] !== 0 && isFixedCell(x, y)) || cellBlocked(x, y);
    for (let i = 0; i < lines; i++) {
      const coords = []; for (let k = 0; k < len; k++) coords.push(horiz ? [r.x0 + k, r.y0 + i] : [r.x0 + i, r.y0 + k]);
      let seg = [];
      const flush = () => {
        if (seg.length) {
          const blocks = seg.filter(([x, y]) => isMovable(x, y)).map(([x, y]) => ({ x, y, t: G.front[y][x], c: G.col[y][x] }));
          {
            const first = dir === 'L' || dir === 'U'; const n = blocks.length;
            seg.forEach(([x, y], k) => { const idx = first ? k : k - (seg.length - n); const b = idx >= 0 && idx < n ? blocks[idx] : null; assign.push({ x, y, t: b ? b.t : 0, c: b ? b.c : 0 }); });
          }
        }
        seg = [];
      };
      for (const [x, y] of coords) { if (barrier(x, y)) flush(); else seg.push([x, y]); }
      flush();
    }
    const diff = assign.filter(a => G.front[a.y][a.x] !== a.t || G.col[a.y][a.x] !== a.c);
    if (!diff.length) return fail('並べ替えても同じです', { rects: [r] });
    return { ok: true, cost: costOf('sort'), rects: [r], hl: diff.map(d => [d.x, d.y]), run() { for (const a of assign) { G.front[a.y][a.x] = a.t; G.col[a.y][a.x] = a.c; } } };
  }
  function planReplace(r, from, to) {
    if (from === to) return fail('元の色と変更先の色が同じです', { rects: [r] });
    const cells = []; rectEach(r, (x, y) => { if (isMovable(x, y) && G.col[y][x] === from) cells.push([x, y]); });
    if (!cells.length) return fail(COLORS[from].n + '色のブロックがありません', { rects: [r] });
    return { ok: true, cost: costOf('replace'), rects: [r], hl: cells, run() { for (const [x, y] of cells) G.col[y][x] = to; } };
  }
  function planHide(r, axis) {
    const set = axis === 'col' ? G.hideCol : G.hideRow, lo = axis === 'col' ? r.x0 : r.y0, hi = axis === 'col' ? r.x1 : r.y1;
    const rows = []; for (let i = lo; i <= hi; i++) if (!set.has(i)) rows.push(i);
    const rect = axis === 'col' ? { x0: r.x0, x1: r.x1, y0: 0, y1: G.level.h - 1 } : { x0: 0, x1: G.level.w - 1, y0: r.y0, y1: r.y1 };
    if (!rows.length) return fail('すでに隠れています', { rects: [rect] });
    return { ok: true, cost: costOf('hide'), rects: [rect], run() { for (const i of rows) set.add(i); } };
  }
  function planUnhide() {
    if (!G.hideRow.size && !G.hideCol.size) return fail('隠れている行・列はありません');
    return { ok: true, cost: costOf('unhide'), run() { G.hideRow.clear(); G.hideCol.clear(); } };
  }
  function planFilter(c) {
    if (G.filter === c) return fail(c === null ? 'フィルターはかかっていません' : 'すでにその色です');
    if (c === null) return { ok: true, cost: 0, run() { G.filter = null; } };
    return { ok: true, cost: costOf('filter'), run() { G.filter = c; } };
  }
  const liftsOnRail = (r) => G.lifts.filter(L => L.cmb && !L.legacy && !L.cargo && L.rail.x0 <= r.x1 && L.rail.x1 >= r.x0 && L.rail.y0 <= r.y1 && L.rail.y1 >= r.y0); // レールが はんいに ふれる リフト(ほどく ときの えらびかたと おなじ)
  function planProtect(r, on) {
    const cells = []; rectEach(r, (x, y) => { if (on ? (isBlk(x, y) && !G.lock[y][x]) : G.lock[y][x] === LOCK_ID.PLAYER) cells.push([x, y]); });
    const ls = liftsOnRail(r).filter(L => on ? !L.lock : L.lock === 1); // さくしゃが こていした リフト(2)は、まもりを とけない
    if (!cells.length && !ls.length) return fail(on ? '保護できるブロックがありません' : '保護されたブロックがありません', { rects: [r] });
    const hl = cells.slice(); for (const L of ls) for (const c of cmbCells(L.cmb)) hl.push(c);
    return { ok: true, cost: costOf(on ? 'protect' : 'unprotect'), rects: [r], hl, run() { for (const [x, y] of cells) G.lock[y][x] = on ? 1 : 0; for (const L of ls) L.lock = on ? 1 : 0; } };
  }
  const colOfX = (x) => Math.floor(x / T);
  function shiftEntities(x, dir, removeCol) { // れつ x よりみぎ(いじょう)のもちものをひだりみぎにずらす
    const sh = (v) => v;
    void sh;
    for (const e of G.enemies) { const c = Math.floor((e.x + e.w / 2) / T); if (removeCol && c === x) { e.dead = true; continue; } if (c >= x + (removeCol ? 1 : 0)) { e.x += dir * T; if (e.bx !== undefined) e.bx += dir * T; } }
    for (const k of G.pick) { const c = Math.floor((k.x + 4) / T); if (removeCol && c === x) { k.gone = true; continue; } if (c >= x + (removeCol ? 1 : 0)) k.x += dir * T; }
    for (const k of G.checks) { const c = Math.floor(k.x / T); if (removeCol && c === x) { k.gone = true; continue; } if (c >= x + (removeCol ? 1 : 0)) k.x += dir * T; }
    if (Math.floor(G.flag.x / T) >= x + (removeCol ? 1 : 0)) G.flag.x += dir * T;
    if (Math.floor(G.respawn.x / T) >= x + (removeCol ? 1 : 0)) G.respawn.x += dir * T; else if (removeCol && Math.floor(G.respawn.x / T) === x) G.respawn.x -= T;
    if (Math.floor((G.p.x + 5) / T) >= x + (removeCol ? 1 : 0)) G.p.x += dir * T;
  }
  function shiftSets(x, dir, removeCol) {
    const out = new Set(); for (const c of G.hideCol) { if (removeCol && c === x) continue; out.add(c >= x + (removeCol ? 1 : 0) ? c + dir : c); } G.hideCol = out;
  }
  function planInsCol(x) {
    const w = G.level.w, h = G.level.h;
    if (x < 1 || x > w - 2) return fail('ここには入れられません', { cols: [x] });
    for (let y = 0; y < h; y++) if (isBlk(w - 1, y)) return fail('右端のブロックがはみ出します', { cols: [x] });
    if (colOfX(G.flag.x) === w - 1) return fail('ゴールがはみ出します', { cols: [x] });
    return { ok: true, cost: costOf('insCol'), cols: [x], run() {
      for (let y = 0; y < h; y++) {
        const leftSteel = isWallT(G.front[y][x - 1]);
        for (let xx = w - 1; xx > x; xx--) { G.front[y][xx] = G.front[y][xx - 1]; G.col[y][xx] = G.col[y][xx - 1]; G.lock[y][xx] = G.lock[y][xx - 1]; }
        G.front[y][x] = leftSteel ? G.front[y][x - 1] : 0; G.col[y][x] = 0; G.lock[y][x] = 0;
      }
      shiftEntities(x, 1, false); shiftSets(x, 1, false);
    } };
  }
  function planDelCol(x) {
    const w = G.level.w, h = G.level.h;
    if (x < 1 || x > w - 2) return fail('ここは消せません', { cols: [x] });
    if (colOfX(G.p.x + 5) === x) return fail('エナーがいる列は消せません', { cols: [x] });
    if (colOfX(G.flag.x) === x) return fail('ゴールがある列は消せません', { cols: [x] });
    if (G.pick.some(k => k.type === 'key' && !k.got && !k.gone && colOfX(k.x + 4) === x)) return fail('カギがある列は消せません', { cols: [x] });
    return { ok: true, cost: costOf('delCol'), cols: [x], run() {
      for (let y = 0; y < h; y++) {
        const lastSteel = isWallT(G.front[y][w - 1]);
        for (let xx = x; xx < w - 1; xx++) { G.front[y][xx] = G.front[y][xx + 1]; G.col[y][xx] = G.col[y][xx + 1]; G.lock[y][xx] = G.lock[y][xx + 1]; }
        G.front[y][w - 1] = lastSteel ? G.front[y][w - 1] : 0; G.col[y][w - 1] = 0; G.lock[y][w - 1] = 0;
      }
      shiftEntities(x, -1, true); shiftSets(x, -1, true);
    } };
  }
  // 改ページプレビュー(見える範囲の せいげん): あおい枠(エナーのまわり)と、印刷範囲の設定で ひろげた ところが 「見える」
  function fogFrame() {
    const f = G.fog, k = G.zoomT > 0 ? 2 : 1, px = Math.floor((G.p.x + 5) / T), py = Math.floor((G.p.y + 7) / T), hw = Math.floor(f.w * k / 2), hh = Math.floor(f.h * k / 2);
    return { x0: px - hw, y0: py - hh, x1: px + hw, y1: py + hh };
  }
  function fogRects() { return G.fog ? [fogFrame()].concat(G.areas || []) : null; }
  function cellVisible(x, y) { if (!G.fog) return true; return fogRects().some(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1); }
  function rectAllVisible(r) { for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (inb(x, y) && !cellVisible(x, y)) return false; return true; }
  function planFor(tool, a) { // 何の道具で何をしたかを、あとの演出の ために ひとこと つける
    const p = planFor0(tool, a); if (p && p.ok) { const o = a.opts || G.edit.opts; p.info = { tool, rect: a.rect ? Object.assign({}, a.rect) : null, dst: a.dst ? a.dst.slice() : null, src: a.srcCell ? a.srcCell.slice() : null, tf: o.tf, dir: o.sort }; } return p;
  }
  function planFor0(tool, a) {
    const o = a.opts || G.edit.opts;
    if (G.fog && tool !== 'zoom' && tool !== 'filter') {
      if (G.zoomT > 0) return fail('ズーム中は、なおせません');
      const outMsg = 'あおい枠の外は、なおせません（「印刷範囲の設定」で、見える所を ひろげられます）';
      if (tool === 'printarea') {
        let any = false; rectEach(a.rect, (x, y) => { if (cellVisible(x, y)) any = true; });
        if (!any) return fail('いまの見える範囲と、重ねて選んでください', { rects: [a.rect] });
      } else {
        if (a.rect && !rectAllVisible(a.rect)) return fail(outMsg, { rects: [a.rect] });
        if (a.srcCell && !cellVisible(a.srcCell[0], a.srcCell[1])) return fail(outMsg);
        if (a.dst && !cellVisible(a.dst[0], a.dst[1])) return fail(outMsg);
      }
    }
    switch (tool) {
      case 'printarea': { const r = a.rect, n = (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1);
        if (!G.fog) return fail('このステージでは、使えません');
        if (n > 40) return fail('ひろすぎます（40マスまで）', { rects: [r] });
        if ((G.areas || []).length >= 3) return fail('これ以上は、設定できません（3か所まで）');
        return { ok: true, cost: costOf('printarea'), rects: [r], run() { G.areas.push({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }); SFX.place(); } }; }
      case 'peek': { const r = a.rect, w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
        if (w > 18 || h > 11) return fail('ひろすぎます（横18・縦11マスまで）', { rects: [r] });
        return { ok: true, cost: costOf('peek'), rects: [r], run() { G.inset = { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }; SFX.place(); } }; }
      case 'splitv': case 'splith': { const r = a.rect, dir = tool === 'splitv' ? 'v' : 'h', cur = G.split, same = !!cur && cur.dir === dir; // 押すたびに、固定する半分が入れかわる(はじめの1回だけ コストがかかる)
        const fix = same ? (cur.fix === 'a' ? 'b' : 'a') : 'a';
        return { ok: true, cost: same ? 0 : costOf(tool), run() { G.split = { dir, fix, fx: r ? r.x0 * T : undefined, fy: r ? r.y0 * T : undefined, preset: !!r }; SFX.place(); } }; }
      case 'zoom': if (!G.fog) return fail('このステージでは、使えません'); return { ok: true, cost: costOf('zoom'), run() { G.zoomT = 5; } };
      case 'painter': { const [sx, sy] = a.srcCell; if (!inb(sx, sy) || !isBlk(sx, sy)) return fail('コピー元のブロックがありません'); if (G.front[sy][sx] === TL.MAGNET) return fail('磁石はコピーできません'); if (G.col[sy][sx] === GLASS) return fail('色のないガラスはコピー元にできません'); if (G.col[sy][sx] === LIFTB) return fail('リフトブロックはコピーできません'); return planColor(a.rect, G.col[sy][sx], 'painter'); }
      case 'merge': return planMerge(a.rect, o);
      case 'unmerge': return planUnmerge(a.rect);
      case 'transform': return planTransform(a.rect, o.tf);
      case 'sort': return planSort(a.rect, o.sort);
      case 'filter': return planFilter(a.fcolor !== undefined ? a.fcolor : o.fcolor);
      case 'protect': return planProtect(a.rect, true);
      case 'unprotect': return planProtect(a.rect, false);
    }
    return fail('この道具は使えません');
  }

  // ---- 実ぎょう・もとにもどす・やり直す(状態をまるごと保存する) ----
  function minCost() { let m = 999; for (const id of G.level.tools) m = Math.min(m, TOOL_BY[id].cost); return m; }
  function snapshot() {
    return {
      front: G.front.map(r => r.slice()), col: G.col.map(r => r.slice()), lock: G.lock.map(r => r.slice()), under: JSON.stringify(G.under),
      hideRow: [...G.hideRow], hideCol: [...G.hideCol], filter: G.filter, lc: G.lifts.filter(L => !L.cargo && !L.cmb).map(L => L.col), lm: G.lifts.filter(L => !L.cargo && !L.cmb).map(L => !!L.mark), lt: G.lifts.filter(L => !L.cargo && !L.cmb).map(L => L.t),
      cl: G.lifts.filter(L => L.cmb).map(L => ({ c: L.cmb, t: L.t, col: L.col, mark: !!L.mark, lock: L.lock || 0 })), memo: JSON.stringify(G.railMemo || {}), // 結合で できた リフト(ステージの リフトとは べつに、うしろに つける)
      en: G.enemies.map(e => ({ e, x: e.x, y: e.y, bx: e.bx, dead: e.dead })), pick: G.pick.map(k => ({ k, x: k.x, gone: !!k.gone })),
      checks: G.checks.map(c => ({ c, x: c.x, gone: !!c.gone })), flagX: G.flag.x, resp: { x: G.respawn.x, y: G.respawn.y }, px: G.p.x,
      areas: (G.areas || []).map(r => Object.assign({}, r)), zt: G.zoomT || 0, inset: G.inset ? Object.assign({}, G.inset) : null, split: G.split ? Object.assign({}, G.split) : null,
    };
  }
  function restoreSnap(s) {
    G.mgs = []; G.under = s.under ? JSON.parse(s.under) : {}; G.railMemo = s.memo ? JSON.parse(s.memo) : {};
    G.front = s.front.map(r => r.slice()); G.col = s.col.map(r => r.slice()); G.lock = s.lock.map(r => r.slice());
    G.lifts = G.lifts.filter(L => !L.cmb && !L.cargo); // 結合リフトは、あとで つくりなおす(ステージの リフトの ならびは かわらない)
    G.hideRow = new Set(s.hideRow); G.hideCol = new Set(s.hideCol); G.filter = s.filter; if (s.lc) s.lc.forEach((c, i) => { G.lifts[i].col = c; G.lifts[i].mark = !!(s.lm && s.lm[i]); });
    if (s.lt) s.lt.forEach((t, i) => { const L = G.lifts[i]; if (L) { L.t = t; const q = liftAt(L, t); L.x = q.x; L.y = q.y; L.blk = false; } }); // リフトも いっしょに もどる
    (s.cl || []).forEach(e => { const L = makeCmbLift(e.c, e.t); L.col = e.col; L.mark = e.mark; L.lock = e.lock || 0; G.lifts.push(L); });
    for (const o of s.en) { o.e.x = o.x; o.e.y = o.y; if (o.bx !== undefined) o.e.bx = o.bx; o.e.dead = o.dead; }
    for (const o of s.pick) { o.k.x = o.x; o.k.gone = o.gone; }
    for (const o of s.checks) { o.c.x = o.x; o.c.gone = o.gone; }
    G.flag.x = s.flagX; G.respawn = { x: s.resp.x, y: s.resp.y }; G.p.x = s.px;
    G.areas = (s.areas || []).map(r => Object.assign({}, r)); G.zoomT = s.zt || 0; G.inset = s.inset ? Object.assign({}, s.inset) : null; G.split = s.split ? Object.assign({}, s.split) : null;
  }
  function runPlan(plan) {
    const E = G.edit;
    if (!plan.ok) { E.msg = plan.msg; SFX.bad(); return false; }
    if (!practice && plan.cost > G.energy) { E.msg = 'エナジー不足（' + plan.cost + '）'; SFX.bad(); return false; }
    E.undo.push({ state: snapshot(), cost: plan.cost, info: plan.info }); E.redo.length = 0;
    plan.run(); G.mgs = []; if (!practice) G.energy -= plan.cost; G.spent += plan.cost; E.msg = ''; E.did = true; SFX.place();
    if (!practice && !G.regen && G.energy < minCost()) UI.toast('コストを使い切り、もう編集できません。Rで最初から', 3500);
    return true;
  }
  function undoEdit() {
    const E = G.edit, u = E.undo.pop(); if (!u) { SFX.bad(); return; } E.minU = Math.min(E.minU === undefined ? E.undo.length : E.minU, E.undo.length); E.did = true;
    E.redo.push({ state: snapshot(), cost: u.cost, info: u.info }); restoreSnap(u.state); G.spent = Math.max(0, G.spent - u.cost); if (!practice) G.energy = Math.min(G.maxE, G.energy + u.cost); SFX.place(); E.step = 0; E.src = null; E.msg = '';
  }
  function redoEdit() {
    const E = G.edit, r = E.redo.pop(); if (!r) { SFX.bad(); return; } E.did = true;
    if (!practice && G.energy < r.cost) { E.redo.push(r); E.msg = 'エナジーが足りません'; SFX.bad(); return; }
    E.undo.push({ state: snapshot(), cost: r.cost, info: r.info }); restoreSnap(r.state); if (!practice) G.energy -= r.cost; G.spent += r.cost; SFX.place();
  }
  // ===== 「なおす」の 実行: 終わったとき、ブロックが もとの いちから あたらしい いちへ うごく(見た目だけ。判定は もう 終わっている) =====
  // 時間を止めている間は 「あとの すがた」が プレビューで 見える。終わると、いったん もとの いちに もどって、そこから 動いていく。
  // 道具ごとに 動きかたが ちがう: ならべかえ=すべる+さっと はしる おび / かたち=カードのように ひっくりかえる・まわる / いろコピー=絵の具のしずく
  //   フィルター=ほかの色が すっと うすくなる / まもる・はずす=カチャッと かぎが かかる・はずれる / 印刷範囲=わくが ひろがる / 小窓=ぽんと ひらく / 分割=せんが はしる / ズーム=ぐっと よる
  const blkKey = (x, y) => x + ',' + y;
  function blocksMap() { const m = new Map(); if (!G.level) return m; for (let y = 0; y < G.level.h; y++) for (let x = 0; x < G.level.w; x++) { const t = G.front[y][x]; if (isBlockT(t)) m.set(blkKey(x, y), { x, y, t, c: G.col[y][x] }); } return m; }
  const hexOf = (c) => (COLORS[c] || COLORS[0]).hex;
  // 状態(snapshot)から、動きを つくるのに 要る ところだけ ぬきだす
  function descOf(sn) {
    const B = new Map(), L = new Set();
    sn.front.forEach((row, y) => row.forEach((t, x) => { if (isBlockT(t)) { B.set(blkKey(x, y), { x, y, t, c: sn.col[y][x] }); if (sn.lock[y][x] === LOCK_ID.PLAYER) L.add(blkKey(x, y)); } }));
    return { B, L, filter: sn.filter, areas: sn.areas || [], inset: JSON.stringify(sn.inset || null), split: JSON.stringify(sn.split || null), zoom: (sn.zt || 0) > 0, lc: sn.lc || [], cl: sn.cl || [] };
  }
  function noteStart(E) { E.startSnap = snapshot(); E.startB = blocksMap(); E.startU = E.undo.length; E.minU = E.undo.length; }
  // ひとつの 編集ぶんの 動き(from=まえの すがた、to=あとの すがた)。view = この動きの あいだに 画面に 見せる 「あとの すがた」(さいごの 編集は null=いまの盤面)
  function buildStage(from, to, infos, view) {
    const lastOf = (names) => { for (let i = infos.length - 1; i >= 0; i--) if (names.indexOf(infos[i].tool) >= 0) return infos[i]; return null; };
    const tfI = lastOf(['transform']), srtI = lastOf(['sort']), pnI = lastOf(['painter']);
    const S = from.B, N = to.B, recol = [], removed = [], added = [];
    for (const [k, b] of S) { const n = N.get(k); if (!n) removed.push(b); else if (n.t !== b.t || n.c !== b.c) recol.push({ x: b.x, y: b.y, t: n.t, c0: b.c, c1: n.c }); }
    for (const [k, n] of N) if (!S.has(k)) added.push(n);
    const used = new Set(), moves = [], dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    // ならべかえ: 「ちかい もの どうし」ではなく、1列の なかの ならびじゅんで 組にする(ならびを くずさず、はしへ よる みえかたに する)
    if (srtI && srtI.rect && !tfI) {
      const r = srtI.rect, horiz = srtI.dir === 'L' || srtI.dir === 'R', pre = [];
      const lines = horiz ? r.y1 - r.y0 + 1 : r.x1 - r.x0 + 1, len = horiz ? r.x1 - r.x0 + 1 : r.y1 - r.y0 + 1;
      const inR = (q) => q.x >= r.x0 && q.x <= r.x1 && q.y >= r.y0 && q.y <= r.y1;
      let okp = removed.every(inR) && added.every(inR) && recol.every(inR);
      for (let i = 0; i < lines && okp; i++) {
        const a = [], b = [];
        for (let k = 0; k < len; k++) { const x = horiz ? r.x0 + k : r.x0 + i, y = horiz ? r.y0 + i : r.y0 + k, s = S.get(blkKey(x, y)), n = N.get(blkKey(x, y)); if (s) a.push(s); if (n) b.push(n); }
        if (a.length !== b.length) okp = false; else for (let k = 0; k < a.length; k++) { if (a[k].t !== b[k].t || a[k].c !== b[k].c) okp = false; else pre.push([a[k], b[k]]); }
      }
      if (okp) { // 範囲の ブロックが ぜんぶ 順番どおりに 対応した とき だけ
        for (const [s, n] of pre) if (s.x !== n.x || s.y !== n.y) moves.push({ sx: s.x, sy: s.y, dx: n.x, dy: n.y, t: n.t, c: n.c, kind: 'move' });
        removed.length = 0; added.length = 0; recol.length = 0;
      }
    }
    const nearest =(n, pool, skipUsed) => { let best = null, bd = 1e9; for (const q of pool) { if ((skipUsed && used.has(q)) || q.t !== n.t || q.c !== n.c) continue; const d = dist(q, n); if (d < bd) { bd = d; best = q; } } return best; };
    added.sort((a, b) => a.x - b.x || a.y - b.y);
    const rest = [];
    const umI = lastOf(['unmerge']); // 結合の解除: リフトが もとの ブロックに もどるだけ。ほかの場所から もってきた ように 見せない
    for (const n of added) { const q = umI ? null : nearest(n, removed, true); if (q) { used.add(q); moves.push({ sx: q.x, sy: q.y, dx: n.x, dy: n.y, t: n.t, c: n.c, kind: 'move' }); } else rest.push(n); }
    const keep = [...S.values()];
    for (const n of rest) { const q = umI ? null : nearest(n, keep, false); moves.push(q ? { sx: q.x, sy: q.y, dx: n.x, dy: n.y, t: n.t, c: n.c, kind: 'copy' } : { sx: n.x, sy: n.y, dx: n.x, dy: n.y, t: n.t, c: n.c, kind: 'pop' }); }
    const vanish = removed.filter((q) => !used.has(q)).map((v) => ({ x: v.x, y: v.y, t: v.t, c: v.c }));
    const ok = moves.length + recol.length + vanish.length <= 150; // 大きな変化は アニメなし(重くなるため)
    const F = { t: 0, total: 0, view, queue: null, moves: ok ? moves : [], recol: ok ? recol : [], vanish: ok ? vanish : [], hide: new Set(), rmap: new Map(), nfx: 0, band: null, drops: [], ff: null, lmap: new Map(), locks: [], areas: [], inset: null, split: null, zoom: null, tool: null };
    // ---- ブロックの 動き(道具ごと) ----
    F.moves.forEach((m, i) => { m.delay = Math.min(.28, i * .014); m.dur = m.kind === 'pop' ? .22 : .3 + Math.min(.16, dist({ x: m.sx, y: m.sy }, { x: m.dx, y: m.dy }) * .018); m.style = 'hop'; });
    if (F.moves.length && tfI && tfI.rect) { const r = tfI.rect, xc = (r.x0 + r.x1 + 1) * T / 2, yc = (r.y0 + r.y1 + 1) * T / 2; F.tool = 'transform'; for (const m of F.moves) if (m.kind === 'move' && m.sx >= r.x0 && m.sx <= r.x1 && m.sy >= r.y0 && m.sy <= r.y1) { m.style = tfI.tf; m.xc = xc; m.yc = yc; m.delay = 0; m.dur = .5; } }
    else if (F.moves.length && srtI) { F.tool = 'sort'; const d = srtI.dir, key = (m) => d === 'D' ? -m.dy : d === 'U' ? m.dy : d === 'L' ? m.dx : -m.dx, ord = F.moves.slice().sort((a, b) => key(a) - key(b)); ord.forEach((m, i) => { m.style = 'slide'; m.delay = Math.min(.3, i * .012); m.dur = .26 + Math.min(.24, dist({ x: m.sx, y: m.sy }, { x: m.dx, y: m.dy }) * .02); }); }
    if (srtI && srtI.rect && F.moves.length) F.band = { r: srtI.rect, dir: srtI.dir, delay: 0, dur: .45 };
    F.recol.forEach((r, i) => { r.delay = Math.min(.28, i * .02); r.dur = .3; });
    if (pnI && pnI.src && F.recol.length) { F.tool = 'painter'; F.recol.forEach((r, i) => { r.from = pnI.src; r.fd = Math.min(.24, i * .03); r.delay = r.fd + .2; r.dur = .26; F.drops.push(r); }); }
    F.vanish.forEach((v, i) => { v.delay = Math.min(.2, i * .02); v.dur = .26; });
    // リフトの いろが かわった とき(いろコピー): ブロックと おなじように 絵の具が とどいて ぱっと かわる
    F.lifts = []; if (ok && from.lc && to.lc) from.lc.forEach((c0, i) => { const L = G.lifts[i], c1 = to.lc[i]; if (L && c1 !== undefined && c0 !== c1) F.lifts.push({ i, c0, c1, r: { x0: Math.floor(L.x / T), y0: Math.floor(L.y / T), x1: Math.floor((L.x + L.w - 1) / T), y1: Math.floor((L.y + L.h - 1) / T) }, delay: 0, dur: .3 }); });
    F.lifts.forEach((l, k) => { const L = G.lifts[l.i], n = F.recol.length + k; if (pnI && pnI.src) { F.tool = 'painter'; l.from = pnI.src; l.fd = Math.min(.24, n * .03); l.delay = l.fd + .2; l.dur = .26; l.x = (L.x + L.w / 2 - 8) / T; l.y = (L.y + L.h / 2 - 8) / T; l.c1 = l.c1; F.drops.push(l); } else l.delay = Math.min(.28, n * .02); });
    { const ck = (e) => e.c.x0 + ',' + e.c.y0 + ',' + e.c.a + ',' + e.c.b + ',' + e.c.k + ',' + e.c.start, A = new Set((from.cl || []).map(ck)), B2 = new Set((to.cl || []).map(ck)); // 結合・解除の演出(むかしの 磁石の「くっつく」と おなじ 合図)
      F.cmb = []; for (const e of to.cl || []) if (!A.has(ck(e))) F.cmb.push({ c: e.c, add: true }); for (const e of from.cl || []) if (!B2.has(ck(e))) F.cmb.push({ c: e.c, add: false }); }
    for (const m of F.moves) F.hide.add(blkKey(m.dx, m.dy));
    for (const r of F.recol) F.rmap.set(blkKey(r.x, r.y), r);
    // ---- ブロックいがいの 道具 ----
    if (from.filter !== to.filter) F.ff = { from: from.filter, to: to.filter, delay: 0, dur: .4 };
    for (const k of to.L) if (!from.L.has(k)) { const [x, y] = k.split(',').map(Number); F.locks.push({ x, y, add: true }); }
    for (const k of from.L) if (!to.L.has(k)) { const [x, y] = k.split(',').map(Number); F.locks.push({ x, y, add: false }); }
    F.locks.forEach((l, i) => { l.delay = Math.min(.25, i * .02); l.dur = .34; F.lmap.set(blkKey(l.x, l.y), l); });
    to.areas.slice(from.areas.length).forEach((a, i) => F.areas.push({ r: Object.assign({}, a), delay: i * .05, dur: .5 }));
    if (to.inset !== 'null' && to.inset !== from.inset) F.inset = { delay: 0, dur: .42 };
    if (to.split !== 'null' && to.split !== from.split) F.split = { dir: JSON.parse(to.split).dir, delay: 0, dur: .45 };
    if (to.zoom && !from.zoom) F.zoom = { delay: 0, dur: .45 };
    planCam(F);
    let total = 0; for (const a of [F.moves, F.recol, F.vanish, F.locks, F.areas, F.lifts]) for (const m of a) total = Math.max(total, m.delay + m.dur);
    for (const o of [F.ff, F.inset, F.split, F.zoom, F.band]) if (o) total = Math.max(total, o.delay + o.dur);
    if (total <= 0) return null;
    F.total = total + .1; if (F.cam) F.total += .35; return F;
  }
  // 画面の外で 起きた 編集は、カメラが そこへ いって 見せる。はなれた 場所が 何か所も あれば、じゅんばんに 追う
  function planCam(F) {
    if (G.split || !G.level) return;
    const lv = G.level, home = camTarget(), pad = 10, cl = [];
    const pts = (a) => { // 1つの 動きが かかわる 場所(ピクセル。左上x,y と 右下x,y)
      if (a.r) return [a.r.x0 * T, a.r.y0 * T, (a.r.x1 + 1) * T, (a.r.y1 + 1) * T];
      const xs = [a.dx !== undefined ? a.dx : a.x], ys = [a.dy !== undefined ? a.dy : a.y];
      if (a.sx !== undefined && a.kind !== 'pop') { xs.push(a.sx); ys.push(a.sy); } if (a.from) { xs.push(a.from[0]); ys.push(a.from[1]); }
      return [Math.min(...xs) * T, Math.min(...ys) * T, (Math.max(...xs) + 1) * T, (Math.max(...ys) + 1) * T];
    };
    const items = []; for (const arr of [F.moves, F.recol, F.vanish, F.locks, F.areas, F.lifts]) for (const a of arr) items.push({ a, b: pts(a) });
    if (!items.length) return;
    items.sort((p, q) => p.a.delay - q.a.delay);
    for (const it of items) { // 画面に おさまる ものどうしを ひとまとめに
      let hit = null;
      for (const c of cl) { const x0 = Math.min(c.b[0], it.b[0]), y0 = Math.min(c.b[1], it.b[1]), x1 = Math.max(c.b[2], it.b[2]), y1 = Math.max(c.b[3], it.b[3]); if (x1 - x0 <= W - pad * 2 && y1 - y0 <= H - pad * 2) { hit = c; c.b = [x0, y0, x1, y1]; break; } }
      if (!hit) { if (cl.length < 4) { cl.push({ b: it.b.slice(), items: [] }); hit = cl[cl.length - 1]; } else { hit = cl.reduce((m, c) => Math.hypot((c.b[0] + c.b[2] - it.b[0] - it.b[2]) / 2, (c.b[1] + c.b[3] - it.b[1] - it.b[3]) / 2) < Math.hypot((m.b[0] + m.b[2] - it.b[0] - it.b[2]) / 2, (m.b[1] + m.b[3] - it.b[1] - it.b[3]) / 2) ? c : m); } }
      hit.items.push(it);
    }
    const inHome = (b) => b[0] >= home.x + pad && b[2] <= home.x + W - pad && b[1] >= home.y + pad && b[3] <= home.y + H - pad;
    if (cl.every((c) => inHome(c.b))) return; // ぜんぶ いまの 画面の なか。カメラは うごかさない
    const plan = []; let at = 0;
    for (const c of cl) {
      let span = 0; for (const it of c.items) span = Math.max(span, it.a.delay + it.a.dur);
      const vis = inHome(c.b), tx = vis ? home.x : clamp((c.b[0] + c.b[2]) / 2 - W / 2, 0, Math.max(0, lv.w * T - W)), ty = vis ? home.y : clamp((c.b[1] + c.b[3]) / 2 - H / 2, 0, Math.max(0, lv.h * T - H));
      const same = plan.length && Math.abs(plan[plan.length - 1].x - tx) < 1 && Math.abs(plan[plan.length - 1].y - ty) < 1; // おなじ ところなら そのまま つづける
      const t0 = at + (same ? .05 : plan.length ? .4 : .3); // カメラが つくまで すこし まつ
      for (const it of c.items) { it.a.delay += t0; if (it.a.fd !== undefined) it.a.fd += t0; }
      if (!same) plan.push({ t0: at, x: tx, y: ty }); at = t0 + span;
    }
    plan.push({ t0: at + .05, x: home.x, y: home.y });
    F.cam = plan;
  }
  // 「なおす」を 終えたとき。編集を ひとつずつ、じゅんばんに 見せる(2つの編集を いちどに しても、2つめの 演出も ちゃんと 見える)
  function startEditFx(E, startB) {
    if (window.__noEditFx) return; // ステージ検証ボット(scripts/stage_bot.js)は、時間を止めない
    const from0 = Math.min(E.minU === undefined ? E.startU || 0 : E.minU, E.undo.length), chain = E.undo.slice(from0), cur = snapshot(), stages = [];
    if (chain.length) {
      const states = chain.map((u) => u.state).concat([cur]), ds = states.map(descOf), lo = Math.max(0, chain.length - 4); // 長くなりすぎないよう、さいごの 4つまで
      for (let i = lo; i < chain.length; i++) { const st = buildStage(ds[i], ds[i + 1], [chain[i].info].filter(Boolean), i < chain.length - 1 ? states[i + 1] : null); if (st) stages.push(st); }
    } else { const st = buildStage(descOf(E.startSnap), descOf(cur), [], null); if (st) stages.push(st); }
    if (!stages.length) return;
    stages.forEach((st, i) => { st.queue = i === 0 ? stages.slice(1) : null; });
    G.editFx = stages[0];
    G.hitstop = Math.max(G.hitstop, stages.reduce((a, st) => a + st.total, 0)); // 動いているあいだ、ゲーム時間は 止めておく(見た目の 動きは すすむ)
    for (const m of stages[0].moves) if (m.kind !== 'pop' && m.style === 'hop') fxEmit('block.depart', m.sx * T + 8, m.sy * T + 8, hexOf(m.c), () => {}, undefined);
  }
  function stepEditFx(dt) {
    const F = G.editFx; if (!F) return; F.t += dt;
    const fire = (ev, x, y, hex, legacy) => { if (F.nfx++ < 12) fxEmit(ev, x, y, hex, legacy, undefined); else legacy(); }; // 音まで ならす 演出は 数を おさえる
    const snd = () => { if (!F.snd || F.t - F.snd > .05) { F.snd = F.t; return true; } return false; };
    const pcx = G.p.x + 5, pcy = G.p.y + 7;
    if (F.cam) { let k = null; for (const c of F.cam) if (F.t >= c.t0) k = c; if (k) { const f = Math.min(1, dt * 9); G.cam.x += (k.x - G.cam.x) * f; G.cam.y += (k.y - G.cam.y) * f; } } // 起きている 場所を カメラが 追う
    if (!F.go) { F.go = true; // 道具ぜんたいの ひとつの 合図(はじまり)
      if (F.tool === 'transform') fire('sheet.flip', pcx, pcy, '#70AD47', () => EFX.flip());
      if (F.band) fire('sheet.sort', (F.band.r.x0 + F.band.r.x1 + 1) * T / 2, (F.band.r.y0 + F.band.r.y1 + 1) * T / 2, '#70AD47', () => EFX.sortStart(F.band.dir));
      if (F.tool === 'painter' && F.drops.length) fire('sheet.paint', F.drops[0].from[0] * T + 8, F.drops[0].from[1] * T + 8, hexOf(F.drops[0].c1), () => EFX.paintStart());
      if (F.ff) fire('sheet.filter', pcx, pcy, F.ff.to === null ? '#ADB9CA' : hexOf(F.ff.to), () => EFX.filter());
      if (F.zoom) fire('sheet.zoom', pcx, pcy, '#5B9BD5', () => EFX.zoom());
      if (F.split) fire('sheet.split', G.cam.x + W / 2, G.cam.y + H / 2, '#F5C842', () => EFX.split());
      for (const k of F.cmb || []) { const c = k.c, x = (c.x0 + c.a / 2) * T, y = (c.y0 + c.b / 2) * T; fire('block.merge', x, y, '#B79BE0', () => { spawnRing(x, y, 10, 50, '#B79BE0'); EFX.merge(k.add); }); }
      if (F.inset) fire('sheet.peek', G.cam.x + W - 30, G.cam.y + 30, '#F5C842', () => EFX.peek());
    }
    for (const m of F.moves) if (!m.arr && F.t >= m.delay + m.dur) { m.arr = true; F.hide.delete(blkKey(m.dx, m.dy)); const x = m.dx * T + 8, y = m.dy * T + 8, hex = hexOf(m.c); fire('block.settle', x, y, hex, () => { spawnParts(x, y + 6, 4, hex, 40); if (snd()) EFX.land(F.nl = (F.nl || 0) + 1, m.kind === 'pop'); }); }
    for (const r of F.recol) if (!r.fx && F.t >= r.delay) { r.fx = true; const x = r.x * T + 8, y = r.y * T + 8, hex = hexOf(r.c1); fire('block.recolor', x, y, hex, () => { spawnRing(x, y, 8, 40, hex); if (snd()) EFX.paintHit(r.c1); }); }
    for (const l of F.lifts) if (!l.fx && F.t >= l.delay) { l.fx = true; const L = G.lifts[l.i], x = L.x + L.w / 2, y = L.y + L.h / 2, hex = hexOf(l.c1); fire('block.recolor', x, y, hex, () => { spawnRing(x, y, 8, 40, hex); if (snd()) EFX.paintHit(l.c1); }); }
    for (const v of F.vanish) if (!v.fx && F.t >= v.delay) { v.fx = true; const x = v.x * T + 8, y = v.y * T + 8, hex = hexOf(v.c); fire('block.vanish', x, y, hex, () => { spawnParts(x, y, 7, hex, 60); if (snd()) EFX.vanish(); }); }
    for (const l of F.locks) if (!l.fx && F.t >= l.delay + l.dur * .55) { l.fx = true; const x = l.x * T + 8, y = l.y * T + 8; fire(l.add ? 'sheet.lock' : 'sheet.unlock', x, y, l.add ? '#F5C842' : '#9AA7C0', () => { spawnParts(x, y, 5, l.add ? '#F5C842' : '#C8D1E4', 40); if (snd()) (l.add ? EFX.lock() : EFX.unlock()); }); }
    for (const a of F.areas) if (!a.fx && F.t >= a.delay) { a.fx = true; const x = (a.r.x0 + a.r.x1 + 1) * T / 2, y = (a.r.y0 + a.r.y1 + 1) * T / 2; fire('sheet.print', x, y, '#5B9BD5', () => { spawnRing(x, y, 10, 50, '#5B9BD5'); EFX.print(); }); }
    if (F.t >= F.total) { const nx = F.queue && F.queue.shift(); if (nx) { nx.queue = F.queue; G.editFx = nx; for (const m of nx.moves) if (m.kind !== 'pop' && m.style === 'hop') fxEmit('block.depart', m.sx * T + 8, m.sy * T + 8, hexOf(m.c), () => {}, undefined); } else G.editFx = null; }
  }
  const easeOutCubic = (q) => 1 - Math.pow(1 - q, 3), easeOutBack = (q) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2); }, easeInOutCubic = (q) => q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
  // ブロックが うごく ときの 絵(x,y=左上、scx/scy=ひろがり、rot=かたむき)
  function ghostBlock(t, c, x, y, a, scx, scy, rot) { ctx.save(); ctx.translate(Math.round(x + 8), Math.round(y + 8)); if (rot) ctx.rotate(rot); if (scx !== 1 || scy !== 1) ctx.scale(scx, scy); drawBlock(t, c, -8, -8, true, true, a < 1 ? a : undefined, 0); ctx.restore(); }
  function lockIcon(x, y, a, sc, dy) { ctx.save(); ctx.globalAlpha = a; ctx.translate(Math.round(x + 8), Math.round(y + 8 + dy)); if (sc !== 1) ctx.scale(sc, sc); ctx.translate(-8, -8); if (SOLID) drawLock(0, 0); else { ctx.fillStyle = '#1F2A44'; ctx.fillRect(9, 1, 6, 7); icon(LOCK, 10, 2, '#F5C842'); } ctx.restore(); }
  function drawEditFx(cx, cy) {
    const F = G.editFx; if (!F) return;
    for (const l of F.lifts || []) { const q = (F.t - l.delay) / l.dur, L = G.lifts[l.i]; if (!L || q <= 0 || q >= 1) continue; ctx.save(); ctx.globalAlpha = (1 - q) * .7; ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(L.x - cx), Math.round(L.y - cy), L.w, L.h); ctx.restore(); }
    for (const v of F.vanish) { const q = clamp((F.t - v.delay) / v.dur, 0, 1); if (q >= 1) continue; ghostBlock(v.t, v.c, v.x * T - cx, v.y * T - cy, 1 - q, 1 - q * .5, 1 - q * .5, 0); }
    for (const m of F.moves) {
      const q = (F.t - m.delay) / m.dur; if (m.arr) continue;
      const sx = m.sx * T - cx, sy = m.sy * T - cy, dx = m.dx * T - cx, dy = m.dy * T - cy;
      if (m.kind === 'pop') { if (q <= 0) continue; ghostBlock(m.t, m.c, dx, dy, 1, Math.max(.05, easeOutBack(clamp(q, 0, 1))), Math.max(.05, easeOutBack(clamp(q, 0, 1))), 0); continue; }
      if (q <= 0) { ghostBlock(m.t, m.c, sx, sy, 1, 1, 1, 0); continue; }
      const qq = clamp(q, 0, 1);
      if (m.style === 'flipH' || m.style === 'flipV' || m.style === 'rot') { // カードのように ひっくりかえる / まわる
        const e = easeInOutCubic(qq), xc = m.xc - cx, yc = m.yc - cy, bx = sx + 8 - xc, by = sy + 8 - yc, lift = Math.sin(Math.PI * qq) * 3;
        if (m.style === 'flipH') { const k = Math.cos(Math.PI * e); ghostBlock(m.t, m.c, xc + bx * k - 8, sy - lift, 1, Math.max(.08, Math.abs(k)), 1, 0); }
        else if (m.style === 'flipV') { const k = Math.cos(Math.PI * e); ghostBlock(m.t, m.c, sx, yc + by * k - 8 - lift, 1, 1, Math.max(.08, Math.abs(k)), 0); }
        else { const th = e * Math.PI / 2, co = Math.cos(th), si = Math.sin(th); ghostBlock(m.t, m.c, xc + bx * co - by * si - 8, yc + bx * si + by * co - 8 - lift, 1, 1, 1, th); }
        continue;
      }
      if (m.style === 'slide') { // ならべかえ: まっすぐ すべる(はやく→ゆっくり ぴたっと)
        const e = easeInOutCubic(qq); for (const [dq, al] of [[.2, .12], [.1, .22]]) if (q - dq > 0) { const e2 = easeInOutCubic(clamp(q - dq, 0, 1)); ghostBlock(m.t, m.c, sx + (dx - sx) * e2, sy + (dy - sy) * e2, al, 1, 1, 0); }
        ghostBlock(m.t, m.c, sx + (dx - sx) * e, sy + (dy - sy) * e, 1, 1, 1, 0); continue;
      }
      const e = easeOutCubic(qq), hop = -Math.sin(Math.PI * qq) * 6;
      for (const [dq, al] of [[.22, .14], [.11, .26]]) { const e2 = easeOutCubic(clamp(q - dq, 0, 1)); if (q - dq > 0) ghostBlock(m.t, m.c, sx + (dx - sx) * e2, sy + (dy - sy) * e2 + hop * .6, al, 1, 1, 0); }
      const squash = qq > .8 ? 1 + .08 * Math.sin((qq - .8) / .2 * Math.PI) : 1;
      ghostBlock(m.t, m.c, sx + (dx - sx) * e, sy + (dy - sy) * e + hop, 1, squash, 1 / squash, 0);
    }
    // 並べかえの 「さっと はしる おび」
    if (F.band) { const B = F.band, q = (F.t - B.delay) / B.dur; if (q > 0 && q < 1) { const r = B.r, x0 = r.x0 * T - cx, y0 = r.y0 * T - cy, w = (r.x1 - r.x0 + 1) * T, h = (r.y1 - r.y0 + 1) * T, e = easeOutCubic(q), th = 14, al = Math.sin(Math.PI * q);
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip(); ctx.fillStyle = 'rgba(112,173,71,' + (.22 * al) + ')';
        const vert = B.dir === 'D' || B.dir === 'U', fwd = B.dir === 'D' || B.dir === 'R', L = vert ? h : w, pos = (fwd ? e : 1 - e) * (L + th) - th;
        if (vert) { ctx.fillRect(x0, y0 + pos, w, th); ctx.fillStyle = 'rgba(255,255,255,' + (.3 * al) + ')'; ctx.fillRect(x0, y0 + pos + (fwd ? th - 2 : 0), w, 2); } else { ctx.fillRect(x0 + pos, y0, th, h); ctx.fillStyle = 'rgba(255,255,255,' + (.3 * al) + ')'; ctx.fillRect(x0 + pos + (fwd ? th - 2 : 0), y0, 2, h); }
        ctx.restore(); ctx.strokeStyle = 'rgba(112,173,71,' + (.8 * al) + ')'; ctx.lineWidth = 1; ctx.setLineDash([3, 2]); ctx.strokeRect(x0 + .5, y0 + .5, w - 1, h - 1); ctx.setLineDash([]); } }
    // いろコピーの 絵の具の しずく
    for (const r of F.drops) { const p = (F.t - r.fd) / .2; if (p <= 0 || p >= 1) continue; const sx = r.from[0] * T + 8 - cx, sy = r.from[1] * T + 8 - cy, ex = r.x * T + 8 - cx, ey = r.y * T + 8 - cy, hex = hexOf(r.c1);
      for (const [dp, sz, al] of [[0, 4, 1], [.1, 3, .55], [.2, 2, .3]]) { const pp = clamp(p - dp, 0, 1); if (p - dp <= 0) continue; const e = easeOutCubic(pp); ctx.globalAlpha = al; ctx.fillStyle = hex; ctx.fillRect(Math.round(sx + (ex - sx) * e - sz / 2), Math.round(sy + (ey - sy) * e - Math.sin(Math.PI * pp) * 12 - sz / 2), sz, sz); } ctx.globalAlpha = 1; }
    // かぎの かかる・はずれる
    for (const l of F.locks) { const q = clamp((F.t - l.delay) / l.dur, 0, 1), x = l.x * T - cx, y = l.y * T - cy;
      if (l.add) { if (F.t < l.delay) continue; const e = easeOutBack(q); lockIcon(x, y, Math.min(1, q * 3), 1 + (1 - e) * .8, -(1 - e) * 10); if (q > .5 && q < .85) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - (q - .5) / .35) * .7 + ')'; ctx.fillRect(Math.round(x + 4), Math.round(y + 3), 2, 2); } }
      else { if (q >= 1) continue; lockIcon(x, y, 1 - q, 1 + q * .3, -q * 8); } }
    // 印刷範囲の わく
    for (const a of F.areas) { const q = clamp((F.t - a.delay) / a.dur, 0, 1); if (q <= 0 || q >= 1) continue; const e = easeOutCubic(q), r = a.r, w = (r.x1 - r.x0 + 1) * T, h = (r.y1 - r.y0 + 1) * T, mx = r.x0 * T + w / 2 - cx, my = r.y0 * T + h / 2 - cy, ww = w * (.4 + .6 * e) + 8 * (1 - e), hh = h * (.4 + .6 * e) + 8 * (1 - e);
      ctx.save(); ctx.globalAlpha = 1 - q * .6; ctx.fillStyle = 'rgba(91,155,213,.14)'; ctx.fillRect(Math.round(mx - ww / 2), Math.round(my - hh / 2), Math.round(ww), Math.round(hh)); ctx.strokeStyle = '#1F5BB5'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -F.t * 30; ctx.strokeRect(Math.round(mx - ww / 2) + 1, Math.round(my - hh / 2) + 1, Math.round(ww) - 2, Math.round(hh) - 2); ctx.restore(); }
  }
  // がめんぜんたいの 演出(分割の せん)
  function drawEditFxScreen() {
    const F = G.editFx; if (!F || !F.split) return; const S = F.split, q = (F.t - S.delay) / S.dur; if (q <= 0 || q >= 1) return; const e = easeOutCubic(q), al = 1 - q * .7, v = S.dir === 'v';
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = '#FFFFFF';
    if (v) { const w = W * e; ctx.fillRect(Math.round(W / 2 - w / 2), Math.round(H / 2 - 2), Math.round(w), 4); } else { const h = H * e; ctx.fillRect(Math.round(W / 2 - 2), Math.round(H / 2 - h / 2), 4, Math.round(h)); }
    ctx.fillStyle = '#F5C842'; if (v) ctx.fillRect(0, Math.round(H / 2 - 1), Math.round(W * e), 2); else ctx.fillRect(Math.round(W / 2 - 1), 0, 2, Math.round(H * e)); ctx.restore();
  }
  // ブロックの 色の うすさ(フィルターが かかる・はずれる とき なめらかに)
  function blockAlpha(tx, ty) {
    const lockd = G.lock[ty][tx], col = G.col[ty][tx], fa = (f) => (f !== null && col !== f && !lockd ? .28 : 1), EF = G.editFx;
    if (EF && EF.ff) { const q = clamp((EF.t - EF.ff.delay - Math.abs(tx - Math.floor((G.p.x + 5) / T)) * .008) / EF.ff.dur, 0, 1), a = fa(EF.ff.from) + (fa(EF.ff.to) - fa(EF.ff.from)) * easeOutCubic(q); return a < .999 ? a : undefined; }
    const a = fa(G.filter); return a < 1 ? a : undefined;
  }
  function setEdit(on) {
    const E = G.edit; if (G.mode !== 'play' || G.cleared || G.p.dead) return;
    const wasOn = E.on, didEdit = E.did, startB = E.startB;
    if (!G.level.tools.length) { UI.toast('このステージでは「なおす」を使えません'); return; }
    if (on && G.fog && G.zoomT > 0) { UI.toast('ズーム中は、なおせません'); return; }
    if (on) dropAllCargo(true); // はこんでいる ブロックは、いったん マスに もどす(編集の たいしょうに なるように)
    if (on && panLimited()) { const pb = panBounds(); G.cam.x = clamp(G.cam.x, pb.lx, pb.hx); G.cam.y = clamp(G.cam.y, pb.ly, pb.hy); } // ✋の はんいが せまい ステージ
    if (!on && G.edit.on && G.split && !G.split.preset) { const S = G.split, v = S.dir === 'v', b = S.fix === 'b'; S.fx = G.cam.x + (!v && b ? W / 2 : 0); S.fy = G.cam.y + (v && b ? H / 2 : 0); } // 固定する半分は、いま見えている画面のまま
    E.on = on; E.did = false; E.pan = false; E.sel = null; E.kb = null; E.msg = ''; E.step = 0; E.src = null; E.srcCell = null;
    if (on) { SFX.editOn(); E.cursor = [Math.floor((G.p.x + 5) / T), Math.floor((G.p.y + 7) / T)]; noteStart(E); } else { SFX.editOff(); if (wasOn && didEdit && startB) startEditFx(E, startB); }
    $('#editbar').classList.toggle('hide', !on); document.body.classList.toggle('editing', on); UI.refreshTools();
  }

  // ---- はんいの選びかた(ドラッグ・タップ・キーボード) ----
  const toolDef = () => TOOL_BY[G.edit.tool];
  const hasMovable = (r) => { let n = 0; rectEach(r, (x, y) => { if (isMovable(x, y)) n++; }); return n > 0; };
  function onRectDone(r) {
    const E = G.edit, d = toolDef(); if (!d) return;
    if (d.mode === 'rect') runPlan(planFor(E.tool, { rect: r }));
    else if (d.mode === 'two' && E.step === 0) {
      if (!hasMovable(r)) { E.msg = '動かせるブロックがありません'; SFX.bad(); } else { E.src = r; E.step = 1; E.msg = ''; SFX.place(); }
    } else if (d.mode === 'painter' && E.step === 1) { if (runPlan(planFor('painter', { rect: r, srcCell: E.srcCell }))) { /* つづけてぬれる */ } }
    UI.refreshTools();
  }
  function onTap(tx, ty) {
    const E = G.edit, d = toolDef(); if (!d) return;
    if (d.mode === 'two' && E.step === 1) { if (runPlan(planFor(E.tool, { rect: E.src, dst: [tx, ty] }))) { E.step = 0; E.src = null; } }
    else if (d.mode === 'painter' && E.step === 0) {
      if (inb(tx, ty) && G.front[ty][tx] === TL.MAGNET) { E.msg = '磁石はコピーできません'; SFX.bad(); }
      else if (inb(tx, ty) && isBlk(tx, ty)) { E.srcCell = [tx, ty]; E.step = 1; E.msg = ''; SFX.place(); } else { E.msg = 'ブロックをタップしてください'; SFX.bad(); }
    } else if (d.mode === 'col') runPlan(planFor(E.tool, { col: tx }));
    UI.refreshTools();
  }
  function kbSpace() {
    const E = G.edit, d = toolDef(); if (!d) return;
    const [cx, cy] = E.cursor;
    const corner = () => { if (!E.kb) { E.kb = [cx, cy]; } else { const r = normRect({ x0: E.kb[0], y0: E.kb[1], x1: cx, y1: cy }); E.kb = null; onRectDone(r); } };
    if (d.mode === 'rect') corner();
    else if (d.mode === 'two') { if (E.step === 0) corner(); else onTap(cx, cy); }
    else if (d.mode === 'painter') { if (E.step === 0) onTap(cx, cy); else corner(); }
    else if (d.mode === 'col') onTap(cx, cy);
  }
  function previewPlan() {
    const E = G.edit, d = toolDef(); if (!d) return null;
    const sel = E.sel || (E.kb && { x0: E.kb[0], y0: E.kb[1], x1: E.cursor[0], y1: E.cursor[1] });
    const hv = E.hover || E.cursor;
    if (d.mode === 'rect') return sel ? planFor(E.tool, { rect: normRect(sel) }) : null;
    if (d.mode === 'two') { if (E.step === 0) return sel ? { ok: true, cost: 0, rects: [normRect(sel)], pre: true } : null; return planFor(E.tool, { rect: E.src, dst: hv }); }
    if (d.mode === 'painter') { if (E.step === 0) return null; return sel ? planFor('painter', { rect: normRect(sel), srcCell: E.srcCell }) : null; }
    if (d.mode === 'col') return planFor(E.tool, { col: hv[0] });
    return null;
  }


  // ---- じしゃく: いちばん近い はがね に、ひきよせられる(ちょくせんの上に ほかのブロックがあると、はたらかない) ----
  // じしゃくどうしも くっつく: となりあった じしゃくは「ひとかたまり」で、いっしょに うごき、1つでも はがねに くっついたら かたまり ぜんたいが とまる
  const magSpeed = () => TU.RUN; // しゅじんこうがあるくのと、おなじはやさ
  const MAG_DIRS = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // した・ひだり・みぎ・うえ(おなじ距離なら、この順)
  const isGhost = (x, y) => { const t = G.front[y][x]; return isBlockT(t) && t !== TL.MAGNET && !blockVisible(x, y); };
  const mk = (x, y) => x + ',' + y;
  function magClusters() { // となりあう じしゃく(4ほうこう)を、ひとかたまりに
    const seen = new Set(), out = [];
    for (let y = 0; y < G.level.h; y++) for (let x = 0; x < G.level.w; x++) {
      if (G.front[y][x] !== TL.MAGNET || seen.has(mk(x, y))) continue;
      const cells = [], q = [[x, y]]; seen.add(mk(x, y));
      while (q.length) { const [cx, cy] = q.pop(); cells.push([cx, cy]); for (const [dx, dy] of MAG_DIRS) { const nx = cx + dx, ny = cy + dy; if (inb(nx, ny) && G.front[ny][nx] === TL.MAGNET && !seen.has(mk(nx, ny))) { seen.add(mk(nx, ny)); q.push([nx, ny]); } } }
      out.push(cells);
    }
    return out;
  }
  // かたまりが ひきよせられる むき {dx,dy}。はがねに くっついているか、ひきよせる はがねが ないと null(=うごかない)
  function clusterPull(cells) {
    const set = new Set(cells.map(c => mk(c[0], c[1])));
    for (const [x, y] of cells) for (const [dx, dy] of MAG_DIRS) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && G.front[ny][nx] === TL.STEEL) return null; } // はがねに くっついている
    let best = null;
    for (const [x, y] of cells) for (const [dx, dy] of MAG_DIRS) {
      let own = 0;
      for (let d = 1; ; d++) {
        const tx = x + dx * d, ty = y + dy * d; if (!inb(tx, ty)) break;
        if (G.doors.some(q => !q.open && tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h)) break;
        if (set.has(mk(tx, ty))) { own++; continue; } // かたまりの なかまは とびこえる
        const t = G.front[ty][tx]; if (t === 0) continue;
        if (isGhost(tx, ty)) continue; // フィルターで うすくなった ブロックは、すりぬけられる
        if (t === TL.STEEL || t === TL.MAGNET) { const de = d - own; if (!best || de < best.d) best = { dx, dy, d: de }; break; } // はがね、または べつの じしゃく(じしゃくどうしも ひきあう)
        break; // ほかの ブロック(なかま いがいの じしゃく も)が あるので、このむきは はたらかない
      }
    }
    return best;
  }
  function clusterFree(cells, dx, dy) { // つぎの マスに すすめるか(ひと・てきが いると、まつ)
    const set = new Set(cells.map(c => mk(c[0], c[1])));
    for (const [x, y] of cells) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) return false;
      if (!set.has(mk(nx, ny)) && G.front[ny][nx] !== 0 && !isGhost(nx, ny)) return false;
      if (G.doors.some(q => !q.open && nx >= q.x && nx < q.x + q.w && ny >= q.y && ny < q.y + q.h)) return false;
      for (const r of actorRects()) if (overlap(nx * T, ny * T, T, T, r.x, r.y, r.w, r.h)) return false;
    }
    return true;
  }
  function destClaimed(cells, dx, dy, self) { // ほかの うごいている かたまりが、おなじ マスへ すすもうと しているか
    const set = new Set(cells.map(c => mk(c[0], c[1]))), claim = new Set();
    for (const m of G.mgs) if (m !== self) for (const c of m.cells) claim.add(mk(c[0] + m.dx, c[1] + m.dy));
    return cells.some(c => { const k = mk(c[0] + dx, c[1] + dy); return !set.has(k) && claim.has(k); });
  }
  function moveCluster(m) { // 1マス すすめる(さきの じしゃくから じゅんに)
    const order = m.cells.slice().sort((a, b) => (b[0] * m.dx + b[1] * m.dy) - (a[0] * m.dx + a[1] * m.dy));
    for (const c of order) {
      const x = c[0], y = c[1], nx = x + m.dx, ny = y + m.dy, ok = mk(x, y), nk = mk(nx, ny), prev = G.under[ok];
      if (G.front[ny][nx] !== 0) G.under[nk] = { t: G.front[ny][nx], c: G.col[ny][nx], l: G.lock[ny][nx] }; // うすくなった ブロックの うえを とおる: したに のこしておく
      G.front[ny][nx] = G.front[y][x]; G.col[ny][nx] = G.col[y][x]; G.lock[ny][nx] = G.lock[y][x];
      if (prev) { G.front[y][x] = prev.t; G.col[y][x] = prev.c; G.lock[y][x] = prev.l; delete G.under[ok]; } else { G.front[y][x] = 0; G.col[y][x] = 0; G.lock[y][x] = 0; }
      c[0] = nx; c[1] = ny;
      for (const f of G.fakes || []) if (f.magOn && f.gx === x && f.gy === y) { f.gx = nx; f.gy = ny; } // リンカちゃんも いっしょに すすむ
    }
  }
  // ===== ギミック: マグマ(赤)と氷(青)が たて・よこに となりあうと、どちらも ふつうの(茶色の)ブロックに なる =====
  function meltCheck() {
    const lv = G.level; if (!lv || G.edit.on) return;
    const kind = (tx, ty) => { if (!inb(tx, ty) || G.lock[ty][tx] === LOCK_ID.LINKA) return -1; const t = G.front[ty][tx]; if ((t !== TL.STONE && t !== TL.GLASSED) || !blockVisible(tx, ty)) return -1; const c = G.col[ty][tx]; return c === 1 || c === 2 ? c : -1; };
    const hit = new Set();
    for (let ty = 0; ty < lv.h; ty++) for (let tx = 0; tx < lv.w; tx++) {
      if (kind(tx, ty) !== 1) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (kind(tx + dx, ty + dy) === 2) { hit.add(tx + ',' + ty); hit.add((tx + dx) + ',' + (ty + dy)); }
    }
    if (!hit.size) return;
    for (const key of hit) {
      const [tx, ty] = key.split(',').map(Number); G.front[ty][tx] = TL.STONE; G.col[ty][tx] = 0;
      for (let i = 0; i < 5; i++) G.parts.push({ x: tx * T + 3 + vr() * 10, y: ty * T + 4 + vr() * 6, vx: (vr() - .5) * 14, vy: -26 - vr() * 22, g: -14, s: 2 + (i % 2), life: .5 + vr() * .4, col: i % 2 ? '#FFFFFF' : '#DDE7F0' });
    }
    SFX.melt(); G.shake = Math.max(G.shake, 1);
  }
  function updateMagnets(dt) {
    for (const k of Object.keys(G.under)) { const [ux, uy] = k.split(',').map(Number); if (G.front[uy][ux] !== TL.MAGNET) { if (G.front[uy][ux] === 0) { const u = G.under[k]; G.front[uy][ux] = u.t; G.col[uy][ux] = u.c; G.lock[uy][ux] = u.l; } delete G.under[k]; } }
    // うごいていない かたまりは、ひきよせられるか しらべる
    const moving = new Set(); for (const m of G.mgs) for (const c of m.cells) moving.add(mk(c[0], c[1]));
    for (const cells of magClusters()) {
      if (cells.some(c => moving.has(mk(c[0], c[1]))) || cells.some(c => !blockVisible(c[0], c[1]))) continue;
      const pl = clusterPull(cells); if (!pl) continue;
      if (clusterFree(cells, pl.dx, pl.dy) && !destClaimed(cells, pl.dx, pl.dy, null)) { G.mgs.push({ cells, dx: pl.dx, dy: pl.dy, off: 0 }); for (const c of cells) moving.add(mk(c[0], c[1])); }
    }
    for (const m of G.mgs.slice()) {
      if (!m.cells.every(c => G.front[c[1]][c[0]] === TL.MAGNET)) { G.mgs.splice(G.mgs.indexOf(m), 1); continue; }
      if (m.off === 0 && !clusterFree(m.cells, m.dx, m.dy)) continue; // まつ
      const step = magSpeed() * dt, p = G.p;
      const ride = !p.dead && p.ground && m.cells.some(c => p.x + p.w > c[0] * T + m.off * T * m.dx && p.x < (c[0] + 1) * T + m.off * T * m.dx && Math.abs(p.y + p.h - (c[1] * T + m.off * T * m.dy)) <= 2.5);
      m.off += step / T; if (ride) { p.x += m.dx * step; p.y += m.dy * step; }
      while (m.off >= 1) { // 1マスすすんだ
        moveCluster(m); m.off -= 1;
        const all = magClusters().find(cl => cl.some(c => c[0] === m.cells[0][0] && c[1] === m.cells[0][1]));
        const pl = all ? clusterPull(all) : null;
        let joined = false;
        if (all && all.length > m.cells.length) { joined = true; // 演出だけ: べつの じしゃくと くっついた しゅんかん(ロジックには さわらない)
          const old = new Set(m.cells.map(c => mk(c[0], c[1])));
          const nb = all.find(c => !old.has(mk(c[0], c[1])));
          if (nb) fxEmit('block.merge', nb[0] * T + 8, nb[1] * T + 8, '#8D97B3', () => {});
        }
        if (all) m.cells = all; // くっついた じしゃくも なかまに
        if (!pl && !joined) { // 演出だけ: はがねに くっついた しゅんかん(磁石どうしと おなじ「結合」の演出)
          let hit = null; for (const [cx, cy] of m.cells) { for (const [dx, dy] of MAG_DIRS) { const nx = cx + dx, ny = cy + dy; if (inb(nx, ny) && G.front[ny][nx] === TL.STEEL) { hit = [cx * T + 8 + dx * 8, cy * T + 8 + dy * 8]; break; } } if (hit) break; }
          if (hit) fxEmit('block.merge', hit[0], hit[1], '#8D97B3', () => {});
        }
        if (!pl || pl.dx !== m.dx || pl.dy !== m.dy || !clusterFree(m.cells, m.dx, m.dy) || destClaimed(m.cells, m.dx, m.dy, m)) { m.off = 0; G.mgs.splice(G.mgs.indexOf(m), 1); SFX.place(); break; }
      }
    }
    // スイッチ: じしゃくがかさなったら、おされる(いちどおしたら、そのまま)
    for (const s of G.switches) {
      if (s.on) continue;
      if (inb(s.x, s.y) && G.front[s.y][s.x] === TL.MAGNET) s.on = true; // そのマスに、じしゃくがある
      if (!s.on) for (const m of G.mgs) for (const c of m.cells) { const mx = (c[0] + m.dx * m.off) * T, my = (c[1] + m.dy * m.off) * T; if (Math.abs(mx - s.x * T) < 8 && Math.abs(my - s.y * T) < 8) s.on = true; }
      if (s.on) { SFX.gem && SFX.gem(); for (const d of G.doors) if (d.id === s.id && !d.open) { d.latched = true; d.open = true; UI.toast('どこかの扉が開きました！', 1800); } }
    }
  }

  // ---- はんていセル: マスに、くっついた「しらべるところ」。ブロックのじょうたいが そろうと ON。おなじ番号のとびらが ひらく ----
  // 「ある」は、じっさいにぶつかるブロック(フィルターで うすくなったブロックは「ない」)
  function heroOn(j) { const p = G.p; return !p.dead && p.ground && Math.floor((p.x + p.w / 2) / T) === j.x && Math.floor((p.y + p.h - 1) / T) === j.y; }
  // リフトの あしば(結合リフト)は ブロック表の そとに ある。あしばの まんなかが ある マスは、「そのいろの ブロックが ある」と かぞえる(ステージごとに オフにもできる)
  // ステージの liftjudge:'all'(か ?lj=all)なら、ふつうの リフトの あしばも 判定セルに かぞえる(変換ずみの リフトも)
  const liftJudgeAll = () => /[?&](lj|liftjudge)=all/.test(location.search) || !!(G.level && G.level.liftjudge === 'all');
  function liftOcc(jx, jy) { if (!liftJudge()) return null; const cx = jx * T + 8, cy = jy * T + 8; const all = liftJudgeAll(); for (const L of G.lifts) if (!L.cargo && (L.cmb || all) && L.judge !== false && liftOn(L) && cx >= L.x && cx < L.x + L.w && cy >= L.y && cy < L.y + L.h) return L; return null; }
  function judgeOn(j) {
    if (!inb(j.x, j.y)) return false;
    const t = G.front[j.y][j.x], real = isBlockT(t) && blockVisible(j.x, j.y);
    const lo = liftOcc(j.x, j.y);
    if (j.type === 'exist') return real || heroOn(j) || !!lo; // しゅじんこうが たっていても「ある」
    if (j.type === 'empty') return !solidCell(j.x, j.y) && !heroOn(j) && !lo;
    if (j.type === 'color') return (real && G.col[j.y][j.x] === j.color) || (!!lo && lo.col === j.color);
    return false;
  }
  function updateDoors(dt) {
    for (const j of G.judges) j.on = judgeOn(j);
    G.idOn = {}; for (const j of G.judges) { if (G.idOn[j.id] === undefined) G.idOn[j.id] = true; if (!j.on) G.idOn[j.id] = false; }
    for (const d of G.doors) {
      const mine = G.judges.filter(j => j.id === d.id), cond = mine.length > 0 && mine.every(j => j.on), want = d.latched || cond;
      if (!want && d.open) { // とびらがしまる: ひと・てきが、とびらの中にいたら、しまらない(はさまない)
        const inside = actorRects().some(r => overlap(d.x * T, d.y * T, d.w * T, d.h * T, r.x, r.y, r.w, r.h));
        if (!inside) d.open = false;
      } else if (want && !d.open) d.open = true;
      d.anim = Math.max(0, Math.min(1, d.anim + (d.open ? dt * 2 : -dt * 2)));
    }
  }

  // ===== 更新 =====
  function update(dt) {
    if (G.mode !== 'play') return;
    if (G.edit.on) { G.frame++; G.shake = 0; editAutoScroll(dt); return; } // 編集中は、判定セルも扉も うごかさない(結果は、編集を終えてから)
    if (G.hitstop > 0) { G.hitstop -= dt; return; }
    GameInput.begin(); // ヒットストップ中に とどいた入力も、ここで ゲーム内フレームの 順に はんえいされる
    G.frame++; G.t += dt; if (G.zoomT > 0) G.zoomT = Math.max(0, G.zoomT - dt);
    if (!G.cleared) G.time += dt;
    updateDoors(dt); updateLifts(dt); updateMagnets(dt); meltCheck(); updatePlayer(dt); updateEnemies(dt); updatePickups();
    if (!G.cleared) G.energy = Math.min(100, G.energy + dt * G.regen);
    for (const q of G.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g === undefined ? 200 : q.g) * dt; q.life -= dt; }
    if (G.cleared && G.confT < .6) { const before = Math.floor(G.confT / .2); G.confT += dt; if (Math.floor(G.confT / .2) !== before) spawnConfetti(G.flag.x + G.flag.w / 2, G.flag.y + 4, 14); }
    G.parts = G.parts.filter(q => q.life > 0);
    G.pick = G.pick.filter(k => !k.got);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - 30 * dt);
    if (G.flash > 0) G.flash -= dt;
    // ヒント
    for (const h of G.level.hints) if (!G.hintShown[h.x] && G.p.x / T >= h.x) { G.hintShown[h.x] = true; UI.toast(h.text, 4200); }
    // カメラ
    const ct = camTarget(), tx = ct.x, ty = ct.y;
    if (!G.p.dead) { G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 7); G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 5); } // ミスのあいだは カメラを とめる
    if (G.cleared) G.clearT += dt;
    GameInput.end();
  }

  // ===== 描画 =====
  function dotRect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
  // みた目: ?gfx=excel(ふつう: Excelふう) / ?gfx=snes(ソリッドばん) / ?gfx=classic(もとのえ)
  // 公開版は Excelふう ひとつだけ。開発用に ?dev=1 を付けると、見た目の切りかえ(?gfx=)と 調整パネルが つかえる
  const DEV = /[?&]dev=1/.test(location.search);
  const THEME = (DEV && (/[?&]gfx=(\w+)/.exec(location.search) || [])[1]) || (/[?&]gfx=enar32/.test(location.search) ? 'enar32' : 'excel'); // enar32(32pxの新しい見た目)だけは、公開版でも URLで えらべる
  const EXCEL =(THEME === 'excel' || THEME === 'enar32') && !!window.GFXX, SNES = THEME === 'snes' && !!window.GFX, SOLID = (EXCEL || SNES) && !!window.GFX;
  const TILES = EXCEL ? window.GFXX : SNES ? window.GFX : null;
  if (EXCEL) document.body.classList.add('theme-excel');
  const IW = (im) => im.__hd ? im.width / 2 : im.width, IH = (im) => im.__hd ? im.height / 2 : im.height; // 32px素材(__hd)は、論理px(16px=1マス)では 半分の大きさ
  function drawLock(x, y) { const h = window.HD && window.HD.lock(); if (h) ctx.drawImage(h, x, y); else ctx.drawImage(GFX.lock(), x + 8, y + 1); }
  function drawBackground() {
    if (TILES) { TILES.bg(ctx, G, G.level, W, H); return; }
    const lv = G.level; ctx.fillStyle = lv.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = lv.bg2;
    const sc = Math.round(G.cam.x * .3);
    for (let i = -1; i < 5; i++) { // えんけいのまるいおか(1ドットたんいのかいだん)
      const cx = i * 110 - (sc % 110) + 50, r = 52, base = 150;
      for (let x = cx - r; x < cx + r; x++) { const dx = x + .5 - cx; const h = Math.round(Math.sqrt(r * r - dx * dx) * .55); ctx.fillRect(x, base - h, 1, h + 40); }
    }
    const sd = Math.round(G.cam.x * .5);
    for (let j = 0; j < 16; j++) ctx.fillRect(((j * 47 - sd) % 330 + 330) % 330 - 5, 10 + (j * 31) % 120, 2, 2);
  }
  const TC = { steel: '#66708C', steelL: '#8D97B3', steelD: '#2F3752' };
  const LOCK = ['.111.', '1...1', '11111', '11011', '11111'];
  // もとガラスの印: しろい「つやのわく」(内がわのわくと、かどのきらめき)
  function glassMark(x, y) {
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 2, y + 2, 12, 1); ctx.fillRect(x + 2, y + 2, 1, 12); ctx.fillRect(x + 4, y + 4, 2, 1); ctx.fillRect(x + 4, y + 4, 1, 2);
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(x + 3, y + 13, 11, 1); ctx.fillRect(x + 13, y + 3, 1, 11);
  }
  // ガラスの「ぴかり」: ときどき、よこぎる しろい ひかりの おびが、ひょうめんを とおる。となりの ブロックへ、つづけて ながれる
  const SHINE_PERIOD = 3.0, SHINE_LEN = .22; // はやい ひとなで
  function glassShine(x, y, w, h, onColor) { // onColor: いろを つけた あとの ガラス(しろい ひかり) / むいろは うすい あお
    const wx = x + Math.round(G.cam.x + (G.sx || 0)), ph = ((G.t - wx * .006) % SHINE_PERIOD + SHINE_PERIOD) % SHINE_PERIOD;
    if (ph > SHINE_LEN) return;
    const span = w + h, s = Math.round(-6 + (ph / SHINE_LEN) * (span + 8)), a = ctx.globalAlpha;
    const cols = onColor ? ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'] : ['#DCEBF8', '#A9D1F0', '#8FC1EA', '#DCEBF8']; // しろい ガラスの うえでも 見えるように、うすい あおの おび(ななめ「/」)
    for (let r = 2; r < h - 2; r++) for (let i = 0; i < cols.length; i++) { const px = s - r + i; if (px < 1 || px > w - 2) continue; ctx.globalAlpha = a * (onColor ? [.45, .95, 1, .95, .45][i] : 1); ctx.fillStyle = cols[i]; ctx.fillRect(x + px, y + r, 1, 1); }
    ctx.globalAlpha = a;
    // ひかりの キラッ(おびが まんなかを とおる とき、十字)
    if (ph > SHINE_LEN * .3 && ph < SHINE_LEN * .8) { const sx = x + (w >> 1), sy = y + 3; if (onColor) { ctx.fillStyle = 'rgba(0,70,50,.45)'; ctx.fillRect(sx + 1, sy - 1, 1, 3); ctx.fillRect(sx, sy + 1, 3, 1); } ctx.fillStyle = onColor ? '#FFFFFF' : '#6FA8DC'; ctx.fillRect(sx, sy - 1, 1, 3); ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(sx, sy, 1, 1); }
    ctx.globalAlpha = a;
  }
  function drawBlock(t, c, x, y, topOpen, botOpen, alpha, seed) {
    const k = COLORS[c] || COLORS[0];
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    if (TILES) { ctx.drawImage(TILES.block(t === TL.GLASSED ? TL.STONE : t, c, topOpen, botOpen, seed === undefined ? 0 : seed), x, y); if (LOOKON && G.level && alpha === undefined) LOOK.rim(ctx, x, y, T, topOpen, botOpen); if (t === TL.GLASSED) { glassMark(x, y); if (G.level) glassShine(x, y, T, T, true); } else if (c === 5 && G.level) glassShine(x, y, T, T); ctx.globalAlpha = 1; return; }
    ctx.fillStyle = k.hex; ctx.fillRect(x, y, T, T);
    if (topOpen) { ctx.fillStyle = k.hi; ctx.fillRect(x, y, T, 2); }
    if (botOpen) { ctx.fillStyle = k.lo; ctx.fillRect(x, y + T - 3, T, 3); }
    if (c === 3) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 4, y + 6, 2, 2); ctx.fillRect(x + 7, y + 4, 2, 2); ctx.fillRect(x + 10, y + 6, 2, 2); }
    else if (c === 2) { ctx.fillStyle = k.hi; ctx.fillRect(x + 3, y + 5, 5, 1); ctx.fillRect(x + 6, y + 9, 6, 1); }
    else if (c === 1) { ctx.fillStyle = k.lo; ctx.fillRect(x + 3, y + 4, 2, 3); ctx.fillRect(x + 7, y + 6, 2, 4); ctx.fillRect(x + 11, y + 4, 2, 3); }
    if (c === 6) { ctx.fillStyle = k.lo; ctx.fillRect(x + 7, y + 4, 2, 7); ctx.fillRect(x + 6, y + 5, 4, 1); ctx.fillRect(x + 5, y + 6, 6, 1); ctx.fillRect(x + 6, y + 9, 4, 1); ctx.fillRect(x + 5, y + 8, 6, 1); }
    if (c === 5) { ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { ctx.fillRect(x + 3 + i, y + 11 - i, 2, 1); } ctx.fillStyle = k.lo; ctx.fillRect(x, y, T, 1); ctx.fillRect(x, y, 1, T); ctx.fillRect(x + T - 1, y, 1, T); ctx.fillRect(x, y + T - 1, T, 1); }
    if (t === TL.GLASSED) glassMark(x, y);
    if (c === 4 || t === TL.CRACK) { ctx.fillStyle = k.lo; ctx.fillRect(x + 7, y + 2, 2, 4); ctx.fillRect(x + 5, y + 6, 2, 4); ctx.fillRect(x + 9, y + 9, 2, 4); }
    ctx.globalAlpha = 1;
  }

  // じしゃくブロック: はがねいろのからだに、赤と青のきょく(U字)
  function drawMagnet(x, y, alpha) {
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.fillStyle = '#4A5470'; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = '#8D97B3'; ctx.fillRect(x, y, T, 1); ctx.fillRect(x, y, 1, T);
    ctx.fillStyle = '#2B3350'; ctx.fillRect(x, y + T - 1, T, 1); ctx.fillRect(x + T - 1, y, 1, T);
    ctx.fillStyle = '#D9D9D9'; ctx.fillRect(x + 3, y + 3, 10, 10);
    ctx.fillStyle = '#4A5470'; ctx.fillRect(x + 5, y + 3, 6, 6);
    ctx.fillStyle = '#E04444'; ctx.fillRect(x + 3, y + 3, 2, 3); ctx.fillRect(x + 3, y + 3, 2, 2);
    ctx.fillStyle = '#3F7FE0'; ctx.fillRect(x + 11, y + 3, 2, 3);
    ctx.fillStyle = '#E04444'; ctx.fillRect(x + 3, y + 3, 2, 4); ctx.fillStyle = '#3F7FE0'; ctx.fillRect(x + 11, y + 3, 2, 4);
    ctx.globalAlpha = 1;
  }
  const SW_COL = ['#C00000', '#2E75B6', '#217346', '#C99A1E'];
  function drawSwitch(s, cx, cy) { // ゆかの 押しボタン: ふちどりの ある だいざと、いろの ドーム(ONで へこむ)
    const x = s.x * T - cx, y = s.y * T - cy, c = SW_COL[s.id % 4], on = s.on;
    ctx.fillStyle = '#1F2A44'; ctx.fillRect(x + 1, y + 11, 14, 5);
    ctx.fillStyle = '#5A6074'; ctx.fillRect(x + 2, y + 12, 12, 3); ctx.fillStyle = '#8D97B3'; ctx.fillRect(x + 2, y + 12, 12, 1); ctx.fillStyle = '#2B3350'; ctx.fillRect(x + 2, y + 15 - 1, 12, 1);
    const by = on ? 10 : 7, bh = on ? 2 : 5;
    ctx.fillStyle = '#1F2A44'; ctx.fillRect(x + 3, y + by - 1, 10, bh + 2);
    ctx.fillStyle = c; ctx.fillRect(x + 4, y + by, 8, bh);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + 5, y + by, 5, 1); if (!on) ctx.fillRect(x + 5, y + by + 1, 1, 1);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 4, y + by + bh - 1, 8, 1);
  }

  // はんていセルのわく(ブロックのうえに かさねる): しゅるいごとの いろの、ふとめの てんせん。ON=うすく いろをぬり、チェック
  const JUDGE_COL = { exist: '#8A4FD0', empty: '#4D4D4D' };
  const judgeColor = (j) => j.type === 'color' ? ((COLORS[j.color] || COLORS[0]).hex) : JUDGE_COL[j.type];
  const idNum = (n) => String(n + 1);
  function outlinedNum(str, x, y, col) { text(str, x + 1, y, '#FFFFFF'); text(str, x - 1, y, '#FFFFFF'); text(str, x, y + 1, '#FFFFFF'); text(str, x, y - 1, '#FFFFFF'); text(str, x, y, col); }
  function drawJudges(cx, cy) {
    for (const j of G.judges) {
      const x = j.x * T - cx, y = j.y * T - cy, c = judgeColor(j);
      if (j.on) { ctx.globalAlpha = .16; ctx.fillStyle = c; ctx.fillRect(x, y, T, T); ctx.globalAlpha = 1; }
      // Excelの「コメント」のしるし: かどの さんかく。いろ＝はんていの しゅるい(そんざい=むらさき / あき=こいはい / いろ=そのいろ)
      for (let i = 0; i < 10; i++) { ctx.fillStyle = c; ctx.fillRect(x + T - (10 - i), y + i, 10 - i, 1); }
      outlinedNum(idNum(j.id), x + 1, y + T - 7, '#262626'); // つながる ばんごう
      if (j.on) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x + T - 8, y + T - 9, 7, 7); ctx.fillStyle = '#217346'; ctx.fillRect(x + T - 7, y + T - 6, 2, 2); ctx.fillRect(x + T - 6, y + T - 5, 2, 2); ctx.fillRect(x + T - 5, y + T - 4, 2, 2); ctx.fillRect(x + T - 4, y + T - 5, 2, 2); ctx.fillRect(x + T - 3, y + T - 7, 2, 3); }
    }
  }
  // とびら: はがねいろの シャッター。はしに いろの キャップ、まんなかに ばんごうの プレート。あくと ちぢんで きえる(たて=うえへ / よこ=ひだりへ)
  function drawDoors(cx, cy) {
    for (const d of G.doors) {
      const c = SW_COL[d.id % 4], x = d.x * T - cx, y = d.y * T - cy, W = d.w * T, H = d.h * T, a = 1 - d.anim, hz = d.hz;
      if (a <= 0.02) { ctx.fillStyle = 'rgba(0,0,0,.12)'; if (hz) ctx.fillRect(x, y + 7, W, 2); else ctx.fillRect(x + 7, y, 2, H); continue; }
      ctx.globalAlpha = Math.max(.15, a);
      const L = Math.round((hz ? W : H) * Math.max(.1, a)); // ながさ(あくと ちぢむ)
      const bx = x + (hz ? 0 : 2), by = y + (hz ? 2 : 0), bw = hz ? L : 12, bh = hz ? 12 : L;
      ctx.fillStyle = '#1F2A44'; ctx.fillRect(bx, by, bw, bh);                               // ふち
      ctx.fillStyle = '#5A6074'; ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);               // からだ
      ctx.fillStyle = '#8D97B3'; ctx.fillRect(bx + 1, by + 1, hz ? bw - 2 : 1, hz ? 1 : bh - 2); // ハイライト(ひだり/うえ)
      ctx.fillStyle = '#3F4660'; ctx.fillRect(hz ? bx + 1 : bx + bw - 2, hz ? by + bh - 2 : by + 1, hz ? bw - 2 : 1, hz ? 1 : bh - 2); // かげ(みぎ/した)
      ctx.fillStyle = '#3F4660'; // スラット(すじ)
      if (hz) { for (let xx = bx + 6; xx < bx + bw - 5; xx += 5) ctx.fillRect(xx, by + 3, 1, bh - 6); } else { for (let yy = by + 6; yy < by + bh - 5; yy += 5) ctx.fillRect(bx + 3, yy, bw - 6, 1); }
      ctx.fillStyle = c; if (hz) { ctx.fillRect(bx + 1, by + 1, 3, bh - 2); ctx.fillRect(bx + bw - 4, by + 1, 3, bh - 2); } else { ctx.fillRect(bx + 1, by + 1, bw - 2, 3); ctx.fillRect(bx + 1, by + bh - 4, bw - 2, 3); } // いろの キャップ
      const mx = hz ? bx + (bw >> 1) : bx + 6, my = hz ? by + 6 : by + (bh >> 1); // ばんごうプレート
      if ((hz ? bw : bh) >= 14) { ctx.fillStyle = '#1F2A44'; ctx.fillRect(mx - 5, my - 5, 10, 10); ctx.fillStyle = c; ctx.fillRect(mx - 4, my - 4, 8, 8); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(mx - 4, my - 4, 8, 1); text(idNum(d.id), mx - 1, my - 3, '#FFFFFF'); }
      ctx.globalAlpha = 1;
    }
  }
  function drawTile(t, x, y, tx, ty) {
    if (t === TL.MAGNET) { if ((G.hideRow.has(ty) || G.hideCol.has(tx)) && !G.lock[ty][tx]) return; const mv = G.mgs.find(m => m.cells.some(c => c[0] === tx && c[1] === ty)); drawMagnet(Math.round(x + (mv ? mv.dx * mv.off * T : 0)), Math.round(y + (mv ? mv.dy * mv.off * T : 0))); if (G.lock[ty][tx] === LOCK_ID.PLAYER && SOLID) drawLock(x, y); return; }
    if (isBlockT(t)) {
      if ((G.hideRow.has(ty) || G.hideCol.has(tx)) && !G.lock[ty][tx]) return;
      const faded = G.filter !== null && G.col[ty][tx] !== G.filter && !G.lock[ty][tx];
      drawBlock(t, G.col[ty][tx], x, y, !solidCell(tx, ty - 1), !solidCell(tx, ty + 1), G.editFx ? blockAlpha(tx, ty) : (faded ? .28 : undefined), tx * 7 + ty * 13);
      if (G.editFx && G.editFx.lmap.has(blkKey(tx, ty)) && G.editFx.lmap.get(blkKey(tx, ty)).add) { /* かかる かぎは アニメで かく */ }
      else if (G.lock[ty][tx] === LOCK_ID.PLAYER && SOLID) drawLock(x, y);
      else if (G.lock[ty][tx] === LOCK_ID.PLAYER) { ctx.fillStyle = '#1F2A44'; ctx.fillRect(x + 9, y + 1, 6, 7); icon(LOCK, x + 10, y + 2, '#F5C842'); }
    } else if (t === TL.STEEL) {
      ctx.drawImage(GFX.metal(), x, y);
    } else if (t === TL.BASE) { // ワールドの きじゅんブロック: となりの きじゅんブロックと くっついて つながる(タイルマップ)
      const nb = (a, b) => !inb(a, b) || G.front[b][a] === TL.BASE;
      const m = (nb(tx, ty - 1) ? 1 : 0) | (nb(tx + 1, ty) ? 2 : 0) | (nb(tx, ty + 1) ? 4 : 0) | (nb(tx - 1, ty) ? 8 : 0) | (nb(tx + 1, ty - 1) ? 16 : 0) | (nb(tx + 1, ty + 1) ? 32 : 0) | (nb(tx - 1, ty + 1) ? 64 : 0) | (nb(tx - 1, ty - 1) ? 128 : 0);
      if (window.drawBaseTile) window.drawBaseTile(ctx, x, y, m, G.level.bg2, T, (window.lookOf ? window.lookOf(G.level) : (G.level.world | 0)), tx * 7 + ty * 13); else { ctx.fillStyle = '#3F4A6B'; ctx.fillRect(x, y, T, T); } // base_tile.js が まだ よみこまれていない(古い キャッシュ)ときの ほけん
    }
  }
  // レール(いったりきたりするみち)は、うすくみせる。リフトは、矢印つきのみどりのいた
  function drawLiftRails(cx, cy) {
    for (const L of G.lifts) {
      if (L.cargo) continue;
      const r = L.rail, x = r.x0 * T - cx, y = r.y0 * T - cy, w = (r.x1 - r.x0 + 1) * T, h = (r.y1 - r.y0 + 1) * T, c = EXCEL ? '33,115,70' : '255,255,255';
      if (L.cmb && !L.legacy) { // 結合リフトの レール: むらさきの みぞ。1マスごとの しきりが、いどうできる きょりを 見せる。リフトが とまっている ときは 赤い 枠
        ctx.fillStyle = 'rgba(91,58,140,.14)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(91,58,140,.55)';
        ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
        if (L.vert) { for (let yy = y + T; yy < y + h; yy += T) ctx.fillRect(x, yy, w, 1); } else { for (let xx = x + T; xx < x + w; xx += T) ctx.fillRect(xx, y, 1, h); }
        const bx = Math.round(L.x - cx), by = Math.round(L.y - cy);
        if (L.blk) { ctx.fillStyle = 'rgba(232,86,63,.9)'; ctx.fillRect(bx, by, L.w, 1); ctx.fillRect(bx, by + L.h - 1, L.w, 1); ctx.fillRect(bx, by, 1, L.h); ctx.fillRect(bx + L.w - 1, by, 1, L.h); }
        continue;
      }
      ctx.fillStyle = 'rgba(' + c + ',.10)'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(' + c + ',.35)';
      if (L.vert) { for (let yy = y; yy < y + h; yy += 4) { ctx.fillRect(x + L.w / 2 - 1 + 0, yy, 2, 2); } ctx.fillRect(x, y, L.w, 1); ctx.fillRect(x, y + h - 1, L.w, 1); }
      else { for (let xx = x; xx < x + w; xx += 4) ctx.fillRect(xx, y + 7, 2, 2); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h); }
    }
  }
  // リフトのいたのいろ: 0=ふつう(みどりのいた) 1〜4=ちからのいろ(ブロックとおなじ) 5=ガラス(いろなし)
  const LIFT_EXCEL = [['#7F7F7F', '#FFCC99', '#FFE5CC', '#C99A66', '#3F3F76'], ['#9C0006', '#FF8F9A', '#FFC7CE', '#7A0000', '#9C0006'], ['#1F4E79', '#9DC3E6', '#DDEBF7', '#2E75B6', '#1F4E79'], ['#00673A', '#70D68F', '#C6EFCE', '#00873C', '#00673A'], ['#7F5200', '#FFD966', '#FFF2CC', '#BF9000', '#7F5200'], ['#6B8FB8', '#F4F9FD', '#FFFFFF', '#B7D0EA', '#5A7FA6'], ['#5B3A8C', '#B79BE0', '#E4D6F7', '#8A6BC0', '#3A1F66']];
  function liftPalette(c) {
    if (EXCEL || c === 5 || c === LIFTB) return LIFT_EXCEL[c] || LIFT_EXCEL[0];
    const k = COLORS[c] || COLORS[0]; return [k.lo, k.hex, k.hi, k.lo, '#FFFFFF'];
  }
  function drawLifts(cx, cy) {
    for (const L of G.lifts) {
      if (L.gone) continue;
      if (L.cargo) { const bx = Math.round(L.x - cx), by = Math.round(L.y - cy); if (L.cargo.t === TL.MAGNET) drawMagnet(bx, by, liftOn(L) ? undefined : .28); else drawBlock(L.cargo.t, L.cargo.c, bx, by, true, true, liftOn(L) ? undefined : .28, 5); continue; } // リフトに おされて はこばれている ブロック
      const x = Math.round(L.x - cx), y = Math.round(L.y - cy), w = L.w, h = L.h, P = liftPalette(L.col || 0);
      if (L.col === 4 && L.stand > 0) ctx.globalAlpha = Math.max(.35, 1 - L.stand);
      if (!liftOn(L)) ctx.globalAlpha = .28; // フィルターできえているリフト: うすくみえる(とおりぬけられる)
      ctx.fillStyle = P[0]; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = P[1]; ctx.fillRect(x + 1, y + 1, w - 2, h - 5);
      ctx.fillStyle = P[2]; ctx.fillRect(x + 1, y + 1, w - 2, 2);
      ctx.fillStyle = P[3]; ctx.fillRect(x + 1, y + h - 4, w - 2, 3);
      if (L.col === 5) glassShine(x, y, w, h); else if (L.mark) glassShine(x, y, w, h, true);
      if (L.col === 5) { ctx.fillStyle = '#DDEBF7'; for (let i = 0; 3 + i * 8 + 4 <= w - 2; i++) ctx.fillRect(x + 3 + i * 8, y + 3, 4, 1); } // 足場の はばを こえて はみ出さない(よこむき・細いリフトで 白い点線が 出ていた)
      const mx = x + (w >> 1), my = y + 6;
      ctx.fillStyle = P[4];
      if (L.vert) { ctx.fillRect(mx, my - 3, 1, 7); ctx.fillRect(mx - 1, my - 2, 3, 1); ctx.fillRect(mx - 2, my - 1, 5, 1); ctx.fillRect(mx - 1, my + 3, 3, 1); ctx.fillRect(mx - 2, my + 2, 5, 1); }
      else { ctx.fillRect(mx - 4, my, 9, 1); ctx.fillRect(mx - 4, my - 1, 1, 3); ctx.fillRect(mx - 3, my - 2, 1, 5); ctx.fillRect(mx + 4, my - 1, 1, 3); ctx.fillRect(mx + 3, my - 2, 1, 5); }
      if (L.col === 1) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x + 3, y + 3, 1, 1); ctx.fillRect(x + w - 4, y + 3, 1, 1); }
      ctx.fillStyle = '#FFE27A'; if (L.col !== 5) { ctx.fillRect(x + 2, y + h - 3, 2, 1); ctx.fillRect(x + w - 4, y + h - 3, 2, 1); }
      if (L.ctl >= 0) { const tc = SW_COL[L.ctl % 4]; ctx.fillStyle = '#000'; ctx.fillRect(x + 1, y - 9, 9, 9); ctx.fillStyle = tc; ctx.fillRect(x + 2, y - 8, 7, 7); text(idNum(L.ctl), x + 4, y - 6, '#FFFFFF'); if (!(G.idOn && G.idOn[L.ctl])) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x + w - 8, y + 4, 2, 6); ctx.fillRect(x + w - 5, y + 4, 2, 6); } }
      if (L.lock && w >= 12) { ctx.fillStyle = '#1F2A44'; ctx.fillRect(x + w - 9, y + 1, 7, 8); icon(LOCK, x + w - 8, y + 2, L.lock === 2 ? '#9AA3B5' : '#F5C842'); } // まもり(きいろ)・こてい(はいいろ)
      if (L.mark) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x + 2, y + 2, w - 4, 1); ctx.fillRect(x + 2, y + 2, 1, h - 6); ctx.fillRect(x + 4, y + 4, 2, 1); ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(x + 3, y + h - 5, w - 5, 1); }
      ctx.globalAlpha = 1;
    }
  }
  // Excelの「Σ（ごうけい）」: ほうせきのかわり。ステージに3つ。あつめると、HUDの3つのわくが、うまっていく
  const SIGMA = ['11111', '10000', '01000', '00100', '01000', '10000', '11111'];
  function sigmaTile(x, y, s, on) {
    ctx.fillStyle = on ? '#185C37' : '#A6A6A6'; ctx.fillRect(x, y, s, s); ctx.fillStyle = on ? '#217346' : '#D9D9D9'; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
    if (on) { ctx.fillStyle = '#4FAE78'; ctx.fillRect(x + 1, y + 1, s - 2, 1); }
    const ox = x + ((s - 5) >> 1), oy = y + ((s - 7) >> 1); ctx.fillStyle = on ? '#FFFFFF' : '#A6A6A6';
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (SIGMA[j][i] === '1') ctx.fillRect(ox + i, oy + j, 1, 1);
  }
  // ===== データのかけら(宝石)と、ゴールの フロッピーディスク: ほかの えと おなじ ドットの スプライト =====
  // かけら: ゆらゆら うごいて、ときどき ぴかっと ひかる(1ドットの 十字)。on=false は HUDの「まだ」の わく
  function drawShard(cx, cy, s, on) {
    if (!on) return;
    const im = GFXX.shard(); ctx.drawImage(im, Math.round(cx - IW(im) / 2), Math.round(cy - IH(im) / 2));
    if (Math.sin(G.t * 3 + cx * .7) > .93) { const x = Math.round(cx - 3), y = Math.round(cy - 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
  }
  // ゴール: 角を下にした フロッピーディスクが、ゆっくり くるくる まわる(よこはばが ちぢんで、うらがえる)。とると クリア
  // カギ: 11×6 の ドット(金色)。ゴールを ひらくのに ぜんぶ ひつよう
  const KEY_ROWS = ['.OOO.......', 'OHYYO......', 'OYOOYOOOOOO', 'OYOOYYYYYYO', 'OYYYYOOOYYO', '.OOO.....OO'], KEY_COL = { O: '#7A5A00', Y: '#F5C842', H: '#FFF3C4' };
  function drawKeySprite(x, y) { for (let j = 0; j < KEY_ROWS.length; j++) for (let i = 0; i < 11; i++) { const ch = KEY_ROWS[j][i]; if (ch !== '.') { ctx.fillStyle = KEY_COL[ch]; ctx.fillRect(x + i, y + j, 1, 1); } } }
  function drawGoal(x, y) {
    const cx = x + 8; let a = 1, spin = G.t * 1.6, grow = 1;
    if (G.cleared) { const c = G.clearT || 0; a = Math.max(0, 1 - c * 1.8); grow = 1 + c * 1.6; spin = G.t * 1.6 + c * 14; if (a <= 0) return; }
    const k = Math.cos(spin), back = k < 0, im = GFXX.floppy(back), w = Math.max(3, Math.round(IW(im) * Math.abs(k) * grow)), h = Math.round(IH(im) * grow);
    const bob = Math.round(Math.sin(G.t * 2.4) * 1.5), dx = Math.round(cx - w / 2), dy = Math.round(y + 16 - h / 2) + bob;
    const locked = !G.cleared && G.keysGot < G.keysTotal; // カギが そろうまでは うすく、のこりの かずを ひょうじ
    ctx.globalAlpha = locked ? .38 : a; ctx.drawImage(im, dx, dy, w, h); ctx.globalAlpha = 1;
    if (locked) { drawKeySprite(Math.round(cx - 9), y + 27); text('x' + (G.keysTotal - G.keysGot), Math.round(cx + 4), y + 28, '#262626'); }
    if (!G.cleared && Math.sin(G.t * 2 + 1) > .94) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(cx + 6), dy + 1, 3, 1); ctx.fillRect(Math.round(cx + 7), dy, 1, 3); }
  }
  // リンカちゃん: とおくでは ふつうの ブロック。ちかづくと とじた目、かなり ちかづくと 目が あいて こちらを おう。へんしゅう中は しょうたいが わからない
  function drawFake(e, cx, cy) {
    const hotMv = e.mv > 0; // あつがって にげている ところ: 目を 見開いて、ぶるぶる ふるえる
    const x = Math.round(e.x - 1 - cx) + (hotMv ? Math.round(Math.sin(e.t * 90) * 1.2) : 0), y = Math.round(e.y - 2 - cy) + (hotMv ? Math.round(Math.cos(e.t * 77) * 1) : 0);
    if (e.flash > 0 && Math.floor(e.flash * 40) % 2) ctx.globalAlpha = .4;
    if (e.empty) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x, y, T, T); ctx.strokeStyle = 'rgba(70,70,70,.75)'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.strokeRect(x + .5, y + .5, T - 1, T - 1); ctx.setLineDash([]); }
    else if (e.magOn || e.crkOn || e.rlOn) { /* ほんものの 磁石/ひびわれの マスが えがかれる */ }
    else if (e.mag) drawMagnet(x, y);
    else if (e.rtT) drawBlock(e.rtT, 0, x, y, true, true, undefined, 0);
    else drawBlock(TL.STONE, e.c || 0, x, y, true, true, undefined, 0);
    ctx.globalAlpha = 1;
    const bp = e.bt == null ? -1 : e.bt % 2.2, blink = !hotMv && bp >= 0 && (bp < .12 || (bp > .27 && bp < .39)); // ぱちくり(2かい まばたき)
    const look = hotMv ? 2 : blink ? 1 : 2;
    if (e.surp > 0) { // こわれる しゅんかん: びっくりした 顔(おおきな 目と、まるい 口)
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y + 3, 5, 6); ctx.fillRect(x + 9, y + 3, 5, 6); ctx.fillStyle = '#262626'; ctx.fillRect(x + 4, y + 5, 2, 2); ctx.fillRect(x + 11, y + 5, 2, 2); ctx.fillRect(x + 2, y + 2, 4, 1); ctx.fillRect(x + 10, y + 2, 4, 1); ctx.fillRect(x + 6, y + 10, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x + 7, y + 11, 2, 2); return;
    }
    if (e.rx !== undefined && e.ry !== undefined && inb(e.rx, e.ry)) { // まばたきの たびに、まねしている ブロックが きいろく ふわっと ひかる(なにも ない ときは、てんせんの わくが ひかる)
      const fl = (x) => x >= 0 && x < .32 ? 1 - x / .32 : 0, gi = Math.max(fl(bp), fl(bp - .27)), has = isBlockT(G.front[e.ry][e.rx]);
      if (gi > 0 && !has) { const gx = e.rx * T - cx, gy = e.ry * T - cy; ctx.fillStyle = 'rgba(255,224,102,' + (.32 * gi) + ')'; ctx.fillRect(gx, gy, T, T); ctx.strokeStyle = 'rgba(255,214,70,' + gi + ')'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.strokeRect(gx + .5, gy + .5, T - 1, T - 1); ctx.setLineDash([]); }
      else if (gi > 0) { const gx = e.rx * T - cx, gy = e.ry * T - cy; ctx.fillStyle = 'rgba(255,224,102,' + (.7 * gi) + ')'; ctx.fillRect(gx, gy, T, T); ctx.strokeStyle = 'rgba(255,255,255,' + gi + ')'; ctx.lineWidth = 1; ctx.strokeRect(gx + .5, gy + .5, T - 1, T - 1); ctx.fillStyle = 'rgba(255,224,102,' + (.25 * gi) + ')'; ctx.fillRect(gx - 2, gy - 2, T + 4, T + 4); }
    } // まばたきと いっしょに、まねしている ブロックが ほんの いっしゅん ひかる
    if (look === 1) { ctx.fillStyle = 'rgba(38,38,38,.32)'; ctx.fillRect(x + 3, y + 7, 4, 1); ctx.fillRect(x + 9, y + 7, 4, 1); }
    else if (look === 2) {
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + 3, y + 5, 4, 4); ctx.fillRect(x + 9, y + 5, 4, 4);
      const px = hotMv ? 1 : (e.ex || 0) > 6 ? 2 : (e.ex || 0) < -6 ? 0 : 1, py = hotMv ? 1 : (e.ey || 0) > 6 ? 2 : (e.ey || 0) < -6 ? 0 : 1;
      ctx.fillStyle = 'rgba(38,38,38,.5)'; if (hotMv) { ctx.fillStyle = 'rgba(38,38,38,.75)'; ctx.fillRect(x + 4 + px, y + 6 + py, 1, 1); ctx.fillRect(x + 10 + px, y + 6 + py, 1, 1); } else { ctx.fillRect(x + 3 + px, y + 5 + py, 2, 2); ctx.fillRect(x + 9 + px, y + 5 + py, 2, 2); }
      ctx.fillStyle = 'rgba(38,38,38,.28)'; ctx.fillRect(x + 3, y + 4, 4, 1); ctx.fillRect(x + 9, y + 4, 4, 1);
    }
  }
  function drawWorld() {
    const lv = G.level, cx = Math.round(G.cam.x + (G.sx || 0)), cy = Math.round(G.cam.y);
    const x0 = Math.max(0, Math.floor(cx / T)), x1 = Math.min(lv.w - 1, Math.floor((cx + W) / T)), y0 = Math.max(0, Math.floor(cy / T)), y1 = Math.min(lv.h - 1, Math.floor((cy + H) / T));
    drawLiftRails(cx, cy);
    if (LOOKON && !G.edit.on) LOOK.blockShadows(ctx, G, T, cx, cy, x0, x1, y0, y1, (tx, ty) => inb(tx, ty) && G.front[ty][tx] !== 0 && (!isBlockT(G.front[ty][tx]) || blockVisible(tx, ty)));
    for (const s of G.switches) drawSwitch(s, cx, cy);
    const EF = G.editFx;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = G.front[ty][tx]; if (!t) continue;
      if (EF) { const key = blkKey(tx, ty); if (EF.hide.has(key)) continue; const rc = EF.rmap.get(key);
        if (rc) { const c1 = G.col[ty][tx], p = easeOutCubic(clamp((EF.t - rc.delay) / rc.dur, 0, 1)); G.col[ty][tx] = rc.c0; drawTile(t, tx * T - cx, ty * T - cy, tx, ty); G.col[ty][tx] = c1; if (p > 0) drawBlock(t, c1, tx * T - cx, ty * T - cy, !solidCell(tx, ty - 1), !solidCell(tx, ty + 1), p < 1 ? p : undefined, tx * 7 + ty * 13); continue; } }
      drawTile(t, tx * T - cx, ty * T - cy, tx, ty);
    }
    if (EF) drawEditFx(cx, cy);
    drawLifts(cx, cy); drawDoors(cx, cy);
    // かくしたぎょう・れつは、てんせんで示す
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (const ty of G.hideRow) for (let x = 0; x < W; x += 4) ctx.fillRect(x, ty * T - cy + 7, 2, 2);
    for (const tx of G.hideCol) for (let y = 0; y < H; y += 4) ctx.fillRect(tx * T - cx + 7, y, 2, 2);
    // チェックポイントとゴール
    for (const c of G.checks) { if (c.gone) continue; const x = c.x - cx, y = c.y - cy; ctx.fillStyle = '#5B6785'; ctx.fillRect(x + 7, y + 2, 2, 14); ctx.fillStyle = c.on ? '#F5C842' : '#93A0B8'; ctx.fillRect(x + 9, y + 2, 6, 4); }
    if (LOOKON && !G.cleared) LOOK.goalGlow(ctx, G, G.flag.x - cx + 8, G.flag.y - cy + 16);
    drawGoal(G.flag.x - cx, G.flag.y - cy);
    // 取得物
    for (const k of G.pick) {
      if (k.gone || hiddenAt(Math.floor((k.x + 4) / T), Math.floor((k.y + 4) / T))) continue;
      const x = k.x - cx, y = k.y - cy + Math.round(Math.sin(G.t * 4 + k.x) * 1.5);
      if (LOOKON && k.type === 'gem') LOOK.gemGlow(ctx, G, x + 4, y + 4, k.x * .13 + k.y * .07);
      if (k.type === 'key') { drawKeySprite(Math.round(x - 1), Math.round(y + 1)); if (Math.sin(G.t * 3 + k.x) > .9) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x + 1), Math.round(y), 3, 1); ctx.fillRect(Math.round(x + 2), Math.round(y - 1), 1, 3); } continue; }
      if (k.type === 'gem') { if (EXCEL) drawShard(x + 4, y + 4, 10, true); else icon(GEM, x + 1, y + 1, '#4C9BE8', '#BFD8FF'); } else { const o = window.HD && window.HD.orb(); if (o) ctx.drawImage(o, Math.round(x + 4 - IW(o) / 2), Math.round(y + 4 - IH(o) / 2)); else icon(BOLT, x + 1, y + 1, '#F5C842'); }
    }
    // てき
    for (const e of G.enemies) {
      if (e.dead || e.hidden) continue;
      const fr = Math.floor(e.t * 4) % 2, flip = e.dir > 0;
      if (e.type === 'fake') { drawFake(e, cx, cy); continue; }
      const name = e.type === 'walker' ? (EXCEL ? 'walker' + (((G.level.world | 0) + 5) % 6) : 'walker') : e.type === 'flyer' ? 'flyer' : (e.type === 'div0' || e.type === 'autofill' || e.type === 'shuffler' || e.type === 'circ' || e.type === 'condfmt' || e.type === 'bucket') ? (EXCEL ? (e.type === 'autofill' && e.c !== undefined ? 'autofill' + e.c : e.type === 'bucket' ? 'bucket' + e.c : e.type) : 'walker') : 'turret';
      const fi = name === 'turret' ? (e.press > 0 || e.tele ? 1 : 0) : name === 'guard' ? 0 : fr;
      if (e.type === 'circ') { // みちすじ(うすい てんせん)
        const lp = e.loop; ctx.strokeStyle = 'rgba(47,62,107,.32)'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.strokeRect(lp.x0 * T + 8 - cx + .5, lp.y0 * T + 8 - cy + .5, (lp.x1 - lp.x0) * T, (lp.y1 - lp.y0) * T); ctx.setLineDash([]);
      }
      if (e.type === 'condfmt' || e.type === 'shuffler') { // はんい(ちかちかは、もうすぐ かわる/うごく あいず)
        const blink = e.tele ? (.5 + .5 * Math.sin(e.t * 22)) : 0, NC = ['#C9A15E', '#E8563F', '#6FD6E8', '#58B368', '#F5C842'];
        e.ranges.forEach((r, k) => {
          const rx = r.x0 * T - cx, ry = r.y0 * T - cy, rw = (r.x1 - r.x0 + 1) * T, rh = (r.y1 - r.y0 + 1) * T;
          const base = e.type === 'condfmt' ? NC[e.seq[(e.step + 1 + k) % e.seq.length]] : '#ADB9CA';
          if (e.tele) { ctx.globalAlpha = .12 + .22 * blink; ctx.fillStyle = base; ctx.fillRect(rx, ry, rw, rh); ctx.globalAlpha = 1; }
          ctx.strokeStyle = e.type === 'condfmt' ? 'rgba(112,48,160,' + (.35 + .4 * blink) + ')' : 'rgba(197,90,17,' + (.35 + .4 * blink) + ')'; ctx.lineWidth = 1; ctx.setLineDash([3, 2]); ctx.strokeRect(rx + .5, ry + .5, rw - 1, rh - 1); ctx.setLineDash([]);
          if (e.type === 'shuffler') { ctx.fillStyle = 'rgba(197,90,17,' + (.5 + .4 * blink) + ')'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.axis === 'x' ? (e.sdir > 0 ? '▶' : '◀') : (e.sdir > 0 ? '▼' : '▲'), rx + rw / 2, ry + rh / 2); }
        });
      }
      const s = EXCEL ? GFXX.enemy(name, fi, e.dir < 0) : sprite(name, fi, flip);
      const x = Math.round(e.x - (e.ox || 0) - cx) - (EXCEL ? 1 : 0), y = Math.round(e.y - (e.oy || 0) - cy) - (EXCEL ? 1 : 0);
      if (e.flash > 0 && Math.floor(e.flash * 40) % 2) ctx.globalAlpha = .4; ctx.drawImage(s, x, y); ctx.globalAlpha = 1;
      if (e.type === 'guard' && !EXCEL) { ctx.fillStyle = '#4C9BE8'; ctx.fillRect(Math.round(e.x - cx) + (e.dir > 0 ? e.w - 1 : -3), Math.round(e.y - cy), 4, e.h); }
      if (e.type === 'autofill' && e.cd < .8 && e.made < e.max && fillWindowCount(e) < e.cap) { const tg = fillTarget(e); if (tg) { ctx.globalAlpha = .35 + .3 * Math.sin(e.t * 18); ctx.fillStyle = e.c !== undefined ? AF_COL[e.c] : '#70AD47'; ctx.fillRect(tg[0] * T - cx, tg[1] * T - cy, T, T); ctx.globalAlpha = 1; ctx.strokeStyle = e.c !== undefined ? AF_COL[e.c] : '#217346'; ctx.lineWidth = 1; ctx.strokeRect(tg[0] * T - cx + .5, tg[1] * T - cy + .5, T - 1, T - 1); } }
      if (e.type === 'bucket' && e.pt > 0 && e.ptc) { const bl = .5 + .5 * Math.sin(e.t * 26); ctx.globalAlpha = .25 + .35 * bl * (e.pt / e.ptime + .4); ctx.fillStyle = AF_COL[e.c] || '#fff'; ctx.fillRect(e.ptc[0] * T - cx, e.ptc[1] * T - cy, T, T); ctx.globalAlpha = 1; }
      if (e.type === 'turret' && e.tele) { ctx.fillStyle = '#FFE27A'; ctx.fillRect(Math.round(e.x - cx) + 4, Math.round(e.y - cy) - 4, 4, 2); }
    }
    for (const b of G.bullets) dotRect(b.x - cx, b.y - cy, 4, 4, '#E8563F');
    // 主人公は丸めていないカメラ位置で描く(カメラと主人公を別々に丸めると、歩くたびに1pxずつ揺れてガクガクして見えるため)
    if (LOOKON && !G.edit.on && !G.p.dead) { // エナーの 足もとの かげ(地面までの きょりで ちいさく うすく)
      const p = G.p, tx = Math.floor((p.x + p.w / 2) / T); let gy = -1;
      for (let ty = Math.max(0, Math.floor((p.y + p.h - 1) / T)); ty < Math.floor((p.y + p.h) / T) + 7; ty++) if (solidCell(tx, ty)) { gy = ty * T; break; }
      if (gy >= 0) LOOK.contact(ctx, G, p.x + p.w / 2 - cx, gy - cy, Math.max(0, gy - (p.y + p.h)));
    }
    drawPlayer(G.cam.x + (G.sx || 0), G.cam.y);
    for (const q of G.parts) dotRect(q.x - cx, q.y - cy, q.s || 2, q.s || 2, q.col);
    if (FXON) FX.draw(ctx, cx, cy);
    drawJudges(cx, cy); // はんていセルは、ブロックがあっても、しゅじんこうがいても、いちばん手前
    // 相棒エナー
    if (!ENER) { const p = G.p, bx = Math.round(p.x - cx - p.face * 14 + Math.sin(G.t * 3) * 1), by = Math.round(p.y - cy - 12 + Math.sin(G.t * 4) * 2); if (EXCEL) ctx.drawImage(GFXX.bird(p.face < 0), bx - 1, by - 1); else if (SOLID) ctx.drawImage(GFX.bird(p.face < 0), bx - 1, by - 1); else ctx.drawImage(sprite('bird', 0, p.face < 0), bx, by); }
  }
  const ENER_PAL = { W: '#FFFFFF', S: '#C6D3F0', U: '#4F7FE0', V: '#8FB0F5', O: '#F29B3A', e: '#1F2A44', f: '#E8663A' };
  const enerCache = {};
  function enerImg(name, flip) {
    if (EXCEL) return GFXX.ener(name, flip);
    const k = name + (flip ? 1 : 0); return enerCache[k] || (enerCache[k] = GFX.gridSprite(GFX.enerGrid(name, ENER_PAL), flip));
  }
  function drawEner(cx, cy) { // しゅじんこうエナー
    const p = G.p, seq = ['idle', 'up', 'idle', 'down']; // はばたきの 4コマ: よこ→うえ→よこ→した
    const fr = (hz) => seq[Math.floor(G.t * hz) % 4];
    let name = 'idle';
    if (p.stun > 0) name = 'hurt'; else if (p.hovering) name = fr(22); else if (!p.ground) name = p.vy < -40 ? fr(18) : fr(12); else if (Math.abs(p.vx) > 25) name = fr(13);
    const bob = p.ground && Math.abs(p.vx) <= 25 ? Math.round(Math.sin(G.t * 4) * 1) : 0;
    const im = enerImg(name, p.face < 0), iw = IW(im), ih = IH(im), sq = p.dead ? 0 : (p.squash || 0) + (FXON ? FX.squash : 0);
    const sw = Math.round(iw * (1 + sq * .45)), sh = Math.round(ih * (1 - sq * .45)); // つぶれる(着地)・のびる(ジャンプ)。足もとをそろえて 描く
    const ex = Math.round(p.x - 3 - cx) - ((sw - iw) >> 1), ey = Math.round(p.y - 1 - cy) + bob + (ih - sh);
    if (sw === iw && sh === ih) ctx.drawImage(im, ex, ey); else ctx.drawImage(im, ex, ey, sw, sh);
    if (p.hovering) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(Math.round(p.x + 2 - cx), Math.round(p.y + p.h + 2 - cy), 6, 1); ctx.fillRect(Math.round(p.x + 4 - cx), Math.round(p.y + p.h + 4 - cy), 2, 1); }
  }
  // 改ページプレビュー: 見える所は あおい枠。そのほかは グレーのセル。ゴール・かけらは うっすら ひかり、近い てきは ふちに ちかちか
  let fogCv = null;
  function drawFog() {
    const cx = Math.round(G.cam.x + (G.sx || 0)), cy = Math.round(G.cam.y), rs = fogRects();
    if (!fogCv) { fogCv = document.createElement('canvas'); fogCv.width = W; fogCv.height = H; }
    const g = fogCv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    g.fillStyle = '#BDBDBD'; g.fillRect(0, 0, W, H); g.fillStyle = '#AFAFAF';
    for (let x = -(((cx % T) + T) % T); x < W; x += T) g.fillRect(x, 0, 1, H);
    for (let y = -(((cy % T) + T) % T); y < H; y += T) g.fillRect(0, y, W, 1);
    g.fillStyle = 'rgba(120,120,120,.35)'; g.font = '700 22px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ページ 1', W / 2, H / 2 + 4);
    g.globalCompositeOperation = 'destination-out';
    for (const r of rs) g.fillRect(r.x0 * T - cx, r.y0 * T - cy, (r.x1 - r.x0 + 1) * T, (r.y1 - r.y0 + 1) * T);
    ctx.drawImage(fogCv, 0, 0);
    ctx.strokeStyle = G.zoomT > 0 ? '#5B9BD5' : '#1F5BB5'; ctx.lineWidth = 2;
    for (const r of rs) ctx.strokeRect(r.x0 * T - cx + 1, r.y0 * T - cy + 1, (r.x1 - r.x0 + 1) * T - 2, (r.y1 - r.y0 + 1) * T - 2);
    // うっすら ひかる ゴールと かけら(見えない所だけ)
    const hid = (px, py) => !cellVisible(Math.floor(px / T), Math.floor(py / T));
    ctx.save(); ctx.globalAlpha = .35 + .2 * Math.sin(G.t * 3);
    if (EXCEL && hid(G.flag.x + 8, G.flag.y + 8)) { const im = GFXX.floppy(false); ctx.drawImage(im, Math.round(G.flag.x + 8 - IW(im) / 2 - cx), Math.round(G.flag.y + 8 - IH(im) / 2 - cy)); }
    for (const k of G.pick) { if (k.type !== 'gem' || k.got || k.gone || !hid(k.x + 4, k.y + 4)) continue; if (EXCEL) { const im = GFXX.shard(); ctx.drawImage(im, Math.round(k.x + 4 - IW(im) / 2 - cx), Math.round(k.y + 4 - IH(im) / 2 - cy)); } else { ctx.fillStyle = '#4C9BE8'; ctx.fillRect(Math.round(k.x - cx), Math.round(k.y - cy), 8, 8); } }
    ctx.restore();
    // ふちの ちかちか: 見えない ところの てきが ちかいとき、あおい枠のふちに あかい しるし
    const fr = fogFrame(), fx0 = fr.x0 * T - cx, fy0 = fr.y0 * T - cy, fx1 = (fr.x1 + 1) * T - cx, fy1 = (fr.y1 + 1) * T - cy;
    if (Math.sin(G.t * 10) > -.2) for (const e of G.enemies) {
      if (e.dead || e.hidden || e.type === 'fake' || (e.type === 'moji' && !e.awake)) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2; if (cellVisible(Math.floor(ex / T), Math.floor(ey / T))) continue;
      const sx = ex - cx, sy = ey - cy; if (sx > fx0 - 6 * T && sx < fx1 + 6 * T && sy > fy0 - 5 * T && sy < fy1 + 5 * T) {
        const mx = Math.min(fx1 - 7, Math.max(fx0 + 7, sx)), my = Math.min(fy1 - 7, Math.max(fy0 + 7, sy));
        ctx.fillStyle = '#E8563F'; ctx.beginPath(); ctx.moveTo(mx, my - 5); ctx.lineTo(mx + 5, my + 4); ctx.lineTo(mx - 5, my + 4); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - .5, my - 2, 1, 4); ctx.fillRect(mx - .5, my + 3, 1, 1);
      }
    }
  }
  function drawPlayer(cx, cy) {
    const p = G.p;
    if (p.dead) { // とんでいく しゅじんこう(くるくる まわる)
      if (p.why === 'fall') return;
      const mx = p.x + 5 - cx, my = p.y + 7 - cy; ctx.save(); ctx.translate(Math.round(mx), Math.round(my)); ctx.rotate(p.rot); ctx.translate(-Math.round(mx), -Math.round(my));
      drawPlayerBody(cx, cy);
      ctx.restore(); return;
    }
    drawPlayerBody(cx, cy);
  }
  function drawPlayerBody(cx, cy) {
    const p = G.p;
    if (p.inv > 0 && Math.floor(p.inv * 20) % 2) return;
    if (ENER) { drawEner(cx, cy); return; }
    let name = 'idle0';
    if (p.stun > 0) name = 'hurt';
    else if (p.atkT > 0) name = p.atkT > .13 ? 'windup' : 'swing';
    else if (!p.ground) name = p.vy < -40 ? 'rise' : p.vy > 40 ? 'fall' : 'takeoff';
    else if (Math.abs(p.vx) > 25) name = ['walk0', 'walk1', 'walk2', 'walk3'][Math.floor(p.anim * 10) % 4];
    else name = Math.floor(G.t * 1.6) % 2 ? 'idle2' : 'idle0';
    const sq = p.squash, sx = 1 + Math.abs(sq) * .0, sy = 1;
    void sx; void sy;
    const x = Math.round(p.x - 3 - cx), y = Math.round(p.y - 2 - cy);
    if (EXCEL) ctx.drawImage(GFXX.hero(name, p.face < 0), x - 1, y - 1); else if (SOLID) ctx.drawImage(GFX.hero(name, p.face < 0), x - 1, y - 1); else ctx.drawImage(heroSprite(name, p.face < 0), x, y);
    if (p.dashT > 0) { ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 1; i < 4; i++) ctx.fillRect(x + 3 - p.face * i * 6, y + 5, 6, 8); }
    if (p.atkT > 0) { // レンチのこ
      const b = attackBox(), prog = 1 - p.atkT / .22; ctx.fillStyle = '#D5DBE6';
      if (p.pogo) { ctx.fillRect(Math.round(b.x - cx) + 2, Math.round(b.y - cy), 8, 3 + Math.round(prog * 8)); }
      else { const len = Math.round(6 + prog * 14); ctx.fillRect(Math.round(p.face > 0 ? b.x - cx : b.x + b.w - cx - len), Math.round(b.y - cy) + 2, len, 3); ctx.fillStyle = '#93A0B8'; ctx.fillRect(Math.round(p.face > 0 ? b.x - cx + len - 3 : b.x + b.w - cx - len), Math.round(b.y - cy) + 2, 3, 10); }
    }
  }
  function drawHUD() {
    return; // HUDは、ウィンドウのリボンにだす(キャンバスにはかかない)
    const X = EXCEL; // Excelふう: しろいいた(コメントのような)のうえに、くらいいろでかく
    if (X) { ctx.save(); ctx.translate(GFXX.HW + 2, GFXX.HH + 2); const ph = (G.level.tools.length ? 33 : 24) + (G.filter !== null ? 9 : 0); ctx.fillStyle = '#F3F3F3'; ctx.fillRect(0, 0, 88, ph); ctx.fillStyle = '#ABABAB'; ctx.fillRect(0, 0, 88, 1); ctx.fillRect(0, ph - 1, 88, 1); ctx.fillRect(0, 0, 1, ph); ctx.fillRect(87, 0, 1, ph); }
    const ink = X ? '#262626' : '#fff', sub = X ? '#595959' : '#D5DBE6';
    // ハート
    for (let i = 0; i < 3; i++) icon(HEART, 6 + i * 7, 6, i < G.p.hp ? '#E8563F' : (X ? '#D0D0D0' : '#2F3752'));
    // エナジー(なおせないステージではでさない)
    if (G.level.tools.length) {
      ctx.fillStyle = X ? '#7F7F7F' : '#1F2A44'; ctx.fillRect(5, 15, 62, 7); ctx.fillStyle = X ? '#FFFFFF' : '#5B6785'; ctx.fillRect(6, 16, 60, 5);
      ctx.fillStyle = G.energy < minCost() ? '#E8563F' : (X ? '#70AD47' : '#F5C842'); ctx.fillRect(6, 16, Math.round(60 * G.energy / Math.max(1, G.maxE)), 5);
      icon(BOLT, 70, 14, X ? '#C99A1E' : '#F5C842'); text(Math.floor(G.energy), 77, 16, ink);
    }
    // ほうせき
    const gy = G.level.tools.length ? 25 : 16;
    const ng = G.level.gems.length;
    if (X && ng <= 5 && ng > 0) for (let i = 0; i < ng; i++) sigmaTile(6 + i * 11, gy - 1, 9, i < G.gems);
    else if (ng) { if (X) sigmaTile(6, gy - 1, 9, true); else icon(GEM, 6, gy, '#4C9BE8', '#BFD8FF'); text(G.gems + '/' + ng, X ? 17 : 13, gy + 1, ink); }
    if (G.filter !== null) { icon(FUNNEL, 6, gy + 9, ink); ctx.fillStyle = COLORS[G.filter].hex; ctx.fillRect(15, gy + 9, 6, 5); if (X) { ctx.fillStyle = '#7F7F7F'; ctx.fillRect(15, gy + 9, 6, 1); ctx.fillRect(15, gy + 13, 6, 1); } }
    text(Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0'), 42, gy + 1, sub);
    if (X) ctx.restore();
  }
  const FUNNEL = ['1111111', '.11111.', '..111..', '..111..', '...1...'];
  function drawEditOverlay() {
    const E = G.edit, cx = Math.round(G.cam.x), cy = Math.round(G.cam.y);
    ctx.fillStyle = EXCEL ? 'rgba(33,115,70,.18)' : 'rgba(255,255,255,.12)';
    for (let x = -(cx % T); x < W; x += T) ctx.fillRect(x, 0, 1, H);
    for (let y = -(cy % T); y < H; y += T) ctx.fillRect(0, y, W, 1);
    const box = (r, col) => { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect(r.x0 * T - cx + .5, r.y0 * T - cy + .5, (r.x1 - r.x0 + 1) * T - 1, (r.y1 - r.y0 + 1) * T - 1); };
    if (E.step === 1 && E.src) box(E.src, '#4C9BE8');                       // きりとりもと・いれかえもと
    if (E.srcCell) box({ x0: E.srcCell[0], y0: E.srcCell[1], x1: E.srcCell[0], y1: E.srcCell[1] }, '#F5C842'); // いろコピーもと
    const d = toolDef();
    const plan = previewPlan();
    if (plan) {
      const ok = plan.ok, col = ok ? '#8FD18A' : '#E8563F';
      if (plan.cols) for (const x of plan.cols) { ctx.fillStyle = ok ? 'rgba(143,209,138,.3)' : 'rgba(232,86,63,.3)'; ctx.fillRect(x * T - cx, 0, T, H); ctx.fillStyle = col; ctx.fillRect(x * T - cx, 0, 1, H); ctx.fillRect(x * T - cx + T - 1, 0, 1, H); }
      if (plan.rects) for (const r of plan.rects) { if (!plan.pre) { ctx.fillStyle = ok ? 'rgba(143,209,138,.16)' : 'rgba(232,86,63,.16)'; ctx.fillRect(r.x0 * T - cx, r.y0 * T - cy, (r.x1 - r.x0 + 1) * T, (r.y1 - r.y0 + 1) * T); } box(r, plan.pre ? '#fff' : col); }
      if (plan.hl) for (const [x, y] of plan.hl) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x * T - cx + 1, y * T - cy + 1, T - 2, T - 2); }
      if (plan.ghost) for (const g of plan.ghost) drawBlock(g.t, g.c, g.x * T - cx, g.y * T - cy, true, true, .65);
      if (!plan.pre && plan.cost !== undefined) { const r = (plan.rects && plan.rects[plan.rects.length - 1]) || { x0: plan.cols ? plan.cols[0] : 0, y0: 1 }; text(plan.cost, r.x0 * T - cx + 2, Math.max(2, r.y0 * T - cy - 7), ok ? '#fff' : '#E8563F'); }
      if (!ok && plan.msg) E.hint = plan.msg; else E.hint = '';
    } else if (d && (d.mode === 'col' || E.cursor) && !E.sel && !E.pan) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(E.cursor[0] * T - cx + .5, E.cursor[1] * T - cy + .5, T - 1, T - 1); E.hint = '';
    }
  }
  // Excelのリボン(がめんのうえ): ライフ・コスト・Σ・タイム・ボタンを、リボンのグループのみた目で
  const RB = { hp: -1, cost: -1, max: -1, gems: -1, ng: -1, time: '', play: null, mute: null, edit: null };
  function updateRibbon() {
    const rib = $('#ribbon'); if (!rib) return;
    const play = G.mode === 'play' && !!G.level;
    if (RB.play !== play) { RB.play = play; rib.classList.toggle('idle', !play); }
    if (!play) return;
    if (RB.hp !== G.p.hp) { RB.hp = G.p.hp; let h = ''; for (let i = 0; i < 3; i++) h += '<i class="hp' + (i < G.p.hp ? ' on' : '') + '">♥</i>'; $('#rb-hearts').innerHTML = h; }
    const has = G.level.tools.length > 0; $('#rb-g-cost').style.display = has ? '' : 'none';
    const e = practice ? '∞' : Math.floor(G.energy);
    if (has && (RB.cost !== e || RB.max !== G.maxE)) { RB.cost = e; RB.max = G.maxE; $('#rb-bar').firstElementChild.style.width = practice ? '100%' : (100 * G.energy / Math.max(1, G.maxE)) + '%'; $('#rb-bar').classList.toggle('low', !practice && G.energy < minCost()); $('#rb-cost').textContent = e; }
    const ng = G.level.gems.length; $('#rb-g-sigma').style.display = ng ? '' : 'none';
    if (RB.gems !== G.gems || RB.ng !== ng) { RB.gems = G.gems; RB.ng = ng; let h = ''; if (ng <= 5) for (let i = 0; i < ng; i++) h += '<i class="sg' + (i < G.gems ? ' on' : '') + '"></i>'; else h = '<i class="sg on"></i><b>' + G.gems + '/' + ng + '</b>'; $('#rb-sigma').innerHTML = h; }
    const t = Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0'); if (RB.time !== t) { RB.time = t; $('#rb-time').textContent = t; }
    const sid = String(G.level.id).replace(/-/g, 'ー'); if (RB.stage !== sid) { RB.stage = sid; $('#rb-stage').textContent = sid; }
    const hasEdit = !$('#btn-edit').classList.contains('hide'); if (RB.edit !== hasEdit) { RB.edit = hasEdit; $('#rb-edit').style.display = hasEdit ? '' : 'none'; $('#lb-edit').style.display = hasEdit ? '' : 'none'; }
    const mu = $('#btn-mute').textContent; if (RB.mute !== mu) { RB.mute = mu; $('#rb-mute').innerHTML = mu + '<span class="lbl"> 音</span>'; $('#lb-mute').textContent = mu + ' 音'; }
  }
  // いまのモード(なおす=書ける / 手=画面いどう)を、画面のそとの リボンに アイコンで出し、画面のわくの色もかえる
  // 編集中は、「はばたき」ボタンが「終わる」ボタンになる。なおした直後は、ボタンが ゆっくり ふくらんだり ちぢんだりして、めだつ
  const jumpBtn = document.querySelector('[data-btn="jump"]');
  let modeMark = '';
  function updateModeMark() {
    if (jumpBtn) { const ed = G.mode === 'play' && G.edit.on; jumpBtn.classList.toggle('endmode', ed); jumpBtn.classList.toggle('done', ed);
      const foot = $('#editfoot'), acts = document.querySelector('#touch .acts');
      if (ed && jumpBtn.parentNode !== foot) foot.insertBefore(jumpBtn, $('#e-done')); else if (!ed && acts && jumpBtn.parentNode !== acts) acts.append(jumpBtn); jumpBtn.classList.toggle('pulse', ed && !!G.edit.did); const t = ed ? '終わる' : 'はばたき'; if (jumpBtn.textContent !== t) jumpBtn.textContent = t; }
    const m = G.mode === 'play' && G.edit.on ? (G.edit.pan ? 'pan' : 'draw') : ''; if (m === modeMark) return; modeMark = m;
    document.body.classList.toggle('m-pan', m === 'pan'); document.body.classList.toggle('m-draw', m === 'draw');
    const g = $('#rb-g-mode'), i = $('#rb-mode'); if (g) g.style.display = m ? '' : 'none'; if (i) { i.textContent = m === 'pan' ? '✋' : '✎'; i.className = m; i.title = m === 'pan' ? '移動モード(画面を動かす)' : '書き込みモード'; }
  }
  // 編集の 動きの とちゅう(まだ 先の編集が のこっている あいだ)は、その「あとの すがた」を 画面に 見せる
  function render() {
    const F = G.editFx, V = F && F.view; if (!F || !G.level) { render0(); return; }
    const sv = { front: G.front, col: G.col, lock: G.lock, filter: G.filter, inset: G.inset, split: G.split, areas: G.areas, zoomT: G.zoomT }, lcs = G.lifts.map((L) => L.col);
    if (V) { G.front = V.front; G.col = V.col; G.lock = V.lock; G.filter = V.filter; G.inset = V.inset; G.split = V.split; G.areas = V.areas; G.zoomT = V.zt || 0; if (V.lc) V.lc.forEach((c, i) => { if (G.lifts[i]) G.lifts[i].col = c; }); }
    for (const l of F.lifts || []) if (!l.fx && G.lifts[l.i]) G.lifts[l.i].col = l.c0; // とどくまでは、もとの いろ
    try { render0(); } finally { Object.assign(G, sv); G.lifts.forEach((L, i) => { L.col = lcs[i]; }); }
  }
  function render0() {
    if (!G.level) return;
    updateRibbon(); updateModeMark();
    const shk = Math.max(G.shake, FXON ? FX.shake : 0); G.sx = (shk && !G.edit.on) ? (vr() - .5) * shk : 0;
    const sg = splitGeom();
    if (sg) drawSplit(sg); else {
    const zm = FXON && !G.edit.on && G.mode === 'play' && Math.abs(FX.zoom - 1) > .0005; // 演出のカメラズーム(プレイ中だけ。HUDは かけない)
    if (zm) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(FX.zoom, FX.zoom); ctx.translate(-W / 2, -H / 2); }
    drawBackground();
    if (G.edit.on) { ctx.fillStyle = (EXCEL && GFXX.hasFar && GFXX.hasFar(G.level)) ? 'rgba(11,18,38,.4)' : 'rgba(11,18,38,.63)'; ctx.fillRect(0, 0, W, H); } // 編集中: 背景だけ暗く。ブロックや仕掛けは、明るいまま
    drawWorld();
    if (LOOKON && !G.edit.on && G.mode === 'play') LOOK.light(ctx, G);
    if (G.fog) drawFog(); if (zm) ctx.restore(); }
    if (EXCEL) GFXX.frame(ctx, G, G.level, W, H);
    if (FXON && FX.tintA > .002) { ctx.globalAlpha = Math.min(.4, FX.tintA); ctx.fillStyle = FX.tintCol; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } // 演出の色あい(クリアで ほんのり など)
    const fl = Math.max(G.flash, FXON ? FX.flash : 0); if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, fl * 1.2) + ')'; ctx.fillRect(0, 0, W, H); }
    if (G.edit.on) { drawEditOverlay(); drawSplitMark(); UI.helpText(); }
    if (G.xpl && G.xpl.on) drawXplOverlay();
    drawInset(); drawEditFxScreen();
    drawHUD();
    if (G.p.dead) drawMiss();
  }
  // なおす中: 分割したときの 見た目(固定する半分に 色と「固定」、もう半分は「エナーを追う」)
  function drawSplitMark() {
    const g = splitGeom(true); if (!g) return; const S = G.split, v = S.dir === 'v';
    ctx.save(); ctx.fillStyle = 'rgba(245,200,66,.16)'; ctx.fillRect(g.o.ox, g.o.oy, g.pw, g.ph);
    ctx.fillStyle = 'rgba(8,14,32,.28)'; ctx.fillRect(g.e.ox, g.e.oy, g.pw, g.ph);
    ctx.strokeStyle = '#F5C842'; ctx.lineWidth = 3; ctx.strokeRect(g.o.ox + 1.5, g.o.oy + 1.5, g.pw - 3, g.ph - 3);
    ctx.fillStyle = '#F5C842'; if (v) ctx.fillRect(0, H / 2 - 1, W, 2); else ctx.fillRect(W / 2 - 1, 0, 2, H);
    ctx.font = 'bold 7px sans-serif'; ctx.textBaseline = 'top'; const tag = (x, y, t, bg, fg) => { const w = ctx.measureText(t).width + 8; ctx.fillStyle = bg; ctx.fillRect(x, y, w, 11); ctx.fillStyle = fg; ctx.fillText(t, x + 4, y + 2); };
    tag(g.o.ox + 5, g.o.oy + 5, '📌 固定（いまの画面のまま）', '#F5C842', '#222'); tag(g.e.ox + 5, g.e.oy + 5, 'エナーを追う', 'rgba(31,42,68,.9)', '#fff');
    ctx.restore();
  }
  // 画面分割: 1つは エナーを追い、もう1つは えらんだ場所を、うごかずに うつす
  function drawSplit(g) {
    const lv = G.level, S = G.split, sv = { x: G.cam.x, y: G.cam.y };
    const other = { x: clamp(S.fx || 0, 0, Math.max(0, lv.w * T - g.pw)), y: clamp(S.fy || 0, 0, Math.max(0, lv.h * T - g.ph)) };
    const panes = [{ p: g.o, cam: other }, { p: g.e, cam: sv }];
    for (const q of panes) {
      ctx.save(); ctx.beginPath(); ctx.rect(q.p.ox, q.p.oy, g.pw, g.ph); ctx.clip(); ctx.translate(q.p.ox, q.p.oy);
      G.cam.x = Math.round(q.cam.x); G.cam.y = Math.round(q.cam.y);
      try { drawBackground(); drawWorld(); if (G.fog) drawFog(); } finally { G.cam.x = sv.x; G.cam.y = sv.y; ctx.restore(); }
    }
    ctx.fillStyle = '#F5C842'; if (S.dir === 'v') ctx.fillRect(0, H / 2 - 1, W, 2); else ctx.fillRect(W / 2 - 1, 0, 2, H);
  }
  // 小窓: えらんだ はんいを、すみに 0.5ばいで うつす(うごいている ようすが 見える)。見るだけ
  function drawInset() {
    const I = G.inset; if (!I) return;
    const EFi = G.editFx && G.editFx.inset, pop = EFi ? Math.max(.05, easeOutBack(clamp((G.editFx.t - EFi.delay) / EFi.dur, 0, 1))) : 1;
    if (pop !== 1) { ctx.save(); const bw0 = Math.round((I.x1 - I.x0 + 1) * T * .5), bh0 = Math.round((I.y1 - I.y0 + 1) * T * .5); ctx.translate(W - bw0 - 5 + bw0 / 2, 5 + bh0 / 2); ctx.scale(pop, pop); ctx.translate(-(W - bw0 - 5 + bw0 / 2), -(5 + bh0 / 2)); try { drawInset0(I); } finally { ctx.restore(); } return; }
    drawInset0(I);
  }
  function drawInset0(I) {
    const k = .5, rx = I.x0 * T, ry = I.y0 * T, rw = (I.x1 - I.x0 + 1) * T, rh = (I.y1 - I.y0 + 1) * T, bw = Math.round(rw * k), bh = Math.round(rh * k), bx = W - bw - 5, by = 5;
    const sv = { x: G.cam.x, y: G.cam.y, sx: G.sx };
    ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip(); ctx.translate(bx, by); ctx.scale(k, k);
    G.cam.x = rx; G.cam.y = ry; G.sx = 0;
    try { drawBackground(); drawWorld(); } finally { G.cam.x = sv.x; G.cam.y = sv.y; G.sx = sv.sx; ctx.restore(); }
    ctx.strokeStyle = '#F5C842'; ctx.lineWidth = 2; ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.save(); ctx.strokeStyle = 'rgba(245,200,66,.9)'; ctx.lineWidth = 1; ctx.setLineDash([3, 2]); ctx.strokeRect(Math.round(rx - sv.x) + .5, Math.round(ry - sv.y) + .5, rw - 1, rh - 1); ctx.restore(); // うつしている はんい
  }
  // 「ミス…」の画面: くらくなって、よこからバンドが すべりこみ、文字が ぽんと はずむ
  function drawMiss() {
    const t = G.p.deadT || 0, e = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    ctx.fillStyle = 'rgba(20,26,46,' + (.55 * e(t / .35)) + ')'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .9); g.addColorStop(0, 'rgba(232,86,63,0)'); g.addColorStop(1, 'rgba(232,86,63,' + (.4 * e(t / .3)) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const k = e((t - .25) / .3), fade = Math.min(1, Math.max(0, (G.p.dead) / .25)); if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = fade;
    const bh = 54, by = Math.round(H / 2 - bh / 2 - 6), bw = Math.round(W * k);
    ctx.fillStyle = 'rgba(31,42,68,.92)'; ctx.fillRect(0, by, bw, bh); ctx.fillStyle = '#E8563F'; ctx.fillRect(0, by, bw, 2); ctx.fillRect(0, by + bh - 2, bw, 2);
    const tt = Math.max(0, t - .45), pop = 1 + .35 * Math.max(0, 1 - tt * 5) * Math.cos(tt * 25); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (t > .45) {
      ctx.save(); ctx.translate(W / 2, by + 20); ctx.scale(pop, pop); ctx.font = '700 24px system-ui, sans-serif'; ctx.fillStyle = '#E8563F'; ctx.fillText('ミス…', 1, 2); ctx.fillStyle = '#fff'; ctx.fillText('ミス…', 0, 0); ctx.restore();
      ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#D5DBE6'; ctx.fillText(MISS_TEXT[G.p.why] || '', W / 2, by + 42);
    }
    ctx.restore();
  }

  // ===== い力 =====
  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowUp: 'up', KeyW: 'up',
  };
  // デバイス(キーボード・タッチ)の入力は、ぜんぶ ここから GameInput(input.js)へ。ゲーム内時間への ならべなおしは そちらで ぎょうう
  function press(name, v) {
    if (name === 'edit') { if (v) toggleEdit(); return; }
    GameInput.push(name, v);
  }
  function toggleEdit() { if (G.mode === 'play') setEdit(!G.edit.on); }
  addEventListener('keydown', (e) => {
    if (e.repeat) return; audio();
    if (G.mode === 'opening') { if (e.code === 'Escape') OP.finish(); else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') { e.preventDefault(); OP.advance(); } return; }
    if (G.mode !== 'play') return;
    if (G.xpl.on) { if (e.code === 'Escape' || e.code === 'KeyH') { e.preventDefault(); setExplain(false); } return; }
    if (e.code === 'KeyH' && !G.edit.on) { e.preventDefault(); setExplain(true); return; }
    if (G.edit.on) {
      const E = G.edit;
      if (e.code === 'KeyE' || e.code === 'Tab' || e.code === 'Escape') { e.preventDefault(); setEdit(false); return; }
      if (e.code === 'KeyZ') { undoEdit(); return; }
      if (e.code === 'KeyY') { redoEdit(); return; }
      if (e.code === 'BracketLeft' || e.code === 'BracketRight') { const tabs = UI.tabsOf(); const i = tabs.indexOf(E.tab); UI.pickTab(tabs[(i + (e.code === 'BracketRight' ? 1 : tabs.length - 1)) % tabs.length]); return; }
      const n = parseInt(e.key, 10); if (n >= 1 && n <= 9) { const list = UI.toolsOfTab(E.tab); if (list[n - 1]) UI.pickTool(list[n - 1].id); return; }
      const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[e.code];
      if (mv) { e.preventDefault(); E.cursor = [clamp(E.cursor[0] + mv[0], 0, G.level.w - 1), clamp(E.cursor[1] + mv[1], 0, G.level.h - 1)]; E.hover = null; kbMoved = true; return; }
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); kbSpace(); }
      return;
    }
    if (KEYS[e.code]) { e.preventDefault(); press(KEYS[e.code], true); return; }
    if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyK') { e.preventDefault(); press('jump', true); }
    else if (e.code === 'KeyX' || e.code === 'KeyJ') press('attack', true);
    else if (e.code === 'KeyC' || e.code === 'KeyL' || e.code === 'ShiftLeft') press('dash', true);
    else if (e.code === 'KeyE' || e.code === 'Tab') { e.preventDefault(); toggleEdit(); }
    else if (e.code === 'KeyR') UI.restart();
  });
  addEventListener('keyup', (e) => {
    if (KEYS[e.code]) press(KEYS[e.code], false);
    if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyK') press('jump', false);
  });
  addEventListener('blur', () => { GameInput.blur(); });
  // タッチボタン
  document.querySelectorAll('[data-btn]').forEach((b) => {
    const name = b.dataset.btn;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); if (name === 'jump' && G.mode === 'play' && G.edit.on) { setEdit(false); return; } b.setPointerCapture(e.pointerId); b.classList.add('on'); press(name, true); });
    const up = (e) => { b.classList.remove('on'); press(name, false); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // なおす: ポインタではんいをえらぶ・タップする
  function toWorld(e) {
    const r = cv.getBoundingClientRect(), s = r.width / W;
    const px = (e.clientX - r.left) / s + Math.round(G.cam.x), py = (e.clientY - r.top) / s + Math.round(G.cam.y);
    return { px, py, tx: clamp(Math.floor(px / T), 0, G.level.w - 1), ty: clamp(Math.floor(py / T), 0, G.level.h - 1) };
  }
  let dragging = false, panLast = null, tapMode = false, dragEv = null, kbMoved = false;
  // なおす中: はんいを ドラッグして 画面の ふち(や 外)に ちかづくと、画面が おいかけて スクロールする。キーボードの カーソルが 画面の そとへ いくときも おいかける
  function editAutoScroll(dt) {
    const E = G.edit, pb = panBounds(); let moved = false;
    if (dragging && dragEv && !panLast) {
      const r = cv.getBoundingClientRect(), s = r.width / W, px = (dragEv.clientX - r.left) / s, py = (dragEv.clientY - r.top) / s, M = 22, sp = 150;
      const f = (v, max) => v < M ? -Math.min(2, (M - v) / M) : v > max - M ? Math.min(2, (v - (max - M)) / M) : 0;
      const dx = f(px, W) * sp * dt, dy = f(py, H) * sp * dt;
      if (dx || dy) { const nx = clamp(G.cam.x + dx, pb.lx, pb.hx), ny = clamp(G.cam.y + dy, pb.ly, pb.hy); if (nx !== G.cam.x || ny !== G.cam.y) { G.cam.x = nx; G.cam.y = ny; moved = true; } }
      if (moved) { const w = toWorld(dragEv); E.hover = [w.tx, w.ty]; E.cursor = [w.tx, w.ty]; if (E.sel) { E.sel.x1 = w.tx; E.sel.y1 = w.ty; } }
    }
    if (kbMoved && E.cursor) {
      const cx = E.cursor[0] * T, cy = E.cursor[1] * T, m = T, k = Math.min(1, dt * 12);
      const tx = clamp(cx - m < G.cam.x ? cx - m : (cx + T + m > G.cam.x + W ? cx + T + m - W : G.cam.x), pb.lx, pb.hx), ty = clamp(cy - m < G.cam.y ? cy - m : (cy + T + m > G.cam.y + H ? cy + T + m - H : G.cam.y), pb.ly, pb.hy);
      if (Math.abs(tx - G.cam.x) < .5 && Math.abs(ty - G.cam.y) < .5) { G.cam.x = tx; G.cam.y = ty; kbMoved = false; } else { G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k; }
    }
  }
  const RING = !!DEMO || /[?&]ring=(1|menu)/.test(location.search); // 体験版は 右クリックメニューふう(長押し)で かためる。 // 試験: なおすコマンドを リングコマンドにして、画面ながおしで よびだす。ダブルタップで 手(画面いどう)を きりかえる
  let downInfo = null, lastTap = { t: 0, x: 0, y: 0 }, pendTap = null;
  const cancelPend = () => { if (pendTap) { clearTimeout(pendTap); pendTap = null; } };
  const wantsRect = () => { const d = toolDef(), E = G.edit; return d && (d.mode === 'rect' || (d.mode === 'two' && E.step === 0) || (d.mode === 'painter' && E.step === 1)); };
  cv.addEventListener('pointerdown', (e) => {
    audio(); if (G.mode !== 'play' || !G.edit.on) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); if (RING) cancelPend();
    const E = G.edit, w = toWorld(e);
    if (E.pan) { panLast = { x: e.clientX, y: e.clientY }; return; }
    E.kb = null; E.cursor = [w.tx, w.ty]; E.hover = [w.tx, w.ty]; dragEv = e;
    if (wantsRect()) { dragging = true; tapMode = false; E.sel = { x0: w.tx, y0: w.ty, x1: w.tx, y1: w.ty }; }
    else { dragging = true; tapMode = true; E.sel = null; }
  });
  cv.addEventListener('pointermove', (e) => {
    const E = G.edit; if (G.mode !== 'play' || !E.on) return;
    if (panLast) { const s = cv.getBoundingClientRect().width / W; const pb = panBounds(); G.cam.x = clamp(G.cam.x - (e.clientX - panLast.x) / s, pb.lx, pb.hx); G.cam.y = clamp(G.cam.y - (e.clientY - panLast.y) / s, pb.ly, pb.hy); panLast = { x: e.clientX, y: e.clientY }; return; }
    dragEv = e; const w = toWorld(e); E.hover = [w.tx, w.ty]; if (!dragging) { E.cursor = [w.tx, w.ty]; return; }
    if (E.sel) { E.sel.x1 = w.tx; E.sel.y1 = w.ty; }
  });
  const endDrag = (e) => {
    const E = G.edit;
    let tap = false;
    if (RING && e && downInfo) tap = Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y) < 10 && performance.now() - downInfo.t < 300;
    if (RING && tap) { // ダブルタップ: 手(画面いどう)を きりかえる
      const n = performance.now();
      if (n - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 36) {
        lastTap.t = 0; cancelPend(); dragging = false; tapMode = false; panLast = null; E.sel = null; E.pan = !E.pan; SFX.place(); UI.refreshTools(); return;
      }
      lastTap = { t: n, x: e.clientX, y: e.clientY };
    }
    if (panLast) { panLast = null; return; }
    if (!dragging) return; dragging = false; dragEv = null;
    const tm = tapMode; tapMode = false;
    const fin = () => { pendTap = null; if (tm) { const h = E.hover; if (h) onTap(h[0], h[1]); return; } if (!E.sel) return; const r = normRect(E.sel); E.sel = null; onRectDone(r); };
    if (RING && tap) { cancelPend(); pendTap = setTimeout(fin, 300); } else fin();
  };
  // ---- リングコマンド(聖剣2ふう): ながおしで わっかが ひらく。ゆびを 目あての方向へ うごかして はなすと えらべる ----
  const Ring = (function () {
    const el = document.createElement('div'); el.id = 'ring'; el.className = 'hide'; document.body.append(el);
    let items = [], mainItems = [], sx = 0, sy = 0, hi = -1, held = false, cx0 = 0, cy0 = 0, subOf = null; let armed = false; // メニューを ひらいた指を はなすまで(はなした直後の 合成クリックも ふくめて)押しても はんのうしない。はなしたあと あらためて 押したときだけ ゆうこう
    const E = () => G.edit;
    // ?ring=menu なら、パソコンの右クリックメニューのような たてならびにする(くらべるため)
    const MENU = !!DEMO || /[?&]ring=menu/.test(location.search);
    // えらんだ道具に、もう1つ えらぶ もの(よせ→ など)が あるなら、その一覧を かえす
    function optionsOf(id) {
      const o = E().opts, mk = (list, cur, pick) => list.map(it => ({ label: it.label, icon: it.icon, color: it.color, cur: cur === it.v, run: () => { pick(it.v); UI.refreshTools(); } }));
      if (id === 'transform') return mk([{ v: 'flipH', label: '左右反転' }, { v: 'flipV', label: '上下反転' }, { v: 'rot', label: '90°回転' }], o.tf, v => { o.tf = v; });
      if (id === 'sort') return mk([{ v: 'L', label: '←よせ', icon: 'alignL' }, { v: 'R', label: 'よせ→', icon: 'alignR' }, { v: 'U', label: '↑よせ', icon: 'alignU' }, { v: 'D', label: 'よせ↓', icon: 'alignD' }], o.sort, v => { o.sort = v; });
      if (id === 'filter') return mk(COLORS.map((c, i) => ({ v: i, label: c.n, color: i })).concat([{ v: null, label: '外す' }]), G.filter, v => runPlan(planFor('filter', { fcolor: v })));
      return null;
    }
    function build() {
      items = G.level.tools.map(id => ({ id, icon: id, label: TOOL_BY[id].name, sub: TOOL_BY[id].cost, cur: E().tool === id && !E().pan, run: () => UI.pickTool(id) }));
      items.push({ label: '移動', icon: 'pan', sub: '', cur: E().pan, run: () => { E().pan = true; E().sel = null; UI.refreshTools(); } });
      items.push({ label: '書き込み', icon: 'write', sub: '', cur: !E().pan, run: () => { E().pan = false; UI.refreshTools(); } });
      items.push({ label: 'もどす', icon: 'undo', sub: '', run: () => undoEdit() });
      items.push({ label: 'やりなおし', icon: 'redo', sub: '', run: () => redoEdit() });
      items.push({ label: 'おわる', icon: 'done', sub: '', run: () => setEdit(false) });
    }
    function open(x, y) {
      build(); sx = x; sy = y; hi = -1; held = true; armed = false; subOf = null; el.innerHTML = '';
      const n = items.length, R = n <= 6 ? 86 : n <= 9 ? 108 : n <= 11 ? 130 : 165, m = R + 46;
      cx0 = Math.max(Math.min(x, innerWidth - m), Math.min(m, innerWidth / 2)); cy0 = Math.max(Math.min(y, innerHeight - m), Math.min(m, innerHeight / 2));
      mainItems = items; layout(x, y);
      el.className = 'held' + (MENU ? ' menu' : ''); SFX.editOn(); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
    }
    // いまの items を ならべる。リング=まるく / メニュー=たてに
    function layout(x, y, anchor) {
      const n = items.length;
      if (MENU) {
        const col = document.createElement('div'); col.className = 'mcol'; const W = 150, H = n * 40 + 8;
        let left, top;
        if (anchor) { left = anchor.right + 6; if (left + W > innerWidth - 4) left = Math.max(4, anchor.left - W - 6); top = Math.max(4, Math.min(anchor.top, innerHeight - H - 4)); }
        else { left = Math.max(4, Math.min(x, innerWidth - W - 4)); top = Math.max(4, Math.min(y, innerHeight - H - 4)); }
        col.style.left = left + 'px'; col.style.top = top + 'px'; col.style.width = W + 'px';
        items.forEach((it, i) => { const b = document.createElement('button'); b.className = 'ri mi' + (it.cur ? ' cur' : ''); b.dataset.i = i; fill(b, it); b.onclick = (ev) => { if (!armed && ev.detail !== 0) return; pick(it); }; it.el = b; col.append(b); });
        el.append(col);
        return;
      }
      const R = n <= 6 ? 86 : n <= 9 ? 108 : n <= 11 ? 130 : 165, cx = cx0, cy = cy0;
      el.insertAdjacentHTML('beforeend', '<div class="ring-disc" style="left:' + cx + 'px;top:' + cy + 'px;width:' + (R * 2) + 'px;height:' + (R * 2) + 'px"></div><div class="ring-center" style="left:' + cx + 'px;top:' + cy + 'px">' + (subOf ? TOOL_BY[subOf].name : '') + '</div>');
      items.forEach((it, i) => {
        const a = -Math.PI / 2 + i * 2 * Math.PI / n; it.a = a;
        const b = document.createElement('button'); b.className = 'ri' + (it.cur ? ' cur' : ''); b.style.left = cx + 'px'; b.style.top = cy + 'px'; b.style.setProperty('--x', Math.round(Math.cos(a) * R) + 'px'); b.style.setProperty('--y', Math.round(Math.sin(a) * R) + 'px'); b.style.transitionDelay = (i * 22) + 'ms';
        fill(b, it); b.onclick = (ev) => { if (!armed && ev.detail !== 0) return; pick(it); }; it.el = b; el.append(b);
      });
    }
    function fill(b, it) {
      b.innerHTML = (it.icon && ICON[it.icon] ? ICON[it.icon] : '') + '<span class="tn">' + it.label + '</span>' + (it.sub !== undefined && it.sub !== '' ? '<small>' + it.sub + '</small>' : '');
      if (it.color !== undefined) { b.style.background = COLORS[it.color].hex; b.style.color = '#1f2a44'; }
    }
    // 道具を えらんだあと、もう1つ えらぶものが あるときの 2だんめ
    function openSub(id, list) {
      const prev = mainItems.find(it => it.id === id); const r = prev && prev.el ? prev.el.getBoundingClientRect() : null;
      subOf = id; held = false; hi = -1;
      if (MENU) { el.querySelectorAll('.mcol').forEach((c, k) => { if (k > 0) c.remove(); }); items = list; layout(0, 0, r && { left: r.left, right: r.right, top: r.top }); }
      else { el.innerHTML = ''; items = list; layout(0, 0); }
      el.className = 'open' + (MENU ? ' menu' : '');
    }
    function move(x, y) {
      return; // 指が はなれるまでは、ハイライトも しない
      if (!held) return; const dx = x - sx, dy = y - sy; let k = -1;
      if (MENU) { const t = document.elementFromPoint(x, y), b = t && t.closest && t.closest('.mi'); k = b ? +b.dataset.i : -1; }
      else if (Math.hypot(dx, dy) > 24) { const a = Math.atan2(dy, dx); let best = 9; items.forEach((it, i) => { let d = Math.abs(a - it.a) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; if (d < best) { best = d; k = i; } }); }
      if (k !== hi) { hi = k; items.forEach((it, i) => it.el.classList.toggle('hi', i === k)); const c = el.querySelector('.ring-center'); if (c) c.textContent = k >= 0 ? items[k].label : ''; }
    }
    // 項目を えらぶ。小項目を もつ大項目は、とじずに 小項目を ひらく(小項目を えらんだときに はじめて とじる)
    function pick(it) {
      if (!it) { close(); return; }
      SFX.place(); const list = it.id ? optionsOf(it.id) : null; it.run();
      if (list) openSub(it.id, list); else close();
    }
    function close() { held = false; subOf = null; el.className = 'hide'; el.innerHTML = ''; items = []; }
    function release() { if (!held) return; held = false; hi = -1; items.forEach(it => it.el && it.el.classList.remove('hi')); el.classList.remove('held'); } // ひらいたときの指が はなれるまでは、えらべない(すべって ふれても はんのうしない)
    el.addEventListener('pointerdown', () => { if (!held) armed = true; }, true);
    el.addEventListener('pointerdown', (e) => { if (e.target === el || e.target.classList.contains('ring-disc')) close(); });
    return { open, move, release, close, get isOpen() { return !el.classList.contains('hide'); } };
  })();
  // ゲームの画面の中では、ブラウザ本来の右クリックメニューを出さない(入力欄だけは のこす)
  document.addEventListener('contextmenu', (e) => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) e.preventDefault(); });
  if (RING) {
    let lpTimer = null, lpPointer = null;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      if (G.mode !== 'play') return; if (Ring.isOpen) { Ring.close(); return; }
      if (e.button === 2) { if (!G.edit.on) { setEdit(true); if (!G.edit.on) return; } dragging = false; tapMode = false; panLast = null; G.edit.sel = null; downInfo = null; cancelPend(); Ring.open(e.clientX, e.clientY); return; } // パソコン: 右クリックで すぐ ひらく
      downInfo = { x: e.clientX, y: e.clientY, t: performance.now() }; clearTimeout(lpTimer); lpPointer = e.pointerId;
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* no-op */ }
      lpTimer = setTimeout(() => {
        lpTimer = null; if (G.mode !== 'play') return; const E = G.edit;
        if (!E.on) { setEdit(true); if (!G.edit.on) return; }
        dragging = false; tapMode = false; panLast = null; G.edit.sel = null; downInfo = null; cancelPend(); Ring.open(e.clientX, e.clientY);
      }, 480);
    });
    cv.addEventListener('pointermove', (e) => { if (lpTimer && downInfo && Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y) > 10) { clearTimeout(lpTimer); lpTimer = null; } Ring.move(e.clientX, e.clientY); });
    const lpEnd = () => { clearTimeout(lpTimer); lpTimer = null; Ring.release(); };
    cv.addEventListener('pointerup', lpEnd); cv.addEventListener('pointercancel', lpEnd);
  }
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', () => { dragging = false; G.edit.sel = null; panLast = null; });

  // ===== UI(DOM) =====
  // ===== データのかけら: ぜんぶ あつめると、ステージごとの「メモ」が よめる(せかいの なぞを すこしずつ とく) =====
  // ※ ものがたりの たたき台。あとから ぜんぶ かきかえられる
  const FRAG_NOTES = {
    '1-1': 'かけらは、こわれる まえの シートの きおく。ひろうと、ほんのり あたたかい。',
    '1-2': 'さいきん、だれかが あたらしい ソフトを いれたらしい。なまえは まだ わからない。',
    '1-3': 'くうちゅうで ボタンを ながおしすると、ふわり。たかい ところも ゆっくり こえられるよ。',
    '2-1': 'こわれた シートは、どれも「きれいに そろえられて」いた。まちがった ばしょに。',
    '2-2': 'ソフトは、せかいを おそうじ しようとしている…? わるぎは ないのかも しれない。',
    '3-1': 'ガラスは いろを つけると、その いろの せいしつに なる。おぼえておくと やくに たつ。',
    '3-2': 'こわれた しゅんかんの きろくに、おなじ ことばが のこっていた。「ぴかぴか」。',
    '4-1': 'ひだりと みぎが ひっくりかえった シート。まるで かがみの せかい。',
    '4-2': 'たおして、はしに する。ブロックは うごかしかた しだいで、たよれる なかまに なる。',
    '5-1': 'まもられた ブロックは、おそうじから のがれた。「ほご」は だいじな ちから。',
    '5-2': 'ほごを はずすのは、よく かんがえてから。いちど はずすと、もどせない ことも。',
    '5-3': 'よせてから ひっくりかえす。じゅんばんを かえるだけで、あたらしい みちが みえる。',
    '6-1': 'たかい ところの かけらほど、きおくが のこっている。あきらめずに のぼろう。',
    '6-2': 'とうの いちばん うえに、ソフトの ほんたいが ある…そんな うわさが ある。',
    '7-1': 'リフトは、むかし ひとが のるために つくった どうぐ。いまも まじめに うごいている。',
    '7-2': 'たかい ところへ いくには、リフトの うごきを よく みて、のるタイミングを はかる。',
    '7-3': 'ガラスの リフトは、いろを つけると はたらきが かわる。ためして みよう。',
    '7-4': 'リフトと フィルター。ふたつを あわせると、とおれなかった みちが ひらく。',
    '7-5': 'つるつる すべる リフト。あせらず、ゆっくり とまるのを まとう。',
    '7-6': 'みどりに したリフトは、ぴょんと はねる。さきに いろを かえて、あとから とおす。',
    '8-1': 'じしゃくは、かならず いちばん ちかい はがねに むかう。まっすぐ、まじめに。',
    '8-2': 'ふたつの とびら。どちらも ひらけた とき、ソフトの ひみつの ひとつが みえた。',
    '8-3': 'よこむきの じしゃく。ひっぱられる ほうこうを まず かくにんしよう。',
    '9-1': 'たおして、おとして、はしにする。ブロックの いちを かえると、みちが うまれる。',
    '9-2': 'はんてんして とおりぬける。うらがわにも、シートの ひろがりが ある。',
    '9-3': 'つくって、まもって、とおる。ソフトは、まもられた ばしょには てを だせなかった。',
    '9-4': 'ほごを はずして、はんてん。ひとつの そうさで、せかいが ひっくりかえる。',
    '10-1': 'そんざいセルは、ブロックの「いる」「いない」を しっている。みはりばんの ようだ。',
    '10-2': 'からっぽの セルと、そんざいセル。ふたつの めが そろうと、とびらが ひらく。',
    '10-3': 'いろセルは、いろを みわける。おなじ いろの ブロックだけを うけいれる。',
    '10-4': 'ブロックで リフトを うごかす。いつもと ぎゃくの はっそうが ひつよう。',
    '11-1': 'ふたつの リフトを つかいこなせたら、もう たいていの シートは こわくない。',
    '11-2': 'のぼる リフトと からっぽの セル。じゅんばんを まちがえない ことが だいじ。',
    '11-3': 'ソフトの なまえは「ぴかぴかクリーナー」。いちばん おくの シートで、まっている。',
    '12-1': 'あつい ブロックと つめたい ブロックが ぶつかると、ジュッと ぬるくなる。おそうじソフトも、ここは きれいに できなかった。',
    '12-2': 'ガラスに いろを うつすと、となりの ブロックの せいしつも かわる。ちいさな ふれあいが、せかいを かえる。',
    '12-3': 'あつさと つめたさを、つりあわせる。バランスが、こわれた シートを なおす カギらしい。',
    '13-1': '「ゼロジョさん」は、ゼロで わられて こまっている。さわると あぶないから、そっと よけて あげよう。',
    '13-2': 'フィラーマンは、ゆかを ひろげたいだけ。おせっかいだけど、わるいこだとは かぎらない。',
    '13-3': 'セルくんは、いろも かおも ちょっとずつ ちがう。ふんで あげれば、みんな おとなしくなるよ。',
    '13-4': 'リンカちゃんは、ブロックの ふりが じょうず。でも ちかづくと 目が ぱちくり するから、わかるよ。',
    '13-13': 'リンカちゃんは、じつは あつがり。あかいブロックが そばに くると、にげていく。',
  };
  const UI = {
    toastT: 0,
    toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hide'); clearTimeout(UI.toastT); UI.toastT = setTimeout(() => t.classList.add('hide'), ms || 2200); },
    // がめんの きりかえ。きりかえた直後に、紙の「列」が ひとつずつ ひらくように めくれて、あたらしい がめんが あらわれる
    transLabel: null, transInit: false,
    // info = { world, id, name }(ステージのはじまり: 名前を 大きく 見せてから ひらく) / なし = すぐに ひらく
    wipe(info) {
      let t = $('#trans');
      if (!t) { t = document.createElement('div'); t.id = 'trans'; for (let i = 0; i < 14; i++) { const c = document.createElement('i'); c.style.setProperty('--i', i); t.append(c); } const b = document.createElement('b'); for (const k of ['small', 'strong', 'span']) b.append(document.createElement(k)); t.append(b); document.body.append(t); }
      if (info) { const [a, n, m] = t.querySelectorAll('b > *'); a.textContent = 'WORLD ' + info.world; n.textContent = info.id; m.textContent = info.name; }
      t.classList.remove('go'); void t.offsetWidth; t.className = 'go' + (info ? ' lab' : ''); // ← 1フレーム目から ぜんぶ おおっているので、ちらつかない
      clearTimeout(UI.wipeT); UI.wipeT = setTimeout(() => { t.className = ''; }, info ? 3400 : 800);
    },
    show(id) {
      const cur = document.querySelector('.screen:not(.hide)'), curId = cur ? '#' + cur.id : null, first = false;
      document.querySelectorAll('.screen').forEach(s => s.classList.add('hide')); if (id) $(id).classList.remove('hide'); document.body.classList.toggle('menu', !!id); fit();
      if (!first && curId !== (id || null)) { UI.wipe(UI.transLabel); } UI.transLabel = null;
    },
    refresh() {
      const lv = G.level; $('#lvname').textContent = lv.id + ' ' + lv.name; $('#btn-edit').classList.toggle('hide', !lv.tools.length);
      UI.refreshTools();
    },
    helpText() { const E = G.edit, d = TOOL_BY[E.tool]; const t = E.pan ? 'ドラッグで画面を移動' + (RING ? '（ダブルタップで もどる）' : '') : (E.msg || E.hint || (d ? d.help : '')); const el = $('#edithelp'); if (el.textContent !== t) el.textContent = t; },
    tabsOf() { const t = new Set(); G.level.tools.forEach(id => t.add(TOOL_BY[id].tab)); return TABS.map(x => x.id).filter(id => t.has(id)); },
    toolsOfTab(tab) { return G.level.tools.map(id => TOOL_BY[id]).filter(t => t.tab === tab); },
    pickTab(tab) { const E = G.edit; E.tab = tab; const l = UI.toolsOfTab(tab); if (!l.find(t => t.id === E.tool)) UI.pickTool(l[0].id); else UI.refreshTools(); },
    pickTool(id) { const E = G.edit; E.tool = id; E.tab = TOOL_BY[id].tab; E.sel = null; E.kb = null; E.step = 0; E.src = null; E.srcCell = null; E.pan = false; E.msg = ''; UI.refreshTools(); },
    refreshTools() {
      const E = G.edit; if (!G.level) return;
      const tabs = $('#tabs'), bar = $('#tools'), opts = $('#opts'); tabs.innerHTML = ''; bar.innerHTML = ''; opts.innerHTML = '';
      UI.tabsOf().forEach((id) => {
        const b = document.createElement('button'); b.textContent = TABS.find(t => t.id === id).name; b.className = E.tab === id ? 'sel' : ''; b.onclick = () => UI.pickTab(id); tabs.appendChild(b);
      });
      UI.toolsOfTab(E.tab).forEach((t, i) => {
        const b = document.createElement('button'); b.innerHTML = '<kbd>' + (i + 1) + '</kbd>' + (ICON[t.id] || '') + '<span class="tn">' + t.name + '</span><small>' + t.cost + '</small>'; b.className = E.tool === t.id && !E.pan ? 'sel' : ''; b.onclick = () => UI.pickTool(t.id); bar.appendChild(b);
      });
      const chips = (label, items, cur, pick) => {
        const row = document.createElement('div'); row.className = 'chips'; if (label) { const l = document.createElement('span'); l.textContent = label; row.appendChild(l); }
        items.forEach(it => { const c = document.createElement('button'); c.className = 'chip' + (cur === it.v ? ' sel' : ''); c.textContent = it.label || ''; if (it.icon) c.innerHTML = ICON[it.icon] + '<span class="tn">' + it.label + '</span>'; if (it.color !== undefined) { c.style.background = COLORS[it.color].hex; c.title = COLORS[it.color].n + ': ' + COLORS[it.color].fx; c.textContent = it.label || COLORS[it.color].n; c.style.color = '#1f2a44'; } c.onclick = () => pick(it.v); row.appendChild(c); });
        opts.appendChild(row);
      };
      const colorItems = COLORS.map((c, i) => ({ v: i, color: i }));
      const o = E.opts, id = E.tool;
      if (id === 'transform') chips('', [{ v: 'flipH', label: '左右反転' }, { v: 'flipV', label: '上下反転' }, { v: 'rot', label: '90°回転' }], o.tf, v => { o.tf = v; UI.refreshTools(); });
      else if (id === 'sort') chips('', [{ v: 'L', label: '←よせ', icon: 'alignL' }, { v: 'R', label: 'よせ→', icon: 'alignR' }, { v: 'U', label: '↑よせ', icon: 'alignU' }, { v: 'D', label: 'よせ↓', icon: 'alignD' }], o.sort, v => { o.sort = v; UI.refreshTools(); });
      else if (id === 'filter') chips('残す色', colorItems.concat([{ v: null, label: '外す' }]), G.filter, v => { runPlan(planFor('filter', { fcolor: v })); UI.refreshTools(); });
      else if (id === 'splitv' || id === 'splith') { const S = G.split, v = id === 'splitv', same = !!S && S.dir === (v ? 'v' : 'h'), nm = v ? ['上', '下'] : ['左', '右'];
        chips('', [{ v: 1, label: same ? nm[S.fix === 'a' ? 0 : 1] + 'を固定中（押すと ' + nm[S.fix === 'a' ? 1 : 0] + 'に）' : (v ? '上下に分けて、上を固定' : '左右に分けて、左を固定') }], null, () => { runPlan(planFor(id, {})); UI.refreshTools(); }); }
      else if (id === 'merge') { const rl = liftRule(), RN = { purple: '紫のリフトブロックだけ', core: 'コア（紫）1つ＋おなじブロック', free: 'おなじブロックなら なんでも' };
        chips('あしばの ながさ（うごく むき）', [1, 2, 3, 4, 5, 6].map(v => ({ v, label: String(v) })), o.liftK, v => { o.liftK = v; UI.refreshTools(); });
        chips('むき', [{ v: 'auto', label: 'じどう' }, { v: 'v', label: 'たて' }, { v: 'h', label: 'よこ' }], o.liftAxis, v => { o.liftAxis = v; UI.refreshTools(); });
        if (rl !== 'core') chips('はじめの いち', [{ v: 'lo', label: 'した・ひだり' }, { v: 'hi', label: 'うえ・みぎ' }], o.liftStart, v => { o.liftStart = v; UI.refreshTools(); });
        chips('', [{ v: 1, label: 'いまのルール：' + RN[rl] }], null, () => {}); }
      else if (id === 'zoom') chips('', [{ v: 1, label: 'ズームする' }], null, v => { runPlan(planFor('zoom', {})); UI.refreshTools(); });
      if (opts.firstChild && UI._optsFor !== id) { try { opts.scrollIntoView({ block: 'nearest' }); } catch (e) {} } UI._optsFor = opts.firstChild ? id : null; // 道具をえらんだとき、「分割する」などのボタンが見えない場所に かくれないように
      const d = TOOL_BY[E.tool]; $('#edithelp').textContent = E.pan ? 'ドラッグで画面を移動' + (RING ? '（ダブルタップで もどる）' : '') : (E.msg || E.hint || (d ? d.help : ''));
      $('#e-pan').className = E.pan ? 'sel' : '';
    },
    restart() { if (G.mode !== 'play') return; const id = G.level.id; if (!practice && !G.cleared && !EDITOR_TEST) { save.fails = save.fails || {}; save.fails[id] = (save.fails[id] || 0) + 1; persist(); } loadLevel(G.levelIdx); UI.show(null); UI.assistNote(); },
    assistNote() { if (G.assisted) UI.toast('なんども ちょうせん している ね！ エナジーを 5わり ふやしたよ（クリアすると もとに もどる）', 4500); },
    start(i) { G.mode = 'play'; loadLevel(i); UI.transLabel = { world: G.level.world, id: G.level.id, name: G.level.name }; UI.show(null); G.hitstop = 2.55; introUntil = performance.now() + 2600; SFX.stage(); /* ステージ名が出ている間は、うごき・タイムを とめる。はじまりの ジングルも ここで */ UI.assistNote(); $('#hud').classList.remove('hide'); $('#touch').classList.remove('hide'); const t = $('#toast'); t.classList.add('hide'); G.paused = false; },
    title() { G.mode = 'title'; UI.show('#screen-title'); $('#hud').classList.add('hide'); $('#touch').classList.add('hide'); $('#editbar').classList.add('hide'); },
    select() { G.mode = 'select'; UI.show('#screen-select'); $('#hud').classList.add('hide'); $('#touch').classList.add('hide'); $('#editbar').classList.add('hide'); UI.buildSelect(); },
    unlocked(i) { return true; }, // ためしあそびよう: ステージはじゆうにえらべる
    notes() {
      G.mode = 'select'; UI.show('#screen-notes'); const box = $('#notes'); box.innerHTML = ''; let got = 0, all = 0;
      LEVELS.forEach(lv => { if (!lv.gems.length || !FRAG_NOTES[lv.id]) return; all++; const ok = gemsOf(lv, save.levels[lv.id]) >= lv.gems.length; if (ok) got++;
        const d = document.createElement('div'); d.className = 'note' + (ok ? '' : ' lock'); const b = document.createElement('b'); b.textContent = lv.id + '  ' + lv.name; const p = document.createElement('p'); p.textContent = ok ? FRAG_NOTES[lv.id] : '？？？（かけらを ぜんぶ あつめると よめる）'; d.append(b, p); box.append(d); });
      $('#notes-rate').textContent = 'メモ ' + got + '/' + all;
    },
    buildSelect() {
      const box = $('#levels'); box.innerHTML = ''; let perfect = 0, sigma = 0, sigmaAll = 0;
      LEVELS.forEach((lv, i) => {
        const s = save.levels[lv.id], b = document.createElement('button'); const ok = UI.unlocked(i); if (s && s.goals && s.goals[2]) perfect++; sigma += gemsOf(lv, s); sigmaAll += lv.gems.length;
        b.className = 'lv' + (ok ? '' : ' lock'); b.disabled = !ok;
        b.innerHTML = '<b>' + lv.id + '</b>' + (s && s.rank ? '<i class="rk rk' + s.rank + '">' + s.rank + '</i>' : '') + '<span>' + lv.name + '</span>' + badgesHTML(s ? s.goals : [false, false, false, false], gemsOf(lv, s), lv.gems.length, false, parApplies(lv));
        b.onclick = () => UI.start(i); box.appendChild(b);
      });
      $('#total').textContent = 'ノーミス ' + perfect + '/' + LEVELS.length + '　かけら ' + sigma + '/' + sigmaAll;
    },
    showResult(goals) {
      G.mode = 'result'; UI.show('#screen-result');
      $('#r-stars').innerHTML = badgesHTML(goals, G.gems, G.level.gems.length, true, parApplies(G.level));
      const lv = G.level;
      $('#r-info').innerHTML = (practice ? '' : 'ランク <b class="rk rk' + G.lastRank + '">' + G.lastRank + '</b>　') + (lv.gems.length ? 'かけら ' + G.gems + '/' + lv.gems.length + '（復元率 ' + Math.round(G.gems / lv.gems.length * 100) + '%）　' : '') + 'タイム ' + G.time.toFixed(1) + '秒　ダメージ ' + G.hits + '回' + (parApplies(lv) ? '　つかったコスト ' + G.spent + '（もくひょう ' + lv.par + '）' : '');
      const tips = []; if (!goals[1]) tips.push('データのかけらを すべて あつめる'); if (!goals[2]) tips.push('ダメージを受けずにクリア'); if (parApplies(lv) && !goals[3]) tips.push('コストを ' + lv.par + ' 以下で');
      $('#r-tip').textContent = practice ? 'れんしゅうモード（記録は残りません）' : (tips.length ? tips.join('　') : 'パーフェクト！');
      const nt = $('#r-note'); if (nt) { const full = lv.gems.length > 0 && goals[1] && FRAG_NOTES[lv.id]; nt.classList.toggle('hide', !full); if (full) nt.innerHTML = '<b>' + (G.newNote ? 'あたらしい メモが ふえた！' : 'かけらの メモ') + '</b>' + FRAG_NOTES[lv.id].replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
      const last = G.levelIdx >= LEVELS.length - 1; $('#r-next').textContent = last ? 'ステージ選択へ' : '次のステージへ';
    },
  };
  $('#e-undo').onclick = () => undoEdit(); $('#e-redo').onclick = () => redoEdit(); $('#e-done').onclick = () => setEdit(false);
  $('#e-pan').onclick = () => { G.edit.pan = !G.edit.pan; UI.refreshTools(); };
  // ===== オープニング: 絵本のように 5まいの え + 1文字ずつ でる 文。タップ/Space/Enterで つぎへ、Esc・スキップで とばす =====
  const OP = (function () {
    const W = 192, H = 108, cv = $('#op-cv'), oc = cv.getContext('2d'); oc.imageSmoothingEnabled = false;
    const SCENES = [
      'ここは、データの せかい。\nエナーは ひだまりの シートで、のんびり くらしている。',
      'ところが ある日、そらが ちらちら…。\nあつい日と さむい日が、ごちゃまぜに なってしまった。',
      'ちかごろ、あたらしい ソフトが インストール されたらしい。\nなまえは「ぴかぴかクリーナー」。',
      'あちこちの シートが こわれて、\nはたけの 作物も そだたない…。',
      '「げんいんを つきとめて、せかいを もとどおりに しよう！」\nエナーは、はばたいた。',
    ];
    let idx = 0, t0 = 0, shown = 0, running = false, next = 'select', raf = 0;
    const R = (x, y, w, h, c) => { oc.fillStyle = c; oc.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const disc = (cx, cy, r, c) => { oc.fillStyle = c; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) oc.fillRect(cx + x, cy + y, 1, 1); };
    const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const bird = (x, y, sc, flip) => { const im = GFXX.bird(!!flip); oc.drawImage(im, Math.round(x - im.width * sc / 2), Math.round(y - im.height * sc / 2), im.width * sc, im.height * sc); };
    const grid = (a) => { oc.fillStyle = 'rgba(255,255,255,' + a + ')'; for (let x = 0; x < W; x += 16) oc.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 16) oc.fillRect(0, y, W, 1); };
    const hills = (far, near, ground) => { disc(40, 112, 52, far); disc(150, 118, 58, far); disc(100, 128, 62, near); R(0, 92, W, 16, ground); R(0, 92, W, 1, 'rgba(0,0,0,.12)'); };
    const txt = (s, x, y, size, col, bold) => { oc.font = (bold ? '700 ' : '') + size + 'px system-ui, sans-serif'; oc.textAlign = 'center'; oc.textBaseline = 'middle'; oc.fillStyle = col; oc.fillText(s, x, y); };
    function scene(i, t) {
      if (i === 0) { // 朝の そうげん
        R(0, 0, W, H, '#BFE3F5'); R(0, 40, W, 30, '#D6EEF9'); R(0, 62, W, 30, '#EAF6FC');
        disc(150, 26, 11 + Math.round(Math.sin(t * 2)), '#FFE699'); disc(150, 26, 8, '#FFD966');
        for (let k = 0; k < 8; k++) { const a = k * .785 + t * .3; R(150 + Math.cos(a) * 18, 26 + Math.sin(a) * 18, 2, 2, '#FFE699'); }
        const cx = (t * 4) % 220 - 20; R(cx, 22, 26, 6, '#fff'); R(cx + 5, 17, 16, 6, '#fff'); const c2 = (t * 3 + 90) % 220 - 20; R(c2, 40, 22, 5, '#fff');
        hills('#A9D18E', '#8CC269', '#70AD47');
        for (let k = 0; k < 7; k++) { const fx = 14 + k * 27, fy = 98 + (k % 3) * 3; R(fx, fy, 2, 2, k % 2 ? '#FFC000' : '#fff'); R(fx, fy + 2, 1, 3, '#548235'); }
        bird(84, 76 + Math.sin(t * 1.5) * 1.5, 3, false);
        const z = (t * 1.2) % 3; txt('z', 108 + z * 4, 62 - z * 8, 8 + z * 2, 'rgba(60,80,120,' + (1 - z / 3) + ')', true);
      } else if (i === 1) { // そらが ちらちら: あつい/さむい が ごちゃまぜ
        const f = Math.floor(t * 7);
        R(0, 0, W, H, '#9DB7E8'); R(0, 0, 96, H, '#FFD27F');
        for (let y = 0; y < H; y += 6) { const o = hash(f * 7 + y) < .22 ? (hash(f + y * 3) - .5) * 40 : 0; if (o) { R(96 + o, y, 60, 4, hash(y + f) < .5 ? '#FFD27F' : '#DCE8FF'); } }
        disc(36, 28, 12, '#FF9F40'); disc(36, 28, 9, '#FFD966');
        for (let k = 0; k < 18; k++) { const sx = 100 + ((k * 37 + t * 22) % 88), sy = (k * 23 + t * 30) % 92; R(sx, sy, 2, 2, '#fff'); }
        hills('#A9D18E', '#8CC269', '#70AD47');
        R(0, 92, 96, 16, '#C9B84A'); R(96, 92, 96, 16, '#CFE3F2');
        for (let k = 0; k < 4; k++) { const gx = 20 + k * 22; R(gx, 86, 1, 6, '#8C6A3A'); R(gx - 1, 85, 3, 2, '#C0504D'); } // かれた はたけ
        bird(96, 78 + Math.sin(t * 2) * 1, 3, false);
        if (hash(f * 3.3) < .25) R(0, Math.floor(hash(f) * H), W, 2, 'rgba(255,255,255,.7)');
      } else if (i === 2) { // 「ぴかぴかクリーナー」の インストール つうち
        R(0, 0, W, H, '#1F2A44'); grid(.05);
        const bx = 36, by = 14, bw = 120, bh = 62;
        R(bx + 3, by + 3, bw, bh, 'rgba(0,0,0,.35)'); R(bx, by, bw, bh, '#fff'); R(bx, by, bw, 11, '#4472C4'); R(bx, by + 11, bw, 1, '#2F5597');
        for (let k = 0; k < 3; k++) R(bx + bw - 28 + k * 9, by + 3, 6, 5, k === 2 ? '#E8563F' : '#BDD7EE');
        txt('ぴかぴかクリーナー', bx + 44, by + 6, 8, '#fff', true);
        txt('インストール かんりょう！', bx + bw / 2, by + 28, 9, '#262626', true);
        txt('せかいを ぴかぴかに します', bx + bw / 2, by + 41, 7, '#595959', false);
        R(bx + bw / 2 - 14, by + 48, 28, 10, '#70AD47'); R(bx + bw / 2 - 14, by + 57, 28, 1, '#548235'); txt('OK', bx + bw / 2, by + 53, 7, '#fff', true);
        for (let k = 0; k < 6; k++) { const a = hash(k * 9) * 6.28, r = 74 + Math.sin(t * 2 + k) * 4, sx = 96 + Math.cos(a) * r * 1.1, sy = 46 + Math.sin(a) * r * .55; if (Math.sin(t * 3 + k * 2) > 0) { R(sx - 2, sy, 5, 1, '#FFE699'); R(sx, sy - 2, 1, 5, '#FFE699'); } }
        bird(28, 92 + Math.sin(t * 2) * 1, 3, false);
        txt('?', 40, 76, 12, '#FFD966', true);
      } else if (i === 3) { // こわれた シート
        R(0, 0, W, H, '#F2F2F2'); grid(.0); oc.fillStyle = '#D9D9D9'; for (let x = 0; x < W; x += 24) oc.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 16) oc.fillRect(0, y, W, 1);
        for (let r = 0; r < 7; r++) for (let c = 0; c < 8; c++) {
          const k = hash(r * 11 + c * 5 + 1), x = c * 24 + 1, y = r * 16 + 1;
          if (k < .17) { R(x, y, 23, 15, '#3A3F4F'); } // あなの あいた セル
          else if (k < .34) { R(x, y, 23, 15, '#FFC7CE'); txt(['#REF!', '#N/A', '#DIV/0!', '#VALUE!'][Math.floor(k * 40) % 4], x + 11, y + 8, 5, '#9C0006', true); }
          else if (k < .46) { oc.save(); oc.translate(x + 11, y + 8); oc.rotate(3.14159 + Math.sin(t * 2 + r) * .1); txt(String(Math.floor(k * 900)), 0, 0, 7, '#595959', true); oc.restore(); } // さかさまの すうじ
        }
        const jx = Math.floor(t * 5) % 2 ? 1 : 0; R(0, 0, W, 3, '#217346'); R(0, H - 3, W, 3, '#217346');
        bird(96 + jx, 88 + Math.sin(t * 2) * 1, 3, false);
        txt('!?', 112, 78, 10, '#E8563F', true);
      } else { // はばたく
        const k = Math.min(1, t / 2.2);
        R(0, 0, W, H, '#FFD9B0'); R(0, 0, W, 34, '#9DC3E6'); R(0, 34, W, 24, '#C5D9EE'); R(0, 58, W, 24, '#F8CFA6'); R(0, 82, W, 26, '#FFD9B0');
        disc(96, 82, 20, '#FFE699'); disc(96, 82, 15, '#FFD966');
        for (let q = 0; q < 14; q++) { const a = q / 14 * 6.28 + t * .4; R(96 + Math.cos(a) * 32, 82 + Math.sin(a) * 32, 2, 2, '#FFF2CC'); }
        hills('#A9D18E', '#8CC269', '#70AD47');
        const by = 80 - k * 34 + Math.sin(t * 6) * 2; bird(96, by, 5, false);
        for (let q = 0; q < 8; q++) { const px = 96 - 24 - q * 7, py = by + 8 + q * 2 + Math.sin(t * 5 + q) * 2; R(px, py, 3 - (q > 4 ? 1 : 0), 2, 'rgba(255,255,255,' + (0.9 - q * .1) + ')'); }
        const sh = GFXX.shard(); oc.drawImage(sh, 150, 16 + Math.round(Math.sin(t * 3) * 2), sh.width * 2, sh.height * 2);
        if (Math.sin(t * 4) > .6) { R(160, 14, 5, 1, '#fff'); R(162, 12, 1, 5, '#fff'); }
      }
    }
    function drawDots() { const d = $('#op-dots'); if (!d) return; d.innerHTML = ''; for (let i = 0; i < SCENES.length; i++) { const e = document.createElement('i'); if (i === idx) e.className = 'on'; d.append(e); } }
    function frame() {
      if (!running) return; raf = requestAnimationFrame(frame);
      const t = (performance.now() - t0) / 1000; scene(idx, t);
      const full = SCENES[idx], n = Math.min(full.length, Math.floor(t * 26)); if (n !== shown) { shown = n; $('#op-text').textContent = full.slice(0, n); }
      $('#op-hint').style.visibility = shown >= full.length && Math.floor(t * 2) % 2 ? 'hidden' : 'visible';
      $('#op-hint').textContent = shown >= full.length ? (idx === SCENES.length - 1 ? 'タップで はじめる ▶' : 'タップで つぎへ ▶') : '';
    }
    function go(i) { idx = i; t0 = performance.now(); shown = -1; drawDots(); }
    const api = {
      start(to) { next = to || 'select'; G.mode = 'opening'; UI.show('#screen-opening'); $('#hud').classList.add('hide'); $('#touch').classList.add('hide'); $('#editbar').classList.add('hide'); running = true; go(0); cancelAnimationFrame(raf); frame(); },
      peek(i, t) { scene(i, t); return SCENES[i]; }, // ガイド用: i場面の絵を、t秒めの ようすで かく（文もかえす）
      advance() { if (!running) return; const full = SCENES[idx]; if (shown < full.length) { t0 = performance.now() - full.length / 26 * 1000; return; } if (idx >= SCENES.length - 1) { api.finish(); } else go(idx + 1); },
      finish() { running = false; cancelAnimationFrame(raf); save.seenOpening = true; persist(); if (next === 'title') UI.title(); else UI.select(); },
    };
    $('#screen-opening').addEventListener('pointerdown', (e) => { if (e.target.closest('#op-skip')) return; api.advance(); });
    $('#op-skip').onclick = () => api.finish();
    return api;
  })();
  $('#btn-play').onclick = () => { audio(); if (!save.seenOpening) OP.start('select'); else UI.select(); };
  if ($('#btn-opening')) $('#btn-opening').onclick = () => { audio(); OP.start('title'); };
  const practiceBtn = $('#btn-practice'); const refreshPractice = () => { if (practiceBtn) { practiceBtn.textContent = 'れんしゅう：' + (practice ? 'ON' : 'OFF'); practiceBtn.classList.toggle('on', practice); } };
  if (practiceBtn) { practiceBtn.onclick = () => { setPractice(!practice); refreshPractice(); UI.toast(practice ? 'れんしゅうモード：エナジー むせいげん（記録は のこりません）' : 'ふつうの モードに もどしました', 2200); }; refreshPractice(); }
  $('#btn-back').onclick = () => UI.title();
  if ($('#btn-notes')) { $('#btn-notes').onclick = () => UI.notes(); $('#btn-notes-back').onclick = () => UI.select(); }
  let guideFrom = 'title';
  // 実際のゲームとおなじ描画で、み本のえ(16×16)をつくる
  function tileSample(draw) {
    const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g2 = c.getContext('2d'); g2.imageSmoothingEnabled = false;
    ctx = g2; try { draw(); } finally { ctx = mainCtx; }
    return c;
  }
  function openGuide(from) {
    guideFrom = from; G.mode = from; UI.show('#screen-guide');
    const blk = (c, alpha) => tileSample(() => drawBlock(TL.STONE, c, 0, 0, true, true, alpha, 0));
    const items = [['h', '色つきブロック（色ごとに性質が違う）']];
    COLORS.forEach((k, i) => items.push([blk(i), k.n + 'ブロック', k.fx]));
    items.push([tileSample(() => drawBlock(TL.STONE, 0, 0, 0, true, true, undefined, 0)), '赤と青がとなりあうと', '熱い赤（マグマ）と、冷たい青（氷）が、たて・よこにとなりあうと、おたがいを打ち消して、ふつうの茶色ブロックになる（ジュッと湯気が出る）']);
    items.push([tileSample(() => drawBlock(TL.GLASSED, 3, 0, 0, true, true, undefined, 0)), '色つきガラス', 'いろコピーで色をつけたガラス。色の性質を持ち、白い枠が残る。一度色をつけると変更できない']);
    items.push(['h', 'その他の地形']);
    items.push([tileSample(() => ctx.drawImage(GFX.metal(), 0, 0)), '鋼', '編集できない鋼の壁・床・天井。どの道具も効かない']);
    items.push(['h', '磁石・スイッチ・扉']);
    items.push([tileSample(() => drawMagnet(0, 0)), '磁石ブロック', '最も近い鋼へ一直線に移動する（エナーの歩く速さ）。途中にブロックがあると動かない（フィルターで薄くなったブロックは通り抜ける）。磁石自体にはフィルターが効かない。となりあった磁石はくっついてひとかたまりになり、いっしょに動く。どれか1つでも鋼にくっつくと、かたまり全体が止まる']);
    items.push(['h', '判定セル（扉などと連動）']);
    items.push([tileSample(() => { const s = G.judges; G.judges = [{ x: 0, y: 0, type: 'exist', color: 0, id: 0, on: false }]; try { drawJudges(0, 0); } finally { G.judges = s; } }), '存在セル', 'このマスに実体のあるブロックかエナーがいるとON。薄くなったブロックは対象外。ONの間、同じ番号の扉が開き、リフトが動く']);
    items.push([tileSample(() => { const s = G.judges; G.judges = [{ x: 0, y: 0, type: 'empty', color: 0, id: 0, on: false }]; try { drawJudges(0, 0); } finally { G.judges = s; } }), '空きセル', 'このマスに実体のあるものもエナーもいなければON。フィルターで薄くなったブロックは空き扱い']);
    items.push([tileSample(() => { const s = G.judges; G.judges = [{ x: 0, y: 0, type: 'color', color: 3, id: 0, on: false }]; try { drawJudges(0, 0); } finally { G.judges = s; } }), '色セル', '指定色のブロックがあるとON。いろコピーで色をつけたガラスも対象']);
    items.push([tileSample(() => drawSwitch({ x: 0, y: 0, id: 0, on: false }, 0, 0)), 'スイッチ', '磁石が重なるとONになり、そのまま維持。同じ色の扉が開く']);
    items.push([tileSample(() => { const save = G.doors; G.doors = [{ x: 0, y: 0, w: 1, h: 1, id: 0, open: false, anim: 0 }]; try { drawDoors(0, 0); } finally { G.doors = save; } }), '扉', '対応するスイッチや判定セルで開く。たて扉・よこ扉がある。閉じている間は通れず、ブロックも置けない']);
    items.push(['h', '仕掛け・カギ']);
    items.push([tileSample(() => { const save = G.lifts; G.lifts = [{ x: 0, y: 0, w: 16, h: 16, vert: true }]; try { drawLifts(0, 0); } finally { G.lifts = save; } }), 'リフト', '決まった道を往復する足場。乗ると運ばれる。リフトは編集で動かせないけれど、ブロックにぶつかると止まり、ブロックがなくなるとまた動く。もろいブロック（ひびわれ・黄色）はおし潰して進み、編集で動かせるブロックは押して運ぶ（守ったブロックなど動かせないものには止まる）。リフトのいるマスにはブロックを置けない。色の性質やフィルターが効き、ガラス製は「いろコピー」が使える']);
    items.push([tileSample(() => { drawBlock(TL.STONE, 0, 0, 0, true, true, undefined, 0); if (SOLID) drawLock(0, 0); else { ctx.fillStyle = '#1F2A44'; ctx.fillRect(9, 1, 6, 7); icon(LOCK, 10, 2, '#F5C842'); } }), 'カギ（保護）', '保護されたブロック。編集やフィルターが効かず、寄せるときの仕切りになる。「まもりをはずす」で解除できる']);
    items.push([blk(0, .28), '薄い表示', 'フィルターで残す色以外のブロック（ガラスを含む）は薄くなり、通り抜けられる']);
    // 体験版: ステージに でてこない しかけ(磁石・判定セル・リフト)の せつめいは だす (見せない)
    let shown = items;
    if (DEMO) { let skip = false; shown = items.filter(it => { if (it[0] === 'h') { skip = /磁石|判定セル/.test(it[1]); return !skip && true; } return !skip && it[1] !== 'リフト'; }); }
    // 中身の ない 見出しは だす しない
    shown = shown.filter((it, i) => !(it[0] === 'h' && (i === shown.length - 1 || shown[i + 1][0] === 'h')));
    const box = $('#guide'); box.innerHTML = '';
    shown.forEach(it => {
      if (it[0] === 'h') { const p = document.createElement('p'); p.className = 'gh'; p.textContent = it[1]; box.appendChild(p); return; }
      const d = document.createElement('div'); d.className = 'gi';
      d.innerHTML = '<div><b></b><span></span></div>'; d.insertBefore(it[0], d.firstChild); it[0].className = 'gtile';
      d.querySelector('b').textContent = it[1]; d.querySelector('span').textContent = it[2]; box.appendChild(d);
    });
  }
  function openBestiary() {
    G.mode = 'select'; UI.show('#screen-bestiary');
    const box = $('#bestiary'); box.innerHTML = ''; const seen = save.seenEnemies || {}; let got = 0;
    DEX.forEach(([type, name, desc]) => {
      const ok = !!seen[type]; if (ok) got++;
      const cv = document.createElement('canvas'); cv.width = 20; cv.height = 20; const g2 = cv.getContext('2d'); g2.imageSmoothingEnabled = false; ctx = g2;
      try {
        if (!ok) { g2.fillStyle = '#d9d9d9'; g2.fillRect(2, 2, 16, 16); g2.fillStyle = '#9a9a9a'; g2.font = '700 12px system-ui, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('?', 10, 11); }
        else if (type === 'fake') drawFake({ x: 3, y: 4, c: 0, look: 2, ex: -10, ey: 0, flash: 0 }, 0, 0);
        else { const nm = !EXCEL && !['walker', 'guard', 'flyer', 'turret'].includes(type) ? 'walker' : type; g2.drawImage(EXCEL ? GFXX.enemy(nm, 0, false) : sprite(nm, 0, false), 1, 1); }
      } finally { ctx = mainCtx; }
      cv.className = 'gtile';
      const d = document.createElement('div'); d.className = 'gi' + (ok ? '' : ' lock'); d.innerHTML = '<div><b></b><span></span></div>'; d.insertBefore(cv, d.firstChild);
      d.querySelector('b').textContent = ok ? name : '？？？'; d.querySelector('span').textContent = ok ? desc : 'まだ であって いない';
      box.appendChild(d);
    });
    $('#bestiary-rate').textContent = got + '/' + DEX.length;
  }
  if ($('#btn-bestiary')) { $('#btn-bestiary').onclick = openBestiary; $('#btn-bestiary-back').onclick = () => UI.select(); }

  // ===== あそびかた =====
  const HOW_PAGES = () => [
    ['ゴールを めざそう', ['← → で あるく。「はばたき」（Z / Space）で ジャンプ。空中で ながおしすると、ふわりと はばたく', 'ステージの おくの <b>フロッピー</b>が ゴール。さわると クリア', 'ライフは 3つ。てきや 赤（あつい）ブロックに ふれると ダメージ。あなや トゲ、ライフ0は ミス（さいしょから やりなおし）', 'てきは <b>上から ふむ</b>と たおせる。ふめない てきも いる（くわしくは、？せつめい や てき図鑑）']],
    ['「なおす」で せかいを かえる', ['<b>なおす</b>（Eキー / 「なおす」ボタン）を おすと、<b>時間が とまる</b>', (DEMO ? '<b>画面を ながおし</b>（パソコンは <b>右クリック</b>）すると どうぐの メニューが ひらく。ゆびを のせたまま えらんで はなす。えらんだら、はんいを ドラッグ（いどうなどは、いきさきを タップ）。<b>ダブルタップ</b>で、画面を うごかす「手」に きりかえ（もういちどで もどる）' : '上の どうぐを えらんで、はんいを ドラッグ（いどうなどは、いきさきを タップ）'), 'つかうと <b>コスト</b>が へる。「もどす」で コストも もとに もどる', '<b>終わる</b>を おすと、時間が うごきだす', '<small>ブロックは あたらしく うまれない。あるものを うごかす・ならべる・かえる・かくす だけ</small>']],
    ['コストと ほうしゅう', ['ステージごとに、つかえる どうぐと <b>コストの上限</b>が きまっている。ふつうは かいふくしない', '<b>エナジーの たま</b>を とると、コストが すこし かいふくする', 'ねらうのは 4つ：クリア／かけらを ぜんぶ／ノーミス／ムダなし（もくひょうコスト いか）', 'チェックポイントの はたを とおると、おちても とちゅうから はじめられる']],
    ['どうぐの しゅるい', TOOLS.filter(t => LEVELS.some(l => (l.tools || []).includes(t.id))).map(t => '<b>' + t.name + '</b>（コスト ' + t.cost + '）…' + t.help)],
    ['ブロックの いろ', COLORS.map(k => '<b>' + k.n + '</b>…' + k.fx).concat(['<small>赤と 青が となりあうと、おたがいを うちけしあう。くわしくは「ブロック図鑑」</small>'])],
    ['わからなく なったら', ['あそんでいる とちゅうで <b>「？ せつめい」</b>（Hキー）を おすと、時間が とまる。ブロック・てき・しかけを タップすると、その せつめいが でる（ドラッグで 画面を うごかせる）', '<b>ブロック図鑑</b>：ブロックや しかけの いちらん', '<b>てき図鑑</b>：であった てきの せつめいと、たおしかた', ...(DEMO ? [] : ['<b>ステージを作る</b>：じぶんで ステージを つくれる'])]],
  ];
  let howI = 0, howFrom = 'title';
  function renderHow() {
    const pg = HOW_PAGES(), p = pg[howI]; $('#how').innerHTML = '<h3>' + p[0] + '</h3><ul>' + p[1].map(x => '<li>' + x + '</li>').join('') + '</ul>';
    $('#how-n').textContent = (howI + 1) + ' / ' + pg.length; $('#how-prev').style.visibility = howI ? '' : 'hidden'; $('#how-next').textContent = howI < pg.length - 1 ? 'つぎ ▶' : 'おわり';
  }
  function openHow(from) { howFrom = from; howI = 0; G.mode = from; UI.show('#screen-how'); renderHow(); }
  $('#btn-how').onclick = () => openHow('title');
  if ($('#btn-how2')) $('#btn-how2').onclick = () => openHow('select');
  $('#btn-how-back').onclick = () => (howFrom === 'select' ? UI.select() : UI.title());
  $('#how-prev').onclick = () => { if (howI > 0) { howI--; renderHow(); } };
  $('#how-next').onclick = () => { if (howI < HOW_PAGES().length - 1) { howI++; renderHow(); } else $('#btn-how-back').click(); };

  // ===== せつめいモード(？) : 時間を とめて、さわった ものの せつめいを だす =====
  G.xpl = { on: false, hit: null };
  const XPL_TXT = {
    player: ['エナー', 'あなたが うごかす いきもの。ライフは 3つ。てきや 赤ブロックに ふれると ダメージで、すこしの あいだ むてきになる'],
    gem: ['データのかけら', 'ぜんぶ あつめると、そのステージの メモが よめる（目標のひとつ）'],
    spark: ['エナジーの たま', 'とると「なおす」の コストが 15 かいふくする'],
    flag: ['ゴール（フロッピー）', 'ここに さわると、ステージ クリア。カギが おいてある ステージでは、カギを ぜんぶ とるまで うすく なって ひらかない'],
    key: ['カギ', 'ゴールの フロッピーを ひらくのに ひつよう。ステージに ある カギを ぜんぶ とると、フロッピーに さわれる'],
    check: ['チェックポイント', 'とおると、おちても ここから やりなおせる'],
    steel: ['鋼', '編集できない 鋼の かべ・ゆか。どの どうぐも きかない。磁石を ひきよせる'],
    base: ['きじゅんブロック', 'ワールドの 土台に なる かべ・ゆか。となりと つながる。編集できない。磁石は ひきよせない'],
    spike: ['トゲ', 'さわると ミス'],
    magnet: ['磁石ブロック', 'いちばん ちかい 鋼へ、まっすぐ うごく。とちゅうに ブロックが あると うごかない'],
    lift: ['リフト', 'きまった みちを おうふくする あし場。のると はこばれる。ブロックに ぶつかると とまって、ブロックが なくなると また うごく。もろい ブロックは つぶして すすみ、うごかせる ブロックは おして はこぶ。ブロックに はさまれると ミス'],
    switch: ['スイッチ', '磁石が かさなると ONに なって、おなじ 色の 扉が あく'],
    door: ['扉', 'おなじ 色の スイッチや 判定セルで あく。とじている あいだは とおれない'],
    judge_exist: ['判定セル（存在）', 'この マスに ブロックが あると ON。おなじ 色の 扉が あく'],
    judge_empty: ['判定セル（空き）', 'この マスに なにも ないと ON。おなじ 色の 扉が あく'],
    judge_color: ['判定セル（色）', 'きめた 色の ブロックが あると ON。おなじ 色の 扉が あく'],
    lock: ['（保護されている）', 'まもられた ブロック。へんしゅうや フィルターが きかない']
  };
  function xplFind(px, py) {
    const p = G.p, ins = (x, y, w, h, m) => px >= x - (m || 0) && px < x + w + (m || 0) && py >= y - (m || 0) && py < y + h + (m || 0), tx = Math.floor(px / T), ty = Math.floor(py / T);
    const r = (k, x, y, w, h) => ({ name: XPL_TXT[k][0], desc: XPL_TXT[k][1], rect: [x, y, w, h] });
    if (ins(p.x, p.y, p.w, p.h, 3)) return r('player', p.x, p.y, p.w, p.h);
    for (const e of G.enemies) {
      if (e.dead || !ins(e.x, e.y, e.w, e.h, 3)) continue;
      const d = DEX.find(x => x[0] === e.type); if (d) return { name: d[1], desc: d[2], rect: [e.x, e.y, e.w, e.h] };
    }
    for (const k of G.pick) if (!k.got && ins(k.x, k.y, k.w, k.h, 4)) return r(k.type, k.x, k.y, k.w, k.h);
    const f = G.flag; if (ins(f.x, f.y, f.w, f.h, 2)) return r('flag', f.x, f.y, f.w, f.h);
    for (const c of G.checks) if (!c.gone && ins(c.x, c.y, T, T, 2)) return r('check', c.x, c.y, T, T);
    for (const l of G.lifts) if (ins(l.x, l.y, l.w, l.h, 2)) return r('lift', l.x, l.y, l.w, l.h);
    for (const s of G.switches) if (tx === s.x && ty === s.y) return r('switch', s.x * T, s.y * T, T, T);
    for (const d of G.doors) if (tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h) return r('door', d.x * T, d.y * T, d.w * T, d.h * T);
    for (const j of G.judges) if (tx === j.x && ty === j.y) return r('judge_' + j.type, j.x * T, j.y * T, T, T);
    const t = tileAt(tx, ty), rc = [tx * T, ty * T, T, T];
    if (tx < 0 || tx >= G.level.w || ty < 0 || ty >= G.level.h || t === TL.EMPTY) return null;
    if (t === TL.STEEL) return r('steel', ...rc);
    if (t === TL.BASE) return r('base', ...rc);
    if (t === TL.MAGNET) return r('magnet', ...rc);
    if (t === TL.STONE || t === TL.GLASSED) {
      const ci = G.col[ty][tx], k = COLORS[ci] || COLORS[0]; let desc = k.fx + (t === TL.GLASSED ? '（色をつけた ガラス）' : '');
      if (G.lock[ty][tx] === LOCK_ID.PLAYER) desc += '。まもられていて、へんしゅうや フィルターが きかない';
      return { name: k.n + 'ブロック', desc, rect: rc };
    }
    return null;
  }
  function setExplain(on) {
    const X = G.xpl; if (on === X.on) return;
    if (on) { if (G.mode !== 'play' || G.cleared || G.p.dead) return; if (G.edit.on) setEdit(false); }
    if (on && panLimited()) { const pb = panBounds(); G.cam.x = clamp(G.cam.x, pb.lx, pb.hx); G.cam.y = clamp(G.cam.y, pb.ly, pb.hy); }
    X.on = on; X.hit = null; document.body.classList.toggle('explaining', on);
    ['#btn-xpl', '#rb-xpl', '#lb-xpl'].forEach(s => { const b = $(s); if (b) b.classList.toggle('on', on); });
    if (on) { $('#xpl-t').textContent = '？ せつめいモード'; $('#xpl-d').textContent = 'ブロック・てき・しかけを タップすると、せつめいが でるよ。ドラッグで 画面を うごかせる。'; $('#xpl').classList.remove('top'); }
    else { GameInput.blur(); render(); }
  }
  {
    let dn = null;
    cv.addEventListener('pointerdown', (e) => { if (!G.xpl.on) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); dn = { x: e.clientX, y: e.clientY, cx: G.cam.x, cy: G.cam.y, moved: false }; });
    cv.addEventListener('pointermove', (e) => {
      if (!G.xpl.on || !dn) return; const s = cv.getBoundingClientRect().width / W;
      if (Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 6) dn.moved = true;
      if (dn.moved) { const pb = panBounds(); G.cam.x = clamp(dn.cx - (e.clientX - dn.x) / s, pb.lx, pb.hx); G.cam.y = clamp(dn.cy - (e.clientY - dn.y) / s, pb.ly, pb.hy); render(); }
    });
    cv.addEventListener('pointerup', (e) => {
      if (!G.xpl.on || !dn) return; const d = dn; dn = null; if (d.moved) return;
      const w = toWorld(e), h = xplFind(w.px, w.py); G.xpl.hit = h;
      if (h) { $('#xpl-t').textContent = h.name; $('#xpl-d').textContent = h.desc; const cr = cv.getBoundingClientRect(); $('#xpl').classList.toggle('top', e.clientY > cr.top + cr.height * .55); }
      else { $('#xpl-t').textContent = 'なにも ないよ'; $('#xpl-d').textContent = 'ブロックや てきの ところを タップしてね。'; }
      render();
    });
    cv.addEventListener('pointercancel', () => { dn = null; });
  }
  $('#btn-xpl').onclick = () => setExplain(!G.xpl.on);
  $('#xpl-x').onclick = () => setExplain(false);
  function drawXplOverlay() {
    const h = G.xpl.hit; ctx.fillStyle = 'rgba(11,18,38,.28)'; ctx.fillRect(0, 0, W, H); if (!h) return;
    const cx = Math.round(G.cam.x), cy = Math.round(G.cam.y), r = h.rect;
    ctx.strokeStyle = '#F5C842'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(r[0] - cx) - 1, Math.round(r[1] - cy) - 1, r[2] + 2, r[3] + 2);
  }
  $('#btn-guide').onclick = () => openGuide('title');
  $('#btn-guide2').onclick = () => openGuide('select');
  $('#btn-guide-back').onclick = () => (guideFrom === 'select' ? UI.select() : UI.title());
  document.querySelectorAll('[data-proxy]').forEach(b => { b.onclick = () => $(b.dataset.proxy).click(); });
  $('#btn-edit').onclick = () => toggleEdit();
  $('#btn-restart').onclick = () => UI.restart();
  $('#btn-menu').onclick = () => (EDITOR_TEST ? backToEditor() : UI.select());
  $('#btn-mute').onclick = () => { muted = !muted; save.muted = muted; persist(); $('#btn-mute').textContent = muted ? '🔇' : '🔊'; };
  $('#btn-mute').textContent = muted ? '🔇' : '🔊';
  $('#r-retry').onclick = () => { UI.start(G.levelIdx); };
  $('#r-next').onclick = () => { if (G.levelIdx >= LEVELS.length - 1) UI.select(); else UI.start(G.levelIdx + 1); };
  $('#r-menu').onclick = () => UI.select();
  $('#btn-reset').onclick = () => { if (confirm('セーブデータを消しますか？')) { save = { levels: {}, muted }; persist(); UI.buildSelect(); } };

  // ===== 拡大ひょうじ(整数倍) =====
  // ウィンドウ全からだ(リボン・シート・ペイン)を、がめんにあわせて拡大する。シートは、いつも320×180(マス目の世界)。
  var fitStaleSince = 0;
  function fit() {
    const wrap = $('#stage'), vv = window.visualViewport;
    let forced = false;
    if (!document.body.classList.contains('tuning')) {
      wrap.style.width = wrap.style.height = wrap.style.right = wrap.style.bottom = ''; // いったん自然な大きさにもどして測る
      if (Math.abs(wrap.clientWidth - innerWidth) > 3 || Math.abs(wrap.clientHeight - innerHeight) > 3) {
        // 配置が古いとき、その幅より外は描かれない(切れる)。なので幅も高さも、いま見えているウィンドウの大きさ(innerWidth x innerHeight)にそろえる(小さくなるが、ぜんぶ見えて遊べる)
        wrap.style.right = wrap.style.bottom = 'auto'; wrap.style.width = innerWidth + 'px'; wrap.style.height = innerHeight + 'px'; forced = true;
        if (!fitStaleSince) fitStaleSince = Date.now();
      } else fitStaleSince = 0;
    }
    const vw = wrap.clientWidth, vh = wrap.clientHeight, portrait = vw < vh;
    const RH = portrait ? (window.UISKIN ? 62 : 48) : 15, // ドットUIは 文字が 大きいので、縦向きは ボタンを 2だんに ならべる(リボンを 高く)
 LPW = portrait ? 0 : 48, PW = portrait ? 0 : 80; let LW = LPW + W + PW, LH = RH + H;
    let s = Math.min(vw / LW, vh / (portrait ? RH + H + 90 : LH)); if (s >= 2) { const d = Math.max(1, Math.round(window.devicePixelRatio || 1)); s = Math.floor(s * d) / d; } // 画面の1ドットが、実際の画面ピクセルの整数個になるようにする(dpr2のiPadなら0.5きざみ。整数きざみだと、2.8倍が2倍に縮んで小さくなる)
    let ph = 100;
    if (portrait) { ph = Math.max(90, Math.min(300, Math.floor(vh / s) - RH - H)); LH = RH + H + ph; if (LH * s > vh) s = vh / LH; }
    let fd = 1; // ドットUI: 文字の 1ドット(--fd)は 画面の整数ピクセル(小数だと ドットが ばらついて 汚く見える)。ゲームの 1ドットと おなじ(整数ピクセルに まるめる)。画面の大きさ(s)は そのまま(縮めない)
    if (window.UISKIN) { const d = window.devicePixelRatio || 1; fd = Math.max(1, Math.round(s * d)) / d; }
    const r = document.documentElement.style; r.setProperty('--s', s); r.setProperty('--fd', fd + 'px'); r.setProperty('--rh', RH); r.setProperty('--lw', LPW); r.setProperty('--pw', PW); r.setProperty('--ph', ph);
    cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    $('#game').style.width = LW * s + 'px'; $('#game').style.height = LH * s + 'px';
    document.body.classList.toggle('s3', s >= 2.7);
    if (/[?&]dbg=1/.test(location.search)) { // 画面の大きさがおかしいときの調べ用: ?dbg=1 で、測った値を左上に出す
      let d = document.getElementById('dbg-fit'); if (!d) { d = document.createElement('div'); d.id = 'dbg-fit'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#000c;color:#0f0;font:12px/1.3 monospace;padding:3px 6px;pointer-events:none;white-space:pre'; document.body.appendChild(d); }
      d.textContent = 'inner ' + innerWidth + 'x' + innerHeight + '  stage ' + wrap.clientWidth + 'x' + wrap.clientHeight + '  vv ' + (vv ? Math.round(vv.width) + 'x' + Math.round(vv.height) + ' sc' + vv.scale : '-') + '\ndpr ' + window.devicePixelRatio + '  portrait ' + portrait + '  s ' + s.toFixed(3) + '  orient ' + (matchMedia('(orientation:portrait)').matches ? 'P' : 'L') + '  forced ' + forced + '  scr ' + screen.width + 'x' + screen.height + ' ' + ((screen.orientation && screen.orientation.type) || '-');
    }
  }
  addEventListener('resize', fit); fit();
  // iPad(Chrome/Safari)は、向きを変えた直後に、画面の大きさが古いまま(resizeが来ない・先に来る)ことがある。
  // そのままだと、縦向きの並びのまま横長の画面に出て、操作ボタンが画面の下にかくれる。向き変更・戻ってきたとき・visualViewportの変化でも測りなおし、少し遅らせてもう一度測る
  // iPad Chromeでは、向きを変えたあと、ページの配置(layout viewport)だけ古いまま(例: 縦向きの820x1042)で、ウィンドウの高さ(innerHeight)だけ新しくなることがある。
  // fit() が、要素の大きさとウィンドウの大きさのずれを見つけたら、#stage を、いま見えているウィンドウの大きさ(innerWidth x innerHeight)にpxで決める(古い配置の幅より外は描かれず切れるため)。
  // タイトルなど(プレイ中・編集中以外)で数秒たってもずれたままなら、読み込み直す(読み込み直せば直ることは確認済み)
  function kick() {
    if (document.body.classList.contains('tuning') || !fitStaleSince) return;
    if (Date.now() - fitStaleSince > 3500 && G.mode !== 'play' && !document.body.classList.contains('editing') && !/[?&]dbg=1/.test(location.search)) {
      try { const k = 'fit_reload', t = +sessionStorage.getItem(k) || 0, now = Date.now(); if (now - t > 15000) { sessionStorage.setItem(k, now); location.reload(); } } catch (e) {}
    }
  }
  const refitSoon = () => { fit(); kick(); setTimeout(() => { fit(); kick(); }, 120); setTimeout(() => { fit(); kick(); }, 450); setTimeout(() => { fit(); kick(); }, 1200); setTimeout(() => { fit(); kick(); }, 2500); };
  addEventListener('pointerdown', () => { if (fitStaleSince) fit(); }, { passive: true }); // 古い配置のままのとき、触るたびに測りなおす(ブラウザが配置を直していることがある)
  addEventListener('orientationchange', refitSoon); addEventListener('pageshow', refitSoon);
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { fit(); kick(); });
  addEventListener('resize', () => { setTimeout(kick, 200); });
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', refitSoon);

  // ===== 操作感チューニングパネル: 数値をスライダーでかえて、そのまま あそんで たしかめる =====
  // 値は TU(上の TUNE_DEF がもとの値)。「コピー」で、いまの値をクリップボードに出せる。
  (function tunePanel() {
    if (!DEV) return;
    const GROUPS = [
      ['はしる', [
        ['RUN', 'さいだい速度', 40, 220, 1], ['ACC', '地上の加速', 200, 4000, 10], ['FRIC', '地上のブレーキ', 200, 4000, 10],
        ['AIR', '空中の加速', 100, 3000, 10], ['AIRF', '空中のブレーキ', 0, 1500, 10]]],
      ['ジャンプ・おちる', [
        ['JUMP', 'ジャンプ力', 150, 500, 1], ['GRAV', '重力(のぼり)', 400, 2400, 10], ['FALLM', 'おちる時の重力倍率', 0.6, 3, 0.05],
        ['MAXFALL', 'おちる最高速', 150, 800, 5], ['CUT', 'ボタンを離した時の重力倍率', 1, 5, 0.1],
        ['COYOTE', 'コヨーテ時間(秒)', 0, 0.3, 0.01], ['JBUF', '先行入力(秒)', 0, 0.3, 0.01]]],
      ['ふわり・ほか', [
        ['HOVER_T', 'ふわりの時間(秒)', 0, 1.5, 0.01], ['HOVER_VY', 'ふわりのおちる速さ', 0, 150, 1], ['BOUNCE', 'ばねの強さ', 200, 800, 5],
        ['DASH_V', 'ダッシュ速度', 100, 500, 5], ['DASH_T', 'ダッシュ時間(秒)', 0.05, 0.5, 0.01],
        ['ICE_ACC', 'こおりの加速', 50, 1000, 10], ['ICE_FRIC', 'こおりのブレーキ', 10, 600, 5]]],
      ['まど(背景)', [
        ['WIN_FLIP', 'めくれる時間(秒)', 0.2, 2, 0.05], ['WIN_PERIOD', '閉じる間隔(倍率・大きいほど たまに)', 0.5, 4, 0.1], ['WIN_CLOSED', '閉じている長さ(倍率)', 0, 2, 0.1]]],
    ];
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
    const panel = el('aside', null); panel.id = 'tune';
    const head = el('div', 'tune-head'); head.append(el('strong', null, '操作感チューニング'));
    const btnReset = el('button', 'tiny ghost', 'もどす'), btnCopy = el('button', 'tiny ghost', 'コピー');
    head.append(btnReset, btnCopy); panel.append(head);

    const live = el('div', 'tune-live'); const cvs = el('canvas'); cvs.width = 216; cvs.height = 76; live.append(cvs);
    const info = el('pre', 'tune-info'); live.append(info); panel.append(live);
    const legend = el('div', 'tune-legend'); legend.innerHTML = '<span style="color:#4c9be8">■ よこ速度</span> <span style="color:#e8563f">■ たて速度</span>'; panel.append(legend);

    const rows = {};
    const fmt = (k, v) => String(Math.round(v * 100) / 100);
    for (const [title, items] of GROUPS) {
      const g = el('details'); g.open = true; g.append(el('summary', null, title));
      for (const [k, label, min, max, step] of items) {
        const row = el('label', 'tune-row'), name = el('span', 'tune-name', label), val = el('span', 'tune-val');
        const inp = el('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = TU[k];
        const sync = () => { val.textContent = fmt(k, TU[k]); val.classList.toggle('chg', TU[k] !== TUNE_DEF[k]); };
        inp.addEventListener('input', () => { TU[k] = +inp.value; sync(); });
        // スライダーに フォーカスが のこると ← → が スライダーを うごかして ゲームが 操作できなくなるので、はなしたら外す
        const drop = () => inp.blur(); inp.addEventListener('change', drop); inp.addEventListener('pointerup', drop);
        row.append(name, val, inp); g.append(row); rows[k] = { inp, sync }; sync();
      }
      panel.append(g);
    }
    const toggle = el('button', 'ghost tiny', '調整パネル ▸'); toggle.id = 'tune-toggle';
    document.body.append(panel, toggle);
    const setOpen = (on) => { document.body.classList.toggle('tuning', on); toggle.textContent = on ? '調整パネル ◂' : '調整パネル ▸'; dispatchEvent(new Event('resize')); };
    toggle.onclick = () => setOpen(!document.body.classList.contains('tuning'));
    btnReset.onclick = () => { Object.assign(TU, TUNE_DEF); for (const k in rows) { rows[k].inp.value = TU[k]; rows[k].sync(); } };
    btnCopy.onclick = () => {
      const txt = JSON.stringify(TU).replace(/,/g, ', ');
      const done = () => UI.toast('いまの値をコピーしました', 1500);
      try { navigator.clipboard.writeText(txt).then(done, () => prompt('コピーしてください', txt)); } catch (e) { prompt('コピーしてください', txt); }
    };
    setOpen(true);

    // 読みとり(計算した値)とグラフ
    const ctx2 = cvs.getContext('2d'), N = 216, hx = new Float32Array(N), hy = new Float32Array(N); let hi = 0, acc2 = 0, last2 = performance.now(), infoT = 0;
    function derived() {
      const jh = TU.JUMP * TU.JUMP / (2 * TU.GRAV), tUp = TU.JUMP / TU.GRAV, tDn = Math.sqrt(2 * jh / (TU.GRAV * TU.FALLM)), air = tUp + tDn;
      const short = (TU.JUMP * TU.JUMP) / (2 * TU.GRAV * TU.CUT);
      return '最高ジャンプ ' + jh.toFixed(1) + 'px (' + (jh / T).toFixed(1) + 'マス)\n'
        + 'ちょん押し   ' + short.toFixed(1) + 'px (' + (short / T).toFixed(1) + 'マス)\n'
        + '滞空時間     ' + air.toFixed(2) + '秒 / とぶ距離 約' + Math.round(TU.RUN * air) + 'px\n'
        + 'トップ速度まで ' + (TU.RUN / TU.ACC).toFixed(2) + '秒 / とまる距離 ' + Math.round(TU.RUN * TU.RUN / (2 * TU.FRIC)) + 'px';
    }
    function frame() {
      requestAnimationFrame(frame);
      const p = G.p, on = G.mode === 'play' && p && !G.paused;
      // 画面の更新回数に関係なく、1秒=60サンプルで記録する(グラフの横軸は 約3.6秒)
      const now = performance.now(); acc2 += Math.min(250, now - last2) / (1000 / 60); last2 = now;
      for (; acc2 >= 1; acc2--) { hx[hi] = on ? p.vx : 0; hy[hi] = on ? p.vy : 0; hi = (hi + 1) % N; }
      if (!document.body.classList.contains('tuning')) return;
      const w = cvs.width, h = cvs.height; ctx2.clearRect(0, 0, w, h); ctx2.fillStyle = '#0006'; ctx2.fillRect(0, 0, w, h);
      ctx2.strokeStyle = '#ffffff30'; ctx2.beginPath(); ctx2.moveTo(0, h / 2); ctx2.lineTo(w, h / 2); ctx2.stroke();
      const line = (arr, col, sc) => { ctx2.strokeStyle = col; ctx2.beginPath(); for (let i = 0; i < N; i++) { const v = arr[(hi + i) % N], x = i, y = h / 2 - v * sc; i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y); } ctx2.stroke(); };
      line(hx, '#4c9be8', (h / 2) / 260); line(hy, '#e8563f', (h / 2) / 520);
      if (now - infoT > 100 && (infoT = now)) info.textContent = derived() + (on ? '\n\nvx ' + p.vx.toFixed(0) + '  vy ' + p.vy.toFixed(0) + '  ' + (p.ground ? '接地' : '空中') : '\n\n(ステージを あそぶと 速度が出ます)');
    }
    frame();
  })();

  // ===== BGMの切りかえ: 画面・ステージ(ワールド)・「なおす」中かどうかで きめる =====
  const bgmFor = (lv) => 'world' + Math.min(14, Math.max(1, window.lookOf ? window.lookOf(lv) : (lv.world | 0 || 1))); // ワールド(見た目)ごとに 曲が ちがう(1〜14)
  function syncBGM() {
    let name = null, delay = 0.15;
    if (G.mode === 'title' || G.mode === 'opening') name = 'title';
    else if (G.mode === 'select') name = 'select';
    else if (G.mode === 'result') { name = 'select'; delay = 2.4; } // クリアのジングルが おわってから
    else if (G.mode === 'play' && G.level && !G.cleared) { name = (G.p && G.p.dead) ? null : bgmFor(G.level); if (performance.now() < introUntil) delay = (introUntil - performance.now()) / 1000; } // ミスのあいだは BGMを 止める
    BGM.want(name, delay);
    // うごいている・ゴールが ちかい ときは ドラムが にぎやかに、じっと かんがえている ときは しずかに
    const pl = G.mode === 'play' && G.p && !G.cleared ? G.p : null, nowMs = performance.now();
    if (pl && (Math.abs(pl.vx) > 25 || !pl.ground || (G.flag && Math.abs(pl.x - G.flag.x) < 5 * T))) syncBGM.moved = nowMs;
    BGM.intensity(!pl || (G.edit && G.edit.on) ? (pl ? 0 : 1) : (nowMs - (syncBGM.moved || 0) < 2500 ? 1 : 0));
    BGM.duck(G.mode === 'play' && ((G.edit && G.edit.on) || (G.p && G.p.dead > 0)));
  }

  // ===== メインループ =====
  // 1ステップ(固定 DT)の 進めかた。入力 → ゲームロジック(update) → 演出、の順。ゲーム時間(update)と 演出時間(FX.update)は 別。
  // ヒットストップ中は、ゲーム時間だけが 止まる。演出は ふつうに すすみ、「止める」と きめた粒だけ いっしょに 止まる
  function stepOnce(dt) {
    const live = G.mode === 'play' && !!G.edit && !G.edit.on && !(G.xpl && G.xpl.on), frozen = live && G.hitstop > 0;
    GameInput.tick(frozen);
    update(dt); stepEditFx(dt);
    if (FXON && G.mode === 'play') FX.update(dt, frozen);
  }
  let last = performance.now(), acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (G.paused) { last = now; return; }
    if (G.xpl && G.xpl.on) { if (G.mode !== 'play') setExplain(false); else { last = now; syncBGM(); render(); return; } } // せつめいモード: 時間を とめる
    syncBGM();
    acc += Math.min(.1, (now - last) / 1000); last = now;
    while (acc >= DT) { stepOnce(DT); acc -= DT; }
    render();
  }
  loadLevel(0); render(); UI.title();
  if (/[?&]preview=1/.test(location.search)) { // せっていの プレビュー用(iframe): 1-1を しずかに 1枚だけ見せる。さわれない・音なし・保存なし
    muted = true; document.body.style.pointerEvents = 'none'; document.body.classList.add('is-preview'); UI.start(0); G.paused = true; setInterval(render, 250); // 絵の よみこみが おわるまで 何度か かきなおす
  }
  if (/[?&]fxlab=1/.test(location.search)) { // Effect Studio の「ゲームで試す」用: じっさいの 1-1 で、演出だけ ためす。BGMなし・紹介なし・記録なし
    bgmOff = true; UI.start(0); G.hitstop = 0; introUntil = 0;
    const lab = () => ({ x: G.p.x + 5, y: G.p.y + 15 });
    const common = {
      retry() { G.cleared = false; loadLevel(0); G.hitstop = 0; },
      jumpToGoal() { G.p.x = G.flag.x - 40; G.p.y = G.flag.y; G.cam.x = Math.max(0, G.p.x - 100); },
    };
    if (!FXON) window.__fxlab = Object.assign({ // 「これまでの演出」(?fx=1 なし)側。Studio の くらべる で つかう
      cfg: {}, load() {}, play() {}, clear() { this.legacy('stage.clear'); },
      legacy(ev) {
        const p = lab();
        if (ev === 'block.break') { SFX.hit(); spawnParts(p.x + 24, p.y - 8, 8, '#B07A4F', 70); G.shake = 3; }
        else if (/^ener\.land/.test(ev)) { SFX.land(); spawnDust(p.x, p.y - 1, ev === 'ener.landHard' ? 10 : ev === 'ener.land' ? 6 : 4, ev === 'ener.landHard' ? 58 : 40); if (ev === 'ener.landHard') G.shake = Math.max(G.shake, 1.5); }
        else if (ev === 'stage.clear') { G.cleared = true; G.clearT = 0; G.confT = 0; spawnConfetti(G.flag.x + G.flag.w / 2, G.flag.y + 4, 36); spawnRing(G.flag.x + G.flag.w / 2, G.flag.y + 6, 16, 80, '#F5C842'); G.flash = Math.max(G.flash, .18); SFX.win(); }
      },
    }, common);
    else window.__fxlab = Object.assign({
      legacy() {},
      load(d) { FX.reset(); FX.load(d); }, cfg: FX.config,
      play(name, ox, oy, opt) { const p = lab(); FX.reset(); FX.play(name, { x: p.x + (ox || 0), y: p.y + (oy || 0), color: '#B07A4F' }, opt); },
      clear(name) { // ほんもののクリアと おなじ見た目(記録は のこさない)。name = ためす プリセット
        G.cleared = true; G.clearT = 0; G.confT = 0; FX.reset(); const at = { x: G.flag.x + G.flag.w / 2, y: G.flag.y + 6, color: '#F5C842' }; if (name) FX.play(name, at); else FX.emit('stage.clear', at); spawnConfetti(G.flag.x + G.flag.w / 2, G.flag.y + 4, 36); G.flash = Math.max(G.flash, .18); },
    }, common);
  }
  { // ?test=ID : ステージさくせいページからのテストプレイ
    const m = DEMO ? null : /[?&]test=([^&]+)/.exec(location.search);
    if (m) { const i = LEVELS.findIndex(l => l.id === decodeURIComponent(m[1])); if (i >= 0) { audio(); UI.start(i); if (EDITOR_TEST) UI.toast('テストプレイ中：右上の ☰ でステージ作成に戻る', 4000); } }
  }
  if ($('#btn-editor')) $('#btn-editor').onclick = () => { location.href = 'editor.html'; };
  requestAnimationFrame(loop);

  // ===== テストようの口(自どうプレイが使う) =====
  window.__geko = { OP, stepOnce,
    G, input, press, update, render, UI, LEVELS, T, TL, COLORS, TOOLS, makeEnemy, setEdit, undoEdit, redoEdit, runPlan, planFor, normRect,
    // 自どうプレイ・テストよう: {tool, rect, dst, srcCell, col, opts} を指定して、実際のなおすとおなじ処理をぎょうう
    runTool(spec) {
      const E = G.edit; E.tool = spec.tool; Object.assign(E.opts, spec.opts || {});
      const plan = planFor(spec.tool, { rect: spec.rect, dst: spec.dst, srcCell: spec.srcCell, col: spec.col, fcolor: spec.fcolor });
      const ok = runPlan(plan); return { ok, msg: ok ? '' : (plan.msg || E.msg) };
    },
    step(n) { for (let i = 0; i < n; i++) stepOnce(DT); },
    start(i) { UI.start(i); G.paused = true; },
    setLiftMode(m) { if (m === null) { LIFT_MODE = /[?&]liftmode=A/i.test(location.search) ? 'A' : 'B'; LIFT_FORCED = /[?&]liftmode=/i.test(location.search); } else { LIFT_MODE = m === 'B' ? 'B' : 'A'; LIFT_FORCED = true; } }, getLiftMode() { return liftMode(); }, setLiftRule(m) { LIFT_RULE = /^(purple|core|free)$/.test(m) ? m : ''; }, setUnify(v) { UNIFY_URL = !!v; }, setLiftJudge(v) { LIFTJ = v === null ? null : (v ? 1 : 0); }, // 結合リフトの ブロックとの干渉: A=とまる / B=おして はこぶ(開発用)
  };
})();

