import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  makeMove,
  getLegalMoves,
  toFEN,
  fromFEN,
  getMaterialBalance,
  suggestMove,
  getLegalMovesForPiece,
  makeMoveFromPositions,
} from '../chess-engine';

describe('createInitialState', () => {
  it('produces the standard starting FEN', () => {
    const state = createInitialState();
    expect(toFEN(state)).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    );
  });

  it('has 20 legal moves for white', () => {
    const state = createInitialState();
    const moves = getLegalMoves(state);
    expect(moves.length).toBe(20);
  });

  it('has active status', () => {
    const state = createInitialState();
    expect(state.status).toBe('active');
    expect(state.turn).toBe('w');
  });
});

describe('fromFEN / toFEN round-trip', () => {
  it('round-trips the initial position', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const state = fromFEN(fen);
    expect(toFEN(state)).toBe(fen);
  });

  it('round-trips a mid-game position', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2';
    const state = fromFEN(fen);
    expect(toFEN(state)).toBe(fen);
  });
});

describe('makeMove', () => {
  it('accepts e4 as an opening move', () => {
    const state = createInitialState();
    const result = makeMove(state, 'e4');
    expect(result.success).toBe(true);
    expect(result.state.turn).toBe('b');
    expect(result.state.moveHistory).toEqual(['e4']);
  });

  it('rejects invalid moves', () => {
    const state = createInitialState();
    const result = makeMove(state, 'e5'); // black pawn move on white's turn
    expect(result.success).toBe(false);
  });

  it('accepts coordinate notation e2e4', () => {
    const state = createInitialState();
    const result = makeMove(state, 'e2e4');
    expect(result.success).toBe(true);
  });

  it('detects check', () => {
    // Scholar's mate setup: 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6?? 4.Qxf7#
    let state = createInitialState();
    const moves = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7'];
    for (const m of moves) {
      const r = makeMove(state, m);
      expect(r.success).toBe(true);
      state = r.state;
    }
    expect(state.status).toBe('checkmate');
    expect(state.winner).toBe('w');
  });

  it('handles castling kingside', () => {
    // Set up a position where white can castle kingside
    const fen = 'rnbqkbnr/pppppppp/8/8/8/5NP1/PPPPPPBP/RNBQK2R w KQkq - 0 1';
    const state = fromFEN(fen);
    const result = makeMove(state, 'O-O');
    expect(result.success).toBe(true);
    // King should be on g1, rook on f1
    expect(result.state.board[7][6]?.type).toBe('k');
    expect(result.state.board[7][5]?.type).toBe('r');
  });

  it('handles en passant', () => {
    // After 1.e4 d5 2.e5 f5, white can play exf6 e.p.
    const fen = 'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3';
    const state = fromFEN(fen);
    const result = makeMove(state, 'exf6');
    expect(result.success).toBe(true);
    // The pawn on f5 should be captured
    expect(result.state.board[3][5]).toBeNull(); // f5 is row 3, col 5
  });

  it('handles pawn promotion (auto-queen)', () => {
    const fen = '8/P7/8/8/8/8/8/4K2k w - - 0 1';
    const state = fromFEN(fen);
    const result = makeMove(state, 'a8=Q');
    expect(result.success).toBe(true);
    expect(result.state.board[0][0]?.type).toBe('q');
    expect(result.state.board[0][0]?.color).toBe('w');
  });

  it('does not allow moving into check', () => {
    // King on e1, enemy rook on e8 — king cannot move to e2
    const fen = '4r3/8/8/8/8/8/8/4K3 w - - 0 1';
    const state = fromFEN(fen);
    const result = makeMove(state, 'Ke2');
    expect(result.success).toBe(false);
  });
});

describe('getMaterialBalance', () => {
  it('returns 0 for the starting position', () => {
    const state = createInitialState();
    expect(getMaterialBalance(state)).toBe(0);
  });
});

describe('suggestMove', () => {
  it('returns a legal move', () => {
    const state = createInitialState();
    const suggestion = suggestMove(state);
    expect(suggestion).toBeTruthy();
    const legal = getLegalMoves(state);
    expect(legal).toContain(suggestion);
  });
});

describe('getLegalMovesForPiece', () => {
  it('returns correct targets for e2 pawn', () => {
    const state = createInitialState();
    const targets = getLegalMovesForPiece(state, { row: 6, col: 4 }); // e2
    expect(targets.length).toBe(2); // e3 and e4
    expect(targets).toContainEqual({ row: 5, col: 4 }); // e3
    expect(targets).toContainEqual({ row: 4, col: 4 }); // e4
  });
});

describe('makeMoveFromPositions', () => {
  it('moves a pawn from e2 to e4', () => {
    const state = createInitialState();
    const result = makeMoveFromPositions(state, { row: 6, col: 4 }, { row: 4, col: 4 });
    expect(result.success).toBe(true);
    expect(result.state.board[4][4]?.type).toBe('p');
    expect(result.state.board[4][4]?.color).toBe('w');
  });
});

describe('stalemate detection', () => {
  it('detects stalemate', () => {
    // Classic stalemate: black king on a8, white queen on b6, white king on c1
    const fen = 'k7/8/1Q6/8/8/8/8/2K5 b - - 0 1';
    const state = fromFEN(fen);
    expect(state.status).toBe('stalemate');
  });
});
