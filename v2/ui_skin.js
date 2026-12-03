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

  const S = SKIN, s1 = 'calc(var(--s)*1px)', s3 = 'calc(var(--s)*3px)', s4 = 'calc(var(--s)*4px)', s2 = 'calc(var(--s)*2px)';
  const B = nine(S.btn), BP = nine(S.btnP), P = nine(S.pri), PP = nine(S.priP);
  const ic = (n, col) => icon(n, col || S.icon);
  const sz = (i, k) => 'width:calc(var(--s)*' + i.w + 'px);height:calc(var(--s)*' + i.h + 'px);' + (k || '');
  let css = '';
  const R = (sel, body) => { css += sel + '{' + body + '}\n'; };
  // ボタン: 4ドットの あつみ(ふち1+ひかり/かげ2+おもて)。下に 2ドットの かたい かげ=浮いて見える。おすと 2ドット しずむ
  const raised = (img, up) => 'border:0 solid transparent!important;border-width:' + s4 + '!important;border-image:' + img + ' 4 fill/' + s4 + ' stretch!important;background:none!important;image-rendering:pixelated;border-radius:0!important;' + (up ? 'box-shadow:0 ' + s2 + ' 0 ' + S.drop + '!important;transform:none!important;' : 'box-shadow:none!important;transform:translateY(' + s2 + ')!important;');
  const BTN = 'body.px .rb-btn,body.px .lb,body.px #pane #touch button,body.px #lpad button,body.px #tabs button,body.px #tools button,body.px #editfoot button,body.px #opts .chip';
  const PRI = 'body.px .lb-edit,body.px #rb-edit,body.px #pane #touch .b-jump,body.px #e-done,body.px #editfoot button.b-jump,body.px #tabs button.sel,body.px #tools button.sel,body.px #opts .chip.sel,body.px #opts .chip.on';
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
  R('body.px .rb-btn', 'padding:0 calc(var(--s)*1px)!important;letter-spacing:0!important;height:calc(var(--s)*17px)!important;margin-bottom:' + s2 + ';display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;');
  R('@media (orientation:portrait){body.px .rb-group.rb-right .rb-items', 'flex-wrap:wrap!important;gap:calc(var(--s)*2px) calc(var(--s)*3px)!important;}');
  R('@media (orientation:portrait){body.px .rb-btn', 'flex:1 1 28%!important;}');
  R('body.px .lb', 'display:flex;align-items:center;justify-content:center;height:calc(var(--s)*18px)!important;margin-bottom:' + s2 + ';white-space:nowrap;');
  R('body.px #opts .chip', 'min-height:calc(var(--s)*15px)!important;padding:0 calc(var(--s)*1px)!important;margin-bottom:' + s2 + ';outline:none!important;display:inline-flex;align-items:center;gap:calc(var(--s)*1px);');
  R('body.px #tools button', 'min-height:calc(var(--s)*17px)!important;margin-bottom:' + s2 + ';');
  R('body.px #tabs button,body.px #editfoot button', 'min-height:calc(var(--s)*17px)!important;margin-bottom:' + s2 + ';');
  // ドットフォント(DotGothic16 / SIL OFL)。16pxの ばいすうで くっきり。プレイ画面の UIだけ
  css = '@font-face{font-family:"DotGothic16";src:url(assets/fonts/DotGothic16-Regular.ttf) format("truetype");font-display:swap}' + String.fromCharCode(10) + css;
  const PF = 'body.px #ribbon,body.px #lpane,body.px #pane,body.px #toast,body.px #ribbon *,body.px #lpane *,body.px #pane *';
  R(PF, "font-family:'DotGothic16',system-ui,sans-serif!important;font-weight:400!important;letter-spacing:0!important;font-synthesis:none;");
  R('body.px .rb-btn,body.px .lb,body.px #tools button,body.px #tabs button,body.px #editfoot button,body.px #ribbon b,body.px .rb-cap,body.px #pane #edithelp,body.px #pane #keyhelp', 'font-size:16px!important;line-height:1.1;');
  R('body.px .rb-btn,body.px .lb,body.px #tools button,body.px #tabs button,body.px #editfoot button,body.px #ribbon b,body.px .rb-cap,body.px #pane #edithelp,body.px #pane #keyhelp', 'font-size:max(16px,round(down,calc(var(--s)*5.4px),16px))!important;');
  R('body.px #pane #edithelp', 'border:' + s1 + ' solid ' + S.O + '!important;background:' + S.note + '!important;color:#262626!important;box-shadow:' + s1 + ' ' + s1 + ' 0 ' + S.O + '!important;');

  // ===== ドット文字: DotGothic16(16×16のドットフォント)を、1文字ずつ 1ビットの絵にして ならべる。
  //   文字の1ドット = --fd(ゲームの1ドットの 半分。画面の整数ピクセル)。だから 小さくても ドットが ばらつかず くっきり =====
  const gl = {}; let gn = 0, gsheet = null, fontOk = false, rc = null;
  function glyph(ch) { // {cls} を かえす
    if (ch in gl) return gl[ch]; if (!fontOk) return null;
    if (!rc) { rc = document.createElement('canvas'); rc.width = 20; rc.height = 20; }
    const g = rc.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 20, 20); g.font = '16px DotGothic16'; g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
    const adv = Math.max(1, Math.round(g.measureText(ch).width)); g.fillText(ch, 0, 13);
    const d = g.getImageData(0, 0, 20, 20).data, w = Math.min(20, adv), h = 16; if (ch === ' ') { /* 空白は 幅だけ */ }
    const mk = (col) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.fillStyle = col;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * 20 + x) * 4 + 3] >= 128) q.fillRect(x, y, 1, 1); return 'url(' + c.toDataURL() + ')'; };
    const cls = 'pg' + (gn++);
    if (!gsheet) { const el = document.createElement('style'); el.id = 'px-glyphs'; document.head.append(el); gsheet = el.sheet; }
    gsheet.insertRule('.' + cls + '{width:calc(var(--fd,calc(var(--s)*.5px))*' + w + ');height:calc(var(--fd,calc(var(--s)*.5px))*' + h + ');--a:' + mk(S.ink) + ';--b:' + mk(S.priInk) + ';--c:' + mk(S.sub) + ';--d:' + mk('#262626') + '}', gsheet.cssRules.length);
    return (gl[ch] = { cls });
  }
  R('body.px .pc', 'display:inline-block;vertical-align:top;background:no-repeat 0 0/100% 100%;image-rendering:pixelated;background-image:var(--a);margin-bottom:calc(var(--s)*1px);');
  R(PRI.split(',').map((x) => x + ' .pc').join(','), 'background-image:var(--b);');
  R('body.px .rb-cap .pc', 'background-image:var(--c);');
  R('body.px #pane #edithelp .pc', 'background-image:var(--d);');
  R('body.px #pane #edithelp,body.px .rb-cap,body.px #pane #keyhelp', 'line-height:1!important;');
  const SKIPP = '.hp,.sg,kbd,script,style,i.g';
  function pixelize() {
    if (!fontOk) return;
    const w = document.createTreeWalker(document.querySelector('#game') || document.body, NodeFilter.SHOW_TEXT), list = []; let n;
    while ((n = w.nextNode())) { const par = n.parentElement; if (!par || !par.closest('#ribbon,#lpane,#pane') || par.closest(SKIPP) || par.classList.contains('pc')) continue; if (n.textContent.replace(/\s+/g, '') === '') continue; list.push(n); }
    for (const t of list) {
      const par = t.parentElement, size = 10, str = t.textContent.replace(/\s+/g, ' '), fr = document.createDocumentFragment(); let ok = true;
      for (const ch of str) { const g = glyph(ch); if (!g) { ok = false; break; } const i = document.createElement('i'); i.className = 'pc ' + g.cls; fr.append(i); }
      if (ok) { if (!par.hasAttribute('aria-label') && !par.closest('[aria-label]')) par.setAttribute('aria-label', str.trim()); t.replaceWith(fr); }
    }
  }

  const st = document.createElement('style'); st.id = 'px-skin'; st.textContent = css;
  document.head.append(st);
  if (document.fonts && document.fonts.load) document.fonts.load('16px DotGothic16', 'あア漢Aa0').then(() => { fontOk = document.fonts.check('16px DotGothic16'); if (fontOk && window.UISKIN && window.UISKIN.redo) window.UISKIN.redo(); }).catch(() => {});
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
  const start = () => { const run = () => { fix(); pixelize(); }; window.UISKIN.redo = () => { run(); }; run(); const o = { childList: true, subtree: true, characterData: true }; const mo = new MutationObserver(() => { mo.disconnect(); run(); mo.observe(document.body, o); }); mo.observe(document.body, o); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
