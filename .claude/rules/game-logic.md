---
paths:
  - "js/game.js"
  - "js/pieces.js"
  - "tests/**"
---

# ゲームロジックの規約

- `game.js` と `pieces.js` は DOM・`localStorage`・音声に触らない。純粋関数とイミュータブルな状態に保つ（Node 上でそのままテストするため）。
- 駒の動ける範囲は `ns.movablePositions(pieces, piece)` が唯一の実装。自分・相手のどちらにも使える形を保ち、別の場所で動きを再計算しない。
- 盤サイズや成りゾーンは `pieces.js` 冒頭の `ns.ROWS` / `ns.COLS` / `ns.PROMOTION_ZONE` を使う。数値を直書きしない。
- 公開関数には JSDoc で型を書く。

## テスト

- テストは `tests/logic-tests.js` の `ns.runLogicTests(assert)` に足す。ブラウザと Node の両方で動くよう、`require` や DOM を使わない。
- テスト用フレームワークは入れない。
