import { NextRequest } from 'next/server';
import {
  resolveGameId,
  getGame,
  getLegalMoves,
  getMaterialBalance,
  suggestMove,
  toFEN,
} from '@/lib/game-manager';
import { fromFEN } from '@/lib/chess-engine';
import { jsonResponse, optionsResponse } from '../cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    // Accept a FEN directly (sent by the orchestrator with live state)
    // or fall back to the in-memory game store
    let state;
    if (body?.fen) {
      state = fromFEN(body.fen);
    } else {
      const gameId = resolveGameId(body?.gameId);
      if (!gameId) {
        return jsonResponse({ error: 'No active game found. Start a game first.' }, 404);
      }
      state = getGame(gameId);
      if (!state) {
        return jsonResponse({ error: 'Game not found' }, 404);
      }
    }

    const legalMoves = getLegalMoves(state);
    const balance = getMaterialBalance(state);
    const suggested = suggestMove(state);

    let evaluation: string;
    if (balance > 0) {
      evaluation = `White is ahead by ${balance} point${balance !== 1 ? 's' : ''} of material`;
    } else if (balance < 0) {
      evaluation = `Black is ahead by ${-balance} point${-balance !== 1 ? 's' : ''} of material`;
    } else {
      evaluation = 'Material is equal';
    }

    return jsonResponse({
      fen: toFEN(state),
      legalMoves,
      evaluation,
      materialBalance: balance,
      suggestedMove: suggested,
      status: state.status,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: message }, 500);
  }
}
