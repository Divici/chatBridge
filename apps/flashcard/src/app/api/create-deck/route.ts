import { NextRequest } from 'next/server';
import { createDeck } from '@/lib/deck-manager';
import { jsonResponse, optionsResponse } from '../cors';

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const topic = body?.topic;
    const cards = body?.cards;

    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      return jsonResponse({ error: 'topic is required and must be a non-empty string' }, 400);
    }

    if (!Array.isArray(cards) || cards.length === 0) {
      return jsonResponse({ error: 'cards is required and must be a non-empty array' }, 400);
    }

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (
        !card ||
        typeof card.front !== 'string' ||
        typeof card.back !== 'string' ||
        card.front.trim().length === 0 ||
        card.back.trim().length === 0
      ) {
        return jsonResponse(
          { error: `Card at index ${i} must have non-empty "front" and "back" strings` },
          400
        );
      }
    }

    const { deckId, deck } = createDeck(topic.trim(), cards);

    return jsonResponse({
      deckId,
      topic: deck.topic,
      cardCount: deck.cards.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: message }, 500);
  }
}
