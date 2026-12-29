// ゲームロジックの自動テスト。tests/manual.html（ブラウザ）と tests/run.js（Node）で共用する。

window.DenshaShogi = window.DenshaShogi || {};

((ns) => {
  'use strict';

  /**
   * @param {function(string, boolean): void} assert
   */
  ns.runLogicTests = (assert) => {
    const pieces = ns.createInitialPieces();
    assert('初期配置: 全10個の駒がある', pieces.length === 10);
    assert('初期配置: あか5個', pieces.filter((p) => p.side === 'red').length === 5);
    assert('初期配置: あお5個', pieces.filter((p) => p.side === 'blue').length === 5);
    assert('初期配置: しんかんせん各1個', pieces.filter((p) => p.type === 'shinkansen').length === 2);
    assert('初期配置: ふつう各2個', pieces.filter((p) => p.type === 'futsuu').length === 4);

    const redShinkansen = pieces.find((p) => p.side === 'red' && p.type === 'shinkansen');
    assert('あかのしんかんせんは row=1, col=4', redShinkansen.pos.row === 1 && redShinkansen.pos.col === 4);

    const blueShinkansen = pieces.find((p) => p.side === 'blue' && p.type === 'shinkansen');
    assert('あおのしんかんせんは row=6, col=4', blueShinkansen.pos.row === 6 && blueShinkansen.pos.col === 4);

    const redFutsuu = pieces.find((p) => p.side === 'red' && p.type === 'futsuu' && p.pos.col === 3);
    const futsuuMoves = ns.movablePositions(pieces, redFutsuu);
    assert('ふつうでんしゃは前に1マス動ける', futsuuMoves.length === 1);
    assert('ふつうでんしゃの移動先は row+1', futsuuMoves[0].row === redFutsuu.pos.row + 1);

    const redTokkyuu = pieces.find((p) => p.side === 'red' && p.type === 'tokkyuu');
    const tokkyuuMoves = ns.movablePositions(pieces, redTokkyuu);
    assert('とっきゅうは前後左右に動ける（初期位置(1,2)では3方向）', tokkyuuMoves.length === 3);

    const redKamotsu = pieces.find((p) => p.side === 'red' && p.type === 'kamotsu');
    const kamotsuMoves = ns.movablePositions(pieces, redKamotsu);
    assert('かもつは初期位置(1,6)では1方向（斜め(2,7)のみ）', kamotsuMoves.length === 1);

    const testKamotsu = { id: 'test-kamotsu', side: 'red', type: 'kamotsu', pos: { row: 3, col: 3 }, captured: false };
    const kamotsuCenterMoves = ns.movablePositions([testKamotsu], testKamotsu);
    assert('かもつが中央なら斜め4方向に動ける', kamotsuCenterMoves.length === 4);

    const shinkansenMoves = ns.movablePositions(pieces, redShinkansen);
    assert('しんかんせんは全方向に動ける（初期位置では3方向）', shinkansenMoves.length === 3);

    let state = ns.createGameState();
    assert('初期状態は title', state.phase === 'title');

    state = ns.startGame();
    assert('ゲーム開始後は red_turn', state.phase === 'red_turn');
    assert('先手はあか', ns.currentSide(state) === 'red');

    const redPiece = state.pieces.find((p) => p.side === 'red' && p.type === 'futsuu' && p.pos.col === 3);
    state = ns.selectPiece(state, redPiece.id);
    assert('駒を選択できる', state.selectedPieceId === redPiece.id);

    const moveResult = ns.movePiece(state, 3, 3);
    assert('ふつうが前に移動できる', moveResult.moved === true);
    assert('移動後は blue_turn', moveResult.state.phase === 'blue_turn');

    const redPiece2 = moveResult.state.pieces.find((p) => p.side === 'red' && p.type === 'tokkyuu');
    const badSelect = ns.selectPiece(moveResult.state, redPiece2.id);
    assert('相手の手番では選択できない', badSelect.selectedPieceId === null);

    const undoState = ns.undoMove(moveResult.state);
    assert('もどすで red_turn に戻る', undoState.phase === 'red_turn');
    assert('もどす回数が1増える', undoState.undoCount.blue === 1);

    const cornerPiece = pieces.find((p) => p.side === 'red' && p.type === 'tokkyuu');
    const cornerMoves = ns.movablePositions(pieces, cornerPiece);
    assert('隅の駒は盤外に動けない', cornerMoves.every((m) => m.row >= 1 && m.row <= ns.ROWS && m.col >= 1 && m.col <= ns.COLS));

    const blocked = cornerMoves.every((m) => {
      const occ = ns.pieceAt(pieces, m.row, m.col);
      return !occ || occ.side !== cornerPiece.side;
    });
    assert('自分の駒がいるマスには動けない', blocked);

    // --- 成りテスト ---

    // ふつうが成ったら前後左右に動ける
    const promotedFutsuu = { id: 'test-pf', side: 'red', type: 'futsuu', pos: { row: 4, col: 4 }, captured: false, promoted: true };
    const pfMoves = ns.movablePositions([promotedFutsuu], promotedFutsuu);
    assert('成りふつう（かいそく）は前後左右4方向に動ける', pfMoves.length === 4);

    // とっきゅうが成ったら銀将の動き（前1＋斜め4）
    const promotedTokkyuu = { id: 'test-pt', side: 'red', type: 'tokkyuu', pos: { row: 3, col: 4 }, captured: false, promoted: true };
    const ptMoves = ns.movablePositions([promotedTokkyuu], promotedTokkyuu);
    assert('成りとっきゅうは5方向に動ける（銀将）', ptMoves.length === 5);

    // かもつが成ったら金将の動き（前後左右＋前斜め）
    const promotedKamotsu = { id: 'test-pk', side: 'red', type: 'kamotsu', pos: { row: 3, col: 4 }, captured: false, promoted: true };
    const pkMoves = ns.movablePositions([promotedKamotsu], promotedKamotsu);
    assert('成りかもつは6方向に動ける（金将）', pkMoves.length === 6);

    // しんかんせんが成ったら全方位2マス
    const promotedShinkansen = { id: 'test-ps', side: 'red', type: 'shinkansen', pos: { row: 3, col: 4 }, captured: false, promoted: true };
    const psMoves = ns.movablePositions([promotedShinkansen], promotedShinkansen);
    assert('成りしんかんせんは全方位2マス（最大16マス、盤内に収まる分）', psMoves.length === 16);

    // しんかんせんが成った時、途中に駒がいたら飛び越えられない
    const blocker = { id: 'test-blocker', side: 'red', type: 'futsuu', pos: { row: 4, col: 4 }, captured: false, promoted: false };
    const psBlockedMoves = ns.movablePositions([promotedShinkansen, blocker], promotedShinkansen);
    assert('成りしんかんせんは味方駒を飛び越えられない', psBlockedMoves.length === 14);

    // 成り判定テスト: あかがrow5に移動したら成る
    let promState = ns.startGame();
    const testPiece = { id: 'test-nari', side: 'red', type: 'futsuu', pos: { row: 4, col: 4 }, captured: false, promoted: false };
    promState = Object.assign({}, promState, {
      pieces: [testPiece, { id: 'bs', side: 'blue', type: 'shinkansen', pos: { row: 6, col: 4 }, captured: false, promoted: false }],
      selectedPieceId: 'test-nari',
    });
    const promResult = ns.movePiece(promState, 5, 4);
    assert('あかの駒がrow5に入ると成る', promResult.promoted === true);
    const movedPiece = promResult.state.pieces.find((p) => p.id === 'test-nari');
    assert('成った駒のpromotedフラグがtrue', movedPiece.promoted === true);

    // 成り駒は成り後の画像パスを返す（かもつは専用画像なし＝通常画像）
    assert('成りふつうは成り画像を返す', ns.pieceImage(promotedFutsuu).indexOf('futsuu-promoted') !== -1);
    assert('成りかもつは通常画像を返す', ns.pieceImage(promotedKamotsu).indexOf('promoted') === -1);

    // --- §5.8 きけんマーク計算テスト ---
    const threatPieces = [
      { id: 'r-f', side: 'red', type: 'futsuu', pos: { row: 3, col: 4 }, captured: false, promoted: false },
      { id: 'b-s', side: 'blue', type: 'shinkansen', pos: { row: 4, col: 4 }, captured: false, promoted: false },
    ];
    const threatened = ns.threatenedPieceIds(threatPieces, 'blue');
    assert('あおのしんかんせんがあかのふつうに狙われている', threatened.indexOf('b-s') !== -1);

    const threatened2 = ns.threatenedPieceIds(threatPieces, 'red');
    assert('あかのふつうがあおのしんかんせんに狙われている', threatened2.indexOf('r-f') !== -1);

    const safePieces = [
      { id: 'r-f', side: 'red', type: 'futsuu', pos: { row: 1, col: 4 }, captured: false, promoted: false },
      { id: 'b-s', side: 'blue', type: 'shinkansen', pos: { row: 6, col: 4 }, captured: false, promoted: false },
    ];
    const safeThreat = ns.threatenedPieceIds(safePieces, 'red');
    assert('離れた駒はきけん判定されない', safeThreat.length === 0);

    // --- §5.8.4 うごける ばしょ ---
    const keysOf = (positions) => positions.map((p) => `${p.row},${p.col}`).sort().join(' ');

    assert('うごける ばしょ: 初期配置のあか', keysOf(ns.reachablePositions(pieces, 'red')) === '1,1 1,3 1,5 2,2 2,4 2,7 3,3 3,5');
    assert('うごける ばしょ: 初期配置のあお', keysOf(ns.reachablePositions(pieces, 'blue')) === '4,3 4,5 5,1 5,4 5,6 6,3 6,5 6,7');

    const overlapPieces = [
      { id: 'r-1', side: 'red', type: 'tokkyuu', pos: { row: 3, col: 3 }, captured: false, promoted: false },
      { id: 'r-2', side: 'red', type: 'tokkyuu', pos: { row: 3, col: 5 }, captured: false, promoted: false },
    ];
    assert('うごける ばしょ: 2つの駒が動けるマスは1回だけ数える', ns.reachablePositions(overlapPieces, 'red').length === 7);

    const capturedPieces = [Object.assign({}, overlapPieces[0], { captured: true })];
    assert('うごける ばしょ: 取られた駒は含まない', ns.reachablePositions(capturedPieces, 'red').length === 0);

    assert('うごける ばしょ: 取れる相手の駒のマスを含む', keysOf(ns.reachablePositions(threatPieces, 'red')) === '4,4');

    // --- 駒を取る・勝敗判定・あおの成り ---
    const makePiece = (id, side, type, row, col) => ({ id, side, type, pos: { row, col }, captured: false, promoted: false });
    // 指定の局面から id の駒を選んで動かす
    const playMove = (phase, testPieces, id, row, col) => {
      const start = Object.assign({}, ns.createGameState(phase), { pieces: testPieces });
      return ns.movePiece(ns.selectPiece(start, id), row, col);
    };
    const findIn = (result, id) => result.state.pieces.find((p) => p.id === id);

    const capturePieces = [
      makePiece('r-t', 'red', 'tokkyuu', 3, 3),
      makePiece('b-f', 'blue', 'futsuu', 4, 3),
      makePiece('b-s', 'blue', 'shinkansen', 6, 4),
    ];
    const captureResult = playMove('red_turn', capturePieces, 'r-t', 4, 3);
    assert('駒を取る: 取った駒を captured で返す', captureResult.moved && captureResult.captured !== null && captureResult.captured.id === 'b-f');
    assert('駒を取る: 取られた駒は captured になる', findIn(captureResult, 'b-f').captured === true);
    assert('駒を取る: そのマスには取った側の駒がいる', ns.pieceAt(captureResult.state.pieces, 4, 3).id === 'r-t');
    assert('駒を取る: しんかんせん以外なら対局が続く', captureResult.state.phase === 'blue_turn' && captureResult.state.winner === null);
    assert('駒を取る: 元の局面を書き換えない', capturePieces[1].captured === false && capturePieces[0].pos.row === 3);

    const captureUndo = ns.undoMove(captureResult.state);
    assert('駒を取る: もどすで取られた駒が戻る', ns.pieceAt(captureUndo.pieces, 4, 3).id === 'b-f' && ns.pieceAt(captureUndo.pieces, 3, 3).id === 'r-t');

    const invalidResult = playMove('red_turn', capturePieces, 'r-t', 6, 4);
    assert('動けないマスの駒は取れず、手番も変わらない', invalidResult.moved === false && invalidResult.captured === null && invalidResult.state.phase === 'red_turn');

    const redWin = playMove('red_turn', [
      makePiece('r-t', 'red', 'tokkyuu', 3, 3),
      makePiece('b-s', 'blue', 'shinkansen', 4, 3),
    ], 'r-t', 4, 3);
    assert('あかがしんかんせんを取ると、あかの勝ち', redWin.state.phase === 'win' && redWin.state.winner === 'red');
    assert('勝負がついたら手番はない', ns.currentSide(redWin.state) === null);
    assert('勝負がついたら駒を選択できない', ns.selectPiece(redWin.state, 'r-t').selectedPieceId === null);
    assert('勝負がついたらもどせない', ns.undoMove(redWin.state).phase === 'win');

    const blueWin = playMove('blue_turn', [
      makePiece('b-t', 'blue', 'tokkyuu', 4, 3),
      makePiece('r-s', 'red', 'shinkansen', 3, 3),
    ], 'b-t', 3, 3);
    assert('あおがしんかんせんを取ると、あおの勝ち', blueWin.state.phase === 'win' && blueWin.state.winner === 'blue');

    const bluePromotion = playMove('blue_turn', [makePiece('b-f', 'blue', 'futsuu', 3, 4)], 'b-f', 2, 4);
    assert('あおの駒がrow2に入ると成る', bluePromotion.promoted === true && findIn(bluePromotion, 'b-f').promoted === true);

    const blueNoPromotion = playMove('blue_turn', [makePiece('b-f', 'blue', 'futsuu', 4, 4)], 'b-f', 3, 4);
    assert('あおの駒はrow3ではまだ成らない', blueNoPromotion.moved === true && findIn(blueNoPromotion, 'b-f').promoted === false);
  };

})(window.DenshaShogi);
