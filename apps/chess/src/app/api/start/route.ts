import { NextRequest } from 'next/server';
import { startGame, simplifyBoard, toFEN } from '@/lib/game-manager';
import { jsonResponse, optionsResponse } from '../cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const _color = body?.color ?? 'white'; // which color the user plays (informational for now)

    const { gameId, state } = startGame();

    return jsonResponse({
      gameId,
      fen: toFEN(state),
      turn: state.turn === 'w' ? 'white' : 'black',
      status: state.status,
      board: simplifyBoard(state),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: message }, 500);
  }
}
