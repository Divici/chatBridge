// Chess engine built from scratch — no external chess libraries

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Color = 'w' | 'b';
export type Piece = { type: PieceType; color: Color };
export type Square = Piece | null;
export type Board = Square[][];
export type Position = { row: number; col: number };

export interface CastlingRights {
  whiteKingside: boolean;
  whiteQueenside: boolean;
  blackKingside: boolean;
  blackQueenside: boolean;
}

export interface GameState {
  board: Board;
  turn: Color;
  castlingRights: CastlingRights;
  enPassantTarget: Position | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  moveHistory: string[];
  status: 'active' | 'check' | 'checkmate' | 'stalemate' | 'draw';
  winner: Color | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const FILES = 'abcdefgh';
const PIECE_VALUES: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function oppositeColor(c: Color): Color {
  return c === 'w' ? 'b' : 'w';
}

function posToAlgebraic(pos: Position): string {
  return FILES[pos.col] + String(8 - pos.row);
}

function algebraicToPos(sq: string): Position | null {
  if (sq.length !== 2) return null;
  const col = FILES.indexOf(sq[0]);
  const row = 8 - Number(sq[1]);
  if (col < 0 || row < 0 || row > 7 || isNaN(row)) return null;
  return { row, col };
}

function cloneBoard(board: Board): Board {
  return board.map(row => row.map(sq => (sq ? { ...sq } : null)));
}

function cloneState(state: GameState): GameState {
  return {
    board: cloneBoard(state.board),
    turn: state.turn,
    castlingRights: { ...state.castlingRights },
    enPassantTarget: state.enPassantTarget ? { ...state.enPassantTarget } : null,
    halfMoveClock: state.halfMoveClock,
    fullMoveNumber: state.fullMoveNumber,
    moveHistory: [...state.moveHistory],
    status: state.status,
    winner: state.winner,
  };
}

// ---------------------------------------------------------------------------
// Board setup
// ---------------------------------------------------------------------------

export function createInitialState(): GameState {
  return fromFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
}

// ---------------------------------------------------------------------------
// FEN
// ---------------------------------------------------------------------------

export function fromFEN(fen: string): GameState {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 4) throw new Error('Invalid FEN: not enough fields');

  const rows = parts[0].split('/');
  if (rows.length !== 8) throw new Error('Invalid FEN: need 8 ranks');

  const board: Board = [];
  for (let r = 0; r < 8; r++) {
    const rank: Square[] = [];
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) {
        const empty = Number(ch);
        for (let i = 0; i < empty; i++) rank.push(null);
      } else {
        const color: Color = ch === ch.toUpperCase() ? 'w' : 'b';
        const type = ch.toLowerCase() as PieceType;
        rank.push({ type, color });
      }
    }
    if (rank.length !== 8) throw new Error(`Invalid FEN: rank ${r + 1} has ${rank.length} squares`);
    board.push(rank);
  }

  const turn: Color = parts[1] === 'b' ? 'b' : 'w';

  const castling = parts[2] || '-';
  const castlingRights: CastlingRights = {
    whiteKingside: castling.includes('K'),
    whiteQueenside: castling.includes('Q'),
    blackKingside: castling.includes('k'),
    blackQueenside: castling.includes('q'),
  };

  let enPassantTarget: Position | null = null;
  if (parts[3] && parts[3] !== '-') {
    enPassantTarget = algebraicToPos(parts[3]);
  }

  const halfMoveClock = parts[4] ? Number(parts[4]) : 0;
  const fullMoveNumber = parts[5] ? Number(parts[5]) : 1;

  const state: GameState = {
    board,
    turn,
    castlingRights,
    enPassantTarget,
    halfMoveClock,
    fullMoveNumber,
    moveHistory: [],
    status: 'active',
    winner: null,
  };

  // Compute status
  updateStatus(state);
  return state;
}

export function toFEN(state: GameState): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let row = '';
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const sq = state.board[r][c];
      if (!sq) {
        empty++;
      } else {
        if (empty > 0) { row += String(empty); empty = 0; }
        const ch = sq.color === 'w' ? sq.type.toUpperCase() : sq.type;
        row += ch;
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }

  const castling =
    (state.castlingRights.whiteKingside ? 'K' : '') +
    (state.castlingRights.whiteQueenside ? 'Q' : '') +
    (state.castlingRights.blackKingside ? 'k' : '') +
    (state.castlingRights.blackQueenside ? 'q' : '') || '-';

  const ep = state.enPassantTarget ? posToAlgebraic(state.enPassantTarget) : '-';

  return `${rows.join('/')} ${state.turn} ${castling} ${ep} ${state.halfMoveClock} ${state.fullMoveNumber}`;
}

