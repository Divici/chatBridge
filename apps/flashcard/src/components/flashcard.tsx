'use client';

interface FlashcardProps {
  front: string;
  back: string;
  isFlipped: boolean;
  onFlip: () => void;
}

export function Flashcard({ front, back, isFlipped, onFlip }: FlashcardProps) {
  return (
    <div
      className="cursor-pointer"
      style={{ perspective: '1000px', width: '400px', height: '250px' }}
      onClick={onFlip}
    >
      <div
        className="relative h-full w-full transition-transform duration-500"
        style={{
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front face */}
        <div
          className="absolute inset-0 flex items-center justify-center rounded-xl border border-neutral-700 bg-neutral-900 p-6 text-center text-lg font-medium text-white"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <p>{front}</p>
        </div>

        {/* Back face */}
        <div
          className="absolute inset-0 flex items-center justify-center rounded-xl border border-neutral-600 bg-neutral-800 p-6 text-center text-lg font-medium text-white"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <p>{back}</p>
        </div>
      </div>
    </div>
  );
}
