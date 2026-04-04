import { NextRequest } from 'next/server';
import { resolveDeckId, getDeck } from '@/lib/deck-manager';
import { jsonResponse, optionsResponse } from '../cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const deckId = resolveDeckId(body?.deckId);

    if (!deckId) {
      return jsonResponse({ error: 'No deck found. Create a deck first.' }, 404);
    }

    const deck = getDeck(deckId);
    if (!deck) {
      return jsonResponse({ error: 'Deck not found' }, 404);
    }

    return jsonResponse({
      deckId,
      topic: deck.topic,
      cardCount: deck.cards.length,
      cards: deck.cards,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: message }, 500);
  }
}