// ---------------------------------------------------------------------------
// Attack / check detection
// ---------------------------------------------------------------------------

function findKing(board: Board, color: Color): Position | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (sq && sq.type === 'k' && sq.color === color) return { row: r, col: c };
    }
  }
  return null;
}

/** Is the given square attacked by `attackerColor`? */
function isSquareAttacked(board: Board, pos: Position, attackerColor: Color): boolean {
  const { row, col } = pos;

  // Pawn attacks
  const pawnDir = attackerColor === 'w' ? 1 : -1; // white pawns go up (row-1), attack from below
  for (const dc of [-1, 1]) {
    const pr = row + pawnDir;
    const pc = col + dc;
    if (inBounds(pr, pc)) {
      const sq = board[pr][pc];
      if (sq && sq.type === 'p' && sq.color === attackerColor) return true;
    }
  }

  // Knight attacks
  const knightMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of knightMoves) {
    const nr = row + dr;
    const nc = col + dc;
    if (inBounds(nr, nc)) {
      const sq = board[nr][nc];
      if (sq && sq.type === 'n' && sq.color === attackerColor) return true;
    }
  }

  // King attacks (adjacent)
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (inBounds(nr, nc)) {
        const sq = board[nr][nc];
        if (sq && sq.type === 'k' && sq.color === attackerColor) return true;
      }
    }
  }

  // Sliding pieces: bishop/queen diagonals
  const diagonals: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagonals) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const sq = board[r][c];
      if (sq) {
        if (sq.color === attackerColor && (sq.type === 'b' || sq.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Sliding pieces: rook/queen straights
  const straights: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of straights) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const sq = board[r][c];
      if (sq) {
        if (sq.color === attackerColor && (sq.type === 'r' || sq.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

function isInCheck(board: Board, color: Color): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king, oppositeColor(color));
}

// ---------------------------------------------------------------------------
// Pseudo-legal move generation (before filtering for check)
// ---------------------------------------------------------------------------

interface RawMove {
  from: Position;
  to: Position;
  promotion?: PieceType;
  isCastling?: 'K' | 'Q';
  isEnPassant?: boolean;
}

function generatePseudoLegalMoves(state: GameState): RawMove[] {
  const moves: RawMove[] = [];
  const { board, turn, castlingRights, enPassantTarget } = state;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq || sq.color !== turn) continue;

      const from: Position = { row: r, col: c };

      switch (sq.type) {
        case 'p': {
          const dir = turn === 'w' ? -1 : 1;
          const startRow = turn === 'w' ? 6 : 1;
          const promoRow = turn === 'w' ? 0 : 7;

          // Single push
          const nr = r + dir;
          if (inBounds(nr, c) && !board[nr][c]) {
            if (nr === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
                moves.push({ from, to: { row: nr, col: c }, promotion: promo });
              }
            } else {
              moves.push({ from, to: { row: nr, col: c } });
            }

            // Double push
            if (r === startRow) {
              const nr2 = r + 2 * dir;
              if (inBounds(nr2, c) && !board[nr2][c]) {
                moves.push({ from, to: { row: nr2, col: c } });
              }
            }
          }

          // Captures
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (target && target.color !== turn) {
              if (nr === promoRow) {
                for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
                  moves.push({ from, to: { row: nr, col: nc }, promotion: promo });
                }
              } else {
                moves.push({ from, to: { row: nr, col: nc } });
              }
            }

            // En passant
            if (enPassantTarget && nr === enPassantTarget.row && nc === enPassantTarget.col) {
              moves.push({ from, to: { row: nr, col: nc }, isEnPassant: true });
            }
          }
          break;
        }

        case 'n': {
          const knightMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
          for (const [dr, dc] of knightMoves) {
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc)) {
              const target = board[nr][nc];
              if (!target || target.color !== turn) {
                moves.push({ from, to: { row: nr, col: nc } });
              }
            }
          }
          break;
        }

        case 'b': {
          const dirs: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
          for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (inBounds(nr, nc)) {
              const target = board[nr][nc];
              if (target) {
                if (target.color !== turn) moves.push({ from, to: { row: nr, col: nc } });
                break;
              }
              moves.push({ from, to: { row: nr, col: nc } });
              nr += dr;
              nc += dc;
            }
          }
          break;
        }

        case 'r': {
          const dirs: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
          for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (inBounds(nr, nc)) {
              const target = board[nr][nc];
              if (target) {
                if (target.color !== turn) moves.push({ from, to: { row: nr, col: nc } });
                break;
              }
              moves.push({ from, to: { row: nr, col: nc } });
              nr += dr;
              nc += dc;
            }
          }
          break;
        }

        case 'q': {
          const dirs: [number, number][] = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
          for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (inBounds(nr, nc)) {
              const target = board[nr][nc];
              if (target) {
                if (target.color !== turn) moves.push({ from, to: { row: nr, col: nc } });
                break;
              }
              moves.push({ from, to: { row: nr, col: nc } });
              nr += dr;
              nc += dc;
            }
          }
          break;
        }

        case 'k': {
          // Normal king moves
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (inBounds(nr, nc)) {
                const target = board[nr][nc];
                if (!target || target.color !== turn) {
                  moves.push({ from, to: { row: nr, col: nc } });
                }
              }
            }
          }

          // Castling
          if (!isInCheck(board, turn)) {
            const row = turn === 'w' ? 7 : 0;
            if (r === row && c === 4) {
              // Kingside
              const canKingside = turn === 'w' ? castlingRights.whiteKingside : castlingRights.blackKingside;
              if (canKingside) {
                if (!board[row][5] && !board[row][6]) {
                  if (!isSquareAttacked(board, { row, col: 5 }, oppositeColor(turn)) &&
                      !isSquareAttacked(board, { row, col: 6 }, oppositeColor(turn))) {
                    moves.push({ from, to: { row, col: 6 }, isCastling: 'K' });
                  }
                }
              }
              // Queenside
              const canQueenside = turn === 'w' ? castlingRights.whiteQueenside : castlingRights.blackQueenside;
              if (canQueenside) {
                if (!board[row][1] && !board[row][2] && !board[row][3]) {
                  if (!isSquareAttacked(board, { row, col: 2 }, oppositeColor(turn)) &&
                      !isSquareAttacked(board, { row, col: 3 }, oppositeColor(turn))) {
                    moves.push({ from, to: { row, col: 2 }, isCastling: 'Q' });
                  }
                }
              }
            }
          }
          break;
        }
      }
    }
  }

  return moves;
}

