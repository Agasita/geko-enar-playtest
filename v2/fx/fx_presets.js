/* 演出プリセット(JSON互換)。Effect Studio で つくって、エクスポートした JSON を ここに はりつける。
   events: ゲームイベント名 → プリセット名(配列なら ぜんぶ 同時に 発火)。1つの イベントに、いくつもの「演出のバリエーション」(event 欄で ひもづけ)があり、events で 「いま つかうもの」を えらぶ
   '@' = ゲームから 渡された いろ。角度: 0=右 90=下 -90=上(度)。座標・速度は ゲームの 論理px(1マス=16px)
   部品: particles / shake / flash / hitstop / ripple / zoom / tone / noise / wave(セルの波) / frame(選択枠) / tint(色あい) / squash(エナーのつぶれ) / call(別の演出を よぶ)
   power(着地の強さ 0〜1)で、minPower / maxPower / byPower の ある部品の つかいかたが かわる */
window.FX_DATA = {
 "events": {
  "block.break": "blockBreak",
  "block.merge": "mergeSheet",
  "ener.land": "landSpring",
  "stage.clear": "clearGold",
  "block.depart": "blockDepart",
  "block.settle": "blockSettle",
  "block.recolor": "blockRecolor",
  "block.vanish": "blockVanish",
  "sheet.flip": "sheetFlip",
  "sheet.sort": "sheetSort",
  "sheet.paint": "sheetPaint",
  "sheet.filter": "sheetFilter",
  "sheet.lock": "sheetLock",
  "sheet.unlock": "sheetUnlock",
  "sheet.print": "sheetPrint",
  "sheet.peek": "sheetPeek",
  "sheet.split": "sheetSplit",
  "sheet.zoom": "sheetZoom"
 },
 "presets": {
  "blockBreak": {
   "label": "ブロック破壊",
   "event": "block.break",
   "style": "標準",
   "desc": "いまの ブロックを こわす演出(粒・ゆれ・短い ヒットストップ)",
   "steps": [
    {
     "at": 0,
     "type": "hitstop",
     "sec": 0.04
    },
    {
     "at": 0,
     "type": "shake",
     "amp": 3
    },
    {
     "at": 0,
     "type": "particles",
     "count": 12,
     "speed": [
      40,
      120
     ],
     "angle": [
      -160,
      -20
     ],
     "gravity": 260,
     "life": [
      0.35,
      0.7
     ],
     "size": [
      1,
      3
     ],
     "colors": [
      "@",
      "#6B4A2C",
      "#E0C9A6"
     ],
     "radius": 5
    },
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      10,
      40
     ],
     "life": [
      0.25,
      0.45
     ],
     "size": [
      2,
      3
     ],
     "gravity": -10,
     "colors": [
      "#fff",
      "#E4ECF8"
     ],
     "radius": 6,
     "drag": 2
    },
    {
     "at": 0,
     "type": "ripple",
     "radius": 14,
     "dur": 0.28,
     "color": "#fff"
    },
    {
     "at": 0,
     "type": "noise",
     "dur": 0.07,
     "vol": 0.05
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 200,
     "f1": 60,
     "dur": 0.12,
     "wave": "sawtooth",
     "vol": 0.05
    },
    {
     "at": 0.06,
     "type": "particles",
     "count": 6,
     "speed": [
      20,
      70
     ],
     "angle": [
      -180,
      0
     ],
     "gravity": 120,
     "life": [
      0.3,
      0.6
     ],
     "size": [
      1,
      1
     ],
     "colors": [
      "#FFF6C8",
      "#fff"
     ],
     "radius": 8
    }
   ]
  },
  "mergeSimple": {
   "label": "結合: シンプル",
   "event": "block.merge",
   "style": "シンプル",
   "desc": "小さな輪と数個の粒、やさしい1音。じゃまにならない",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 14,
     "dur": 0.25,
     "color": "@"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      15,
      40
     ],
     "life": [
      0.3,
      0.5
     ],
     "size": [
      1,
      2
     ],
     "gravity": -10,
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 3
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 600,
     "f1": 900,
     "dur": 0.08,
     "wave": "triangle",
     "vol": 0.035
    }
   ]
  },
  "mergeSpring": {
   "label": "結合: 弾力",
   "event": "block.merge",
   "style": "弾力",
   "desc": "ぽよんと はずむ輪と、とびはねる粒。ブーンと弾む音",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 20,
     "dur": 0.4,
     "color": "@",
     "ease": "outBack"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 8,
     "speed": [
      40,
      90
     ],
     "angle": [
      -150,
      -30
     ],
     "gravity": 300,
     "life": [
      0.4,
      0.6
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 3
    },
    {
     "at": 0,
     "type": "zoom",
     "amount": 0.02,
     "dur": 0.25,
     "ease": "outBack"
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 300,
     "f1": 700,
     "dur": 0.1,
     "wave": "triangle",
     "vol": 0.04
    },
    {
     "at": 0.06,
     "type": "tone",
     "f0": 700,
     "f1": 1000,
     "dur": 0.1,
     "wave": "sine",
     "vol": 0.03
    }
   ]
  },
  "mergeDigital": {
   "label": "結合: デジタル",
   "event": "block.merge",
   "style": "デジタル",
   "desc": "左右から選択枠が ぶつかり、四角いデータが あつまる。ピッ",
   "steps": [
    {
     "at": 0,
     "type": "frame",
     "color": "#7FE0FF",
     "dur": 0.5,
     "from": [
      -2,
      0
     ],
     "move": 0.14
    },
    {
     "at": 0,
     "type": "frame",
     "color": "#7FE0FF",
     "dur": 0.5,
     "from": [
      2,
      0
     ],
     "move": 0.14
    },
    {
     "at": 0,
     "type": "particles",
     "count": 10,
     "inward": true,
     "radius": 28,
     "life": [
      0.14,
      0.18
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "#7FE0FF",
      "#fff"
     ]
    },
    {
     "at": 0.14,
     "type": "wave",
     "radius": 2,
     "speed": 18,
     "dur": 0.3,
     "alpha": 0.35,
     "color": "#7FE0FF",
     "metric": "cheb",
     "mode": "frame"
    },
    {
     "at": 0.14,
     "type": "tone",
     "f0": 1320,
     "f1": 1320,
     "dur": 0.05,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.2,
     "type": "tone",
     "f0": 1760,
     "f1": 1760,
     "dur": 0.06,
     "wave": "square",
     "vol": 0.02
    }
   ]
  },
  "mergeSoft": {
   "label": "結合: やわらか",
   "event": "block.merge",
   "style": "やわらか",
   "desc": "ゆっくり ひろがる ふんわりした輪と、のぼる光の粒。やさしい和音",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 24,
     "dur": 0.6,
     "color": "@",
     "ease": "outQuad"
    },
    {
     "at": 0.1,
     "type": "ripple",
     "radius": 32,
     "dur": 0.8,
     "color": "#FFF6C8",
     "ease": "outQuad"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 6,
     "speed": [
      6,
      18
     ],
     "angle": [
      -120,
      -60
     ],
     "gravity": -12,
     "life": [
      0.8,
      1.2
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "#FFF6C8",
      "#fff",
      "@"
     ],
     "radius": 6,
     "drag": 1
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 523,
     "f1": 523,
     "dur": 0.25,
     "wave": "sine",
     "vol": 0.03
    },
    {
     "at": 0.06,
     "type": "tone",
     "f0": 659,
     "f1": 659,
     "dur": 0.3,
     "wave": "sine",
     "vol": 0.025
    },
    {
     "at": 0.12,
     "type": "tone",
     "f0": 784,
     "f1": 784,
     "dur": 0.4,
     "wave": "sine",
     "vol": 0.02
    }
   ]
  },
  "mergeSheet": {
   "label": "結合: 表計算",
   "event": "block.merge",
   "style": "表計算らしさ",
   "desc": "セルが 選択されて、まわりのマスが 順に ひかる。ペーストの カチッ",
   "steps": [
    {
     "at": 0,
     "type": "frame",
     "color": "#70AD47",
     "dur": 0.55,
     "grow": 3
    },
    {
     "at": 0,
     "type": "wave",
     "radius": 3,
     "speed": 24,
     "dur": 0.3,
     "alpha": 0.5,
     "color": "#70AD47",
     "metric": "manh",
     "mode": "fill"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 6,
     "speed": [
      25,
      60
     ],
     "life": [
      0.3,
      0.5
     ],
     "size": [
      2,
      2
     ],
     "gravity": 0,
     "drag": 2,
     "colors": [
      "#70AD47",
      "#fff"
     ],
     "radius": 2
    },
    {
     "at": 0,
     "type": "noise",
     "dur": 0.02,
     "vol": 0.03
    },
    {
     "at": 0.02,
     "type": "tone",
     "f0": 1200,
     "f1": 1200,
     "dur": 0.04,
     "wave": "square",
     "vol": 0.03
    },
    {
     "at": 0.08,
     "type": "tone",
     "f0": 1600,
     "f1": 1600,
     "dur": 0.05,
     "wave": "square",
     "vol": 0.025
    }
   ]
  },
  "landSimple": {
   "label": "着地: シンプル",
   "event": "ener.land",
   "style": "シンプル",
   "desc": "ほこりが ふわっと。強い着地では 小さな輪とゆれ",
   "steps": [
    {
     "at": 0,
     "type": "particles",
     "count": 6,
     "speed": [
      15,
      45
     ],
     "angle": [
      -170,
      -10
     ],
     "gravity": 50,
     "life": [
      0.2,
      0.4
     ],
     "size": [
      1,
      2
     ],
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 3,
     "drag": 2,
     "byPower": true
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 140,
     "f1": 80,
     "dur": 0.05,
     "wave": "triangle",
     "vol": 0.03
    },
    {
     "at": 0,
     "type": "ripple",
     "ratio": 0.35,
     "radius": 12,
     "dur": 0.18,
     "color": "#fff",
     "minPower": 0.6
    },
    {
     "at": 0,
     "type": "shake",
     "amp": 1,
     "minPower": 0.6
    }
   ]
  },
  "landSpring": {
   "label": "着地: 弾力",
   "event": "ener.land",
   "style": "弾力",
   "desc": "エナーが ぷるんと つぶれて のびる。ぽよんと弾む音",
   "steps": [
    {
     "at": 0,
     "type": "squash",
     "amount": 0.22,
     "dur": 0.45,
     "ease": "outElastic",
     "byPower": true
    },
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      20,
      60
     ],
     "angle": [
      -160,
      -20
     ],
     "gravity": 120,
     "life": [
      0.25,
      0.45
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "#fff",
      "@"
     ],
     "radius": 3,
     "byPower": true
    },
    {
     "at": 0,
     "type": "ripple",
     "ratio": 0.35,
     "radius": 8,
     "dur": 0.2,
     "color": "#fff",
     "ease": "outBack"
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 220,
     "f1": 110,
     "dur": 0.08,
     "wave": "triangle",
     "vol": 0.04
    },
    {
     "at": 0.05,
     "type": "tone",
     "f0": 330,
     "f1": 200,
     "dur": 0.08,
     "wave": "sine",
     "vol": 0.025
    },
    {
     "at": 0,
     "type": "shake",
     "amp": 0.8,
     "byPower": true,
     "minPower": 0.6
    }
   ]
  },
  "landDigital": {
   "label": "着地: デジタル",
   "event": "ener.land",
   "style": "デジタル",
   "desc": "足もとのセルが 選択枠で かこまれ、四角い粒が ピッと はじける",
   "steps": [
    {
     "at": 0,
     "type": "frame",
     "color": "#7FE0FF",
     "dur": 0.4
    },
    {
     "at": 0,
     "type": "wave",
     "radius": 2,
     "speed": 25,
     "dur": 0.25,
     "alpha": 0.4,
     "color": "#7FE0FF",
     "metric": "cheb",
     "mode": "frame"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 4,
     "speed": [
      20,
      50
     ],
     "angle": [
      -170,
      -10
     ],
     "gravity": 80,
     "life": [
      0.2,
      0.35
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "#7FE0FF",
      "#fff"
     ],
     "radius": 3,
     "byPower": true
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 1760,
     "f1": 1760,
     "dur": 0.03,
     "wave": "square",
     "vol": 0.02
    },
    {
     "at": 0.03,
     "type": "tone",
     "f0": 880,
     "f1": 880,
     "dur": 0.04,
     "wave": "square",
     "vol": 0.02,
     "minPower": 0.5
    }
   ]
  },
  "landSoft": {
   "label": "着地: やわらか",
   "event": "ener.land",
   "style": "やわらか",
   "desc": "ほんのり ピンクの粒が ふわっと のぼる。エナーが やさしく はずむ",
   "steps": [
    {
     "at": 0,
     "type": "squash",
     "amount": 0.18,
     "dur": 0.5,
     "ease": "outElastic",
     "byPower": true
    },
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      8,
      22
     ],
     "angle": [
      -150,
      -30
     ],
     "gravity": -18,
     "life": [
      0.5,
      0.8
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "#FFD6E4",
      "#fff",
      "#FFF6C8"
     ],
     "radius": 4,
     "drag": 1.5,
     "byPower": true
    },
    {
     "at": 0,
     "type": "ripple",
     "ratio": 0.35,
     "radius": 10,
     "dur": 0.35,
     "color": "#FFD6E4"
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 392,
     "f1": 330,
     "dur": 0.1,
     "wave": "sine",
     "vol": 0.03
    },
    {
     "at": 0.05,
     "type": "tone",
     "f0": 523,
     "f1": 523,
     "dur": 0.12,
     "wave": "sine",
     "vol": 0.02
    }
   ]
  },
  "landSheet": {
   "label": "着地: 表計算",
   "event": "ener.land",
   "style": "表計算らしさ",
   "desc": "足もとのセルが 選択されて、となりのマスが ぽっと ひかる。クリック音",
   "steps": [
    {
     "at": 0,
     "type": "frame",
     "color": "#70AD47",
     "dur": 0.45
    },
    {
     "at": 0,
     "type": "wave",
     "radius": 2,
     "speed": 28,
     "dur": 0.22,
     "alpha": 0.45,
     "color": "#70AD47",
     "metric": "manh",
     "mode": "fill"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 3,
     "speed": [
      20,
      45
     ],
     "angle": [
      -170,
      -10
     ],
     "gravity": 60,
     "life": [
      0.2,
      0.35
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "#70AD47",
      "#fff"
     ],
     "radius": 3,
     "byPower": true
    },
    {
     "at": 0,
     "type": "noise",
     "dur": 0.015,
     "vol": 0.03
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 1000,
     "f1": 1000,
     "dur": 0.03,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0,
     "type": "shake",
     "amp": 0.6,
     "minPower": 0.6
    }
   ]
  },
  "clearGold": {
   "label": "クリア: はなやか",
   "event": "stage.clear",
   "style": "爽快感",
   "desc": "ゴールから 金色の波が ブロックを順に ひからせ、金のきらめきと ゆっくりズーム",
   "steps": [
    {
     "at": 0,
     "type": "zoom",
     "amount": 0.035,
     "dur": 1.6,
     "ease": "inOutQuad"
    },
    {
     "at": 0,
     "type": "ripple",
     "radius": 22,
     "dur": 0.4,
     "color": "#fff"
    },
    {
     "at": 0.1,
     "type": "ripple",
     "radius": 40,
     "dur": 0.55,
     "color": "@"
    },
    {
     "at": 0.25,
     "type": "ripple",
     "radius": 60,
     "dur": 0.7,
     "color": "#FFF6C8"
    },
    {
     "at": 0,
     "type": "wave",
     "radius": 40,
     "speed": 20,
     "dur": 0.65,
     "alpha": 0.6,
     "color": "#FFE27A",
     "metric": "euclid",
     "mode": "fill",
     "radiusY": 30
    },
    {
     "at": 0,
     "type": "tint",
     "color": "#FFCD6E",
     "alpha": 0.13,
     "in": 0.45,
     "hold": 1.6,
     "out": 0.8
    },
    {
     "at": 0,
     "type": "particles",
     "count": 24,
     "speed": [
      30,
      110
     ],
     "life": [
      0.7,
      1.3
     ],
     "size": [
      1,
      2
     ],
     "gravity": -30,
     "colors": [
      "@",
      "#fff",
      "#FFF6C8"
     ],
     "radius": 6,
     "drag": 1.2
    },
    {
     "at": 0.2,
     "type": "particles",
     "count": 14,
     "speed": [
      20,
      70
     ],
     "angle": [
      -170,
      -10
     ],
     "life": [
      0.8,
      1.4
     ],
     "size": [
      1,
      1
     ],
     "gravity": -20,
     "colors": [
      "#FFF6C8",
      "#fff"
     ],
     "radius": 30,
     "drag": 0.8
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 1046,
     "f1": 1046,
     "dur": 0.1,
     "wave": "triangle",
     "vol": 0.025
    },
    {
     "at": 0.1,
     "type": "tone",
     "f0": 1318,
     "f1": 1318,
     "dur": 0.1,
     "wave": "triangle",
     "vol": 0.025
    },
    {
     "at": 0.2,
     "type": "tone",
     "f0": 1568,
     "f1": 1568,
     "dur": 0.14,
     "wave": "triangle",
     "vol": 0.025
    },
    {
     "at": 0.32,
     "type": "tone",
     "f0": 2093,
     "f1": 2093,
     "dur": 0.3,
     "wave": "sine",
     "vol": 0.02
    }
   ]
  },
  "clearSimple": {
   "label": "クリア: シンプル",
   "event": "stage.clear",
   "style": "シンプル",
   "desc": "輪と 少しの粒、短い3音。画面を じゃましない",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 24,
     "dur": 0.4,
     "color": "#fff"
    },
    {
     "at": 0.1,
     "type": "ripple",
     "radius": 40,
     "dur": 0.5,
     "color": "@"
    },
    {
     "at": 0,
     "type": "wave",
     "radius": 10,
     "speed": 22,
     "dur": 0.4,
     "alpha": 0.3,
     "color": "#fff",
     "metric": "cheb",
     "mode": "frame"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 12,
     "speed": [
      30,
      90
     ],
     "life": [
      0.6,
      1
     ],
     "size": [
      1,
      2
     ],
     "gravity": -25,
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 5,
     "drag": 1.2
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 880,
     "f1": 880,
     "dur": 0.08,
     "wave": "triangle",
     "vol": 0.025
    },
    {
     "at": 0.09,
     "type": "tone",
     "f0": 1175,
     "f1": 1175,
     "dur": 0.08,
     "wave": "triangle",
     "vol": 0.025
    },
    {
     "at": 0.18,
     "type": "tone",
     "f0": 1568,
     "f1": 1568,
     "dur": 0.25,
     "wave": "sine",
     "vol": 0.02
    }
   ]
  },
  "clearSheet": {
   "label": "クリア: 表計算",
   "event": "stage.clear",
   "style": "表計算らしさ",
   "desc": "ゴールのセルが 選択され、緑の波が 左右・上下に走る。カチカチと数が かさなる",
   "steps": [
    {
     "at": 0,
     "type": "frame",
     "color": "#70AD47",
     "dur": 0.9,
     "grow": 6
    },
    {
     "at": 0,
     "type": "wave",
     "radius": 40,
     "speed": 30,
     "dur": 0.5,
     "alpha": 0.5,
     "color": "#70AD47",
     "metric": "x",
     "mode": "fill",
     "radiusY": 30
    },
    {
     "at": 0.1,
     "type": "wave",
     "radius": 40,
     "speed": 26,
     "dur": 0.4,
     "alpha": 0.3,
     "color": "#C6E0B4",
     "metric": "y",
     "mode": "fill",
     "radiusY": 30
    },
    {
     "at": 0,
     "type": "tint",
     "color": "#70AD47",
     "alpha": 0.07,
     "in": 0.4,
     "hold": 1.2,
     "out": 0.8
    },
    {
     "at": 0,
     "type": "particles",
     "count": 16,
     "speed": [
      20,
      70
     ],
     "life": [
      0.6,
      1
     ],
     "size": [
      2,
      2
     ],
     "gravity": -20,
     "colors": [
      "#70AD47",
      "#C6E0B4",
      "#fff"
     ],
     "radius": 8,
     "drag": 1
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 1200,
     "f1": 1200,
     "dur": 0.03,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.06,
     "type": "tone",
     "f0": 1400,
     "f1": 1400,
     "dur": 0.03,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.12,
     "type": "tone",
     "f0": 1600,
     "f1": 1600,
     "dur": 0.03,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.18,
     "type": "tone",
     "f0": 1800,
     "f1": 1800,
     "dur": 0.03,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.24,
     "type": "tone",
     "f0": 2100,
     "f1": 2100,
     "dur": 0.04,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.3,
     "type": "tone",
     "f0": 1568,
     "f1": 1568,
     "dur": 0.3,
     "wave": "sine",
     "vol": 0.02
    }
   ]
  },
  "clearDigital": {
   "label": "クリア: デジタル",
   "event": "stage.clear",
   "style": "デジタル",
   "desc": "四角いデータが ゴールへ あつまって はじけ、水色の枠が ブロックを走る",
   "steps": [
    {
     "at": 0,
     "type": "frame",
     "color": "#7FE0FF",
     "dur": 0.8,
     "grow": 10
    },
    {
     "at": 0.15,
     "type": "frame",
     "color": "#7FE0FF",
     "dur": 0.7,
     "grow": 22
    },
    {
     "at": 0,
     "type": "particles",
     "count": 24,
     "inward": true,
     "radius": 46,
     "life": [
      0.3,
      0.38
     ],
     "size": [
      2,
      2
     ],
     "colors": [
      "#7FE0FF",
      "#fff"
     ]
    },
    {
     "at": 0.35,
     "type": "particles",
     "count": 16,
     "speed": [
      40,
      120
     ],
     "life": [
      0.5,
      0.9
     ],
     "size": [
      2,
      2
     ],
     "gravity": 0,
     "drag": 1.5,
     "colors": [
      "#7FE0FF",
      "#B4F0FF",
      "#fff"
     ],
     "radius": 2
    },
    {
     "at": 0.35,
     "type": "wave",
     "radius": 40,
     "speed": 24,
     "dur": 0.5,
     "alpha": 0.45,
     "color": "#7FE0FF",
     "metric": "cheb",
     "mode": "frame",
     "radiusY": 30
    },
    {
     "at": 0.3,
     "type": "tint",
     "color": "#7FE0FF",
     "alpha": 0.07,
     "in": 0.3,
     "hold": 1,
     "out": 0.8
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 440,
     "f1": 880,
     "dur": 0.3,
     "wave": "square",
     "vol": 0.015
    },
    {
     "at": 0.35,
     "type": "tone",
     "f0": 880,
     "f1": 880,
     "dur": 0.05,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.42,
     "type": "tone",
     "f0": 1175,
     "f1": 1175,
     "dur": 0.05,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.49,
     "type": "tone",
     "f0": 1480,
     "f1": 1480,
     "dur": 0.05,
     "wave": "square",
     "vol": 0.025
    },
    {
     "at": 0.56,
     "type": "tone",
     "f0": 1760,
     "f1": 1760,
     "dur": 0.18,
     "wave": "square",
     "vol": 0.025
    }
   ]
  },
  "clearSoft": {
   "label": "クリア: やわらか",
   "event": "stage.clear",
   "style": "やわらか",
   "desc": "ゆっくり ひろがる ピンクの波と ふんわりした光。やさしい和音",
   "steps": [
    {
     "at": 0,
     "type": "wave",
     "radius": 40,
     "speed": 12,
     "dur": 0.9,
     "alpha": 0.4,
     "color": "#FFD6E4",
     "metric": "euclid",
     "mode": "fill",
     "radiusY": 30
    },
    {
     "at": 0,
     "type": "ripple",
     "radius": 70,
     "dur": 1.1,
     "color": "#FFF6C8",
     "ease": "outQuad"
    },
    {
     "at": 0,
     "type": "zoom",
     "amount": 0.03,
     "dur": 2,
     "ease": "inOutQuad"
    },
    {
     "at": 0,
     "type": "tint",
     "color": "#FFD6E4",
     "alpha": 0.1,
     "in": 0.8,
     "hold": 1.8,
     "out": 1
    },
    {
     "at": 0,
     "type": "particles",
     "count": 14,
     "speed": [
      6,
      24
     ],
     "angle": [
      -130,
      -50
     ],
     "life": [
      1.2,
      2
     ],
     "size": [
      2,
      2
     ],
     "gravity": -14,
     "colors": [
      "#FFD6E4",
      "#FFF6C8",
      "#fff"
     ],
     "radius": 40,
     "drag": 0.5
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 523,
     "f1": 523,
     "dur": 0.5,
     "wave": "sine",
     "vol": 0.02
    },
    {
     "at": 0.12,
     "type": "tone",
     "f0": 659,
     "f1": 659,
     "dur": 0.5,
     "wave": "sine",
     "vol": 0.02
    },
    {
     "at": 0.24,
     "type": "tone",
     "f0": 784,
     "f1": 784,
     "dur": 0.5,
     "wave": "sine",
     "vol": 0.02
    },
    {
     "at": 0.36,
     "type": "tone",
     "f0": 1047,
     "f1": 1047,
     "dur": 0.8,
     "wave": "sine",
     "vol": 0.02
    }
   ]
  },
  "blockDepart": {
   "label": "なおす: ブロックが 動きだす",
   "event": "block.depart",
   "style": "ふつう",
   "desc": "もとの いちで、ちいさな ほこりが ふわっと たつ",
   "steps": [
    {
     "at": 0,
     "type": "particles",
     "count": 3,
     "speed": [
      8,
      22
     ],
     "life": [
      0.2,
      0.35
     ],
     "size": [
      1,
      2
     ],
     "gravity": -6,
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 3
    }
   ]
  },
  "blockSettle": {
   "label": "なおす: ブロックが おさまる",
   "event": "block.settle",
   "style": "ふつう",
   "desc": "あたらしい いちに おさまる。小さな わと 四角い つぶ、やわらかい カチッ",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 13,
     "dur": 0.22,
     "color": "@"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      18,
      42
     ],
     "life": [
      0.25,
      0.45
     ],
     "size": [
      1,
      2
     ],
     "gravity": 30,
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 3
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 520,
     "f1": 340,
     "dur": 0.06,
     "wave": "triangle",
     "vol": 0.03
    }
   ]
  },
  "blockRecolor": {
   "label": "なおす: いろが かわる",
   "event": "block.recolor",
   "style": "表計算らしさ",
   "desc": "セルの 色が かわる しゅんかん、まわりの マスが 順に ひかる",
   "steps": [
    {
     "at": 0,
     "type": "wave",
     "radius": 2,
     "speed": 22,
     "dur": 0.25,
     "alpha": 0.45,
     "color": "@",
     "metric": "manh",
     "mode": "fill"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      15,
      40
     ],
     "life": [
      0.25,
      0.45
     ],
     "size": [
      2,
      2
     ],
     "gravity": 0,
     "drag": 2,
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 2
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 900,
     "f1": 1300,
     "dur": 0.05,
     "wave": "square",
     "vol": 0.022
    }
   ]
  },
  "blockVanish": {
   "label": "なおす: ブロックが きえる",
   "event": "block.vanish",
   "style": "ふつう",
   "desc": "ちいさく なって きえる。ぱらぱらと かけら",
   "steps": [
    {
     "at": 0,
     "type": "particles",
     "count": 7,
     "speed": [
      20,
      55
     ],
     "life": [
      0.25,
      0.45
     ],
     "size": [
      1,
      2
     ],
     "gravity": 60,
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 4
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 420,
     "f1": 220,
     "dur": 0.07,
     "wave": "triangle",
     "vol": 0.03
    }
   ]
  },
  "sheetFlip": {
   "label": "かたち: ひっくりかえす",
   "event": "sheet.flip",
   "style": "ふつう",
   "desc": "ブロックが カードのように ひっくりかえる。ぱたんと やわらかい音",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 18,
     "dur": 0.3,
     "color": "@"
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 500,
     "f1": 900,
     "dur": 0.18,
     "wave": "triangle",
     "vol": 0.05
    },
    {
     "at": 0.38,
     "type": "tone",
     "f0": 300,
     "f1": 220,
     "dur": 0.06,
     "wave": "triangle",
     "vol": 0.04
    }
   ]
  },
  "sheetSort": {
   "label": "ならべかえ: すべる",
   "event": "sheet.sort",
   "style": "ふつう",
   "desc": "ブロックが すっと すべって ならぶ。さっと はしる おびの 音",
   "steps": [
    {
     "at": 0,
     "type": "noise",
     "dur": 0.12,
     "vol": 0.03
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 300,
     "f1": 650,
     "dur": 0.2,
     "wave": "triangle",
     "vol": 0.05
    },
    {
     "at": 0.3,
     "type": "tone",
     "f0": 520,
     "f1": 420,
     "dur": 0.05,
     "wave": "triangle",
     "vol": 0.03
    }
   ]
  },
  "sheetPaint": {
   "label": "いろコピー: 絵の具",
   "event": "sheet.paint",
   "style": "ふつう",
   "desc": "もとの 色の しずくが とんでいく。ぽんと かるい音",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 10,
     "dur": 0.2,
     "color": "@"
    },
    {
     "at": 0,
     "type": "particles",
     "count": 6,
     "speed": [
      15,
      40
     ],
     "life": [
      0.25,
      0.45
     ],
     "size": [
      2,
      2
     ],
     "gravity": 20,
     "colors": [
      "@",
      "#fff"
     ],
     "radius": 2
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 700,
     "f1": 1000,
     "dur": 0.08,
     "wave": "sine",
     "vol": 0.05
    }
   ]
  },
  "sheetFilter": {
   "label": "フィルター: すっと",
   "event": "sheet.filter",
   "style": "表計算らしさ",
   "desc": "まわりの 色が すっと うすくなる。上がっていく 音",
   "steps": [
    {
     "at": 0,
     "type": "wave",
     "radius": 10,
     "speed": 30,
     "dur": 0.35,
     "alpha": 0.25,
     "color": "@",
     "metric": "euclid",
     "mode": "fill",
     "blocks": true
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 600,
     "f1": 1100,
     "dur": 0.2,
     "wave": "triangle",
     "vol": 0.05
    }
   ]
  },
  "sheetLock": {
   "label": "まもる: カチャッ",
   "event": "sheet.lock",
   "style": "ふつう",
   "desc": "かぎが かかる。かたい 「カチャ」",
   "steps": [
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      15,
      40
     ],
     "life": [
      0.2,
      0.35
     ],
     "size": [
      1,
      2
     ],
     "gravity": 0,
     "colors": [
      "#F5C842",
      "#fff"
     ],
     "radius": 3
    },
    {
     "at": 0,
     "type": "noise",
     "dur": 0.02,
     "vol": 0.03
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 900,
     "f1": 500,
     "dur": 0.07,
     "wave": "square",
     "vol": 0.03
    }
   ]
  },
  "sheetUnlock": {
   "label": "はずす: カチッ",
   "event": "sheet.unlock",
   "style": "ふつう",
   "desc": "かぎが はずれる。かるい 「カチッ」",
   "steps": [
    {
     "at": 0,
     "type": "particles",
     "count": 5,
     "speed": [
      15,
      45
     ],
     "life": [
      0.2,
      0.4
     ],
     "size": [
      1,
      2
     ],
     "gravity": -10,
     "colors": [
      "#C8D1E4",
      "#fff"
     ],
     "radius": 3
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 1300,
     "f1": 800,
     "dur": 0.07,
     "wave": "square",
     "vol": 0.03
    }
   ]
  },
  "sheetPrint": {
   "label": "印刷範囲: シャッター",
   "event": "sheet.print",
   "style": "表計算らしさ",
   "desc": "わくが ひろがる。シャッターの ような 音",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 22,
     "dur": 0.35,
     "color": "@"
    },
    {
     "at": 0,
     "type": "noise",
     "dur": 0.05,
     "vol": 0.03
    },
    {
     "at": 0.03,
     "type": "tone",
     "f0": 500,
     "f1": 1000,
     "dur": 0.15,
     "wave": "triangle",
     "vol": 0.05
    }
   ]
  },
  "sheetPeek": {
   "label": "小窓: ぽん",
   "event": "sheet.peek",
   "style": "ふつう",
   "desc": "小さな 窓が ぽんと ひらく",
   "steps": [
    {
     "at": 0,
     "type": "ripple",
     "radius": 12,
     "dur": 0.25,
     "color": "@"
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 500,
     "f1": 900,
     "dur": 0.12,
     "wave": "sine",
     "vol": 0.05
    }
   ]
  },
  "sheetSplit": {
   "label": "分割: ジャキン",
   "event": "sheet.split",
   "style": "表計算らしさ",
   "desc": "画面を 一本の せんが はしって わける",
   "steps": [
    {
     "at": 0,
     "type": "flash",
     "value": 0.12
    },
    {
     "at": 0,
     "type": "noise",
     "dur": 0.08,
     "vol": 0.03
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 1200,
     "f1": 300,
     "dur": 0.18,
     "wave": "square",
     "vol": 0.035
    }
   ]
  },
  "sheetZoom": {
   "label": "ズーム: ぐっと",
   "event": "sheet.zoom",
   "style": "ふつう",
   "desc": "ぐっと よる。上がっていく 音",
   "steps": [
    {
     "at": 0,
     "type": "zoom",
     "amount": 0.05,
     "dur": 0.45,
     "ease": "inOutQuad"
    },
    {
     "at": 0,
     "type": "tone",
     "f0": 300,
     "f1": 800,
     "dur": 0.25,
     "wave": "triangle",
     "vol": 0.05
    }
   ]
  }
 }
};
if (window.FX) window.FX.load(window.FX_DATA);
