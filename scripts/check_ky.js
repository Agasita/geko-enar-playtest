/* カギ(ゴールを ひらく アイテム)の テストステージ(v2/levels_ky.js, ?ky=1)の 検証。 ゲームを v2/index.html?ky=1 で ひらいた ブラウザの コンソールで:
     eval(await (await fetch('../scripts/check_ky.js')).text()); const r = await CheckKY.run();
   ・ solution の 編集で、ボットが カギを あつめて クリアできる
   ・ 編集が いる面(KY-3, KY-4)は、編集なしでは クリアできない
   ・ カギを 1こも とらずに ゴールへ ふれても クリアしない / ぜんぶ とると クリアする(ゲームの 判定そのもの) */
(function () {
  const L = window.LEVELS, g = window.__geko;
  window.CheckKY = {
    async run(ms) {
      ms = ms || 20000; const out = []; if (!window.StageBot) (0, eval)(await (await fetch('../scripts/stage_bot.js?t=' + Date.now(), { cache: 'no-store' })).text());
      for (let i = 0; i < L.length; i++) {
        const lv = L[i]; if (!/^KY-/.test(lv.id)) continue; const G = g.G, sol = lv.solution[0].edits;
        const a = await StageBot.solve(i, { edits: sol, applyFirst: true, maxMs: ms }); out.push({ id: lv.id, what: '想定解で クリア', expect: true, ok: a.ok, pass: a.ok === true });
        if (sol.length) { const b = await StageBot.solve(i, { edits: [], maxMs: Math.min(ms, 10000) }); out.push({ id: lv.id, what: '編集なしでは クリアできない', expect: false, ok: b.ok, pass: b.ok === false }); }
        g.start(i); G.hitstop = 0; G.paused = false; for (let k = 0; k < 5; k++) g.stepOnce(1 / 60);
        G.p.x = G.flag.x; G.p.y = G.flag.y; for (let k = 0; k < 4; k++) g.stepOnce(1 / 60); out.push({ id: lv.id, what: 'カギなしで ゴールに ふれても クリアしない', expect: false, ok: G.cleared, pass: !G.cleared });
        for (const k of G.pick.slice()) if (k.type === 'key') { G.p.x = k.x; G.p.y = k.y - 2; G.p.vx = G.p.vy = 0; for (let n = 0; n < 3; n++) g.stepOnce(1 / 60); }
        const all = G.keysGot === G.keysTotal; G.p.x = G.flag.x; G.p.y = G.flag.y; for (let k = 0; k < 4; k++) g.stepOnce(1 / 60); out.push({ id: lv.id, what: 'カギを ぜんぶ とると ゴールで クリア', expect: true, ok: all && G.cleared, pass: all && G.cleared });
      }
      return out;
    },
  };
})();
