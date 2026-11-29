/* ワールドの「きじゅんブロック」のタイル絵。となりの きじゅんブロックと つながる(タイルマップ方式)。
   色は、そのステージの 背景色(bg2)から つくるので、ワールドごとに ちがう せかいに なる。
   m = となりに きじゅんブロックが あるか のビット: 1上 2右 4下 8左 16右上 32右下 64左下 128左上(マップのそとは「ある」あつかい) */
(function () {
  'use strict';
  const rgb = (h) => { h = /^#[0-9a-f]{6}$/i.test(h || '') ? h : '#8A94AA'; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  const mix = (a, b, t) => 'rgb(' + [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t)).join(',') + ')';
  const cache = {};
  function pal(bg2) {
    if (cache[bg2]) return cache[bg2];
    const c = rgb(bg2), dark = [28, 34, 56], white = [255, 255, 255], black = [0, 0, 0];
    const body = c.map((v, i) => Math.round(v + (dark[i] - v) * .66));
    return (cache[bg2] = { body: mix(body, body, 0), dots: mix(body, white, .09), hi: mix(body, white, .3), mid: mix(body, white, .14), lo: mix(body, black, .38), lo2: mix(body, black, .2) });
  }
  window.drawBaseTile = function (ctx, x, y, m, bg2, T) {
    const k = (T || 16) / 16, p = pal(bg2), R = (a, b, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + a * k, y + b * k, w * k, h * k); };
    R(0, 0, 16, 16, p.body);
    R(3, 3, 2, 2, p.dots); R(11, 11, 2, 2, p.dots); R(11, 4, 1, 1, p.dots); R(4, 12, 1, 1, p.dots);
    if (!(m & 1)) { R(0, 0, 16, 2, p.hi); R(0, 2, 16, 1, p.mid); }
    if (!(m & 4)) { R(0, 14, 16, 2, p.lo); R(0, 13, 16, 1, p.lo2); }
    if (!(m & 8)) R(0, 0, 2, 16, p.mid);
    if (!(m & 2)) R(14, 0, 2, 16, p.lo2);
    if (!(m & 8) && !(m & 1)) R(0, 0, 2, 2, p.hi);
    if (!(m & 2) && !(m & 4)) R(14, 14, 2, 2, p.lo);
    // となりが つながっているのに、ななめだけ ないとき(かどの へこみ)
    if ((m & 1) && (m & 2) && !(m & 16)) R(14, 0, 2, 2, p.lo);
    if ((m & 4) && (m & 2) && !(m & 32)) R(14, 14, 2, 2, p.lo);
    if ((m & 4) && (m & 8) && !(m & 64)) R(0, 14, 2, 2, p.lo);
    if ((m & 1) && (m & 8) && !(m & 128)) R(0, 0, 2, 2, p.lo);
  };
})();
