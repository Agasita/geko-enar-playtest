#!/usr/bin/env python3
"""itch.io 用の 公開フォルダと ZIP を つくる（体験版）。
 - 入口: demo/index.html（<base> を はずして、同じ フォルダの ファイルを よむ）
 - 本体: v2/ の 遊ぶのに ひつような ファイルだけ
 - levels.js は 体験版の ステージだけに しぼる（みこうかいの ステージは ふくめない）
つかいかた:  python3 scripts/build_itch.py
できるもの:  _itch/site/（中身）, _itch/geko-enar-demo-itch.zip
"""
import os, re, shutil, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '_itch')
SITE = os.path.join(OUT, 'site')
ZIP = os.path.join(OUT, 'geko-enar-demo-itch.zip')
FILES = ['style.css', 'sprites.js', 'base_tile.js', 'levels.js', 'gfx_snes.js', 'gfx_excel.js', 'music_data.js', 'music.js', 'game.js']


def read(p):
    return open(p, encoding='utf-8', newline='').read()


def main():
    demo = read(os.path.join(ROOT, 'demo', 'index.html'))
    ids = re.search(r'window\.DEMO\s*=\s*\{\s*levels:\s*(\[[^\]]*\])', demo).group(1)
    ids = re.findall(r'"([^"]+)"', ids)

    os.makedirs(SITE, exist_ok=True)   # まえの ファイルは うわがきする

    html = re.sub(r'<base href="\.\./v2/">\r?\n', '', demo, count=1)
    assert '<base' not in html
    open(os.path.join(SITE, 'index.html'), 'w', encoding='utf-8', newline='').write(html)

    for f in FILES:
        src = os.path.join(ROOT, 'v2', f)
        if f == 'levels.js':
            t = read(src)
            tail = 'window.LEVELS = L;'
            assert t.count(tail) == 1
            # たいけんばんに ないステージの ていぎを ファイルから とりのぞく
            def keep(m):
                mid = re.search(r"id:\s*'([^']+)'", m.group(0))
                return m.group(0) if mid and mid.group(1) in ids else ''
            t, n = re.subn(r'[ ]*L\.push\(make\(\{\r?\n.*?\r?\n[ ]{2}\}\)\);\r?\n', keep, t, flags=re.S)
            print('ステージていぎ:', n, 'こ ->', len(ids), 'こ')
            open(os.path.join(SITE, f), 'w', encoding='utf-8', newline='').write(t)
        else:
            shutil.copy(src, os.path.join(SITE, f))

    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
        for name in sorted(os.listdir(SITE)):
            z.write(os.path.join(SITE, name), name)
    print('ステージ:', ids)
    print('ファイル:', sorted(os.listdir(SITE)))
    print('ZIP:', ZIP, os.path.getsize(ZIP), 'bytes')


if __name__ == '__main__':
    main()
