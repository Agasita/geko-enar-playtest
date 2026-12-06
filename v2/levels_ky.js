/* 「カギ」(ゴールを ひらく アイテム)の テストステージ集(KY-1〜KY-4)。ひらきかた: v2/index.html?ky=1 （公開版には ふくまれない）
   ・ KY-1: カギ1こ / KY-2: カギ3こ(ゴールが さきに ある。もどって くる) / KY-3: カギが たて扉の おく / KY-4: カギが よこ扉の ふたの うえ
   ・ solution は、scripts/stage_bot.js で 「ほんとうに クリアできる」ことを たしかめる ための 編集。検証は scripts/check_ky.js */
(function () {
  'use strict';
  if (!/[?&]ky=1/.test(location.search)) return;
  function make(def) {
    const w = def.w, h = def.h || 12;
    const front = [], color = [], lock = [];
    for (let y = 0; y < h; y++) { front.push(new Array(w).fill('.')); color.push(new Array(w).fill(0)); lock.push(new Array(w).fill(0)); }
    const m = {
      ents: [], gems: [], sparks: [], keys: [], checks: [], lifts: [], switches: [], doors: [], judges: [], start: [2, h - 3], flag: [w - 4, h - 3],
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
      key(x, y) { m.keys.push([x, y]); },
      sw(x, y, id) { m.switches.push([x, y, id || 0]); },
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
      ents: m.ents, lifts: m.lifts, switches: m.switches, doors: m.doors, judges: m.judges, gems: m.gems, sparks: m.sparks, keys: m.keys, checks: m.checks, start: m.start, flag: m.flag,
      hints: def.hints || [], solution: def.solution || [], bg: def.bg, bg2: def.bg2, par: def.par || def.energy || 0, fog: def.fog,
      meta: def.meta || {},
    };
  }
  const L = [];
  const PAL = [['#F3E3B8', '#E9D49C'], ['#CFE8D6', '#BBDDC6'], ['#D9D2E6', '#C9C0DA'], ['#F3C9A0', '#E9B88A']];
  const F = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
  function add(n, name, o) {
    const p = PAL[L.length % PAL.length];
    L.push(make({ id: 'KY-' + n, name, w: o.w, h: o.h, tools: o.tools, energy: o.energy, bg: p[0], bg2: p[1], hints: o.hints || [], solution: [{ edits: o.edits || [] }], meta: { aim: o.aim, steps: o.steps || [] }, build: o.build }));
  }

  // KY-1: カギが 1こ。カギを とらずに ゴールへ ふれても クリアしない
  add(1, 'カギが ひとつ', { w: 30,
    hints: [{ x: 1, text: 'ゴールの フロッピーは うすい。カギを とらないと ひらかない' }],
    aim: 'カギ1個。ゴールが うすい状態で ふれても クリアせず、カギを取ってから ふれると クリアする。',
    steps: ['高い足場の カギを とる', 'フロッピーに ふれる'],
    build(m) { m.floor(); m.S(10, 9, 10, 9); m.S(11, 8, 11, 9); m.S(12, 7, 16, 7); m.key(14, 6); m.flag = [24, 9]; } });

  // KY-2: カギが 3こ。ゴールは スタートの ちかく。とおくの カギを とって もどる
  add(2, 'カギが みっつ', { w: 44,
    hints: [{ x: 1, text: 'ゴールは すぐ そば。でも カギが 3こ ひつよう' }],
    aim: 'カギ3個。ゴールが先に見えているのに開かず、遠くのカギをすべて集めて戻ると クリアする(個数の表示 x3→x2→x1)。',
    steps: ['地面の カギ', '階段の上の カギ', '穴の向こうの カギ', 'もどって フロッピーへ'],
    build(m) { m.floor(); m.pit(31, 33); m.S(22, 9, 22, 9); m.S(23, 8, 23, 9); m.S(24, 7, 26, 9); m.S(27, 8, 27, 9); m.S(28, 9, 28, 9); m.key(18, 9); m.key(25, 6); m.key(37, 9); m.flag = [8, 9]; } });

  // KY-3: カギが たて扉の おく。石を 判定セルへ よせて 扉を ひらく
  add(3, '扉の おくの カギ', { w: 36, tools: ['sort'], energy: 10,
    hints: [{ x: 1, text: '扉は、判定セルに 石が のると あく。石を 右へ よせよう' }],
    aim: '扉の奥にカギ。編集(よせる)で扉を開け、カギを取ってから ゴールへ。',
    steps: ['石を 判定セルまで 右へ よせる', '扉を ぬけて カギを とる', 'フロッピーへ'],
    build(m) { m.floor(); m.blk(6, 9, 0); m.judge(12, 9, 'exist', 0, 0); m.door(16, 0, 10, 0); m.key(22, 9); m.flag = [30, 9]; },
    edits: [{ tool: 'sort', rect: F(6, 9, 12, 9), opts: { sort: 'R' } }] });

  // KY-4: カギが よこ扉の ふたの うえ。ふたが とじている間は ゆかだが、あくと 穴になる
  add(4, 'ふたの うえの カギ', { w: 40, tools: ['sort'], energy: 10,
    hints: [{ x: 1, text: '天井の すきまは よこ扉で ふさがれている。石を 判定セルへ よせると あく' }],
    aim: 'よこ扉が天井のふた。編集で開け、石の階段から ふたの穴を抜けて上の足場のカギを取る。',
    steps: ['石を 判定セルまで 右へ よせる', '石の 足場に のって、ふたの 穴から 上へ', 'カギを とって フロッピーへ'],
    build(m) { m.floor(); m.blk(6, 9, 0); m.judge(12, 9, 'exist', 0, 0); m.blk(17, 8, 0); m.S(14, 6, 17, 6); m.S(20, 6, 24, 6); m.doorH(18, 6, 2, 0); m.key(22, 5); m.flag = [32, 9]; },
    edits: [{ tool: 'sort', rect: F(6, 9, 12, 9), opts: { sort: 'R' } }] });

  window.LEVELS_KY = L; window.LEVELS = L;
})();
