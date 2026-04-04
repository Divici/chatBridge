import { describe, it, expect, beforeEach } from 'vitest';
import {
  createDeck,
  getDeck,
  resolveDeckId,
  deleteDeck,
  _resetForTests,
} from '../deck-manager';

beforeEach(() => {
  _resetForTests();
});

describe('createDeck', () => {
  it('creates a deck with generated id and stores it', () => {
    const { deckId, deck } = createDeck('Biology', [
      { front: 'What is DNA?', back: 'Deoxyribonucleic acid' },
    ]);

    expect(deckId).toBeTruthy();
    expect(deckId.length).toBe(16); // 8 bytes * 2 hex chars
    expect(deck.id).toBe(deckId);
    expect(deck.topic).toBe('Biology');
    expect(deck.cards).toHaveLength(1);
    expect(deck.cards[0].front).toBe('What is DNA?');
    expect(deck.createdAt).toBeTruthy();
  });

  it('creates multiple decks with unique ids', () => {
    const { deckId: id1 } = createDeck('Math', [{ front: '2+2', back: '4' }]);
    const { deckId: id2 } = createDeck('Science', [{ front: 'H2O', back: 'Water' }]);

    expect(id1).not.toBe(id2);
  });
});

describe('getDeck', () => {
  it('retrieves a stored deck', () => {
    const { deckId } = createDeck('History', [
      { front: 'When was WW2?', back: '1939-1945' },
    ]);

    const deck = getDeck(deckId);
    expect(deck).toBeDefined();
    expect(deck!.topic).toBe('History');
  });

  it('returns undefined for non-existent deck', () => {
    expect(getDeck('non-existent')).toBeUndefined();
  });
});

describe('resolveDeckId', () => {
  it('resolves an explicit deckId', () => {
    const { deckId } = createDeck('Physics', [{ front: 'F=ma', back: 'Force law' }]);
    expect(resolveDeckId(deckId)).toBe(deckId);
  });

  it('falls back to last deck when no deckId provided', () => {
    const { deckId } = createDeck('Chemistry', [{ front: 'NaCl', back: 'Salt' }]);
    expect(resolveDeckId()).toBe(deckId);
  });

  it('falls back to last created deck', () => {
    createDeck('First', [{ front: 'a', back: 'b' }]);
    const { deckId: secondId } = createDeck('Second', [{ front: 'c', back: 'd' }]);
    expect(resolveDeckId()).toBe(secondId);
  });

  it('returns null when no decks exist', () => {
    expect(resolveDeckId()).toBeNull();
  });

  it('returns null for non-existent explicit deckId', () => {
    expect(resolveDeckId('does-not-exist')).toBeNull();
  });
});

describe('deleteDeck', () => {
  it('removes a deck', () => {
    const { deckId } = createDeck('Temp', [{ front: 'x', back: 'y' }]);
    deleteDeck(deckId);
    expect(getDeck(deckId)).toBeUndefined();
  });

  it('clears lastDeckId when the last deck is deleted', () => {
    const { deckId } = createDeck('Only', [{ front: 'a', back: 'b' }]);
    deleteDeck(deckId);
    expect(resolveDeckId()).toBeNull();
  });

  it('does not affect other decks', () => {
    const { deckId: id1 } = createDeck('Keep', [{ front: 'a', back: 'b' }]);
    const { deckId: id2 } = createDeck('Remove', [{ front: 'c', back: 'd' }]);

    deleteDeck(id2);

    expect(getDeck(id1)).toBeDefined();
    expect(getDeck(id2)).toBeUndefined();
  });
});
