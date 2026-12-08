/* 「はじめから 結合ずみの リフト」の テストステージ(v2/levels_il.js, ?il=1)の 検証。 ゲームを v2/index.html?il=1 で ひらいた ブラウザの コンソールで:
     eval(await (await fetch('../scripts/check_il.js')).text()); const r = await CheckIL.run();  // r に ぜんぶの 結果(pass が false の ものが 失敗)
   ・ 想定解(solution)で ボットが クリアできる / 編集が いる面(IL-3, IL-6)は、編集なしでは クリアできない
   ・ IL-4: fixed の リフトは ほどけない  ・ IL-2: ほどくと 橋に なり、結合しなおしても 周期・稼働条件を ひきつぐ
   ・ IL-5: 16マスを こえる レールも、ほどいたあとなら 結合しなおせる(はじめての 結合では 16マスまで)  ・ リフトを まもる / まもりを とく / もとにもどす(undo) */
(function () {
  const L = window.LEVELS, g = window.__geko, G = g.G;
  const idx = (id) => L.findIndex(l => l.id === id);
  const open = (id) => { g.start(idx(id)); G.hitstop = 0; G.paused = false; for (let k = 0; k < 3; k++) g.stepOnce(1 / 60); G.edit.on = true; };
  function ride5() { // IL-5 は、リフトが ゆっくり(まちが ながい)ので ボットでは なく 台本で: ゆかの はしで リフトが もどるのを まち、のって、右の はしで とびうつる
    const i = idx('IL-5'); g.start(i); G.hitstop = 0; G.paused = false;
    for (let f = 0; f < 3000 && !G.cleared; f++) {
      const Lf = G.lifts[0], p = G.p; let r = false;
      if (p.x < 125) r = true; else if (p.x < 150 && p.ground && Lf.x < 165 && Lf.x >= 159) r = true; else if (p.x >= 150 && p.x < 430 && p.ground && p.y < 162 && Lf.x >= 424) r = true; else if (p.x >= 430) r = true;
      if (p.x >= 150 && Lf.x < 424 && p.x < 470) r = false; if (p.x < 150 && Lf.x < 165 && p.x >= 125 && p.ground) r = true;
      g.input.right = r; const jump = p.ground && p.x >= 424 && p.x < 478; if (jump && !g.input.jumpHeld) g.press('jump', true); else if (!jump && g.input.jumpHeld) g.press('jump', false);
      g.stepOnce(1 / 60);
    }
    g.input.right = false; if (g.input.jumpHeld) g.press('jump', false); return !!G.cleared;
  }
  const tool = (t, rect, opts) => g.runTool({ tool: t, rect, opts });
  window.CheckIL = {
    async run(ms) {
      ms = ms || 20000; const out = [], add = (id, what, ok, expect) => out.push({ id, what, expect, ok, pass: ok === expect });
      if (!window.StageBot) (0, eval)(await (await fetch('../scripts/stage_bot.js?t=' + Date.now(), { cache: 'no-store' })).text());
      for (let i = 0; i < L.length; i++) {
        const lv = L[i]; if (!/^IL-/.test(lv.id)) continue; const sol = lv.solution[0].edits;
        const a = lv.id === 'IL-5' ? { ok: ride5() } : await StageBot.solve(i, { edits: sol, applyFirst: true, maxMs: ms }); add(lv.id, lv.id === 'IL-5' ? '台本どおりに のって わたって クリア(ボットは 長い まちが たいへんなので)' : '想定解で クリア', a.ok, true);
        if (lv.id === 'IL-3' || lv.id === 'IL-6') { const b = await StageBot.solve(i, { edits: [], maxMs: Math.min(ms, 10000) }); add(lv.id, '編集なしでは クリアできない', b.ok, false); }
      }
      // IL-4: こていした リフトは ほどけない
      open('IL-4'); let r = tool('unmerge', { x0: 10, y0: 10, x1: 19, y1: 10 }); add('IL-4', 'fixed は ほどけない', r.ok, false); add('IL-4', 'ほどけない りゆうが つたわる(' + r.msg + ')', /かたく/.test(r.msg || ''), true);
      r = tool('protect', { x0: 10, y0: 10, x1: 19, y1: 10 }); add('IL-4', 'fixed に まもりは つけられない(すでに 固定)', r.ok, false);
      // IL-2: ほどく → ブロックが ならぶ → 結合しなおす(周期 16 を ひきつぐ)
      open('IL-2'); const p0 = G.lifts[0].period; r = tool('unmerge', { x0: 10, y0: 10, x1: 19, y1: 10 });
      add('IL-2', 'ほどける', r.ok, true); add('IL-2', 'ブロックが 10こ もどる', G.front[10].slice(10, 20).every(t => t !== 0), true); add('IL-2', 'リフトが なくなる', G.lifts.filter(q => q.cmb).length, 0);
      r = tool('merge', { x0: 10, y0: 10, x1: 19, y1: 10 }, { liftAxis: 'h', liftK: 3, liftStart: 'lo' });
      add('IL-2', '結合しなおせる', r.ok, true); add('IL-2', '周期を ひきつぐ(' + p0 + ')', G.lifts.find(q => q.cmb) && G.lifts.find(q => q.cmb).period, p0);
      // IL-2: undo で ほどく まえに もどる(リフトが もどり、レールの メモも もどる)
      g.undoEdit(); g.undoEdit(); add('IL-2', 'undo×2 で はじめの じょうたい(リフト1・レール空)', G.lifts.filter(q => q.cmb).length === 1 && G.front[10].slice(10, 20).every(t => t === 0), true);
      // IL-3: はんていセルで うごかす(ctl)が 結合リフトに ついている
      open('IL-3'); add('IL-3', 'ctl が ついている', G.lifts.find(q => q.cmb).ctl, 0);
      r = tool('unmerge', { x0: 14, y0: 10, x1: 23, y1: 10 }); add('IL-3', 'ほどける', r.ok, true);
      r = tool('merge', { x0: 14, y0: 10, x1: 23, y1: 10 }, { liftAxis: 'h', liftK: 3, liftStart: 'lo' }); add('IL-3', '結合しなおしても ctl を ひきつぐ', r.ok && G.lifts.find(q => q.cmb).ctl, 0);
      // IL-5: 20マスの レールは、はじめての 結合は できない。ほどいたあとなら できる
      open('IL-5'); const p5 = G.lifts[0].period; r = tool('unmerge', { x0: 10, y0: 10, x1: 29, y1: 10 }); add('IL-5', '20マスを ほどける', r.ok, true);
      r = tool('merge', { x0: 10, y0: 10, x1: 29, y1: 10 }, { liftAxis: 'h', liftK: 3, liftStart: 'lo' }); add('IL-5', '20マスを 結合しなおせる', r.ok, true); add('IL-5', '周期 14 を ひきつぐ', G.lifts.find(q => q.cmb) && G.lifts.find(q => q.cmb).period, p5);
      r = tool('unmerge', { x0: 10, y0: 10, x1: 29, y1: 10 }); r = tool('merge', { x0: 10, y0: 10, x1: 28, y1: 10 }, { liftAxis: 'h', liftK: 3, liftStart: 'lo' }); add('IL-5', 'はんいを かえると(19マス)ふつうの きまり(16マスまで)に もどる', r.ok, false);
      // IL-6: リフトが ブロックに とまって いる(すうみりの ずれで マスに はみだす)あいだも、ブロックを 寄せられる
      g.start(idx('IL-6')); G.hitstop = 0; G.paused = false; for (let k = 0; k < 120; k++) g.stepOnce(1 / 60); G.edit.on = true; r = tool('sort', { x0: 13, y0: 4, x1: 13, y1: 10 }, { sort: 'U' }); add('IL-6', 'リフトが ブロックに とまっていても 寄せられる(' + (r.msg || '') + ')', r.ok, true); G.edit.on = false;
      // まもる / まもりを とく
      open('IL-1'); r = tool('protect', { x0: 10, y0: 10, x1: 19, y1: 10 }); add('IL-1', 'リフトを まもれる', r.ok && G.lifts[0].lock, 1);
      r = tool('unmerge', { x0: 10, y0: 10, x1: 19, y1: 10 }); add('IL-1', 'まもっている あいだは ほどけない', r.ok, false);
      r = tool('unprotect', { x0: 10, y0: 10, x1: 19, y1: 10 }); add('IL-1', 'まもりを とける', r.ok && G.lifts[0].lock, 0);
      r = tool('unmerge', { x0: 10, y0: 10, x1: 19, y1: 10 }); add('IL-1', 'まもりを といたら ほどける(' + (r.msg || '') + ')', r.ok, true);
      G.edit.on = false;
      return out;
    },
  };
})();
