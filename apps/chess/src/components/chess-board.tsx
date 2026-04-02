'use client';

import { type Board, type Position, type Color, type Piece } from '@/lib/chess-engine';

const UNICODE_PIECES: Record<string, string> = {
  'w-k': '\u2654', // ♔
  'w-q': '\u2655', // ♕
  'w-r': '\u2656', // ♖
  'w-b': '\u2657', // ♗
  'w-n': '\u2658', // ♘
  'w-p': '\u2659', // ♙
  'b-k': '\u265A', // ♚
  'b-q': '\u265B', // ♛
  'b-r': '\u265C', // ♜
  'b-b': '\u265D', // ♝
  'b-n': '\u265E', // ♞
  'b-p': '\u265F', // ♟
};

function getPieceSymbol(piece: Piece): string {
  return UNICODE_PIECES[`${piece.color}-${piece.type}`] ?? '?';
}

interface ChessBoardProps {
  board: Board;
  selectedSquare: Position | null;
  legalTargets: Position[];
  lastMove: { from: Position; to: Position } | null;
  onSquareClick: (pos: Position) => void;
  flipped?: boolean;
}

export function ChessBoard({
  board,
  selectedSquare,
  legalTargets,
  lastMove,
  onSquareClick,
  flipped = false,
}: ChessBoardProps) {
  const rows = flipped ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const rankLabels = flipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const fileLabels = flipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  function isLegalTarget(r: number, c: number): boolean {
    return legalTargets.some(t => t.row === r && t.col === c);
  }

  function isSelected(r: number, c: number): boolean {
    return selectedSquare !== null && selectedSquare.row === r && selectedSquare.col === c;
  }

  function isLastMove(r: number, c: number): boolean {
    if (!lastMove) return false;
    return (
      (lastMove.from.row === r && lastMove.from.col === c) ||
      (lastMove.to.row === r && lastMove.to.col === c)
    );
  }

  return (
    <div className="inline-block select-none">
      {/* File labels (top) */}
      <div className="flex">
        <div className="w-6" />
        {fileLabels.map((f) => (
          <div
            key={`top-${f}`}
            className="flex items-center justify-center text-xs text-neutral-400"
            style={{ width: 'var(--sq-size)', height: '1.25rem' }}
          >
            {f}
          </div>
        ))}
      </div>

      {rows.map((rowIdx, ri) => {
        const r = flipped ? 7 - rowIdx : rowIdx;
        return (
          <div key={r} className="flex">
            {/* Rank label */}
            <div
              className="flex w-6 items-center justify-center text-xs text-neutral-400"
              style={{ height: 'var(--sq-size)' }}
            >
              {rankLabels[ri]}
            </div>

            {cols.map((colIdx) => {
              const c = flipped ? 7 - colIdx : colIdx;
              const piece = board[r]?.[c] ?? null;
              const isLight = (r + c) % 2 === 0;
              const selected = isSelected(r, c);
              const legalTarget = isLegalTarget(r, c);
              const lastMoveHighlight = isLastMove(r, c);

              let bg: string;
              if (selected) {
                bg = 'bg-yellow-400';
              } else if (lastMoveHighlight) {
                bg = isLight ? 'bg-yellow-200' : 'bg-yellow-500/60';
              } else {
                bg = isLight ? 'bg-amber-100' : 'bg-amber-800';
              }

              return (
                <button
                  key={`${r}-${c}`}
                  className={`relative flex items-center justify-center ${bg} transition-colors hover:brightness-110`}
                  style={{
                    width: 'var(--sq-size)',
                    height: 'var(--sq-size)',
                    fontSize: 'var(--piece-size)',
                    lineHeight: 1,
                  }}
                  onClick={() => onSquareClick({ row: r, col: c })}
                  aria-label={`Square ${String.fromCharCode(97 + c)}${8 - r}`}
                >
                  {piece && (
                    <span className="pointer-events-none drop-shadow-sm">
                      {getPieceSymbol(piece)}
                    </span>
                  )}
                  {legalTarget && !piece && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="h-[25%] w-[25%] rounded-full bg-black/20" />
                    </span>
                  )}
                  {legalTarget && piece && (
                    <span className="pointer-events-none absolute inset-0 rounded-sm ring-4 ring-inset ring-black/20" />
                  )}
                </button>
              );
            })}
          </div>
        );
      })}

      {/* File labels (bottom) */}
      <div className="flex">
        <div className="w-6" />
        {fileLabels.map((f) => (
          <div
            key={`bot-${f}`}
            className="flex items-center justify-center text-xs text-neutral-400"
            style={{ width: 'var(--sq-size)', height: '1.25rem' }}
          >
            {f}
          </div>
        ))}
      </div>
    </div>
  );
}
