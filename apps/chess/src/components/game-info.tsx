'use client';

import { type GameState, type Color } from '@/lib/chess-engine';

interface GameInfoProps {
  state: GameState;
  onNewGame: () => void;
}

function formatMoveHistory(moves: string[]): { number: number; white: string; black: string }[] {
  const pairs: { number: number; white: string; black: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      number: Math.floor(i / 2) + 1,
      white: moves[i] ?? '',
      black: moves[i + 1] ?? '',
    });
  }
  return pairs;
}

function statusText(status: GameState['status'], turn: Color, winner: Color | null): string {
  switch (status) {
    case 'checkmate':
      return `Checkmate! ${winner === 'w' ? 'White' : 'Black'} wins`;
    case 'stalemate':
      return 'Stalemate - Draw';
    case 'draw':
      return 'Draw by 50-move rule';
    case 'check':
      return `${turn === 'w' ? 'White' : 'Black'} is in check`;
    default:
      return `${turn === 'w' ? 'White' : 'Black'} to move`;
  }
}

export function GameInfo({ state, onNewGame }: GameInfoProps) {
  const pairs = formatMoveHistory(state.moveHistory);
  const isGameOver = state.status === 'checkmate' || state.status === 'stalemate' || state.status === 'draw';

  return (
    <div className="flex w-full flex-col gap-3">
      {/* Status */}
      <div className="rounded-lg bg-neutral-800 px-4 py-3 text-center">
        <p className={`text-sm font-semibold ${isGameOver ? 'text-yellow-400' : 'text-neutral-100'}`}>
          {statusText(state.status, state.turn, state.winner)}
        </p>
      </div>

      {/* Turn indicator */}
      <div className="flex items-center justify-center gap-2">
        <div
          className={`h-4 w-4 rounded-full border border-neutral-500 ${
            state.turn === 'w' ? 'bg-white' : 'bg-neutral-900'
          }`}
        />
        <span className="text-xs text-neutral-400">
          {state.turn === 'w' ? 'White' : 'Black'}&apos;s turn
        </span>
      </div>

      {/* Move history */}
      <div className="flex flex-col rounded-lg bg-neutral-800 p-3">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Moves
        </h3>
        <div className="max-h-48 overflow-y-auto text-xs">
          {pairs.length === 0 ? (
            <p className="text-neutral-500">No moves yet</p>
          ) : (
            <table className="w-full">
              <tbody>
                {pairs.map((pair) => (
                  <tr key={pair.number} className="border-b border-neutral-700 last:border-0">
                    <td className="w-8 py-0.5 pr-2 text-right text-neutral-500">
                      {pair.number}.
                    </td>
                    <td className="py-0.5 pr-2 font-mono text-neutral-200">{pair.white}</td>
                    <td className="py-0.5 font-mono text-neutral-200">{pair.black}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* New Game button */}
      <button
        onClick={onNewGame}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:bg-blue-700"
      >
        New Game
      </button>
    </div>
  );
}
