/* 「ひながた」: すべての きのう・てきを 1めんに ならべた 見本ステージ(LAB-ALL)。ステージ作りの 雛形に する。
   ひらきかた: タイトルの「せってい」→ステージ→「ひながた(全機能の見本)」、または v2/index.html?lab=1 （公開版には ふくまれない）
   つくり:
   ・ 横に 12この「ゾーン」(各 24マス)。ゾーンごとに 1つの きのうを みせる。ゾーンの はじめに ヒント(看板)が ある。
   ・ 座標は「マス」。ゆかの うえ(あるく ところ)は y=13、ゆかは y=14〜15、てんじょうは y=0〜1。 左下 スタート・右 ゴール。
   ・ 写して つかうときは、ほしい ゾーンの build だけ コピーする。 ZONE(n, 名前, ヒント, build) の x0 は ゾーンの 左はし。
   ・ ぜんぶの どうぐ(いろコピー・かたち・結合・結合の解除・ならべかえ・フィルター・まもる・まもりをはずす・印刷範囲・小窓・上下/左右分割・ズーム)が 使える。エナジーは すぐ 回復(regen)。
   ・ ゴールは カギ3こ ひつよう(ゾーン1・7・9)。
   ・ 判定セル/扉の 番号(id)は、エディタの 色の 4つ(0〜3)を ゾーン5で つかい、ほかは 4 いじょうを つかう(エディタでは 4つまで)。 */
