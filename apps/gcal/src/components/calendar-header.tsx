"use client";

interface CalendarHeaderProps {
  connected: boolean;
  showForm: boolean;
  onToggleForm: () => void;
}

export function CalendarHeader({
  connected,
  showForm,
  onToggleForm,
}: CalendarHeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 dark:border-neutral-700 dark:bg-neutral-900">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
          G
        </div>
        <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Google Calendar
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            connected
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
              : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
          }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              connected ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          {connected ? "Connected" : "Demo Mode"}
        </span>

        <button
          onClick={onToggleForm}
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-900"
        >
          {showForm ? "Cancel" : "+ Create Event"}
        </button>
      </div>
    </header>
  );
}
