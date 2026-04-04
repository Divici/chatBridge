import type { FlashcardDeck } from './types';

const decks = new Map<string, FlashcardDeck>();

/** Track the most recently created deck so callers can omit deckId */
let lastDeckId: string | null = null;

function generateId(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Resolve a deckId, falling back to the most recent deck. */
export function resolveDeckId(deckId?: string): string | null {
  if (deckId && decks.has(deckId)) return deckId;
  if (!deckId && lastDeckId && decks.has(lastDeckId)) return lastDeckId;
  return null;
}

export function createDeck(
  topic: string,
  cards: Array<{ front: string; back: string }>
): { deckId: string; deck: FlashcardDeck } {
  const deckId = generateId();
  const deck: FlashcardDeck = {
    id: deckId,
    topic,
    cards,
    createdAt: new Date().toISOString(),
  };
  decks.set(deckId, deck);
  lastDeckId = deckId;
  return { deckId, deck };
}

export function getDeck(deckId: string): FlashcardDeck | undefined {
  return decks.get(deckId);
}

export function deleteDeck(deckId: string): void {
  decks.delete(deckId);
  if (lastDeckId === deckId) lastDeckId = null;
}

/** Exposed for testing — clears all state */
export function _resetForTests(): void {
  decks.clear();
  lastDeckId = null;
}