(function () {
  'use strict';
  if (!/[?&]lab=1/.test(location.search)) return;
  const W = 288, H = 16, GY = H - 3; // GY = あるく ところの 行(13)
  function make(def) {
    const w = def.w, h = def.h;
    const front = [], color = [], lock = [];
    for (let y = 0; y < h; y++) { front.push(new Array(w).fill('.')); color.push(new Array(w).fill(0)); lock.push(new Array(w).fill(0)); }
    const m = {
      ents: [], gems: [], sparks: [], keys: [], checks: [], lifts: [], switches: [], doors: [], judges: [], start: [2, GY], flag: [w - 4, GY],
      set(x, y, ch) { front[y][x] = ch; },
      rect(x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) front[y][x] = ch; },
      floor() { m.rect(0, h - 2, w - 1, h - 1, 'S'); },
      ceil(rows) { m.rect(0, 0, w - 1, rows - 1, 'S'); },
      pit(x0, x1) { m.rect(x0, h - 2, x1, h - 1, '.'); },
      blk(x, y, c, locked) { front[y][x] = '#'; color[y][x] = c || 0; if (locked) lock[y][x] = 1; }, // c: 0茶 1赤(あつい) 2青(こおり) 3緑(ばね) 4ひび 5ガラス 6リフトブロック(むらさき)
      paint(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) color[y][x] = c; },
      row(x0, x1, y, c, lk) { for (let x = x0; x <= x1; x++) m.blk(x, y, c, lk); },
      ent(type, x, y, extra) { m.ents.push(Object.assign({ type, x, y }, extra || {})); },
      gem(x, y) { m.gems.push([x, y]); },
      spark(x, y) { m.sparks.push([x, y]); },
      key(x, y) { m.keys.push([x, y]); },
      check(x, y) { m.checks.push([x, y]); },
      judge(x, y, type, color2, id) { m.judges.push([x, y, type, color2 || 0, id || 0]); }, // type: exist(ブロックが ある) / empty(あいている) / color(その いろの ブロック)
      door(x, y, hh, id) { m.doors.push([x, y, hh, id || 0]); }, // たて扉(上の y, 高さ)
      doorH(x, y, ww, id) { m.doors.push([x, y, ww, id || 0, 'h']); }, // よこ扉(左の x, 幅)
      sw(x, y, id) { m.switches.push([x, y, id || 0]); }, // スイッチ(ふむと 同じ番号の 扉が ずっと あく)
      lift(x, y, ww, dx, dy, period, phase, col, ctl) { const o = { x, y, w: ww, dx, dy, period: period || 7, phase: phase || 0, col: col || 0 }; if (ctl !== undefined && ctl !== null) o.ctl = ctl; m.lifts.push(o); }, // ふつうの リフト(編集で うごかせない)
      mlift(o) { m.lifts.push(Object.assign({ merged: true, h: 1, dx: 0, dy: 0, period: 8, phase: 0, col: 0 }, o)); }, // 結合ずみの リフト(ほどける。fixed:true で ほどけない)
    };
    def.build(m);
    if (!front.some(r => r.includes('M'))) { for (const r of front) for (let x = 0; x < r.length; x++) if (r[x] === 'S') r[x] = 'B'; } // ワールドの きじゅんブロック
    else for (let y = front.length - 1; y > 0; y--) for (let x = 0; x < front[y].length; x++) if (front[y][x] === 'S' && front[y - 1][x] === 'S') front[y][x] = 'B'; // 磁石の ステージ: 鋼は いちばん うえの 1マスだけ
    return {
      id: def.id, name: def.name, world: 5, w, h, tools: def.tools, energy: def.energy, regen: def.regen, liftrule: 'free',
      front: front.map(r => r.join('')), color, lock,
      ents: m.ents, lifts: m.lifts, switches: m.switches, doors: m.doors, judges: m.judges, gems: m.gems, sparks: m.sparks, keys: m.keys, checks: m.checks, start: m.start, flag: m.flag,
      hints: def.hints, solution: [], bg: def.bg, bg2: def.bg2, par: 0, meta: {},
    };
  }

  const zones = [], hints = [];
  const ZW = 24; // ゾーンの はば
  function ZONE(n, name, hint, build) { zones.push({ n, name, x0: (n - 1) * ZW, build }); hints.push({ x: (n - 1) * ZW + 1, text: 'ゾーン' + n + '「' + name + '」 ' + hint }); }

  // ---- ゾーン1: ようす見(うごき・かけら・スパーク・チェックポイント・カギ) ----
  ZONE(1, 'はじまり', '◀▶で移動、「はばたき」でジャンプ(長押しで高く、空中で長押しで ふわり)。かけら・スパーク(エナジー)・チェックポイント・カギが ある。カギは ゴールを ひらく', (m, x0) => {
    m.rect(x0 + 8, 11, x0 + 10, 11, '#'); m.gem(x0 + 9, 10);
    m.rect(x0 + 13, 9, x0 + 15, 9, '#'); m.key(x0 + 14, 8); // カギ1(高い足場)
    m.spark(x0 + 4, GY); m.spark(x0 + 12, GY);
    m.check(x0 + 21, GY);
  });

  // ---- ゾーン2: ブロックの いろの せいしつ ----
  ZONE(2, 'いろの せいしつ', '赤=あつい(さわるとダメージ)・青=すべる氷・緑=はねる床・ひびわれ=のると こわれる', (m, x0) => {
    m.row(x0 + 2, x0 + 3, GY, 1); // 赤: ジャンプでこえる
    m.row(x0 + 6, x0 + 11, GY + 1, 2); // 青(ゆかが 氷)
    m.row(x0 + 13, x0 + 14, GY + 1, 3); // 緑(ゆかが ばね)
    m.rect(x0 + 16, 7, x0 + 18, 7, '#'); m.gem(x0 + 17, 6);
    m.rect(x0 + 19, GY + 1, x0 + 23, GY + 1, '.'); m.row(x0 + 19, x0 + 23, GY + 1, 4); // ひびわれの ゆか(1マスの みぞ)
    m.check(x0 + 21, GY);
  });

  // ---- ゾーン3: ならべかえ・かたち・いろコピー ----
  ZONE(3, 'いろ・ならび・かたち', '「ならべかえ」で寄せる／「かたち」で反転・回転／「いろコピー」はガラス(白っぽいセル)に 色を つける', (m, x0) => {
    [5, 2, 3, 5, 0, 3, 5, 2, 0].forEach((c, i) => m.blk(x0 + 1 + i, GY - 1, c)); // A: いろの ちがう れつ
    [2, 5, 4, 3].forEach((c, i) => m.blk(x0 + 3 + i, GY - 2, c));
    const pat = ['.1.3', '2..5', '.4.1', '30.2']; // B: 4×4の もよう(かたち)
    pat.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') m.blk(x0 + 12 + i, GY - 5 + j, +ch); }));
    m.blk(x0 + 18, GY - 1, 1); m.row(x0 + 19, x0 + 22, GY - 1, 5); // C: 赤の ブロック(コピーもと)と ガラス
  });

  // ---- ゾーン4: まもる ----
  ZONE(4, 'まもる', '鍵マークは 保護。保護した ブロックは 編集されない。「シートをまもる」で まもり、「まもりをはずす」で とく。かべを とかしたら 先へ', (m, x0) => {
    m.blk(x0 + 2, GY - 1, 0, true); m.blk(x0 + 3, GY - 1, 3, true); m.blk(x0 + 4, GY - 1, 0, true);
    for (let y = 8; y <= GY; y++) m.blk(x0 + 8, y, 0, true); // たかい 保護のかべ
    m.gem(x0 + 10, GY);
    m.row(x0 + 14, x0 + 20, GY - 1, 0); m.row(x0 + 17, x0 + 18, GY - 2, 2); // まもってから 寄せると どうなるか ためす 山
    m.check(x0 + 22, GY);
  });

  // ---- ゾーン5: 扉と 判定セル(ある/あいている/色) ----
  ZONE(5, '扉と判定セル', '判定セル(三角)が そろうと 同じ番号の 扉が あく。ある・あいている・色の3しゅるい。石は「ならべかえ」で 判定セルへ', (m, x0) => {
    m.blk(x0 + 1, GY, 0); m.judge(x0 + 5, GY, 'exist', 0, 0); m.door(x0 + 7, 2, 12, 0); // ある: 石を 判定セルまで 右へ寄せる
    m.blk(x0 + 10, GY, 0); m.judge(x0 + 10, GY, 'empty', 0, 1); m.door(x0 + 15, 2, 12, 1); // あいている: 石を どかす(右へ寄せる)
    m.blk(x0 + 17, GY, 3); m.judge(x0 + 20, GY, 'color', 3, 2); m.door(x0 + 22, 2, 12, 2); // 色: 緑の石を 判定セルへ
  });

  // ---- ゾーン6: スイッチ・磁石 ----
  ZONE(6, 'スイッチと磁石', '赤と青の磁石ブロックは 鋼に ひきよせられる。真下の ブロックを どかすと おちて、スイッチ(ふむ板)や 判定セルに かさなる。スイッチに 磁石が のると 同じ番号の 扉が ずっと あく', (m, x0) => {
    m.sw(x0 + 1, GY, 3); m.door(x0 + 4, 2, 12, 3); m.blk(x0 + 1, GY - 1, 2); m.set(x0 + 1, GY - 2, 'M'); // スイッチ: 磁石が のると あく
    m.blk(x0 + 8, GY - 1, 2); m.set(x0 + 8, GY - 2, 'M'); m.judge(x0 + 8, GY, 'exist', 0, 4); m.door(x0 + 13, 2, 12, 4);
    m.blk(x0 + 16, GY - 1, 1); m.set(x0 + 16, GY - 2, 'M'); // 赤の磁石(かざり)
    m.gem(x0 + 19, GY); m.check(x0 + 22, GY);
  });

  // ---- ゾーン7: リフト(通常・たて・判定セルで うごく) ----
  ZONE(7, 'リフト', '①ふつうの リフトに のって わたる ②たての リフト ③石を 判定セルへ 寄せると うごく リフト(のった まま 待てば 止まる)', (m, x0) => {
    m.pit(x0 + 1, x0 + 6); m.lift(x0 + 1, GY + 1, 3, 3, 0, 6, 0, 0); // ①よこ
    m.pit(x0 + 8, x0 + 9); m.lift(x0 + 8, GY + 1, 2, 0, -4, 6, 0, 0); m.rect(x0 + 10, 10, x0 + 12, 10, '#'); m.key(x0 + 11, 9); // ②たて。ゴールの カギ2
    m.blk(x0 + 14, GY, 0); m.judge(x0 + 16, GY, 'exist', 0, 5); m.pit(x0 + 17, x0 + 21); m.lift(x0 + 17, GY + 1, 3, 2, 0, 6, 0, 0, 5); // ③判定セルで うごく
    m.check(x0 + 23, GY);
  });

  // ---- ゾーン8: ほどけない リフト・てき(あるく・とぶ・つぼ・たいほう・ゼロジョ) ----
  ZONE(8, 'てき1', 'あるく(ふむとたおせる)・とぶ・ペンキつぼ(ガラスに ぬる)・たいほう・ゼロジョさん(ふめない・たおせない)。最初の リフトは ほどけない(fixed)', (m, x0) => {
    m.pit(x0 + 1, x0 + 7); m.mlift({ x: x0 + 1, y: GY + 1, w: 3, dx: 4, period: 7, fixed: true }); // ほどけない(渡るところ)
    m.ent('walker', x0 + 10, GY); m.ent('flyer', x0 + 13, GY - 3, { range: 28 });
    m.row(x0 + 14, x0 + 18, GY + 1, 5); m.ent('bucket', x0 + 17, GY, { c: 1, dir: -1, lim: [x0 + 14, x0 + 18] }); // ペンキつぼ(ガラスを 赤に ぬる)
    m.ent('turret', x0 + 20, GY); m.ent('div0', x0 + 22, GY);
    m.check(x0 + 23, GY);
  });

  // ---- ゾーン9: シートの てき ----
  ZONE(9, 'てき2(シートの てき)', 'フィラーマン(ゆかを ふやす)・リンカちゃん(ブロックに ぎたい)・しょしき屋(いろを かえる)・とりかえ職人(ならびかえ)・ルーパー(ぐるぐる)', (m, x0) => {
    m.ent('autofill', x0 + 2, GY, { d: 1, cap: 6, reach: 8 }); // ゆかを ふやす
    m.row(x0 + 8, x0 + 9, GY, 0); m.row(x0 + 11, x0 + 11, GY, 0); m.ent('fake', x0 + 10, GY, { c: 0 }); // リンカちゃん(ブロックの なかまに まぎれる)
    m.row(x0 + 13, x0 + 16, GY, 0); m.ent('condfmt', x0 + 14, GY - 3, { ranges: [[x0 + 13, GY, x0 + 16, GY]], seq: [2, 1] }); // しょしき屋
    m.row(x0 + 18, x0 + 21, GY - 2, 0); m.ent('shuffler', x0 + 20, GY - 4, { ranges: [[x0 + 18, GY - 2, x0 + 21, GY - 2]] }); // とりかえ職人
    m.ent('circ', x0 + 22, GY - 5, { ranges: [[x0 + 22, GY - 5, x0 + 23, GY - 3]] });
    m.key(x0 + 23, GY); m.check(x0 + 21, GY); // カギ3
  });

  // ---- ゾーン10: みる どうぐ(印刷範囲・小窓・分割・ズーム)・よこ扉 ----
  ZONE(10, 'みる どうぐ', '「印刷範囲」＝その 範囲を ずっと 見せる／「小窓」＝遠くを すみに うつす／「上下・左右分割」＝画面を 分けて 固定／「ズーム」＝ しばらく 広く 見る。スイッチ(磁石を のせる)で よこ扉(ふた)が あく', (m, x0) => {
    m.rect(x0 + 11, 5, x0 + 22, 5, '#'); m.ent('flyer', x0 + 17, 8, { range: 40 }); m.gem(x0 + 20, 4); // 高い ところ(小窓で みる)
    m.sw(x0 + 3, GY, 6); m.blk(x0 + 3, GY - 1, 1); m.set(x0 + 3, GY - 2, 'M'); m.blk(x0 + 6, GY, 0); m.blk(x0 + 7, GY, 0); m.blk(x0 + 7, GY - 1, 0); // スイッチ と かいだん
    m.rect(x0 + 8, 10, x0 + 15, 10, '#'); m.doorH(x0 + 11, 10, 2, 6); m.gem(x0 + 9, 9); // ふた(よこ扉)の ある ゆか
  });

  // ---- ゾーン11: 結合 ----
  ZONE(11, '結合', 'リフトブロック(紫)を 一列に ならべて「セルの結合」→ 往復する リフトに。はじめから 結合ずみの リフトは「結合の解除」で ほどけて 橋になる', (m, x0) => {
    m.row(x0 + 2, x0 + 7, GY, 6); // 紫の ブロック(結合の 材料)
    m.pit(x0 + 10, x0 + 21); m.mlift({ x: x0 + 10, y: GY + 1, w: 3, dx: 9, period: 11 }); // ほどける 結合ずみ(橋になる)
  });

  // ---- ゾーン12: ゴール ----
  ZONE(12, 'ゴール', 'カギ3こ(ゾーン1・7・9)を あつめると フロッピーが ひらく。ここまで おつかれさま', (m, x0) => {
    m.spark(x0 + 4, GY); m.spark(x0 + 10, GY); m.gem(x0 + 16, GY);
  });

  const lv = make({
    id: 'LAB-ALL', name: 'ひながた(全機能の見本)', w: W, h: H, energy: 100, regen: 10,
    tools: ['painter', 'transform', 'merge', 'unmerge', 'sort', 'filter', 'protect', 'unprotect', 'printarea', 'peek', 'splitv', 'splith', 'zoom'],
    bg: '#B7C6D9', bg2: '#A6B6CC', hints,
    build(m) {
      m.floor(); m.ceil(2);
      for (const z of zones) z.build(m, z.x0);
      m.start = [2, GY]; m.flag = [W - 4, GY];
    },
  });
  window.LEVELS_LAB = [lv]; window.LEVELS = [lv];
})();
