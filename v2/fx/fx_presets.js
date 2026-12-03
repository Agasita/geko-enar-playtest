/* 演出プリセット(JSON互換)。Effect Studio で つくって、エクスポートした JSON を ここに はりつける。
   events: ゲームイベント名 → プリセット名(配列なら ぜんぶ 同時に 発火)
   '@' = ゲームから 渡された いろ。角度: 0=右 90=下 -90=上(度)。座標・速度は ゲームの 論理px(1マス=16px) */
window.FX_DATA = {
  "events": {
    "block.break": "blockBreak",
    "block.merge": "blockMerge",
    "stage.clear": "stageClear",
    "ener.landSoft": "enerLandSoft",
    "ener.land": "enerLand",
    "ener.landHard": "enerLandHard"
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
    "enerLandSoft": {
      "label": "エナー着地(ふわっ)",
      "steps": [
        { "at": 0, "type": "particles", "count": 3, "speed": [10, 30], "angle": [-170, -10], "gravity": 40, "life": [0.2, 0.35], "size": [1, 2], "colors": ["@", "#fff"], "radius": 3, "drag": 2 },
        { "at": 0, "type": "tone", "f0": 150, "f1": 90, "dur": 0.05, "wave": "triangle", "vol": 0.03 }
      ]
    },
    "enerLand": {
      "label": "エナー着地",
      "steps": [
        { "at": 0, "type": "particles", "count": 6, "speed": [20, 55], "angle": [-175, -5], "gravity": 60, "life": [0.25, 0.45], "size": [1, 2], "colors": ["@", "#fff", "#C9D3E6"], "radius": 4, "drag": 2 },
        { "at": 0, "type": "ripple", "radius": 9, "dur": 0.16, "color": "#fff", "width": 1 },
        { "at": 0, "type": "tone", "f0": 130, "f1": 70, "dur": 0.07, "wave": "triangle", "vol": 0.05 },
        { "at": 0, "type": "noise", "dur": 0.03, "vol": 0.02 }
      ]
    },
    "enerLandHard": {
      "label": "エナー着地(どすん)",
      "steps": [
        { "at": 0, "type": "shake", "amp": 1.5 },
        { "at": 0, "type": "particles", "count": 10, "speed": [30, 80], "angle": [-175, -5], "gravity": 80, "life": [0.3, 0.55], "size": [1, 3], "colors": ["@", "#fff", "#C9D3E6"], "radius": 5, "drag": 2 },
        { "at": 0, "type": "ripple", "radius": 14, "dur": 0.22, "color": "#fff", "width": 1 },
        { "at": 0.03, "type": "ripple", "radius": 20, "dur": 0.26, "color": "@" },
        { "at": 0, "type": "tone", "f0": 110, "f1": 50, "dur": 0.1, "wave": "triangle", "vol": 0.07 },
        { "at": 0, "type": "noise", "dur": 0.05, "vol": 0.04 }
      ]
    },
    "stageClear": {
      "label": "ステージクリア",
      "steps": [
        { "at": 0,    "type": "zoom", "amount": 0.035, "dur": 1.6, "ease": "inOutQuad" },
        { "at": 0,    "type": "ripple", "radius": 22, "dur": 0.4, "color": "#fff", "width": 1 },
        { "at": 0.1,  "type": "ripple", "radius": 40, "dur": 0.55, "color": "@" },
        { "at": 0.25, "type": "ripple", "radius": 60, "dur": 0.7, "color": "#FFF6C8" },
        { "at": 0,    "type": "particles", "count": 24, "speed": [30, 110], "life": [0.7, 1.3], "size": [1, 2], "gravity": -30, "colors": ["@", "#fff", "#FFF6C8"], "radius": 6, "drag": 1.2 },
        { "at": 0.2,  "type": "particles", "count": 14, "speed": [20, 70], "angle": [-170, -10], "life": [0.8, 1.4], "size": [1, 1], "gravity": -20, "colors": ["#FFF6C8", "#fff"], "radius": 30, "drag": 0.8 },
        { "at": 0,    "type": "tone", "f0": 1046, "f1": 1046, "dur": 0.1, "wave": "triangle", "vol": 0.025 },
        { "at": 0.1,  "type": "tone", "f0": 1318, "f1": 1318, "dur": 0.1, "wave": "triangle", "vol": 0.025 },
        { "at": 0.2,  "type": "tone", "f0": 1568, "f1": 1568, "dur": 0.14, "wave": "triangle", "vol": 0.025 },
        { "at": 0.32, "type": "tone", "f0": 2093, "f1": 2093, "dur": 0.3, "wave": "sine", "vol": 0.02 }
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
