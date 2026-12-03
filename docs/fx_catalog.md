# 演出カタログ(Phase 3 前半: 結合・着地・クリア)

Effect Studio の「演出カタログ」で、イベントごとの演出を比べて、好みのものを選ぶ。`✔使う` で、そのイベントの演出が決まり、「💾 この選びかたを ゲームで使う」で保存。ゲームでは、せっていの「演出」を「新しい演出（試作）」にして遊ぶ。

| イベント | プリセット | 個性 |
|---|---|---|
| ブロック結合 (`block.merge`) | mergeSimple / mergeSpring / mergeDigital / mergeSoft / **mergeSheet(既定)** | シンプル / 弾力 / デジタル / やわらか / 表計算らしさ |
| エナーの着地 (`ener.land`、`power` 0〜1) | landSimple / **landSpring(既定)** / landDigital / landSoft / landSheet | 同上 |
| ステージクリア (`stage.clear`) | **clearGold(既定)** / clearSimple / clearSheet / clearDigital / clearSoft | はなやか / シンプル / 表計算 / デジタル / やわらか |

## 追加した FX の部品(不足していた共通機能)
- `wave` セルの波: 起点から近い順に、ブロックのマスがひとつずつ光る(円・四角・ひし形・左右・上下、塗り/ふち/点)。
- `frame` セル選択枠: Excel の「ありの行進」。はじまりのずれ+動きで、コピー&ペーストのように ぶつかる/動く。
- `tint` 画面の色あい、`squash` エナーのつぶれ(ぷるぷる)。
- 粒の `inward`(まわりから中心へあつまる=データの再構成)。
- `power`(着地の強さ)による `minPower` / `maxPower` / `byPower`。
- イベント発火の第3引数 `opt`(`power`)。ゲームは着地のたびに `power` を渡す。

## 品質の守り
- 演出はすべて「読むだけ」(ゲームのロジックに書き込まない)。回帰テスト V が、結合・着地・クリアの全プリセットで、ONとOFFのロジック一致を確認する。
- 色あい最大 0.13、ゆれ最大 約1px、粒は 100 個前後。
