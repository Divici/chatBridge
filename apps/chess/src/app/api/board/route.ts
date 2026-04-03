import { NextRequest } from 'next/server';
import {
  resolveGameId,
  getGame,
  simplifyBoard,
  getLegalMoves,
  toFEN,
} from '@/lib/game-manager';
import { jsonResponse, optionsResponse } from '../cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const gameId = resolveGameId(body?.gameId);
    if (!gameId) {
      return jsonResponse({ error: 'No active game found. Start a game first.' }, 404);
    }

    const state = getGame(gameId);
    if (!state) {
      return jsonResponse({ error: 'Game not found' }, 404);
    }

    return jsonResponse({
      gameId,
      fen: toFEN(state),
      turn: state.turn === 'w' ? 'white' : 'black',
      status: state.status,
      board: simplifyBoard(state),
      moveHistory: state.moveHistory,
      legalMoves: getLegalMoves(state),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: message }, 500);
  }
}

export async function GET(request: NextRequest) {
  const gameId = request.nextUrl.searchParams.get('gameId') ?? undefined;
  const resolved = resolveGameId(gameId);
  if (!resolved) {
    return jsonResponse({ error: 'No active game found. Start a game first.' }, 404);
  }

  const state = getGame(resolved);
  if (!state) {
    return jsonResponse({ error: 'Game not found' }, 404);
  }

  return jsonResponse({
    fen: toFEN(state),
    turn: state.turn === 'w' ? 'white' : 'black',
    status: state.status,
    board: simplifyBoard(state),
    moveHistory: state.moveHistory,
    legalMoves: getLegalMoves(state),
  });
}
