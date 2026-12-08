/* 「ひながた」(v2/levels_lab.js, ?lab=1)の 検証。 ゲームを v2/index.html?lab=1 で ひらいた ブラウザの コンソールで:
     eval(await (await fetch('../scripts/check_lab.js')).text()); const r = await CheckLAB.run();  // pass が false の ものが 失敗
   ・ 12ゾーンぜんぶに ワープして 数秒ずつ うごかし、エラーが 出ない  ・ 判定セルで 扉が あく(ある/あいている/色)・スイッチ
   ・ ほどけない リフトは ほどけない / ほどける リフトは ほどける / 紫のブロックは 結合できる */
(function () {
  const g = window.__geko, G = g.G, ZW = 24, GY = 13;
  const tool = (t, rect, opts) => g.runTool({ tool: t, rect, opts });
  const open = () => { g.start(0); G.hitstop = 0; G.paused = false; for (let k = 0; k < 3; k++) g.stepOnce(1 / 60); };
  const warp = (z, dx) => { G.p.x = (z - 1) * ZW * 16 + (dx || 30); G.p.y = GY * 16 - 14; G.p.vx = G.p.vy = 0; G.p.dead = false; };
  window.CheckLAB = {
    run() {
      const out = [], add = (what, ok, expect) => out.push({ what, ok, expect: expect === undefined ? true : expect, pass: ok === (expect === undefined ? true : expect) });
      const errs = []; const onerr = (e) => errs.push(e.message); window.addEventListener('error', onerr);
      open(); const lv = G.level;
      add('ステージ名 LAB-ALL・横288', lv.id === 'LAB-ALL' && lv.w === 288);
      add('カギ3こ', G.keysTotal, 3); add('てき10しゅるいいじょう', new Set(G.enemies.map(e => e.type)).size >= 10);
      add('通常リフトと 結合ずみリフトが ある', G.lifts.some(l => !l.cmb) && G.lifts.some(l => l.cmb));
      for (let z = 1; z <= 12; z++) { open(); warp(z); try { for (let k = 0; k < 240; k++) { g.stepOnce(1 / 60); if (G.p.dead) warp(z); } } catch (e) { errs.push('zone' + z + ':' + e.message); } }
      add('ぜんゾーン 4秒ずつ あそんで エラーなし(' + errs.join(',') + ')', errs.length, 0);
      // ゾーン5: 3つの 扉
      open(); const z5 = 4 * ZW;
      tool('sort', { x0: z5 + 1, y0: GY, x1: z5 + 5, y1: GY }, { sort: 'R' }); g.step(2); add('ある判定: 石を よせると 扉0が あく', G.doors.find(d => d.id === 0).open || (g.step(30), G.doors.find(d => d.id === 0).open));
      tool('sort', { x0: z5 + 10, y0: GY, x1: z5 + 13, y1: GY }, { sort: 'R' }); g.step(30); add('あいている判定: 石を どかすと 扉1が あく', G.doors.find(d => d.id === 1).open);
      tool('sort', { x0: z5 + 17, y0: GY, x1: z5 + 20, y1: GY }, { sort: 'R' }); g.step(30); add('色の判定: 緑の石を よせると 扉2が あく', G.doors.find(d => d.id === 2).open);
      // ゾーン6: スイッチ
      open(); const z6 = 5 * ZW; tool('sort', { x0: z6 + 1, y0: GY - 1, x1: z6 + 2, y1: GY - 1 }, { sort: 'R' }); g.step(90); add('スイッチに 磁石が のると 扉3が あく', G.doors.find(d => d.id === 3).open);
      // ゾーン8: ほどけない / ゾーン11: ほどける・結合できる
      open(); let r = tool('unmerge', { x0: 7 * ZW + 1, y0: GY + 1, x1: 7 * ZW + 7, y1: GY + 1 }); add('ゾーン8の リフトは ほどけない', r.ok, false);
      r = tool('unmerge', { x0: 10 * ZW + 10, y0: GY + 1, x1: 10 * ZW + 21, y1: GY + 1 }); add('ゾーン11の リフトは ほどけて 橋になる', r.ok);
      open(); const z11 = 10 * ZW; r = tool('merge', { x0: z11 + 2, y0: GY, x1: z11 + 7, y1: GY }, { liftAxis: 'h', liftK: 3, liftStart: 'lo' }); add('紫の ブロックを 結合できる(' + (r.msg || '') + ')', r.ok);
      window.removeEventListener('error', onerr); return out;
    },
  };
  g.step = g.step || ((n) => { for (let i = 0; i < n; i++) g.stepOnce(1 / 60); });
})();
