import {
  createInitialState,
  makeMove,
  getLegalMoves,
  getMaterialBalance,
  suggestMove,
  toFEN,
  type GameState,
  type Color,
} from './chess-engine';

const games = new Map<string, GameState>();

/** Track the most recently created game so callers can omit gameId */
let lastGameId: string | null = null;

function generateId(): string {
  // Simple random hex id (no external deps)
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/** Resolve a gameId, falling back to the most recent game. */
export function resolveGameId(gameId?: string): string | null {
  if (gameId && games.has(gameId)) return gameId;
  if (!gameId && lastGameId && games.has(lastGameId)) return lastGameId;
  return null;
}

export function startGame(gameId?: string): { gameId: string; state: GameState } {
  const id = gameId ?? generateId();
  const state = createInitialState();
  games.set(id, state);
  lastGameId = id;
  return { gameId: id, state };
}

export function getGame(gameId: string): GameState | undefined {
  return games.get(gameId);
}

export function makeGameMove(
  gameId: string,
  move: string
): { success: boolean; state: GameState; error?: string } {
  const state = games.get(gameId);
  if (!state) {
    return {
      success: false,
      state: createInitialState(),
      error: `Game ${gameId} not found`,
    };
  }

  const result = makeMove(state, move);
  if (result.success) {
    games.set(gameId, result.state);
  }
  return result;
}

export function deleteGame(gameId: string): void {
  games.delete(gameId);
  if (lastGameId === gameId) lastGameId = null;
}

/** Produce a simplified board array for API responses. */
export function simplifyBoard(state: GameState): (string | null)[][] {
  return state.board.map(row =>
    row.map(sq => {
      if (!sq) return null;
      return sq.color === 'w' ? sq.type.toUpperCase() : sq.type;
    })
  );
}

export { getLegalMoves, getMaterialBalance, suggestMove, toFEN };
export type { GameState, Color };
