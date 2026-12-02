/* 演出プリセット(JSON互換)。Effect Studio で つくって、エクスポートした JSON を ここに はりつける。
   events: ゲームイベント名 → プリセット名(配列なら ぜんぶ 同時に 発火)
   '@' = ゲームから 渡された いろ。角度: 0=右 90=下 -90=上(度)。座標・速度は ゲームの 論理px(1マス=16px) */
window.FX_DATA = {
  "events": {
    "block.break": "blockBreak",
    "block.merge": "blockMerge"
  },
  "presets": {
    "blockBreak": {
      "label": "ブロック破壊",
      "steps": [
        { "at": 0,    "type": "hitstop", "sec": 0.04 },
        { "at": 0,    "type": "shake", "amp": 3 },
        { "at": 0,    "type": "particles", "count": 12, "speed": [40, 120], "angle": [-160, -20], "gravity": 260, "life": [0.35, 0.7], "size": [1, 3], "colors": ["@", "#6B4A2C", "#E0C9A6"], "radius": 5 },
        { "at": 0,    "type": "particles", "count": 5, "speed": [10, 40], "life": [0.25, 0.45], "size": [2, 3], "gravity": -10, "colors": ["#fff", "#E4ECF8"], "radius": 6, "drag": 2 },
        { "at": 0,    "type": "ripple", "radius": 14, "dur": 0.28, "color": "#fff" },
        { "at": 0,    "type": "noise", "dur": 0.07, "vol": 0.05 },
        { "at": 0,    "type": "tone", "f0": 200, "f1": 60, "dur": 0.12, "wave": "sawtooth", "vol": 0.05 },
        { "at": 0.06, "type": "particles", "count": 6, "speed": [20, 70], "angle": [-180, 0], "gravity": 120, "life": [0.3, 0.6], "size": [1, 1], "colors": ["#FFF6C8", "#fff"], "radius": 8 }
      ]
    },
    "blockMerge": {
      "label": "ブロック結合",
      "steps": [
        { "at": 0,    "type": "flash", "value": 0.08 },
        { "at": 0,    "type": "ripple", "radius": 18, "dur": 0.3, "color": "@", "width": 1 },
        { "at": 0.08, "type": "ripple", "radius": 26, "dur": 0.36, "color": "#fff" },
        { "at": 0,    "type": "particles", "count": 10, "speed": [20, 60], "life": [0.4, 0.7], "size": [1, 2], "gravity": -20, "colors": ["@", "#fff", "#FFF6C8"], "radius": 4, "drag": 1.5 },
        { "at": 0,    "type": "tone", "f0": 520, "f1": 880, "dur": 0.09, "wave": "square", "vol": 0.04 },
        { "at": 0.08, "type": "tone", "f0": 880, "f1": 1320, "dur": 0.12, "wave": "triangle", "vol": 0.04 },
        { "at": 0.08, "type": "zoom", "amount": 0.02, "dur": 0.18 }
      ]
    }
  }
};
if (window.FX) window.FX.load(window.FX_DATA);
