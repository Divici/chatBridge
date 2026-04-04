'use client';

interface ProgressBarProps {
  current: number;
  total: number;
}

export function ProgressBar({ current, total }: ProgressBarProps) {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;

  return (
    <div className="w-full max-w-[400px]">
      <p className="mb-2 text-center text-sm text-neutral-400">
        Card {current} of {total}
      </p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-700">
        <div
          className="h-full rounded-full bg-blue-500 transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
