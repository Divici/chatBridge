'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BridgeClient } from '@chatbridge/bridge-types';
import { Flashcard } from '@/components/flashcard';
import { StudyControls } from '@/components/study-controls';
import { ProgressBar } from '@/components/progress-bar';
import { ScoreSummary } from '@/components/score-summary';
import type { FlashcardDeck, StudySession } from '@/lib/types';

function createSession(deckId: string, totalCards: number): StudySession {
  return {
    deckId,
    currentIndex: 0,
    results: [],
    completed: false,
    score: { correct: 0, total: totalCards },
  };
}

export default function FlashcardPage() {
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [session, setSession] = useState<StudySession | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const bridgeRef = useRef<BridgeClient | null>(null);

  // Keep refs in sync for bridge state provider
  const deckRef = useRef<FlashcardDeck | null>(null);
  const sessionRef = useRef<StudySession | null>(null);

  useEffect(() => {
    deckRef.current = deck;
  }, [deck]);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Notify shell of state updates
  const notifyShell = useCallback(
    (currentDeck: FlashcardDeck | null, currentSession: StudySession | null) => {
      if (!bridgeRef.current || !currentDeck || !currentSession) return;

      const summary = buildSummary(currentDeck, currentSession);
      const statePayload = {
        deckId: currentDeck.id,
        topic: currentDeck.topic,
        currentCard: currentSession.currentIndex + 1,
        totalCards: currentDeck.cards.length,
        completed: currentSession.completed,
        score: currentSession.score,
        results: currentSession.results,
      };

      bridgeRef.current.sendStateUpdate(statePayload, summary);

      if (currentSession.completed) {
        bridgeRef.current.sendCompletion(statePayload, summary);
      }
    },
    []
  );

  function buildSummary(d: FlashcardDeck, s: StudySession): string {
    if (s.completed) {
      const pct = s.score.total > 0 ? Math.round((s.score.correct / s.score.total) * 100) : 0;
      return `Studied '${d.topic}': ${s.score.correct}/${s.score.total} correct (${pct}%)`;
    }
    return `Studying '${d.topic}': card ${s.currentIndex + 1} of ${d.cards.length}`;
  }

  // Detect iframe and init bridge
  useEffect(() => {
    const inIframe = typeof window !== 'undefined' && window.parent !== window;
    setIsInIframe(inIframe);

    if (inIframe) {
      const client = new BridgeClient({
        pluginId: 'flashcard',
        onInit: () => {},
        onDestroy: () => {
          bridgeRef.current = null;
        },
      });

      client.onGetState(() => {
        const d = deckRef.current;
        const s = sessionRef.current;
        if (!d || !s) {
          return { state: { loaded: false }, summary: 'No deck loaded.' };
        }
        return {
          state: {
            deckId: d.id,
            topic: d.topic,
            currentCard: s.currentIndex + 1,
            totalCards: d.cards.length,
            completed: s.completed,
            score: s.score,
            results: s.results,
          },
          summary: buildSummary(d, s),
        };
      });

      bridgeRef.current = client;

      return () => {
        client.destroy();
      };
    }
  }, []);

  // Load deck on mount
  useEffect(() => {
    async function loadDeck(retriesLeft: number) {
      try {
        const res = await fetch('/api/get-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });

        if (res.ok) {
          const data = await res.json();
          const loadedDeck: FlashcardDeck = {
            id: data.deckId,
            topic: data.topic,
            cards: data.cards,
            createdAt: new Date().toISOString(),
          };
          setDeck(loadedDeck);
          const newSession = createSession(loadedDeck.id, loadedDeck.cards.length);
          setSession(newSession);
          return;
        }

        if (retriesLeft > 0) {
          await new Promise((r) => setTimeout(r, 500));
          return loadDeck(retriesLeft - 1);
        }

        setLoadError('No deck found. Create a deck via the API first.');
      } catch {
        if (retriesLeft > 0) {
          await new Promise((r) => setTimeout(r, 500));
          return loadDeck(retriesLeft - 1);
        }
        setLoadError('Failed to load deck.');
      }
    }

    loadDeck(3);
  }, []);

  function handleFlip() {
    if (!session || session.completed) return;
    setIsFlipped((prev) => !prev);
  }

  function handleMark(correct: boolean) {
    if (!deck || !session || session.completed) return;

    const newResults = [
      ...session.results,
      { cardIndex: session.currentIndex, correct },
    ];
    const correctCount = newResults.filter((r) => r.correct).length;
    const nextIndex = session.currentIndex + 1;
    const completed = nextIndex >= deck.cards.length;

    const updatedSession: StudySession = {
      ...session,
      currentIndex: completed ? session.currentIndex : nextIndex,
      results: newResults,
      completed,
      score: { correct: correctCount, total: deck.cards.length },
    };

    setSession(updatedSession);
    setIsFlipped(false);
    notifyShell(deck, updatedSession);
  }

  function handleStudyAgain() {
    if (!deck) return;
    const newSession = createSession(deck.id, deck.cards.length);
    setSession(newSession);
    setIsFlipped(false);
    notifyShell(deck, newSession);
  }

  // No deck loaded state
  if (!deck || !session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-900 p-4">
        {!isInIframe && (
          <div className="rounded bg-neutral-800 px-3 py-1.5 text-xs text-neutral-400">
            Standalone mode &mdash; normally this runs inside ChatBridge
          </div>
        )}
        <div className="text-center text-neutral-400">
          {loadError ?? 'Loading deck...'}
        </div>
      </div>
    );
  }

  const currentCard = deck.cards[session.currentIndex];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-neutral-900 p-4">
      {!isInIframe && (
        <div className="rounded bg-neutral-800 px-3 py-1.5 text-xs text-neutral-400">
          Standalone mode &mdash; normally this runs inside ChatBridge
        </div>
      )}

      <h1 className="text-xl font-bold text-white">{deck.topic}</h1>

      {session.completed ? (
        <ScoreSummary
          score={session.score}
          deck={deck}
          results={session.results}
          onStudyAgain={handleStudyAgain}
        />
      ) : (
        <>
          <ProgressBar current={session.currentIndex + 1} total={deck.cards.length} />

          <Flashcard
            front={currentCard.front}
            back={currentCard.back}
            isFlipped={isFlipped}
            onFlip={handleFlip}
          />

          <p className="text-sm text-neutral-500">
            {isFlipped ? 'Mark your answer below' : 'Click the card to reveal the answer'}
          </p>

          <StudyControls
            visible={isFlipped}
            onCorrect={() => handleMark(true)}
            onIncorrect={() => handleMark(false)}
          />
        </>
      )}
    </div>
  );
}
