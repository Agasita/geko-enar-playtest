/* ワールドの「きじゅんブロック」のタイル絵。となりの きじゅんブロックと つながる(タイルマップ方式)。
   ワールドごとの せかい(草原・森・みずうみ・夕やけ・どうくつ・春・夏・秋・冬・夜・空・火山・バグ)に あわせて、つちの色や ようすが かわる。
   m = となりに きじゅんブロックが あるか のビット: 1上 2右 4下 8左 16右上 32右下 64左下 128左上(マップのそとは「ある」あつかい)
   world = ワールド番号(わからないときは bg2 の色から さがす)、seed = マスごとの ばらつき(タイルの 場所から) */
(function () {
  'use strict';
  // body=つちの色 dk=かげ lt=ひかり cap=うえに かぶる もの(草・雪・はっぱ など) capD=capの かげ spk=ほし/こまかい もよう kind=ようす
  const P = {
    1: { body: '#8B5E3C', dk: '#6B4429', lt: '#A97B52', cap: '#5FAE3F', capD: '#468C2E', spk: '#C9A27A', kind: 'dirt' },
    2: { body: '#5A4630', dk: '#3E2F20', lt: '#6F5A3E', cap: '#3F7A3A', capD: '#2D5C2B', spk: '#7C6444', kind: 'dirt' },
    3: { body: '#6E8CA0', dk: '#4F6B80', lt: '#8FB0C4', cap: '#9AD0E4', capD: '#6FB0CC', spk: '#B7DCEB', kind: 'wave' },
    4: { body: '#C0663A', dk: '#8F4526', lt: '#DB8654', cap: '#F0A868', capD: '#D9824A', spk: '#E89A62', kind: 'layer' },
    5: { body: '#4C6C86', dk: '#34506A', lt: '#6A8CA6', spk: '#88AAC4', kind: 'rock' }, // どうくつ(青い岩。遠景に あわせる)
    6: { body: '#9A6B50', dk: '#774E38', lt: '#B58565', cap: '#F2A8C0', capD: '#E58BAA', spk: '#F6C4D4', kind: 'dirt' },
    7: { body: '#D2A24C', dk: '#A87C2E', lt: '#E8BE6A', cap: '#F6D98A', capD: '#E0B85C', spk: '#F2CF84', kind: 'layer' },
    8: { body: '#7A4A2A', dk: '#58341D', lt: '#955F3A', cap: '#D9732B', capD: '#B5521A', spk: '#E69A4A', kind: 'dirt' },
    9: { body: '#5C6F8A', dk: '#42536C', lt: '#7A8EA9', cap: '#F4F8FF', capD: '#C9D8EC', spk: '#9DB0CA', kind: 'rock' },
    10: { body: '#2E3358', dk: '#1F2340', lt: '#454B78', cap: '#6B74B8', capD: '#4F579A', spk: '#B9C2FF', kind: 'star' },
    11: { body: '#BFD8F0', dk: '#9DBBD8', lt: '#E6F2FF', cap: '#FFFFFF', capD: '#DDEBF8', spk: '#FFFFFF', kind: 'cloud' },
    12: { body: '#3A2A2A', dk: '#241818', lt: '#523B3B', cap: '#E4572A', capD: '#B8401C', spk: '#FF8A33', kind: 'lava' },
    13: { body: '#1E3A2A', dk: '#112419', lt: '#2D5A40', cap: '#6CFFB0', capD: '#3FBE80', spk: '#9CFFCF', kind: 'glitch' },
  };
  P[14] = P[5];
  const BG2 = { '#3AA7B1': 1, '#E9B88A': 2, '#B8A8E6': 3, '#86CEB0': 4, '#E8A29B': 5, '#7E95DB': 6, '#D8C47C': 7, '#C9B392': 8, '#A8CBB0': 9, '#D9C48F': 10, '#B7CDE0': 11, '#A9D6DC': 12, '#CADBB4': 13, '#C9C0DA': 14 };
  // ばらつき用の かんたんな 乱数(seed から、いつも おなじ 数が でる)
  const rnd = (s) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s; };
  const shade = (h, f) => { const v = [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * f)); return 'rgb(' + v.join(',') + ')'; };
  // ステージの「ワールドの見た目」(1〜14)。じさくステージは えらんだ もの(なければ 1=草原)、ふつうの ステージは ワールド番号
  window.lookOf = (lv) => (lv && lv.look) || (lv && !lv.custom ? lv.world | 0 : 0) || 1;
  window.LOOK_NAMES = ['草原', '森', 'みずうみ', '夕やけ', 'どうくつ', '春', '夏', '秋', '冬', '夜', '空', '火山', 'バグ', 'どうくつ(きり)'];
  window.drawBaseTile = function (ctx, x, y, m, bg2, T, world, seed) {
    const w = (world | 0) || BG2[(bg2 || '').toUpperCase()] || BG2[bg2] || 1, p = P[w] || P[1], k = (T || 16) / 16;
    const R = (a, b, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(x + a * k, y + b * k, ww * k, hh * k); };
    let r = rnd((seed | 0) + w * 97 + 11);
    const n = (mod) => { r = rnd(r); return (r >> 8) % mod; };
    R(0, 0, 16, 16, p.body);
    // こまかい もよう(つぶ・ひかり)
    for (let i = 0; i < 5; i++) { const a = n(14), b = n(14); R(a, b, 2, 1, p.dk); }
    for (let i = 0; i < 3; i++) { const a = n(14), b = n(14); R(a, b, 1, 1, p.lt); }
    if (p.kind === 'dirt') for (let i = 0; i < 2; i++) { const a = 2 + n(11), b = 3 + n(9); R(a, b, 2, 2, p.lt); R(a, b + 1, 2, 1, p.dk); } // 小石
    else if (p.kind === 'layer') for (const b of [5, 10]) { R(0, b, 16, 1, p.dk); R(0, b + 1, 16, 1, p.lt); } // しましま(じそう)
    else if (p.kind === 'wave') for (const b of [4, 9, 13]) for (let a = 0; a < 16; a += 4) { R(a, b, 2, 1, p.lt); R(a + 2, b + 1, 2, 1, p.dk); } // なみもよう
    else if (p.kind === 'rock') { const a = 3 + n(9), b = 2 + n(6); R(a, b, 1, 4, p.dk); R(a + 1, b + 4, 1, 3, p.dk); R(a + 1, b, 1, 4, p.lt); } // ひびわれ
    else if (p.kind === 'star') for (let i = 0; i < 3; i++) { const a = n(14), b = n(14); R(a, b, 1, 1, p.spk); if (i === 0) { R(a - 1, b, 3, 1, p.lt); R(a, b - 1, 1, 3, p.lt); } } // ほし
    else if (p.kind === 'cloud') { for (let i = 0; i < 3; i++) { const a = 1 + n(10), b = 2 + n(10); R(a, b, 5, 2, p.lt); R(a + 1, b - 1, 3, 1, p.lt); } } // くもの ふくらみ
    else if (p.kind === 'lava') for (let i = 0; i < 2; i++) { const a = 2 + n(10), b = 2 + n(10); R(a, b, 1, 3, p.spk); R(a + 1, b + 2, 3, 1, p.spk); R(a + 1, b + 2, 1, 1, p.cap); } // マグマの われめ
    else if (p.kind === 'glitch') { for (let a = 0; a < 16; a += 8) R(a, 0, 1, 16, p.dk); for (let b = 0; b < 16; b += 8) R(0, b, 16, 1, p.dk); const a = n(12), b = n(14); R(a, b, 4, 1, p.spk); R(a + 2, b + 1, 3, 1, '#FF5CA8'); } // もよう と ノイズ
    // うえが あいている ところ: 草・雪・はっぱ など
    if (!(m & 1)) {
      if (p.cap) {
        R(0, 0, 16, 3, p.cap); R(0, 3, 16, 1, p.capD);
        for (let a = 0; a < 16; a += 2) { const d = n(3); if (d) { R(a, 4, 2, d, p.cap); R(a, 4 + d, 2, 1, p.capD); } } // ふちの ぎざぎざ
        if (p.kind === 'cloud') R(0, 0, 16, 1, '#FFFFFF');
      } else { R(0, 0, 16, 2, p.lt); R(0, 2, 16, 1, p.body); }
    }
    if (!(m & 4)) { R(0, 14, 16, 2, p.dk); R(0, 13, 16, 1, p.lt === p.body ? p.dk : p.body); }
    if (!(m & 8)) { R(0, 0, 2, 16, p.lt); }
    if (!(m & 2)) { R(14, 0, 2, 16, p.dk); }
    // かどを まるく
    if (!(m & 2) && !(m & 4)) R(14, 14, 2, 2, p.dk);
    // ほかの ブロックと おなじように、まわり(となりと つながって いない がわ)を こいめの 色で ふちどる
    const ol = shade(p.body, .42);
    if (!(m & 1)) R(0, 0, 16, 1, ol);
    if (!(m & 4)) R(0, 15, 16, 1, ol);
    if (!(m & 8)) R(0, 0, 1, 16, ol);
    if (!(m & 2)) R(15, 0, 1, 16, ol);
    // となりが つながっているのに、ななめだけ ないとき(かどの へこみ)
    if ((m & 1) && (m & 2) && !(m & 16)) R(14, 0, 2, 2, p.dk);
    if ((m & 4) && (m & 2) && !(m & 32)) R(14, 14, 2, 2, p.dk);
    if ((m & 4) && (m & 8) && !(m & 64)) R(0, 14, 2, 2, p.dk);
    if ((m & 1) && (m & 8) && !(m & 128)) R(0, 0, 2, 2, p.dk);
  };
})();
