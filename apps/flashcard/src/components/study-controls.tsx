'use client';

interface StudyControlsProps {
  visible: boolean;
  onCorrect: () => void;
  onIncorrect: () => void;
}

export function StudyControls({ visible, onCorrect, onIncorrect }: StudyControlsProps) {
  if (!visible) return null;

  return (
    <div className="flex gap-4">
      <button
        onClick={onCorrect}
        className="rounded-lg bg-green-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-500"
      >
        Got it &#10003;
      </button>
      <button
        onClick={onIncorrect}
        className="rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-500"
      >
        Missed it &#10007;
      </button>
    </div>
  );
}