// ---------------------------------------------------------------------------
// Apply raw move to board (returns new board)
// ---------------------------------------------------------------------------

function applyRawMove(state: GameState, move: RawMove): Board {
  const board = cloneBoard(state.board);
  const piece = board[move.from.row][move.from.col]!;

  // Move piece
  board[move.to.row][move.to.col] = move.promotion
    ? { type: move.promotion, color: piece.color }
    : { ...piece };
  board[move.from.row][move.from.col] = null;

  // En passant capture
  if (move.isEnPassant) {
    const capturedRow = piece.color === 'w' ? move.to.row + 1 : move.to.row - 1;
    board[capturedRow][move.to.col] = null;
  }

  // Castling — move rook
  if (move.isCastling) {
    const row = move.from.row;
    if (move.isCastling === 'K') {
      board[row][5] = board[row][7];
      board[row][7] = null;
    } else {
      board[row][3] = board[row][0];
      board[row][0] = null;
    }
  }

  return board;
}

// ---------------------------------------------------------------------------
// Legal move generation
// ---------------------------------------------------------------------------

function generateLegalRawMoves(state: GameState): RawMove[] {
  const pseudo = generatePseudoLegalMoves(state);
  const legal: RawMove[] = [];

  for (const move of pseudo) {
    const newBoard = applyRawMove(state, move);
    // The move is legal if our king is not in check after the move
    if (!isInCheck(newBoard, state.turn)) {
      legal.push(move);
    }
  }

  return legal;
}

// ---------------------------------------------------------------------------
// Algebraic notation encoding/decoding
// ---------------------------------------------------------------------------

