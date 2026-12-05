/* 結合・分割リフト(試験実装)の検証ステージ集(LF-1〜)。ひらきかた: v2/index.html?lf=1 （公開版には ふくまれない。 levels.js のあとに よみこまれ、LEVELS を おきかえる）
   ・ 紫の「リフトブロック」(いろ6)を、一列に 2つ以上 「セルの結合」すると、その範囲を往復する リフトになる。「結合の解除」で もとの ブロックに もどる。
   ・ 結合ルール(level.liftrule): purple=紫だけ / core=コア(紫)1つ＋おなじブロック(コアの いちが でばを きめる) / free=おなじブロックなら なんでも。EX-1〜8 は 拡張PoC。
   ・ ブロックとの干渉は、ゲーム全体の ふつうは「おして はこぶ」(モードB)。この試験ステージは、きめが なければ「とまる」(モードA)。URLに &liftmode=B/A で いつも そちらに できる。LF-8・EX-1 は モードB(ステージ側で きめている)。
   ・ 解き方(solution)は、どの面も 盤面テスト(tests/regression.html の N11〜)で「その手順で リフトが ねらいの 高さ・位置まで うごく」ことまで たしかめてある。クリアまでの 通しプレイは 人の 実機確認が 必要。 */
(function () {
  'use strict';
  if (!/[?&]lf=1/.test(location.search)) return;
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
      gem(x, y) { m.gems.push([x, y]); },
      judge(x, y, type, color2, id) { m.judges.push([x, y, type, color2 || 0, id || 0]); },
      door(x, y, hh, id) { m.doors.push([x, y, hh, id || 0]); },
    };
    def.build(m);
    for (const r of front) for (let x = 0; x < r.length; x++) if (r[x] === 'S') r[x] = 'B';
    return {
      id: def.id, name: def.name, world: 1, w, h, tools: def.tools || [], energy: def.energy !== undefined ? def.energy : 20, liftmode: def.liftmode || 'A', liftrule: def.liftrule, liftjudge: def.liftjudge,
      front: front.map(r => r.join('')), color, lock,
      ents: m.ents, lifts: m.lifts, switches: m.switches, doors: m.doors, judges: m.judges, gems: m.gems, sparks: m.sparks, checks: m.checks, start: m.start, flag: m.flag,
      hints: def.hints || [], solution: def.sol || [], bg: '#C7B9EE', bg2: '#B8A8E6', par: 0, note: def.note,
    };
  }
  const L = [];

  L.push(make({ id: 'LF-1', name: 'たてのリフト', w: 24, tools: ['merge', 'unmerge'], energy: 12,
    hints: [{ x: 1, text: '紫のブロックを たてに 選んで「セルの結合」。リフトになって、上下に うごくよ' }],
    build(m) { m.floor(); m.lb(8, 5, 8, 9); m.rect(9, 5, 20, 5, '#'); m.flag = [18, 4]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 8, y0: 5, x1: 8, y1: 9 } }] }] }));

  L.push(make({ id: 'LF-2', name: 'ひらくシャッター', w: 24, tools: ['merge', 'unmerge'], energy: 8,
    hints: [{ x: 1, text: '屋根の紫ブロックを よこに 結合すると、動く屋根に。すき間から 下へ おりよう' }],
    build(m) { m.floor(); m.rect(5, 9, 5, 9, '#'); m.rect(6, 8, 6, 9, '#'); m.rect(7, 7, 7, 9, '#'); m.rect(8, 6, 8, 9, '#'); m.rect(9, 6, 9, 9, 'S'); m.rect(13, 6, 13, 9, 'S'); m.lb(10, 6, 12, 6); m.flag = [11, 9]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 10, y0: 6, x1: 12, y1: 6 } }] }] }));

  L.push(make({ id: 'LF-3', name: 'ふたつの高さ', w: 26, tools: ['merge', 'unmerge'], energy: 12,
    hints: [{ x: 1, text: '長いリフトは、いくつもの足場の高さを とおる。ほしい高さで 乗りかえよう' }],
    build(m) { m.floor(); m.lb(6, 4, 6, 9); m.rect(7, 7, 10, 7, '#'); m.gem(8, 6); m.rect(7, 4, 22, 4, '#'); m.flag = [20, 3]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 6, y0: 4, x1: 6, y1: 9 } }] }] }));

  L.push(make({ id: 'LF-4', name: 'つくりなおすリフト', w: 26, tools: ['merge', 'unmerge', 'sort'], energy: 30,
    hints: [{ x: 1, text: '4つの ブロックで 低い足場へ。そのあと、ほどいて、位置を かえて、もういちど 結合しよう' }],
    build(m) { m.floor(); m.lb(5, 6, 5, 9); m.rect(6, 6, 11, 6, '#'); m.rect(6, 3, 22, 3, '#'); m.flag = [20, 2]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 5, y0: 6, x1: 5, y1: 9 } }] }, { edits: [{ tool: 'unmerge', rect: { x0: 5, y0: 6, x1: 5, y1: 9 } }, { tool: 'sort', rect: { x0: 5, y0: 3, x1: 5, y1: 9 }, opts: { sort: 'U' } }, { tool: 'merge', rect: { x0: 5, y0: 3, x1: 5, y1: 6 } }] }] }));

  L.push(make({ id: 'LF-5', name: 'ブロックの わりふり', w: 26, tools: ['merge', 'unmerge'], energy: 20,
    hints: [{ x: 1, text: '6つの ブロックを 1本の長いリフトに？ 短いリフト2本に？' }],
    build(m) { m.floor(); m.lb(6, 4, 6, 9); m.rect(7, 7, 10, 7, '#'); m.gem(8, 6); m.rect(7, 4, 22, 4, '#'); m.flag = [20, 3]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 6, y0: 7, x1: 6, y1: 9 } }, { tool: 'merge', rect: { x0: 6, y0: 4, x1: 6, y1: 6 } }] }] }));

  L.push(make({ id: 'LF-7', name: 'とめて のぼる', w: 24, tools: ['merge', 'unmerge', 'sort'], energy: 20,
    hints: [{ x: 1, text: 'うえは 天井。のぼりすぎると はさまれる。レールに ブロックを よせて、リフトを 途中で とめよう' }],
    build(m) { m.floor(); m.ceil(3); m.lb(8, 3, 8, 9); m.rect(9, 6, 14, 6, '#'); m.blk(9, 5, 0); m.flag = [13, 5]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 8, y0: 3, x1: 8, y1: 9 } }] }, { edits: [{ tool: 'sort', rect: { x0: 8, y0: 5, x1: 9, y1: 5 }, opts: { sort: 'L' } }] }] }));

  L.push(make({ id: 'LF-8', name: 'ブロックを はこぶ（モードB）', w: 26, tools: ['merge', 'unmerge', 'sort'], energy: 20, liftmode: 'B',
    hints: [{ x: 1, text: 'リフトに ブロックを おさせて、あの 判定セルまで はこぼう（このステージだけ 「おして はこぶ」モード）' }],
    build(m) { m.floor(); m.lb(3, 9, 8, 9); m.blk(11, 9, 0); m.judge(9, 9, 'exist', 0, 0); m.door(14, 0, 10, 0); m.flag = [18, 9]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 3, y0: 9, x1: 8, y1: 9 } }] }, { edits: [{ tool: 'sort', rect: { x0: 3, y0: 9, x1: 11, y1: 9 }, opts: { sort: 'L' } }] }] }));


  // ===== 拡張PoC(EX): 大型リフト・あつさ・既存ブロックのリフト化(コア)・判定セル =====
  L.push(make({ id: 'EX-1', name: 'ならんだブロックを 3つ いっぺんに（大型・モードB）', w: 26, tools: ['merge', 'unmerge', 'sort'], energy: 30, liftmode: 'B',
    hints: [{ x: 1, text: '3×6の紫を 結合すると、幅3のリフトに。よこに ならべた 3つの ブロックを いっぺんに 押して、3つの 判定セルへ はこぼう' }],
    build(m) { m.floor(); m.lb(4, 4, 6, 9); m.blk(7, 5, 0); m.blk(8, 5, 0); m.blk(9, 5, 0); for (let x = 4; x <= 6; x++) m.judge(x, 3, 'exist', 0, 0); m.door(14, 0, 10, 0); m.flag = [18, 9]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 4, y0: 4, x1: 6, y1: 9 } }] }, { edits: [{ tool: 'sort', rect: { x0: 4, y0: 5, x1: 9, y1: 5 }, opts: { sort: 'L' } }] }] }));

  L.push(make({ id: 'EX-2', name: 'むきと でばを えらぶ', w: 26, tools: ['merge', 'unmerge'], energy: 20,
    hints: [{ x: 1, text: '2×6の紫。「むき」と「はじめの いち」と「あしばの ながさ」を えらんで 結合。ながさ2で、幅2の板を よこに うごかせる' }],
    build(m) { m.floor(); m.lb(6, 4, 7, 9); m.rect(8, 4, 22, 4, '#'); m.flag = [20, 3]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 6, y0: 4, x1: 7, y1: 9 }, opts: { liftAxis: 'v' } }] }] }));

  L.push(make({ id: 'EX-3', name: 'こおりのリフト（コア＋氷）', w: 26, tools: ['merge', 'unmerge'], energy: 12, liftrule: 'core',
    hints: [{ x: 1, text: '紫の「コア」と 氷（青）を いっしょに 結合。コアが 下だから、下から でる。氷の足場は すべるよ' }],
    build(m) { m.floor(); for (let y = 5; y <= 8; y++) m.blk(8, y, 2); m.blk(8, 9, 6); m.rect(9, 5, 20, 5, '#'); m.flag = [18, 4]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 8, y0: 5, x1: 8, y1: 9 } }] }] }));

  L.push(make({ id: 'EX-4', name: 'もろいリフト（コア＋ひび割れ）', w: 26, tools: ['merge', 'unmerge'], energy: 12, liftrule: 'core',
    hints: [{ x: 1, text: 'もろい足場は、乗ると 0.5びょうで くずれる。くずれる まえに、ジャンプで のりうつろう' }],
    build(m) { m.floor(); m.blk(8, 7, 4); m.blk(8, 8, 4); m.blk(8, 9, 6); m.rect(9, 6, 20, 6, '#'); m.flag = [18, 5]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 8, y0: 7, x1: 8, y1: 9 } }] }] }));

  L.push(make({ id: 'EX-5', name: 'コアは 1こ（つくりなおし）', w: 26, tools: ['merge', 'unmerge', 'sort'], energy: 30, liftrule: 'core',
    hints: [{ x: 1, text: 'コアは 1こだけ。リフトを いっぽんしか つくれない。ほどいて、よせて、もういちど 結合しよう' }],
    build(m) { m.floor(); m.blk(5, 6, 0); m.blk(5, 7, 0); m.blk(5, 8, 0); m.blk(5, 9, 6); m.rect(6, 6, 11, 6, '#'); m.rect(6, 3, 22, 3, '#'); m.flag = [20, 2]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 5, y0: 6, x1: 5, y1: 9 } }] }, { edits: [{ tool: 'unmerge', rect: { x0: 5, y0: 6, x1: 5, y1: 9 } }, { tool: 'sort', rect: { x0: 5, y0: 3, x1: 5, y1: 9 }, opts: { sort: 'U' } }, { tool: 'merge', rect: { x0: 5, y0: 3, x1: 5, y1: 6 } }] }] }));

  L.push(make({ id: 'EX-6', name: 'コアの いち（でばを きめる）', w: 26, tools: ['merge', 'unmerge', 'transform'], energy: 20, liftrule: 'core',
    hints: [{ x: 1, text: 'コアが 上に あると、リフトは 上から でる。上下反転で、コアを 下へ うつせる' }],
    build(m) { m.floor(); m.blk(8, 5, 6); for (let y = 6; y <= 9; y++) m.blk(8, y, 0); m.rect(9, 5, 20, 5, '#'); m.flag = [18, 4]; },
    sol: [{ edits: [{ tool: 'transform', rect: { x0: 8, y0: 5, x1: 8, y1: 9 }, opts: { tf: 'flipV' } }, { tool: 'merge', rect: { x0: 8, y0: 5, x1: 8, y1: 9 } }] }] }));

  L.push(make({ id: 'EX-7', name: 'コアなし（おなじブロック なら なんでも）', w: 26, tools: ['merge', 'unmerge', 'sort'], energy: 30, liftrule: 'free',
    hints: [{ x: 1, text: 'EX-5と おなじ 盤面。こんどは コア いらず。ブロックが 7つ あるので、長い リフトが 1本 つくれる' }],
    build(m) { m.floor(); for (let y = 3; y <= 9; y++) m.blk(5, y, 0); m.rect(6, 6, 11, 6, '#'); m.rect(6, 3, 22, 3, '#'); m.flag = [20, 2]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 5, y0: 3, x1: 5, y1: 9 } }] }] }));

  L.push(make({ id: 'EX-8', name: '足場が 扉を あける（判定セル）', w: 26, tools: ['merge', 'unmerge'], energy: 12, liftrule: 'core', liftjudge: true,
    hints: [{ x: 1, text: '氷の リフトが 右はしに ついた ときだけ、判定セルが 反応して 扉が あく。いそいで くぐろう' }],
    build(m) { m.floor(); m.blk(3, 9, 6); for (let x = 4; x <= 8; x++) m.blk(x, 9, 2); m.judge(8, 9, 'exist', 0, 0); m.door(11, 0, 10, 0); m.flag = [16, 9]; },
    sol: [{ edits: [{ tool: 'merge', rect: { x0: 3, y0: 9, x1: 8, y1: 9 } }] }] }));

  window.LEVELS_LF = L; window.LEVELS = L;
})();
