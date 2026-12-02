/* GameInput: 入力の受け口(キーボード・タッチ共通)と、ゲーム内時間への「ならべなおし」。
   ねらい: ヒットストップ(ゲーム時間だけが止まる)があっても、入力の「押す・離す・長さ・順序」が、
           ヒットストップが なかったときと おなじに ゲームへ とどくこと。

   ・デバイス側(キー/ボタン)は push(name, down) だけを呼ぶ。ゲームの input 状態(left/right/jumpHeld/jumpP …)は
     begin() で、ゲーム内フレームの はじめに まとめて 反映される。
   ・考えかた: 入力の時刻は「実時間」。ゲーム内フレームは、ヒットストップの ぶんだけ 実時間より 遅れる(lag)。
     入力は「実時間の 押した瞬間 + lag」の ゲーム内フレームに 予約して 再生する。
       → 短押しは 短押しのまま(押した長さが ゲーム内フレームで かわらない)。ヒットストップに またがっても おなじ。
   ・遅れ(lag)は、予約が すべて 消化され、ジャンプを 押している途中でもない とき(=入力が とぎれた とき)に 0 に戻る。
     そのあとの入力は、いつもどおり 次のフレームに すぐ 反映される(操作の きびきびさは 変わらない)。
   ・長い停止(REPLAY_MAX ステップ超。ステージ紹介など)は、押した「きっかけ」(ジャンプ/こうげき/ダッシュの 新規入力)は 捨てて、
     押している/離した という「状態」だけを 再開の最初のフレームに 反映する(再開直後に 勝手に ジャンプしない)。
   ・予約は 期限つき(EXPIRE ステップ)。期限切れの「きっかけ」は 捨てる。
   ・操作できない状態(編集・説明モード・メニュー)では 予約せず、状態だけ すぐ反映し、「きっかけ」は 捨てる。
   ・reset()/blur(): ステージ開始・リスタート・フォーカス喪失で、予約を 状態だけ反映して空にする。 */
(function () {
  'use strict';
  const REPLAY_MAX = 30;   // この ステップ数(0.5秒)までの停止なら、入力を ゲーム時間に ならべなおして 再生する
  const EXPIRE = 60;       // 予約された「きっかけ」の 有効期限(ステップ。1秒)
  let tgt = null, isLive = () => true;
  const TAP_MAX = 30;      // ジャンプを 押してから この ステップ数(0.5秒)を こえたら 「長押し」(高さは 頭打ち)。以後の入力に 遅れは かけない
  let q = [], step = 0, lt = 0, lag = 0, dropped = 0, pressC = -999;  // q=予約 / step=実時間の ステップ数 / lt=すすんだ ゲーム内フレーム数 / lag=ゲーム内フレームの 遅れ(ステップ)

  function apply(e, edge) {
    const k = e.name, d = e.down;
    if (k === 'left' || k === 'right' || k === 'down' || k === 'up') tgt[k] = d;
    else if (k === 'jump') { if (d && !tgt.jumpHeld && edge) tgt.jumpP = true; tgt.jumpHeld = d; }
    else if (k === 'attack') { if (d && edge) tgt.atkP = true; }
    else if (k === 'dash') { if (d && edge) tgt.dashP = true; }
  }
  function flush() { // 予約を 順に 状態だけ 反映して 空にする
    for (const e of q) apply(e, false);
    if (q.length) dropped += q.length; q = [];
  }
  function clearEdges() { tgt.jumpP = tgt.atkP = tgt.dashP = tgt.editP = false; }

  const GI = {
    mode: 'queue',   // 'queue'(通常) / 'direct'(Phase 0 より まえの、押した瞬間に そのまま 反映する 動き。回帰テストの比較用)
    attach(input, liveFn) { tgt = input; if (liveFn) isLive = liveFn; },
    // デバイス → ゲーム
    push(name, down) {
      if (!tgt) return;
      if (GI.mode === 'direct') { apply({ name, down }, true); return; }
      if (!isLive()) { flush(); lag = 0; apply({ name, down }, false); return; } // 操作できない間: 状態だけ
      if (lag > REPLAY_MAX) { for (const e of q) { e.t = lt; e.edge = false; } lag = 0; q.push({ name, down, t: lt, edge: false, c: step }); return; } // 長い停止: まとめて「状態だけ」
      if (name === 'jump' && down) pressC = step;
      if (!q.length && (!tgt.jumpHeld || step - pressC > TAP_MAX)) lag = 0; // 入力が とぎれていた(または 長押し中)なら、遅れは なし
      let t = lt + lag;
      if (q.length && q[q.length - 1].t > t) t = q[q.length - 1].t; // 実際の 順序を ぎゃくに しない
      q.push({ name, down, t, edge: true, c: step });
    },
    // ゲームの ステップごと(update の まえ)。frozen = このステップで ゲーム時間が止まるか(ヒットストップ)
    tick(frozen) {
      step++;
      if (!isLive()) { if (q.length) flush(); lag = 0; return; }
      if (frozen) lag++;
    },
    // ゲーム内フレームの はじめ(update の中、停止判定の あと)
    begin() {
      if (lag > REPLAY_MAX) { for (const e of q) { e.t = lt; e.edge = false; } lag = 0; }
      while (q.length && q[0].t <= lt) { const e = q.shift(); apply(e, e.edge && (step - e.c) <= EXPIRE); }
      if (!q.length && (!tgt.jumpHeld || step - pressC > TAP_MAX)) lag = 0; // 入力が とぎれた: 遅れを 0 に もどす
    },
    // ゲーム内フレームの おわり: 「きっかけ」は 1フレームで おわり
    end() { clearEdges(); lt++; },
    reset() { if (!tgt) return; flush(); clearEdges(); lag = 0; },                    // ステージ開始・リスタート
    blur() { if (!tgt) return; q = []; tgt.left = tgt.right = tgt.down = tgt.up = tgt.jumpHeld = false; clearEdges(); lag = 0; }, // フォーカス喪失・モード切替
    stats() { return { pending: q.length, lt, lag, step, dropped }; },
  };
  window.GameInput = GI;
})();