function rawMoveToAlgebraic(state: GameState, move: RawMove, allLegalMoves: RawMove[]): string {
  const piece = state.board[move.from.row][move.from.col]!;

  // Castling
  if (move.isCastling === 'K') return 'O-O';
  if (move.isCastling === 'Q') return 'O-O-O';

  const toSq = posToAlgebraic(move.to);
  const isCapture = !!state.board[move.to.row][move.to.col] || move.isEnPassant;

  let notation = '';

  if (piece.type === 'p') {
    if (isCapture) {
      notation = FILES[move.from.col] + 'x' + toSq;
    } else {
      notation = toSq;
    }
    if (move.promotion) {
      notation += '=' + move.promotion.toUpperCase();
    }
  } else {
    const pieceLetter = piece.type.toUpperCase();

    // Disambiguation: find other pieces of the same type that can move to the same square
    const ambiguous = allLegalMoves.filter(
      m =>
        m !== move &&
        state.board[m.from.row][m.from.col]?.type === piece.type &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col
    );

    let disambig = '';
    if (ambiguous.length > 0) {
      const sameFile = ambiguous.some(m => m.from.col === move.from.col);
      const sameRank = ambiguous.some(m => m.from.row === move.from.row);
      if (!sameFile) {
        disambig = FILES[move.from.col];
      } else if (!sameRank) {
        disambig = String(8 - move.from.row);
      } else {
        disambig = FILES[move.from.col] + String(8 - move.from.row);
      }
    }

    notation = pieceLetter + disambig + (isCapture ? 'x' : '') + toSq;
  }

  // Check / checkmate suffix
  const newBoard = applyRawMove(state, move);
  const opponent = oppositeColor(state.turn);
  if (isInCheck(newBoard, opponent)) {
    // Build a temp state to check for legal moves
    const tempState: GameState = {
      ...state,
      board: newBoard,
      turn: opponent,
      enPassantTarget: null,
    };
    const opponentMoves = generateLegalRawMoves(tempState);
    notation += opponentMoves.length === 0 ? '#' : '+';
  }

  return notation;
}

