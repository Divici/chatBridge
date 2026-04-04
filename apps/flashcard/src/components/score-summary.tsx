'use client';

import type { FlashcardDeck, StudySession } from '@/lib/types';

interface ScoreSummaryProps {
  score: { correct: number; total: number };
  deck: FlashcardDeck;
  results: StudySession['results'];
  onStudyAgain: () => void;
}

export function ScoreSummary({ score, deck, results, onStudyAgain }: ScoreSummaryProps) {
  const percentage = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
  const missedResults = results.filter((r) => !r.correct);

  return (
    <div className="flex w-full max-w-[400px] flex-col items-center gap-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Study Complete!</h2>
        <p className="mt-2 text-4xl font-bold text-blue-400">
          {score.correct}/{score.total} correct ({percentage}%)
        </p>
      </div>

      {missedResults.length > 0 && (
        <div className="w-full rounded-lg border border-neutral-700 bg-neutral-800 p-4">
          <h3 className="mb-3 text-sm font-semibold text-neutral-300">Missed Cards</h3>
          <ul className="space-y-3">
            {missedResults.map((r) => {
              const card = deck.cards[r.cardIndex];
              return (
                <li key={r.cardIndex} className="border-b border-neutral-700 pb-2 last:border-0">
                  <p className="text-sm text-neutral-400">{card.front}</p>
                  <p className="mt-1 text-sm font-medium text-red-400">{card.back}</p>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <button
        onClick={onStudyAgain}
        className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
      >
        Study Again
      </button>
    </div>
  );
}
