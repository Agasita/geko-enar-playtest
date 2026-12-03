/* LOOK: グラフィックの「しあげ」レイヤー(見た目だけ。ゲームの判定・乱数・時間には さわらない)
   ねらい: 288×180 のドット絵のまま、影・光・空気・きらめきで「目を引く」絵にする。
   ・すべて G.t(ゲーム時間)と 位置だけから きまる(乱数なし)→ 演出ON/OFF・リプレイで ゲームの結果は かわらない
   ・ぼかしは つかわない(段の ある ドット)。ふちの 色は うすく、パズルの 見やすさを まもる
   ・?look=1 で 有効(設定画面の「しあげ」) */
(function () {
  'use strict';
  const W = 288, H = 180;
  // ステージの世界(1〜14)ごとの 光の色: [ひかり, かげ]
  const TINT = {
    1: ['#FFE9A8', '#2A3A66'], 2: ['#E0F5A8', '#1F4030'], 3: ['#C4E8FF', '#1F3A66'], 4: ['#FFB27A', '#4A2A50'], 5: ['#A8B0FF', '#20204A'],
    6: ['#FFCFE4', '#503050'], 7: ['#FFF2A8', '#2A4A66'], 8: ['#FFBE66', '#4A3020'], 9: ['#D4E8FF', '#2A3A5C'], 10: ['#8C9CFF', '#10163A'],
    11: ['#E4F2FF', '#2A4066'], 12: ['#FF9A66', '#4A2020'], 13: ['#88FFC8', '#103A30'], 14: ['#A8B0FF', '#20204A'],
  };
  const tintOf = (lv) => TINT[(lv && lv.world | 0)] || TINT[1];
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };

  // かげ・ひかりの ぬりもの(ステージの世界ごとに 1回だけ作って、使いまわす)
  const cache = {};
  function overlay(world, lv) {
    if (cache[world]) return cache[world];
    const [lc, dc] = tintOf(lv), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    // 四すみを ほんのり 暗く(ビネット): 段をつけて ドットっぽく
    const v = g.createRadialGradient(W / 2, H * .52, H * .38, W / 2, H * .52, W * .62);
    v.addColorStop(0, rgba(dc, 0)); v.addColorStop(1, rgba(dc, .30));
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    // 左うえから さす 光(あたたかい)
    const s = g.createLinearGradient(0, 0, W * .8, H * .9);
    s.addColorStop(0, rgba(lc, .20)); s.addColorStop(.5, rgba(lc, .04)); s.addColorStop(1, rgba(lc, 0));
    g.fillStyle = s; g.fillRect(0, 0, W, H);
    return cache[world] = { c, lc, dc };
  }

  const LOOK = {
    // 光の おび・ほこり・ビネット。世界の いちばん手前(HUDの 下)
    light(ctx, G) {
      const lv = G.level; if (!lv) return;
      const ov = overlay(lv.world | 0, lv), t = G.t;
      ctx.drawImage(ov.c, 0, 0);
      // さす光の おび(ななめ)。ゆっくり ゆれて、よわく かさなる
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const x0 = -30 + i * 96 + Math.sin(t * .25 + i * 2.1) * 10, w = 16 + i * 4, a = (.045 + .02 * Math.sin(t * .4 + i * 1.7)) * (i === 1 ? .8 : 1);
        ctx.fillStyle = rgba(ov.lc, a);
        ctx.beginPath(); ctx.moveTo(x0 + 40, 0); ctx.lineTo(x0 + 40 + w, 0); ctx.lineTo(x0 + w - 40, H); ctx.lineTo(x0 - 40, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // ただよう ひかりの つぶ(花粉・ほこり)。位置は 時間だけで きまる
      const cam = G.cam.x * .25;
      for (let i = 0; i < 16; i++) {
        const sp = 3 + (i % 5) * 1.6, px = (((i * 53.7 - t * sp - cam * (.4 + (i % 3) * .3)) % (W + 20)) + W + 20) % (W + 20) - 10;
        const py = (i * 37.3 + Math.sin(t * .6 + i) * 8 + t * (1 + (i % 4) * .4)) % H;
        const tw = .5 + .5 * Math.sin(t * 2 + i * 1.9), a = .18 + .4 * tw * (i % 2 ? .6 : 1);
        ctx.fillStyle = rgba(ov.lc, Math.min(.7, a)); const sz = i % 5 === 0 ? 2 : 1;
        ctx.fillRect(Math.round(px), Math.round(py), sz, sz);
      }
    },
    // ブロックの かげ(右下へ おちる)。ブロックより 先に かく。solid(tx,ty): そのマスは ブロックか
    blockShadows(ctx, G, T, cx, cy, x0, x1, y0, y1, solid) {
      const dc = tintOf(G.level)[1];
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (!solid(tx, ty)) continue;
        const x = tx * T - cx, y = ty * T - cy;
        const R = !solid(tx + 1, ty), B = !solid(tx, ty + 1);
        if (!R && !B) continue; // 内がわは かくれるので 省略
        ctx.fillStyle = rgba(dc, .34); ctx.fillRect(x + 2, y + 3, T, T);       // ほんたい
        ctx.fillStyle = rgba(dc, .16); ctx.fillRect(x + 3, y + 4, T, T);       // ふち(うすい)
      }
    },
    // ブロックの ふち取り(ひかりの 筋と、したの 影)。ブロックの 絵の あとに
    rim(ctx, x, y, T, topOpen, botOpen) {
      if (topOpen) { ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.fillRect(x + 1, y + 1, T - 2, 1); }
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(x + 1, y + 2, 1, T - 4);
      if (botOpen) { ctx.fillStyle = 'rgba(70,40,20,.22)'; ctx.fillRect(x + 1, y + T - 2, T - 2, 1); }
    },
    // エナーの 足もとの かげ: dist = 地面までの きょり(px)。高いほど ちいさく うすく
    contact(ctx, G, px, groundY, dist) {
      const dc = tintOf(G.level)[1], k = Math.max(0, 1 - dist / 90), w = Math.round(6 + 6 * k);
      if (k <= .02) return;
      const x = Math.round(px - w / 2), y = Math.round(groundY);
      ctx.fillStyle = rgba(dc, .16 + .26 * k); ctx.fillRect(x + 1, y, w - 2, 1);
      ctx.fillStyle = rgba(dc, .10 + .18 * k); ctx.fillRect(x, y + 1, w, 1); ctx.fillRect(x + 2, y - 1, w - 4, 1);
    },
    // かけら(ジェム)のまわりの ひかり。x,y = 中心(画面ざひょう)
    gemGlow(ctx, G, x, y, seed) {
      const t = G.t, p = .5 + .5 * Math.sin(t * 2.6 + seed);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(120,200,255,' + (.07 + .05 * p) + ')'; ctx.beginPath(); ctx.arc(x, y, 9 + p * 1.5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(190,230,255,' + (.10 + .08 * p) + ')'; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.2832); ctx.fill();
      ctx.restore();
      // きらり(2.4秒に 1回 ぐらい。十字のドット)
      const ph = ((t * .42 + seed * .37) % 1);
      if (ph < .16) { const r = ph < .08 ? 2 : 3, a = ph < .08 ? 1 : .5; ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; const sx = Math.round(x + 3), sy = Math.round(y - 4); ctx.fillRect(sx - r, sy, r * 2 + 1, 1); ctx.fillRect(sx, sy - r, 1, r * 2 + 1); }
    },
    // ゴールの ひかり(あたたかく ふくらむ)
    goalGlow(ctx, G, x, y) {
      const p = .5 + .5 * Math.sin(G.t * 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,225,130,' + (.07 + .05 * p) + ')'; ctx.beginPath(); ctx.arc(x, y, 18 + p * 2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,180,' + (.10 + .06 * p) + ')'; ctx.beginPath(); ctx.arc(x, y, 10, 0, 6.2832); ctx.fill();
      ctx.restore();
      for (let i = 0; i < 4; i++) { // ふわっと のぼる ひかりの つぶ
        const ph = ((G.t * .5 + i * .25) % 1), px = x - 8 + ((i * 7) % 16) + Math.sin(G.t * 2 + i * 2) * 2, py = y + 8 - ph * 26;
        ctx.fillStyle = 'rgba(255,240,170,' + (.7 * (1 - ph)) + ')'; ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
      }
    },
  };
  window.LOOK = LOOK;
})();
