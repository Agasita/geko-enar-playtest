/* UISKIN: ドット絵のUI(プレイ画面のリボン・ボタン・ペイン)。?skin=xl / ?skin=as で有効。
   ・Aseprite のような、太い ドットの 面とりの ボタン。ボタンの絵は、このファイルが canvas で 作る(画像ファイルなし)
   ・UIの「1ドット」は、ゲームの1ドット(--s px)と おなじ大きさ → ゲーム画面と UIの ドットが そろう
   ・見た目だけ。ゲームの操作・判定には さわらない
   skin=xl : シート・ドット(Excelふうの 明るい灰色と みどり)
   skin=as : ツール・ドット(Asepriteふうの 暗い あおぐろい パネル) */
(function () {
  'use strict';
  const m = /[?&]skin=(xl|as)\b/.exec(location.search); if (!m) return;
  const K = m[1]; window.UISKIN = { skin: K };
  const SKIN = {
    xl: {
      bg: '#D9D9D9', panel: '#F3F3F3', line: '#BDBDBD', ink: '#262626', sub: '#595959', O: '#3C3C3C', hi: '#FFFFFF',
      btn: { H: '#FFFFFF', S: '#A8A8A8', F: '#ECECEC' }, btnP: { H: '#8C8C8C', S: '#F4F4F4', F: '#CFE3D6' },
      pri: { O: '#0E4228', H: '#82DCA4', S: '#17603A', F: '#217346' }, priP: { O: '#0E4228', H: '#17603A', S: '#82DCA4', F: '#185C37' },
      priInk: '#FFFFFF', drop: 'rgba(60,60,60,.45)', gauge: '#70AD47', gaugeLow: '#E04444', gaugeBg: '#FFFFFF', icon: '#262626', heart: '#E04444', heartOff: '#C9C9C9', note: '#FFFFE1',
    },
    as: {
      bg: '#2A2D45', panel: '#3A3F5C', line: '#2A2D45', ink: '#EEF0FF', sub: '#A9B0D6', O: '#12142A', hi: '#9AA3C8',
      btn: { H: '#8E97C0', S: '#3B4166', F: '#5F6891' }, btnP: { H: '#2C3152', S: '#7C86B0', F: '#464E78' },
      pri: { O: '#0E2A1E', H: '#7FE0A8', S: '#1B6B45', F: '#2E9D68' }, priP: { O: '#0E2A1E', H: '#1B6B45', S: '#7FE0A8', F: '#237F54' },
      priInk: '#FFFFFF', drop: 'rgba(8,10,28,.65)', gauge: '#7FE0A8', gaugeLow: '#FF6B6B', gaugeBg: '#12142A', icon: '#EEF0FF', heart: '#FF6B8A', heartOff: '#4B5078', note: '#FFF3B0',
    },
  }[K];

  // 8×8 の 9分割のもと。四すみは 角を 1ドット欠く。H=ひかり(上・左) S=かげ(下・右) F=おもて O=ふち。inv=へこみ
  // 10×10。ふち1ドット+ひかり/かげ2ドット(あつみ)。四すみも ふちが つながる(角を 欠かない)。9分割は slice=4
  function nine(c) {
    const N = 10, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    const OO = c.O || SKIN.O;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = [y, N - 1 - y, x, N - 1 - x], m = Math.min(d[0], d[1], d[2], d[3]); let col;
      if (m === 0) col = OO;
      else if (m <= 2) { const side = d.indexOf(m); col = side === 0 || side === 2 ? c.H : c.S; } // 上・左=ひかり、下・右=かげ(同点は 上・下が かち)
      else col = c.F;
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
    return 'url(' + cv.toDataURL() + ')';
  }

  // ドットの アイコン(文字: ひとつの色 = icon / 'o' = ふち 'w' = しろ)
  const ICONS = {
    left: ['...XX', '..XXX', '.XXXX', 'XXXXX', '.XXXX', '..XXX', '...XX'],
    right: ['XX...', 'XXX..', 'XXXX.', 'XXXXX', 'XXXX.', 'XXX..', 'XX...'],
    edit: ['.....XX', '....XXX', '...XXX.', '..XXX..', '.XXX...', 'XXX....', 'XX.....'],
    help: ['.XXX.', 'XX.XX', '...XX', '..XX.', '..X..', '.....', '..X..'],
    redo: ['..XXX..', '.X...XX', 'X.....X', 'X....XX', 'X...X.X', '.X.....', '..XXX..'],
    menu: ['XXXXXXX', '.......', 'XXXXXXX', '.......', 'XXXXXXX'],
    snd: ['..X.....', '.XX.X...', 'XXX..X..', 'XXX.X.X.', 'XXX..X..', '.XX.X...', '..X.....'],
    mute: ['..X.....', '.XX.....', 'XXX.X.X.', 'XXX..X..', 'XXX.X.X.', '.XX.....', '..X.....'],
    heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
  };
  function icon(name, color) {
    const a = ICONS[name], w = a[0].length, h = a.length, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = color;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y][x] === 'X') g.fillRect(x, y, 1, 1);
    return { u: 'url(' + cv.toDataURL() + ')', w, h };
  }

  const FD = window.FONT_DOT, FH = window.FONT_DOT_H || 8; let GH = FH; // 文字の高さ(ドット): データの中で いちばん下まで インクがある行 + 1
  if (FD) { let m = 0; for (const k in FD) { const e = FD[k], hd = Math.ceil(e[0] / 4); for (let y = FH - 1; y >= 0; y--) if (parseInt(e[1].substr(y * hd, hd) || '0', 16)) { if (y > m) m = y; break; } } GH = Math.max(m + 1, 7); }
  const S = SKIN, s1 = 'calc(var(--s)*1px)', s3 = 'calc(var(--s)*3px)', s4 = 'calc(var(--s)*4px)', s2 = 'calc(var(--s)*2px)';
  const B = nine(S.btn), BP = nine(S.btnP), P = nine(S.pri), PP = nine(S.priP);
  const ic = (n, col) => icon(n, col || S.icon);
  const sz = (i, k) => 'width:calc(var(--s)*' + i.w + 'px);height:calc(var(--s)*' + i.h + 'px);' + (k || '');
  let css = '';
  const R = (sel, body) => { css += sel + '{' + body + '}\n'; };
  // ボタン: 4ドットの あつみ(ふち1+ひかり/かげ2+おもて)。下に 2ドットの かたい かげ=浮いて見える。おすと 2ドット しずむ
  const raised = (img, up) => 'border:0 solid transparent!important;border-width:' + s4 + '!important;border-image:' + img + ' 4 fill/' + s4 + ' stretch!important;background:none!important;image-rendering:pixelated;border-radius:0!important;' + (up ? 'box-shadow:0 ' + s2 + ' 0 ' + S.drop + '!important;transform:none!important;' : 'box-shadow:none!important;transform:translateY(' + s2 + ')!important;');
  const BTN = 'body.px .rb-btn,body.px .lb,body.px #pane #touch button,body.px #lpad button,body.px #tabs button,body.px #tools button,body.px #editfoot button,body.px #opts .chip,body.px .screen button.ghost,body.px .screen button.big,body.px #ring .mi';
  const PRI = 'body.px .lb-edit,body.px #rb-edit,body.px #pane #touch .b-jump,body.px #e-done,body.px #editfoot button.b-jump,body.px #tabs button.sel,body.px #tools button.sel,body.px #opts .chip.sel,body.px #opts .chip.on,body.px .screen button.big,body.px #ring .mi.hi,body.px #ring .mi.cur,body.px #ring .mi:hover';
  R('body.px', 'background:' + S.bg + ';');
  R('body.px #game', 'background:' + S.bg + '!important;');
  R('body.px #ribbon', 'background:' + S.panel + '!important;border-bottom:' + s3 + ' solid ' + S.O + '!important;color:' + S.ink + ';box-shadow:inset 0 ' + s1 + ' 0 ' + S.hi + ';');
  R('body.px #lpane,body.px #pane', 'background:' + S.panel + '!important;color:' + S.ink + ';border-color:' + S.O + '!important;');
  R('body.px #lpane', 'border-right:' + s3 + ' solid ' + S.O + '!important;');
  R('body.px #pane', 'border-left:' + s3 + ' solid ' + S.O + '!important;');
  R('@media (orientation:portrait){body.px #pane', 'border-left:0!important;border-top:' + s3 + ' solid ' + S.O + '!important;}');
  R('@media (orientation:portrait){body.px #lpane', 'background:none!important;background-image:none!important;border:0!important;box-shadow:none!important;}');
  R('body.px .rb-group', 'border-right:' + s1 + ' solid ' + S.line + '!important;border-left-color:' + S.line + '!important;');
  R('body.px .rb-cap', 'color:' + S.sub + ';');
  R('body.px .rb-group', 'padding:0 calc(var(--s)*2px)!important;gap:calc(var(--s)*2px)!important;');
  R('body.px #rb-g-mode .rb-cap', 'display:none!important;');
  R('body.px:not(.menu) #sheet', 'box-shadow:0 0 0 ' + s1 + ' ' + S.O + ',0 0 0 calc(var(--s)*2px) ' + S.hi + ';z-index:3;');
  R(BTN, raised(B, 1) + 'color:' + S.ink + ';');
  R(BTN.split(',').map((x) => x + ':active').join(',') + ',body.px #lpad button.on,body.px #pane #touch button.on,body.px .rb-btn.on,body.px .lb.on', raised(BP) + 'color:' + S.ink + ';');
  R(PRI, raised(P, 1) + 'color:' + S.priInk + '!important;');
  R(PRI.split(',').map((x) => x + ':active,' + x + '.on').join(','), raised(PP) + 'color:' + S.priInk + '!important;');
  R('body.px #tools button.sel small', 'color:' + S.priInk + ';');
  R('body.px #btn-xpl.on,body.px #rb-xpl.on,body.px #lb-xpl.on', 'filter:brightness(1.12) saturate(1.2);');
  R('body.px kbd', 'background:none!important;font-size:.7em;opacity:.7;');
  // ゲージ(コスト)
  R('body.px #rb-bar', 'border:0!important;background:' + S.gaugeBg + '!important;box-shadow:0 0 0 ' + s1 + ' ' + S.O + ';height:calc(var(--s)*5px)!important;');
  R('body.px #rb-bar i', 'background:repeating-linear-gradient(90deg,' + S.gauge + ' 0 calc(var(--s)*2px),transparent calc(var(--s)*2px) calc(var(--s)*3px))!important;box-shadow:inset 0 ' + s1 + ' 0 rgba(255,255,255,.4);');
  R('body.px #rb-bar.low i', 'background:repeating-linear-gradient(90deg,' + S.gaugeLow + ' 0 calc(var(--s)*2px),transparent calc(var(--s)*2px) calc(var(--s)*3px))!important;');
  R('body.px #ribbon b', 'color:' + S.ink + ';');
  // ハート
  const H1 = ic('heart', S.heart), H0 = ic('heart', S.heartOff);
  R('body.px #ribbon .hp', 'font-size:0!important;' + sz(H0, 'display:inline-block;margin-right:' + s1 + ';background:' + H0.u + ' center/100% 100% no-repeat;image-rendering:pixelated;'));
  R('body.px #ribbon .hp.on', 'background-image:' + H1.u + ';');
  // ボタンの 中の アイコン(リボンの「g」)
  for (const n of ['edit', 'help', 'redo', 'menu', 'snd', 'mute']) { const i = ic(n); R('body.px i.g[data-g="' + n + '"]', sz(i, 'background:' + i.u + ' center/100% 100% no-repeat;'));
    const w = ic(n, S.priInk); R('body.px #rb-edit i.g[data-g="' + n + '"]', 'background-image:' + w.u + ';'); }
  R('body.px i.g', 'display:inline-block;vertical-align:middle;image-rendering:pixelated;margin-right:calc(var(--s)*1px);flex:none;');
  // ◀ ▶ (ぼたんの 文字は けして、擬似要素で ドットの 三角)
  for (const [n, nm] of [['left', 'left'], ['right', 'right']]) { const i = ic(nm);
    R('body.px #lpad button[data-btn="' + n + '"],body.px #pane #touch button[data-btn="' + n + '"]', 'font-size:0!important;position:relative;');
    R('body.px #lpad button[data-btn="' + n + '"]::after,body.px #pane #touch button[data-btn="' + n + '"]::after', 'content:"";position:absolute;left:50%;top:50%;width:calc(var(--s)*' + i.w * 2 + 'px);height:calc(var(--s)*' + i.h * 2 + 'px);' + ('transform:translate(-50%,-50%);background:' + i.u + ' center/100% 100% no-repeat;image-rendering:pixelated;')); }
  // パネルの ほそかな ドットの もよう(2ドットの 市松)。紙のような ざらつき
  { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = K === 'as' ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.03)'; g.fillRect(0, 0, 1, 1); g.fillRect(1, 1, 1, 1);
    R('body.px #lpane,body.px #pane,body.px #ribbon', 'background-image:url(' + c.toDataURL() + ')!important;background-size:calc(var(--s)*2px) calc(var(--s)*2px)!important;image-rendering:pixelated;'); }
  R('body.px .rb-btn', 'padding:0 calc(var(--s)*1px)!important;letter-spacing:0!important;height:max(calc(var(--s)*17px),calc(var(--fd,1px)*' + (GH + 1) + ' + var(--s)*8px))!important;margin-bottom:' + s2 + ';display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;');
  R('@media (orientation:portrait){body.px .rb-group.rb-right .rb-items', 'flex-wrap:wrap!important;gap:calc(var(--s)*2px) calc(var(--s)*3px)!important;}');
  R('@media (orientation:portrait){body.px .rb-btn', 'flex:1 1 28%!important;}');
  R('body.px .lb', 'display:flex;align-items:center;justify-content:center;height:max(calc(var(--s)*18px),calc(var(--fd,1px)*' + (GH + 1) + ' + var(--s)*8px))!important;margin-bottom:' + s2 + ';white-space:nowrap;');
  R('body.px #opts .chip', 'min-height:max(calc(var(--s)*15px),calc(var(--fd,1px)*' + (GH + 1) + ' + var(--s)*4px))!important;padding:0 calc(var(--s)*1px)!important;margin-bottom:' + s2 + ';outline:none!important;display:inline-flex;align-items:center;gap:calc(var(--s)*1px);');
  R('body.px #tools button', 'min-height:max(calc(var(--s)*17px),calc(var(--fd,1px)*' + (GH + 1) + ' + var(--s)*8px))!important;margin-bottom:' + s2 + ';');
  R('body.px #tabs button,body.px #editfoot button', 'min-height:max(calc(var(--s)*17px),calc(var(--fd,1px)*' + (GH + 1) + ' + var(--s)*8px))!important;margin-bottom:' + s2 + ';');
  // 文字が ドットに できない(データに ない)ときの よびの フォント
  const PF = 'body.px #ribbon,body.px #lpane,body.px #pane,body.px #toast,body.px #ribbon *,body.px #lpane *,body.px #pane *';
  R(PF, "font-family:system-ui,sans-serif!important;font-weight:400!important;letter-spacing:0!important;font-synthesis:none;");
  R('body.px .rb-btn,body.px .lb,body.px #tools button,body.px #tabs button,body.px #editfoot button,body.px #ribbon b,body.px .rb-cap,body.px #pane #edithelp,body.px #pane #keyhelp', 'font-size:16px!important;line-height:1.1;');
  R('body.px .rb-btn,body.px .lb,body.px #tools button,body.px #tabs button,body.px #editfoot button,body.px #ribbon b,body.px .rb-cap,body.px #pane #edithelp,body.px #pane #keyhelp', 'font-size:max(16px,round(down,calc(var(--s)*5.4px),16px))!important;');
  R('body.px #pane #edithelp', 'border:' + s1 + ' solid ' + S.O + '!important;background:' + S.note + '!important;color:#262626!important;box-shadow:' + s1 + ' ' + s1 + ' 0 ' + S.O + '!important;');

  // ===== ドット文字: 前もって作った 8×8 のビットマップ(font_dot.js ← 美咲ゴシック)を、1つの文字列ごとに 1まいの canvas に まとめて かく。
  //   画面の 整数ピクセル(--fd)で かくので、ドットが そろい、縦横の比も くずれない。端末のフォントには よらない =====
  const grc = {};
  // 美咲ゴシックに ない記号(▶ ✓ ⚙ など)は、8×8 で じぶんで かいたもの
  const CUSTOM = (() => { const m = {}, a = (chs, rows) => { const v = rows.map((r) => parseInt(r.replace(/#/g, '1').replace(/\./g, '0'), 2)); for (const c of chs) m[c] = { w: 8, rows: v }; };
    a('◀◂', ['....#...', '...##...', '..###...', '.####...', '..###...', '...##...', '....#...', '........']);
    a('▶▸', ['...#....', '...##...', '...###..', '...####.', '...###..', '...##...', '...#....', '........']);
    a('✓✔', ['........', '......#.', '.....##.', '#...##..', '##.##...', '.###....', '..#.....', '........']);
    a('⚙', ['...##...', '.######.', '##.##.##', '########', '########', '##.##.##', '.######.', '...##...']);
    a('☰', ['........', '########', '........', '########', '........', '########', '........', '........']);
    a('↶', ['..###...', '.#...#..', '#.....#.', '#....#..', '#.###...', '#.......', '........', '........']);
    a('↷', ['...###..', '..#...#.', '.#.....#', '..#....#', '...###.#', '.......#', '........', '........']);
    a('↻', ['..####..', '.#....#.', '#.....#.', '#...###.', '#....#..', '.#......', '..####..', '........']);
    a('©', ['..####..', '.#....#.', '#..##..#', '#.#....#', '#.#....#', '#..##..#', '.#....#.', '..####..']);
    a('✎', ['......#.', '.....##.', '....##..', '...##...', '..##....', '.##.....', '##......', '........']);
    a('✋', ['.#.#.#..', '.#.#.#.#', '.######.', '########', '########', '.######.', '..####..', '........']);
    a('🎆', ['...#....', '#..#..#.', '.#.#.#..', '..###...', '#######.', '..###...', '.#.#.#..', '#..#..#.']);
    a('📌', ['..###...', '..###...', '...#....', '..###...', '...#....', '...#....', '...#....', '........']);
    a('🔊', ['...#....', '..##.#..', '.###..#.', '####.#.#', '####.#.#', '.###..#.', '..##.#..', '...#....']);
    a('🔇', ['...#....', '..##....', '.###.#.#', '####..#.', '####.#.#', '.###....', '..##....', '...#....']);
    return m; })();
  function rowsOf(ch) { if (ch in grc) return grc[ch]; if (CUSTOM[ch]) return (grc[ch] = CUSTOM[ch]); const e = FD && FD[ch]; if (!e) return (grc[ch] = null); const w = e[0], hd = Math.ceil(w / 4), rows = []; for (let y = 0; y < GH; y++) rows.push(parseInt(e[1].substr(y * hd, hd) || '0', 16)); return (grc[ch] = { w, rows }); }
  const dpr = () => window.devicePixelRatio || 1;
  const fdDev = () => Math.max(1, Math.round((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fd')) || .5) * dpr()));
  function canvasOf(str, col, dot) { // 1行ぶん。dot = 文字の1ドットの 画素数(整数)
    const gs = []; let dots = 0; for (const ch of str) { const g = rowsOf(ch); if (!g) return null; gs.push(g); dots += g.w; }
    const c = document.createElement('canvas'); c.className = 'pt'; c.width = Math.max(1, dots * dot); c.height = GH * dot; const q = c.getContext('2d'); q.fillStyle = col; let x0 = 0;
    for (const g of gs) { g.rows.forEach((r, y) => { if (y >= GH) return; for (let x = 0; x < g.w; x++) if ((r >> (g.w - 1 - x)) & 1) q.fillRect((x0 + x) * dot, y * dot, dot, dot); }); x0 += g.w; }
    c.style.width = (c.width / dpr()) + 'px'; c.style.height = (c.height / dpr()) + 'px'; c.dataset.dots = dots; return c;
  }
  const colorOf = (el) => getComputedStyle(el).color; // いま その文字に 効いている 色(おした・えらんだで かわっても おいかける)
  // 大きい見出しは 2倍・3倍に(もとの文字の 大きさから きめる)
  const zOf = (el) => { if (el.closest('#screen-title button')) return 1; const fs = parseFloat(getComputedStyle(el).fontSize) || 14, base = GH * (fdDev() / dpr()); return Math.max(1, Math.min(6, Math.round(fs / base))); };
  const NOWRAP = '#trans,button:not(.lv),.rb-group,#ribbon,.bd,.rk,.ck,.keys,.mi,.chip';
  function availW(el) { let e = el; if (e && e.parentElement && getComputedStyle(e.parentElement).flexDirection === 'column' && /flex/.test(getComputedStyle(e.parentElement).display)) e = e.parentElement; while (e && !e.clientWidth) e = e.parentElement; if (!e) { availW.hid = 1; return 300; } const cs = getComputedStyle(e); return Math.max(40, e.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)); }
  function fill(wr, parent) { // 文字列の ラッパーを つくりなおす(おりかえしも)
    availW.hid = 0; const str = wr.dataset.t, par = parent || wr.parentElement, col = colorOf(par), fd = fdDev(), z = zOf(par), dot = fd * z; wr.textContent = ''; wr.dataset.col = col; wr.dataset.fd = fd; wr.dataset.z = z; wr.dataset.hid = '';
    const one = canvasOf(str, col, dot); if (!one) return;
    const sh = document.getElementById('sheet'), maxCss = par.closest(NOWRAP) ? Infinity : par.closest('#toast') && sh ? Math.max(60, sh.clientWidth * .92 - 14 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1)) : availW(par);
    wr.dataset.hid = par.getClientRects().length ? '' : '1'; if (one.width / dpr() <= maxCss) { wr.classList.remove('blk'); wr.append(one); return; }
    wr.classList.add('blk'); const ta = getComputedStyle(par).textAlign; let line = '', dots = 0; const lines = [];
    for (const ch of str) { const g = rowsOf(ch); if (!g) continue; const wcss = g.w * dot / dpr(); if (dots + wcss > maxCss && line) { lines.push(line); line = ''; dots = 0; } line += ch; dots += wcss; } if (line) lines.push(line);
    for (let k = lines.length - 1; k > 0 && [...lines[k]].length < 3 && [...lines[k - 1]].length > 4;) { const a = [...lines[k - 1]]; lines[k] = a.pop() + lines[k]; lines[k - 1] = a.join(''); } // 最後の行に 1〜2文字だけ のこらないように
    for (const ln of lines) { const c = canvasOf(ln.trim(), col, dot); if (c) { c.style.margin = ta === 'center' ? '0 auto' : ta === 'right' || ta === 'end' ? '0 0 0 auto' : '0'; wr.append(c); } }
  }
  R('body.px .ptr', 'display:inline-flex;align-items:center;flex:none;vertical-align:middle;');
  R('body.px .ptr.blk', 'display:block;');
  R('body.px canvas.pt', 'display:inline-block;vertical-align:middle;image-rendering:pixelated;flex:none;position:static!important;');
  R('body.px .ptr.blk canvas.pt', 'display:block;margin-bottom:' + s1 + ';');
  R('body.px .rb-btn .lbl,body.px .lb,body.px #tools button,body.px #tabs button,body.px #editfoot button,body.px #opts .chip', 'display:inline-flex;align-items:center;line-height:0;');
  R('body.px #pane #edithelp,body.px .rb-cap,body.px #pane #keyhelp', 'line-height:1!important;');
  const SKIPP = '.hp,.sg,kbd,script,style,textarea,input,select,i.g,.ptr,#opt-panel,#opt-prev,.hide';
  const ROOTS = '#ribbon,#lpane,#pane,.screen,#ring,#toast,#trans';
  function pixelize() {
    if (!FD) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), list = []; let n;
    while ((n = w.nextNode())) { const par = n.parentElement; if (!par || !par.closest(ROOTS) || par.closest(SKIPP)) continue; if (n.textContent.replace(/\s+/g, '') === '') continue; list.push(n); }
    for (const t of list) {
      const par = t.parentElement, str = t.textContent.replace(/\s+/g, ' ').trim(); let ok = true; for (const ch of str) if (!rowsOf(ch)) { ok = false; break; } if (!ok) continue;
      const wr = document.createElement('span'); wr.className = 'ptr'; wr.dataset.t = str; fill(wr, par);
      if (!par.hasAttribute('aria-label') && !par.closest('[aria-label]')) par.setAttribute('aria-label', str);
      t.replaceWith(wr);
    }
    // 色(押した・えらんだで かわる)や 画面の大きさが かわったら、かきなおす
    document.querySelectorAll('.ptr').forEach((wr) => { const par = wr.parentElement; if (par && !par.closest('.hide') && (colorOf(par) !== wr.dataset.col || String(fdDev()) !== wr.dataset.fd || String(zOf(par)) !== wr.dataset.z || (wr.dataset.hid && par.getClientRects().length))) fill(wr); });
  }

  // ===== メニュー画面(タイトル・ステージ選択・図鑑など)と 右クリックメニュー =====
  const PNL = nine({ H: S.btn.H, S: S.btn.S, F: S.panel }), PNLP = nine(S.btnP);
  if (K === 'as') {
    R('body.px-as .screen', 'background-color:' + S.bg + '!important;background-image:linear-gradient(#343960 1px,transparent 1px),linear-gradient(90deg,#343960 1px,transparent 1px)!important;color:' + S.ink + '!important;');
    R('body.px-as .screen h1', 'color:#7FE0A8!important;'); R('body.px-as .screen h1 span', 'color:#FFD866!important;'); R('body.px-as .screen h2,body.px-as .screen header', 'color:' + S.ink + '!important;');
    R('body.px-as .lv b', 'color:#7FE0A8!important;'); R('body.px-as .lv i', 'color:#FFD866!important;'); R('body.px-as .lv', 'color:' + S.ink + '!important;');
    R('body.px-as .legend,body.px-as .keys,body.px-as .credit,body.px-as .oldlink,body.px-as .demo-note', 'color:' + S.sub + '!important;');
  }
  R('body.px .screen button.ghost,body.px .screen button.big', 'height:auto!important;min-height:calc(var(--s)*17px)!important;padding:calc(var(--s)*2px) calc(var(--s)*5px)!important;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;margin-bottom:' + s2 + ';touch-action:manipulation;');
  R('body.px .screen button.big', 'padding:calc(var(--s)*3px) calc(var(--s)*8px)!important;min-height:calc(var(--s)*22px)!important;');
  // タイトル画面のボタンは ぜんぶ おなじ大きさ(はば・高さ・文字の大きさ)
  R('body.px #screen-title button', 'width:calc(var(--s)*186px);max-width:calc(100vw - 32px);min-height:calc(var(--s)*20px)!important;padding:calc(var(--s)*2px)!important;');
  // ヒント(吹き出し)と ステージのはじまりの カード
  const NOTE = nine({ H: K === 'as' ? '#FFF9D0' : '#FFFFF4', S: K === 'as' ? '#B8A850' : '#B5AE7A', F: S.note }), TRN = nine({ O: '#70AD47', H: '#9BD28A', S: '#3F7A28', F: '#26324F' });
  R('body.px #toast', 'border:0 solid transparent!important;border-width:' + s4 + '!important;border-image:' + NOTE + ' 4 fill/' + s4 + ' stretch!important;background:none!important;border-radius:0!important;box-shadow:0 ' + s2 + ' 0 ' + S.drop + '!important;padding:calc(var(--s)*1px) calc(var(--s)*2px)!important;color:#262626!important;image-rendering:pixelated;');
  R('body.px #trans b', 'border:0 solid transparent!important;border-width:' + s4 + '!important;border-image:' + TRN + ' 4 fill/' + s4 + ' stretch!important;background:none!important;border-radius:0!important;padding:calc(var(--s)*4px) calc(var(--s)*10px)!important;gap:calc(var(--s)*2px)!important;image-rendering:pixelated;');
  R('body.px #trans b strong canvas.pt', 'filter:drop-shadow(calc(var(--fd,1px)*3) calc(var(--fd,1px)*3) 0 #70AD47);');
  R('body.px #levels', 'grid-template-columns:repeat(auto-fill,minmax(max(120px,calc(var(--fd,2px)*56)),1fr))!important;'); // 文字の ドットの大きさに あわせて、ボタンのはばも ひろげる
  // ステージ札の バッジは、文字の ドット(--fd)に あわせた 大きさに(表示倍率が ちがっても ずれない)
  R('body.px .lv .bd', 'min-height:calc(var(--fd,2px)*10)!important;font-size:0!important;');
  R('body.px .lv .bd.ck', 'width:calc(var(--fd,2px)*10)!important;');
  R('body.px .lv .sg', 'width:calc(var(--fd,2px)*9)!important;height:calc(var(--fd,2px)*10)!important;');
  R('body.px .lv .bd.pf', 'padding:0 calc(var(--fd,2px)*2)!important;');
  R('body.px .screen header', 'flex-wrap:wrap;row-gap:' + s2 + ';'); // 画面が せまいと、ボタンが はみ出さずに 次の行へ
  R('body.px .lv', raised(PNL, 1) + 'padding:calc(var(--s)*1px)!important;margin-bottom:' + s2 + ';');
  R('body.px .lv:active', raised(PNLP) + '');
  R('body.px .bd,body.px .rk', 'border-radius:0!important;outline:' + s1 + ' solid ' + S.O + ';outline-offset:0;');
  R('body.px #ring.menu .mcol', 'border:0 solid transparent!important;border-width:' + s4 + '!important;border-image:' + PNL + ' 4 fill/' + s4 + ' stretch!important;background:none!important;border-radius:0!important;box-shadow:0 ' + s2 + ' 0 ' + S.drop + '!important;padding:calc(var(--s)*1px)!important;gap:calc(var(--s)*2px)!important;image-rendering:pixelated;');
  R('body.px #ring .mi', 'min-height:0!important;padding:calc(var(--s)*2px) calc(var(--s)*3px)!important;gap:calc(var(--s)*3px)!important;margin-bottom:' + s2 + ';');
  R('body.px #ring .mi.hi,body.px #ring .mi:hover', 'color:' + S.priInk + '!important;');

  const st = document.createElement('style'); st.id = 'px-skin'; st.textContent = css;
  document.head.append(st);
  const apply = () => document.body && document.body.classList.add('px', 'px-' + K);
  if (document.body) apply(); else document.addEventListener('DOMContentLoaded', apply);

  // リボンの ボタンの 文字(✎ ？ ↻ 🔊 ☰)を、ドットの アイコンへ。ゲームが 書きかえても もういちど さしかえる
  const G = { '✎': 'edit', '？': 'help', '?': 'help', '↻': 'redo', '☰': 'menu', '🔊': 'snd', '🔇': 'mute' };
  function fix() {
    document.querySelectorAll('.rb-btn,.lb').forEach((b) => {
      const t = b.firstChild; if (!t || t.nodeType !== 3) return; const txt = t.textContent.trim(); let key = '', rest = '';
      for (const ch in G) if (txt.indexOf(ch) === 0) { key = G[ch]; rest = txt.slice(ch.length); break; }
      if (!key) return;
      const i = document.createElement('i'); i.className = 'g'; i.dataset.g = key; b.insertBefore(i, t); t.textContent = rest ? ' ' + rest.trim() : '';
    });
  }
  const start = () => { const run = () => { fix(); pixelize(); }; window.UISKIN.redo = () => { run(); }; run(); requestAnimationFrame(() => { const e = document.getElementById('skin-wait'); if (e) e.remove(); }); const o = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] }; window.addEventListener('resize', () => setTimeout(run, 150)); window.addEventListener('orientationchange', () => setTimeout(run, 300)); const mo = new MutationObserver(() => { mo.disconnect(); run(); mo.observe(document.body, o); }); mo.observe(document.body, o); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
