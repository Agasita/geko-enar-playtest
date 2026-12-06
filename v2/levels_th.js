/* 「考えて解くパズル60案」(docs/thought_puzzles_60.md) の 試作ステージ集(TH-13, 01, 19, 25, 37, 49)。ひらきかた: v2/index.html?th=1 （公開版には ふくまれない）
   IDの 数字は、案の番号(P13 → TH-13)。 解き方(solution)は、scripts/stage_bot.js の 検証ボットで 「ほんとうに クリアできる」ことを たしかめる ための 編集の じゅんばん。
   ねらい・想定解・思考は、各ステージの meta に 書いてある。 */
(function () {
  'use strict';
  if (!/[?&]th=1/.test(location.search)) return;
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
      ents: m.ents, lifts: m.lifts, switches: m.switches, doors: m.doors, judges: m.judges, gems: m.gems, sparks: m.sparks, checks: m.checks, start: m.start, flag: m.flag,
      hints: def.hints || [], solution: def.solution || [], bg: def.bg, bg2: def.bg2, par: def.par || def.energy || 0, fog: def.fog,
      meta: def.meta || {},
    };
  }
  const L = [];
  const PAL = [['#F3E3B8', '#E9D49C'], ['#CFE8D6', '#BBDDC6'], ['#D9D2E6', '#C9C0DA'], ['#F3C9A0', '#E9B88A'], ['#C9DDF3', '#B5CDE8']];
  const F = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
  function add(n, name, o) {
    const id = 'TH-' + String(n).padStart(2, '0'), p = PAL[L.length % PAL.length];
    L.push(make({ id, name, w: o.w, h: o.h, tools: o.tools, energy: o.energy, liftmode: o.liftmode, liftrule: o.liftrule, liftjudge: o.liftjudge, bg: p[0], bg2: p[1],
      hints: o.hints || [], solution: [{ edits: o.edits || [] }], meta: { aim: o.aim, steps: o.steps, note: o.note || '', alt: o.alt || [] }, build: o.build }));
  }

  // P13: 一手で 三つの 条件。 存在セル(茶)は のこす / 空きセル(青)は 空にする / 青い壁は とおりぬける
  add(13, 'ふたつとも 正しいのに ひらかない', { w: 40, tools: ['filter'], energy: 8,
    hints: [{ x: 1, text: '扉は、ふたつの 判定セルが 両方 ついたら あく。いまは かた方しか ついていない' }, { x: 6, text: '「のこす色」を えらぶと、ほかの 色は うすくなって、あるのに ないものとして あつかわれる' }],
    aim: '一回の「フィルター」で、存在セルを保つ・空きセルを作る・壁を透かす、の三つを同時に満たす。',
    steps: ['フィルターで「茶」を残す：茶の石は残るので、存在セルはONのまま', '青の石は うすくなって「ない」扱いになるので、空きセルがON', '青い壁も うすくなって通り抜けられる。扉を抜けて旗へ'],
    alt: ['青や赤を残しても開かない（存在セルが外れる）', '何もしないと、青い壁でも止まる'],
    build(m) {
      m.floor(); m.ceil(2);
      m.S(8, 2, 8, 3); m.blk(8, 4, 0); m.judge(8, 4, 'exist', 0, 0);   // A: 存在セル(茶の石)
      m.S(12, 2, 12, 3); m.blk(12, 4, 2); m.judge(12, 4, 'empty', 0, 0); // B: 空きセル(青の石)
      m.wall(20, 2, 21, 9, 2); m.door(28, 0, 10, 0); m.flag = [34, 9];
    },
    edits: [{ tool: 'filter', fcolor: 0 }] });

  // P01: 右寄せ一回で、右端が ちがう ふたつの 目的地を 同時に 埋める。 上の段は 2個、下の段は 1個
  add(1, '二つの扉、ひとつの選択端', { w: 40, tools: ['sort'], energy: 10,
    hints: [{ x: 1, text: '上の段と下の段で、石の数が ちがう。右へ寄せたとき、どこに 止まるかを 数えよう' }, { x: 6, text: '「よせ→」は、囲んだ範囲の右はしへ 寄る。範囲の右はしを どこにするかで、止まる場所が かわる' }],
    aim: '右寄せの「範囲の右端」を選ぶ。上の段は右端から2番目、下の段は右端が目的地。個数の差で、ひとつの寄せが二つの判定を同時に満たす。',
    steps: ['上下の二段を、いちばん右の判定セル(下段の判定)の列まで囲む', '「よせ→」：上の段の2個は右から2マス、下の段の1個は右端に止まり、両方の判定がON', '扉を抜けて旗へ'],
    alt: ['範囲の右端がずれると、片方の判定が外れる', '二段を別々に寄せると、コストが足りない'],
    build(m) {
      m.floor(); m.ceil(2);
      m.blk(10, 4, 0); m.blk(12, 4, 0); m.blk(11, 5, 0);
      m.judge(13, 4, 'exist', 0, 0); m.judge(14, 5, 'exist', 0, 0);
      m.door(26, 0, 10, 0); m.flag = [32, 9];
    },
    edits: [{ tool: 'sort', rect: F(10, 4, 14, 5), opts: { sort: 'R' } }] });

  // P19: 14の予算で、ならべかえ(10)＋保護(4)。 とりかえ職人が 橋の ざいりょうを 上下に 寄せて、橋を 作っては こわす
  add(19, '橋を作って 守る', { w: 44, tools: ['sort', 'protect', 'unprotect'], energy: 14,
    hints: [{ x: 1, text: '穴の上に ざいりょうが 浮いている。職人が ときどき、上へ・下へと 寄せなおしてしまう' }, { x: 6, text: '橋が できても、そのままだと また 職人に 動かされる。つくった橋は、守っておこう' }],
    aim: '予算14の使いみち。ならべかえ(10)で橋を完成させ、保護(4)で職人から守る。保護を先にすると動かせず、あとから外す(6)と予算が足りない。',
    steps: ['穴の柱ぜんぶを、橋の高さ(穴の底がわの行)まで囲んで「よせ↓」：橋ができる', 'できた橋の行を「シートをまもる」：職人が寄せても、保護した橋は動かない', '橋を渡って旗へ'],
    alt: ['職人が橋を下げた一瞬に走り抜ける手もある(穴が広いので きびしい)', '保護から先にすると、橋ができない'],
    build(m) {
      m.floor(); m.ceil(2); m.pit(12, 23);
      m.S(16, 2, 18, 3); // 職人の すみか(エナーには とどかない 高い所)
      m.ent('shuffler', 17, 1, { axis: 'y', dir: -1, every: 1.6, ranges: [[12, 4, 23, 10]] });
      const ys = [5, 8, 6, 9, 4, 7, 9, 5, 8, 6, 7, 4];
      for (let i = 0; i < 12; i++) m.blk(12 + i, ys[i], 0);
      m.flag = [38, 9];
    },
    edits: [{ tool: 'sort', rect: F(12, 4, 23, 10), opts: { sort: 'D' } }, { tool: 'protect', rect: F(12, 10, 23, 10) }] });

  // P25: 磁石の スイッチは、とおりすぎるだけで 扉を ひらきっぱなしに する(ラッチ)。 磁石は 落ちて 床に とまる
  add(25, '磁石が 開ける 扉', { w: 40, tools: ['sort'], energy: 10,
    hints: [{ x: 1, text: '磁石の 真下に ブロックが あると、磁石は 動かない' }, { x: 6, text: '磁石は 床へ 落ちる ときに、スイッチの 上を とおる。とおった あとも 扉は ひらいたまま' }],
    aim: '磁石が一瞬だけ通ったスイッチは、扉を開きっぱなしにする(ラッチ)。磁石の終点は扉から離れているが、開いた扉は閉じない。',
    steps: ['磁石の下の石を「よせ←」で、どける', '磁石が落ちながらスイッチを通り、扉がひらく', '磁石は床で止まる。扉は開いたまま。乗り越えて、扉をぬけて旗へ'],
    alt: ['磁石をどかさないと、扉は一生ひらかない'],
    build(m) {
      m.floor(); m.set(16, 4, 'M'); m.blk(16, 5, 0); m.sw(16, 8, 0);
      m.door(26, 0, 10, 0); m.flag = [32, 9];
    },
    edits: [{ tool: 'sort', rect: F(14, 5, 16, 5), opts: { sort: 'L' } }] });

  // P37: リンカちゃん2種(橋・壁)が おなじ 参照元を まねている。 参照元に 石が ある あいだ、橋は あり、壁も ある。
  add(37, '参照元を 空にすると 足場も きえる', { w: 46, tools: ['sort'], energy: 10,
    hints: [{ x: 1, text: 'リンカちゃんは、ある石を まねしている。まねされた 石が なくなると、リンカちゃんも すけて、とおりぬけられる' }, { x: 6, text: '橋も 出口の 壁も、おなじ 石を まねしている…。どちらを 先に 使うかな' }],
    aim: '参照元をひとつ空にすると、橋(足場)は消え、出口の壁も透ける。ひとつの編集の相反する副作用を、「渡ってから、空にする」順序で解く。',
    steps: ['参照元の石が あるうちに、リンカちゃんの橋を渡って穴の向こう岸へ', '向こう岸の安全な床から、参照元の石を「よせ←」で動かして空にする', '橋は消えるが、渡りおえている。出口のリンカちゃんの壁が すけるので、ぬけて旗へ'],
    alt: ['先に参照元を空にすると、橋がなくて渡れない(最初からやり直す)'],
    build(m) {
      m.floor(); m.ceil(3); m.pit(10, 19);
      m.blk(6, 5, 0); // 参照元
      for (let x = 10; x <= 19; x++) m.ent('fake', x, 10, { rx: 6, ry: 5 });
      for (let y = 3; y <= 9; y++) m.ent('fake', 30, y, { rx: 6, ry: 5 });
      m.flag = [38, 9];
    },
    edits: [{ tool: 'sort', rect: F(3, 5, 6, 5), opts: { sort: 'L' } }] });

  // P49: 幅広い足場1本は、片がわの 行で 止まって、もう片がわの 荷が とどかない。 細い足場2本なら、それぞれ ほしい ところまで はこべる [試作]
  add(49, '幅広1本か、細い2本か', { w: 30, tools: ['merge', 'unmerge', 'sort'], energy: 22, liftmode: 'B',
    hints: [{ x: 1, text: '上の 紫の かたまりを 結合して、リフトに。荷物(茶色の石)を リフトの前に おとして、運ばせよう' }, { x: 6, text: '下の 段には 鋼(はがね)の かべが ある。荷物が ぶつかると そこで とまる。判定セルは 2つ' }],
    aim: '同じ紫の2×4を、幅広の1本にするか、細い2本にするか。幅広だと、下の段の荷が鋼に当たったところで足場ぜんぶが止まり、上の段の荷が奥の判定セルへ届かない。',
    steps: ['上の段と下の段を、それぞれ「セルの結合」(よこ向き・4マス)でリフトにする', '荷物2つを入れた列を「よせ↓」：荷物がレールの中の、リフトの前に落ちる', '上のリフトは奥まで荷を運び、下のリフトは鋼の手前で荷を止める。判定セル2つが点灯し、扉が開く'],
    alt: ['2×4を1本に結合すると、下の荷が鋼で止まった時点で全体が止まり、上の荷が奥に届かない(「結合の解除」で作りなおせる)'],
    build(m) {
      m.floor(); m.lb(3, 4, 6, 5); m.S(7, 5, 7, 5);
      m.blk(4, 1, 0); m.blk(4, 2, 0);
      m.judge(6, 5, 'exist', 0, 0); m.judge(7, 4, 'exist', 0, 0);
      m.door(14, 0, 10, 0); m.flag = [20, 9];
    },
    edits: [{ tool: 'merge', rect: F(3, 4, 6, 4) }, { tool: 'merge', rect: F(3, 5, 6, 5) }, { tool: 'sort', rect: F(4, 0, 4, 5), opts: { sort: 'D' } }] });

  window.LEVELS_TH = L; window.LEVELS = L;
})();
