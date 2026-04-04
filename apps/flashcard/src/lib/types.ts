export interface FlashcardDeck {
  id: string;
  topic: string;
  cards: Array<{ front: string; back: string }>;
  createdAt: string;
}

export interface StudySession {
  deckId: string;
  currentIndex: number;
  results: Array<{ cardIndex: number; correct: boolean }>;
  completed: boolean;
  score: { correct: number; total: number };
}
