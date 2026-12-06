/* 「考えて解くパズル」試作(v2/levels_th.js, ?th=1)の 検証。 ゲームを v2/index.html?th=1 で ひらいた ブラウザの コンソールで:
     eval(await (await fetch('../scripts/check_th.js')).text()); const r = await CheckTH.run();  // r に ぜんぶの 結果
   ・ 想定解(solution)の 編集を ぜんぶ 最初に 入れて、ボットが ほんとうに クリアできるか
   ・ 編集なし では クリアできない こと(ねらいの 編集を 飛ばす ぬけ道が ない)
   ・ ねらいから はずした 編集(neg)では クリアできない こと */
(function () {
  const L = window.LEVELS, idx = (id) => L.findIndex(l => l.id === id);
  const NEG = { // ステージID: [名前, 編集, applyFirst]
    'TH-37': [['先に 参照元を 空にする(橋が できない)', null, true]],
    'TH-19': [['保護だけ(橋が できない)', [{ tool: 'protect', rect: { x0: 12, y0: 4, x1: 23, y1: 10 } }], true]],
    'TH-13': [['青を のこす', [{ tool: 'filter', fcolor: 2 }], true], ['赤を のこす', [{ tool: 'filter', fcolor: 1 }], true]],
    'TH-01': [['範囲の 右はしが 1つ はみ出る', [{ tool: 'sort', rect: { x0: 10, y0: 4, x1: 15, y1: 5 }, opts: { sort: 'R' } }], true]],
    'TH-49': [['幅広1本(2×4)', [{ tool: 'merge', rect: { x0: 3, y0: 4, x1: 6, y1: 5 } }, { tool: 'sort', rect: { x0: 4, y0: 0, x1: 4, y1: 5 }, opts: { sort: 'D' } }], true]],
  };
  const LATE = { 'TH-37': 40000 }; // 編集を 「わたってから」 する 面は、ボットが タイミングも さがす(最初に 入れない)
  window.CheckTH = {
    async run(ms) {
      ms = ms || 15000; const out = []; if (!window.StageBot) (0, eval)(await (await fetch('../scripts/stage_bot.js')).text());
      for (const lv of L) {
        if (!/^TH-/.test(lv.id)) continue; const i = idx(lv.id), sol = lv.solution[0].edits;
        const a = await StageBot.solve(i, { edits: sol, applyFirst: !LATE[lv.id], maxMs: LATE[lv.id] || ms });
        out.push({ id: lv.id, what: '想定解', expect: true, ok: a.ok, pass: a.ok === true });
        const b = await StageBot.solve(i, { edits: [], maxMs: ms });
        out.push({ id: lv.id, what: '編集なし', expect: false, ok: b.ok, pass: b.ok === false });
        for (const n of (NEG[lv.id] || [])) { const c = await StageBot.solve(i, { edits: n[1] || sol, applyFirst: n[2], maxMs: ms }); out.push({ id: lv.id, what: n[0], expect: false, ok: c.ok, pass: c.ok === false }); }
      }
      return out;
    },
  };
})();