/** Parse algebraic notation (e.g. "e4", "Nf3", "O-O", "exd5", "e8=Q") into a RawMove */
function algebraicToRawMove(state: GameState, moveStr: string): RawMove | null {
  const legalMoves = generateLegalRawMoves(state);
  const clean = moveStr.replace(/[+#!?]/g, '').trim();

  // Castling
  if (clean === 'O-O' || clean === '0-0') {
    return legalMoves.find(m => m.isCastling === 'K') ?? null;
  }
  if (clean === 'O-O-O' || clean === '0-0-0') {
    return legalMoves.find(m => m.isCastling === 'Q') ?? null;
  }

  // Try to parse as coordinate notation first: e.g. "e2e4" or "e2-e4"
  const coordMatch = clean.match(/^([a-h][1-8])-?([a-h][1-8])([=]?[QRBNqrbn])?$/);
  if (coordMatch) {
    const from = algebraicToPos(coordMatch[1])!;
    const to = algebraicToPos(coordMatch[2])!;
    let promo: PieceType | undefined;
    if (coordMatch[3]) {
      promo = coordMatch[3].replace('=', '').toLowerCase() as PieceType;
    }
    // Auto-queen: if it's a pawn reaching the last rank without explicit promotion
    const piece = state.board[from.row][from.col];
    if (piece && piece.type === 'p') {
      const promoRow = piece.color === 'w' ? 0 : 7;
      if (to.row === promoRow && !promo) {
        promo = 'q';
      }
    }
    return legalMoves.find(
      m =>
        m.from.row === from.row &&
        m.from.col === from.col &&
        m.to.row === to.row &&
        m.to.col === to.col &&
        (promo ? m.promotion === promo : !m.promotion || m.promotion === 'q')
    ) ?? null;
  }

  // Standard algebraic notation (SAN)
  // Pawn moves: "e4", "exd5", "e8=Q"
  const pawnMatch = clean.match(/^([a-h])?x?([a-h][1-8])(?:=([QRBNqrbn]))?$/);
  if (pawnMatch) {
    const toPos = algebraicToPos(pawnMatch[2])!;
    const fromFile = pawnMatch[1] ? FILES.indexOf(pawnMatch[1]) : -1;
    let promo: PieceType | undefined;
    if (pawnMatch[3]) {
      promo = pawnMatch[3].toLowerCase() as PieceType;
    }

    // Check if this is really a pawn move (not a piece move that happens to match)
    const candidates = legalMoves.filter(m => {
      const piece = state.board[m.from.row][m.from.col];
      if (!piece || piece.type !== 'p') return false;
      if (m.to.row !== toPos.row || m.to.col !== toPos.col) return false;
      if (fromFile >= 0 && m.from.col !== fromFile) return false;
      // Auto-queen when no promotion specified but pawn reaches last rank
      const promoRow = state.turn === 'w' ? 0 : 7;
      if (m.to.row === promoRow) {
        if (promo) return m.promotion === promo;
        return m.promotion === 'q'; // auto-queen
      }
      return !m.promotion;
    });

    if (candidates.length === 1) return candidates[0];
    if (candidates.length > 1) return candidates[0]; // pick first match
  }

  // Piece moves: "Nf3", "Raxd1", "R1e1", etc.
  const pieceMatch = clean.match(/^([KQRBN])([a-h])?([1-8])?x?([a-h][1-8])$/);
  if (pieceMatch) {
    const pieceType = pieceMatch[1].toLowerCase() as PieceType;
    const disambigFile = pieceMatch[2] ? FILES.indexOf(pieceMatch[2]) : -1;
    const disambigRank = pieceMatch[3] ? 8 - Number(pieceMatch[3]) : -1;
    const toPos = algebraicToPos(pieceMatch[4])!;

    const candidates = legalMoves.filter(m => {
      const piece = state.board[m.from.row][m.from.col];
      if (!piece || piece.type !== pieceType) return false;
      if (m.to.row !== toPos.row || m.to.col !== toPos.col) return false;
      if (disambigFile >= 0 && m.from.col !== disambigFile) return false;
      if (disambigRank >= 0 && m.from.row !== disambigRank) return false;
      return true;
    });

    if (candidates.length >= 1) return candidates[0];
  }

  return null;
}

// ---------------------------------------------------------------------------
// Status updates
// ---------------------------------------------------------------------------

function updateStatus(state: GameState): void {
  const legalMoves = generateLegalRawMoves(state);
  const inCheck = isInCheck(state.board, state.turn);

  if (legalMoves.length === 0) {
    if (inCheck) {
      state.status = 'checkmate';
      state.winner = oppositeColor(state.turn);
    } else {
      state.status = 'stalemate';
    }
  } else if (inCheck) {
    state.status = 'check';
  } else if (state.halfMoveClock >= 100) {
    // 50-move rule
    state.status = 'draw';
  } else {
    state.status = 'active';
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function makeMove(
  state: GameState,
  moveStr: string
): { success: boolean; state: GameState; error?: string } {
  if (state.status === 'checkmate' || state.status === 'stalemate' || state.status === 'draw') {
    return { success: false, state, error: 'Game is already over' };
  }

  const rawMove = algebraicToRawMove(state, moveStr);
  if (!rawMove) {
    return { success: false, state, error: `Invalid or illegal move: ${moveStr}` };
  }

  const newState = cloneState(state);
  const piece = newState.board[rawMove.from.row][rawMove.from.col]!;
  const isCapture = !!newState.board[rawMove.to.row][rawMove.to.col] || rawMove.isEnPassant;

  // Generate algebraic notation before applying the move
  const allLegal = generateLegalRawMoves(state);
  const notation = rawMoveToAlgebraic(state, rawMove, allLegal);

  // Apply move
  newState.board = applyRawMove(state, rawMove);

  // Update en passant target
  if (piece.type === 'p' && Math.abs(rawMove.to.row - rawMove.from.row) === 2) {
    newState.enPassantTarget = {
      row: (rawMove.from.row + rawMove.to.row) / 2,
      col: rawMove.from.col,
    };
  } else {
    newState.enPassantTarget = null;
  }

  // Update castling rights
  // King moves
  if (piece.type === 'k') {
    if (piece.color === 'w') {
      newState.castlingRights.whiteKingside = false;
      newState.castlingRights.whiteQueenside = false;
    } else {
      newState.castlingRights.blackKingside = false;
      newState.castlingRights.blackQueenside = false;
    }
  }
  // Rook moves or rook captured
  if (rawMove.from.row === 7 && rawMove.from.col === 0) newState.castlingRights.whiteQueenside = false;
  if (rawMove.from.row === 7 && rawMove.from.col === 7) newState.castlingRights.whiteKingside = false;
  if (rawMove.from.row === 0 && rawMove.from.col === 0) newState.castlingRights.blackQueenside = false;
  if (rawMove.from.row === 0 && rawMove.from.col === 7) newState.castlingRights.blackKingside = false;
  // Rook captured on its home square
  if (rawMove.to.row === 7 && rawMove.to.col === 0) newState.castlingRights.whiteQueenside = false;
  if (rawMove.to.row === 7 && rawMove.to.col === 7) newState.castlingRights.whiteKingside = false;
  if (rawMove.to.row === 0 && rawMove.to.col === 0) newState.castlingRights.blackQueenside = false;
  if (rawMove.to.row === 0 && rawMove.to.col === 7) newState.castlingRights.blackKingside = false;

  // Half-move clock
  if (piece.type === 'p' || isCapture) {
    newState.halfMoveClock = 0;
  } else {
    newState.halfMoveClock++;
  }

  // Full move number
  if (state.turn === 'b') {
    newState.fullMoveNumber++;
  }

  // Switch turn
  newState.turn = oppositeColor(state.turn);

  // Push notation to history
  newState.moveHistory.push(notation);

  // Update game status
  updateStatus(newState);

  return { success: true, state: newState };
}

export function getLegalMoves(state: GameState): string[] {
  const rawMoves = generateLegalRawMoves(state);
  return rawMoves.map(m => rawMoveToAlgebraic(state, m, rawMoves));
}

/**
 * Get legal moves for a specific piece at the given position.
 * Returns target positions (not full algebraic notation).
 */
export function getLegalMovesForPiece(state: GameState, pos: Position): Position[] {
  const rawMoves = generateLegalRawMoves(state);
  return rawMoves
    .filter(m => m.from.row === pos.row && m.from.col === pos.col)
    .map(m => m.to);
}

/**
 * Make a move from a source position to a target position (used by the UI).
 * Returns the algebraic notation and new state.
 */
export function makeMoveFromPositions(
  state: GameState,
  from: Position,
  to: Position,
  promotion?: PieceType
): { success: boolean; state: GameState; error?: string } {
  const piece = state.board[from.row][from.col];
  if (!piece) return { success: false, state, error: 'No piece at source square' };

  // Build coordinate notation
  let moveStr = posToAlgebraic(from) + posToAlgebraic(to);
  if (promotion) {
    moveStr += '=' + promotion.toUpperCase();
  }

  return makeMove(state, moveStr);
}

/**
 * Compute material balance (positive = white advantage, negative = black advantage).
 */
export function getMaterialBalance(state: GameState): number {
  let balance = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = state.board[r][c];
      if (sq) {
        const val = PIECE_VALUES[sq.type];
        balance += sq.color === 'w' ? val : -val;
      }
    }
  }
  return balance;
}

/**
 * Simple move suggestion: prefer captures of highest-value pieces, then checks, then random.
 */
export function suggestMove(state: GameState): string | null {
  const rawMoves = generateLegalRawMoves(state);
  if (rawMoves.length === 0) return null;

  // Score each move
  let bestScore = -Infinity;
  let bestMove = rawMoves[0];

  for (const move of rawMoves) {
    let score = 0;

    // Capture value
    const target = state.board[move.to.row][move.to.col];
    if (target) {
      score += PIECE_VALUES[target.type] * 10;
    }
    if (move.isEnPassant) {
      score += 10; // pawn capture
    }

    // Check bonus
    const newBoard = applyRawMove(state, move);
    if (isInCheck(newBoard, oppositeColor(state.turn))) {
      score += 50;
    }

    // Promotion bonus
    if (move.promotion) {
      score += PIECE_VALUES[move.promotion] * 10;
    }

    // Center control bonus for pawns/knights
    const piece = state.board[move.from.row][move.from.col]!;
    if (piece.type === 'p' || piece.type === 'n') {
      const centerDist = Math.abs(move.to.row - 3.5) + Math.abs(move.to.col - 3.5);
      score += (4 - centerDist);
    }

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return rawMoveToAlgebraic(state, bestMove, rawMoves);
}

/** Utility: convert Position to algebraic square name */
export { posToAlgebraic, algebraicToPos };
