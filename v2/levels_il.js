/* 「はじめから 結合ずみの リフト」の テストステージ集(IL-1〜IL-6)。ひらきかた: v2/index.html?il=1 （公開版には ふくまれない）
   ・ docs/lift_unify_analysis.md の 検討の 試験実装。lifts[] の 項目に merged:true を つけると、ふつうの リフトと おなじ x,y,w,h,dx,dy,period,phase,col,ctl で かいた まま、結合リフトとして 読みこまれる
     (fixed:true=さくしゃの こてい(ほどけない) / push:true・false=ブロックを おす・とまる / judge:false=判定セルに かぞえない / core:true=でばの はしを コア(紫)に)
   ・ IL-1: うごく あしば / IL-2: ほどいて 橋に / IL-3: 判定セルで うごかす / IL-4: こていした リフト / IL-5: 長い レール(20マス) / IL-6: レールの なかの ブロック
   ・ solution は scripts/stage_bot.js で ほんとうに クリアできるかを たしかめる ための 編集。検証は scripts/check_il.js */
(function () {
  'use strict';
  if (!/[?&]il=1/.test(location.search)) return;
  function make(def) {
    const w = def.w, h = def.h || 12;
    const front = [], color = [], lock = [];
    for (let y = 0; y < h; y++) { front.push(new Array(w).fill('.')); color.push(new Array(w).fill(0)); lock.push(new Array(w).fill(0)); }
    const m = {
      ents: [], gems: [], sparks: [], checks: [], lifts: [], switches: [], doors: [], judges: [], start: [2, h - 3], flag: [w - 4, h - 3],
      set(x, y, ch) { front[y][x] = ch; },
      rect(x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) front[y][x] = ch; },
      floor() { m.rect(0, h - 2, w - 1, h - 1, 'S'); },
      ceil(rows) { m.rect(0, 0, w - 1, rows - 1, 'S'); },
      pit(x0, x1) { m.rect(x0, h - 2, x1, h - 1, '.'); },
      blk(x, y, c, locked) { front[y][x] = '#'; color[y][x] = c || 0; if (locked) lock[y][x] = 1; },
      lb(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { front[y][x] = '#'; color[y][x] = 6; } }, // リフトブロック(むらさき)
      paint(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) color[y][x] = c; },
      ent(type, x, y, extra) { m.ents.push(Object.assign({ type, x, y }, extra || {})); },
      gem(x, y) { m.gems.push([x, y]); },
      judge(x, y, type, color2, id) { m.judges.push([x, y, type, color2 || 0, id || 0]); },
      door(x, y, hh, id) { m.doors.push([x, y, hh, id || 0]); },
      doorH(x, y, ww, id) { m.doors.push([x, y, ww, id || 0, 'h']); },
      sw(x, y, id) { m.switches.push([x, y, id || 0]); },
      mlift(o) { m.lifts.push(Object.assign({ merged: true, h: 1, dx: 0, dy: 0, period: 8, phase: 0, col: 0 }, o)); },
    };
    m.row = (x0, x1, y, c, lk) => { for (let x = x0; x <= x1; x++) m.blk(x, y, c || 0, lk); };
    m.S = (x0, y0, x1, y1) => m.rect(x0, y0, x1, y1, 'S');
    m.wall = (x0, y0, x1, y1, c) => { m.rect(x0, y0, x1, y1, '#'); m.paint(x0, y0, x1, y1, c || 0); };
    def.build(m);
    // ワールドの きじゅんブロック。磁石の ある面は、鋼(磁石を よぶ)を いちばん うえの 1マスだけに する
    if (!front.some(r => r.includes('M'))) { for (const r of front) for (let x = 0; x < r.length; x++) if (r[x] === 'S') r[x] = 'B'; }
    else for (let y = front.length - 1; y > 0; y--) for (let x = 0; x < front[y].length; x++) if (front[y][x] === 'S' && front[y - 1][x] === 'S') front[y][x] = 'B';
    return {
      id: def.id, name: def.name, world: 32, w, h, tools: def.tools || [], energy: def.energy !== undefined ? def.energy : 0, liftmode: def.liftmode, liftrule: def.liftrule, liftjudge: def.liftjudge,
      front: front.map(r => r.join('')), color, lock,
      ents: m.ents, lifts: m.lifts, switches: m.switches, doors: m.doors, judges: m.judges, gems: m.gems, sparks: m.sparks, checks: m.checks, start: m.start, flag: m.flag,
      hints: def.hints || [], solution: def.solution || [], bg: def.bg, bg2: def.bg2, par: def.par || def.energy || 0, fog: def.fog,
      meta: def.meta || {},
    };
  }
  const L = [];
  const PAL = [['#F3E3B8', '#E9D49C'], ['#CFE8D6', '#BBDDC6'], ['#D9D2E6', '#C9C0DA'], ['#F3C9A0', '#E9B88A']];
  const F = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
  function add(n, name, o) {
    const p = PAL[L.length % PAL.length];
    L.push(make({ id: 'IL-' + n, name, w: o.w, h: o.h, tools: o.tools, energy: o.energy, liftmode: o.liftmode, liftrule: o.liftrule, liftjudge: o.liftjudge, bg: p[0], bg2: p[1], hints: o.hints || [], solution: [{ edits: o.edits || [] }], meta: { aim: o.aim, steps: o.steps || [] }, build: o.build }));
  }

  // IL-1: はじめから 結合ずみの リフト。ふつうの リフトと おなじように のって わたる
  add(1, 'うごく あしば', { w: 30, tools: ['merge', 'unmerge', 'protect', 'unprotect'], energy: 20,
    hints: [{ x: 1, text: 'この リフトは、はじめから 結合ずみ。のって わたろう' }],
    aim: '結合ずみ(merged)のリフトが、ふつうのリフトと同じ動きで足場になる。',
    steps: ['リフトに のる', 'むこうがわへ わたる'],
    build(m) { m.floor(); m.pit(10, 19); m.mlift({ x: 10, y: 10, w: 3, dx: 7, period: 8 }); m.flag = [24, 9]; } });

  // IL-2: ほどくと、レールの ぶんの ブロックが もとの マスへ もどる → 穴の はしごに なる
  add(2, 'ほどいて 橋に', { w: 30, tools: ['unmerge', 'merge'], energy: 12,
    hints: [{ x: 1, text: 'リフトを ほどくと、ブロックが ならぶ。…わたれるかも' }],
    aim: '初期配置のリフトを解除すると、レール全体にブロックが並んで橋になる(元ブロック情報が保持されている)。',
    steps: ['リフトの 通る はんいを えらんで ほどく', 'ブロックの 橋を わたる'],
    build(m) { m.floor(); m.pit(10, 19); m.mlift({ x: 10, y: 10, w: 3, dx: 7, period: 16 }); m.flag = [24, 9]; },
    edits: [{ tool: 'unmerge', rect: F(10, 10, 19, 10) }] });

  // IL-3: 判定セルで うごかす(ctl)。石を 判定セルに よせると、リフトが うごきだす
  add(3, '判定セルで うごく', { w: 34, tools: ['sort'], energy: 10,
    hints: [{ x: 1, text: '石を 判定セルまで 右へ よせると、リフトが うごく' }],
    aim: '結合リフトにも、判定セルでの稼働制御(ctl)が使える。判定セルがOFFの間は止まっている。',
    steps: ['石を 判定セルまで 右へ よせる', 'リフトに のって わたる'],
    build(m) { m.floor(); m.blk(3, 9, 0); m.judge(8, 9, 'exist', 0, 0); m.pit(14, 23); m.mlift({ x: 14, y: 10, w: 3, dx: 7, period: 8, ctl: 0 }); m.flag = [28, 9]; },
    edits: [{ tool: 'sort', rect: F(3, 9, 8, 9), opts: { sort: 'R' } }] });

  // IL-4: さくしゃが こていした リフト(fixed)。ほどけない。ふつうの リフトと おなじ あつかい
  add(4, 'ほどけない リフト', { w: 30, tools: ['unmerge', 'merge'], energy: 12,
    hints: [{ x: 1, text: 'この リフトには カギの マーク。ほどけない' }],
    aim: 'fixed のリフトは解除できない(従来の通常リフトと同じ「動かせない」を表現)。',
    steps: ['リフトに のって わたる'],
    build(m) { m.floor(); m.pit(10, 19); m.mlift({ x: 10, y: 10, w: 3, dx: 7, period: 8, fixed: true }); m.flag = [24, 9]; } });

  // IL-5: 長い レール(20マス)。ほどいたあと、おなじ はんいなら 結合しなおせる(ふつうは 16マスまで)
  add(5, '長い レール', { w: 46, tools: ['unmerge', 'merge'], energy: 12,
    hints: [{ x: 1, text: '20マスの リフト。ほどいても、おなじ はんいなら つなぎなおせる' }],
    aim: '16マスを超える初期配置リフトを、解除→再結合できる。再結合しても周期は引き継ぐ(period 14)。',
    steps: ['リフトに のって わたる'],
    build(m) { m.floor(); m.pit(10, 29); m.mlift({ x: 10, y: 10, w: 3, dx: 17, period: 14 }); m.flag = [36, 9]; } });

  // IL-6: レールの なかに はじめから ブロックが ある。リフトは(push:false なので)ぶつかって とまる。ブロックを レールの そとへ どかすと うごく
  add(6, 'レールの なかの ブロック', { w: 34, tools: ['sort'], energy: 12,
    hints: [{ x: 1, text: 'リフトが ブロックに ぶつかって とまる。ブロックを うえへ どかそう' }],
    aim: 'レール内に初期配置のブロックがあり、リフトが手前で止まる。ブロックを上へ寄せてレールの外へ出すと動いて渡れる。',
    steps: ['レールの ブロックを うえへ よせる', 'リフトに のって わたる'],
    build(m) { m.floor(); m.pit(10, 23); m.blk(13, 10, 0); m.mlift({ x: 10, y: 10, w: 3, dx: 11, period: 10, push: false }); m.flag = [28, 9]; },
    edits: [{ tool: 'sort', rect: F(13, 4, 13, 10), opts: { sort: 'U' } }] });

  window.LEVELS_IL = L; window.LEVELS = L;
})();
