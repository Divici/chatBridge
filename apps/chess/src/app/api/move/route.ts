import { NextRequest } from 'next/server';
import { resolveGameId, makeGameMove, toFEN } from '@/lib/game-manager';
import { jsonResponse, optionsResponse } from '../cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const move: string | undefined = body?.move;
    if (!move) {
      return jsonResponse({ error: 'Missing "move" in request body' }, 400);
    }

    const gameId = resolveGameId(body?.gameId);
    if (!gameId) {
      return jsonResponse({ error: 'No active game found. Start a game first.' }, 404);
    }

    const result = makeGameMove(gameId, move);

    if (!result.success) {
      return jsonResponse({
        success: false,
        error: result.error,
        fen: toFEN(result.state),
      }, 400);
    }

    return jsonResponse({
      success: true,
      fen: toFEN(result.state),
      turn: result.state.turn === 'w' ? 'white' : 'black',
      status: result.state.status,
      moveHistory: result.state.moveHistory,
      lastMove: result.state.moveHistory[result.state.moveHistory.length - 1] ?? null,
      winner: result.state.winner ? (result.state.winner === 'w' ? 'white' : 'black') : null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: message }, 500);
  }
}
