/* 通常リフトを 結合リフトの しくみに そろえた とき(liftunify / ?lu=1)の「おなじ うごき」しけん。
   ゲームを ひらいた ブラウザの コンソールで(リフトの ある ステージを ふくむ ?uc=1 や ?pz=1 でも ok):
     eval(await (await fetch('../scripts/check_lu.js')).text()); const r = await CheckLU.run();   // r.bad に ちがいが あった ステージ(からなら ぜんぶ おなじ)
   やりかた: リフトの ある ステージを、(A) そのまま (B) 変換して、おなじ 乱数の 操作を 1800フレーム 入れ、毎フレーム
   エナー・リフト・てき・ブロックの いちが ぜんぶ おなじか くらべる。さらに 「なおす」(いろコピー・寄せ・保護)も まぜた 操作で くらべる。 */
(function () {
  const g = window.__geko, G = g.G, input = g.input, L = window.LEVELS;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function sig() {
    const p = G.p;
    let h = 0; for (const r of G.front) for (const t of r) h = (h * 31 + t) | 0; for (const r of G.col) for (const t of r) h = (h * 31 + t) | 0;
    return [p.x.toFixed(3), p.y.toFixed(3), p.dead ? 1 : 0, G.cleared ? 1 : 0, G.lifts.filter(l => !l.cargo).map(l => l.x.toFixed(3) + ',' + l.y.toFixed(3) + ',' + l.col).join(';'), G.lifts.filter(l => l.cargo).length, G.enemies.map(e => e.x.toFixed(2) + ',' + e.y.toFixed(2)).join(';'), h].join('|');
  }
  function run1(i, unify, frames, seed, withEdits) {
    const mr = Math.random; Math.random = rng(seed + 999); g.setUnify(unify); g.start(i); G.hitstop = 0; G.paused = false; G.mode = 'play'; window.__noEditFx = true;
    input.left = input.right = false; if (input.jumpHeld) g.press('jump', false);
    const R = rng(seed), out = []; let dir = 0, jmp = 0, k = 0;
    const lv = L[i], tools = lv.tools || [];
    for (let f = 0; f < frames; f++) {
      if (f % 20 === 0) { const q = R(); dir = q < .45 ? 1 : q < .65 ? -1 : 0; jmp = R() < .45 ? 1 : 0; }
      input.left = dir < 0; input.right = dir > 0; if (jmp && !input.jumpHeld) g.press('jump', true); else if (!jmp && input.jumpHeld) g.press('jump', false);
      if (withEdits && tools.length && f % 150 === 149) { // ときどき なおす(ランダムな はんい)
        const t = tools[Math.floor(R() * tools.length)], x0 = Math.floor(R() * Math.max(1, lv.w - 6)), y0 = Math.floor(R() * Math.max(1, lv.h - 4));
        g.setEdit(true); try { g.runTool({ tool: t, rect: { x0, y0, x1: Math.min(lv.w - 1, x0 + 1 + Math.floor(R() * 5)), y1: Math.min(lv.h - 1, y0 + Math.floor(R() * 3)) }, dst: [x0, y0], srcCell: [x0, y0], col: 1 + Math.floor(R() * 5), fcolor: 1 + Math.floor(R() * 5), opts: { sort: 'LRUD'[Math.floor(R() * 4)], color: 1 + Math.floor(R() * 5), tf: 'flipH' } }); } catch (e) { out.push('ERR'); } g.setEdit(false);
      }
      g.stepOnce(1 / 60); out.push(sig());
      if (G.cleared) break;
    }
    Math.random = mr; input.left = input.right = false; if (input.jumpHeld) g.press('jump', false); g.setUnify(null);
    return out;
  }
  window.CheckLU = {
    targets() { return L.map((l, i) => ({ l, i })).filter(o => (o.l.lifts || []).some(q => !q.merged && ((q.dx || 0) === 0) !== ((q.dy || 0) === 0))); },
    run(frames, seeds) {
      frames = frames || 1800; seeds = seeds || [1, 2]; const bad = [], res = [];
      for (const { l, i } of this.targets()) {
        for (const seed of seeds) for (const ed of [false, true]) {
          const a = run1(i, false, frames, seed, ed), b = run1(i, true, frames, seed, ed);
          let diff = -1; for (let f = 0; f < Math.max(a.length, b.length); f++) if (a[f] !== b[f]) { diff = f; break; }
          const r = { id: l.id, seed, edits: ed, frames: a.length, same: diff < 0 }; if (diff >= 0) { r.at = diff; r.a = a[diff]; r.b = b[diff]; bad.push(r); } res.push(r);
        }
      }
      g.setUnify(null); return { n: res.length, bad, levels: this.targets().length };
    },
  };
})();
