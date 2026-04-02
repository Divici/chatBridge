"use client";

import type { CalendarEvent } from "@/lib/calendar-service";

interface EventListProps {
  events: CalendarEvent[];
  onDelete: (eventId: string) => void;
  deleting: string | null;
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function getDayLabel(dateStr: string): string {
  const eventDate = new Date(dateStr);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  const eventDay = eventDate.toDateString();
  if (eventDay === today.toDateString()) return "Today";
  if (eventDay === tomorrow.toDateString()) return "Tomorrow";
  return formatDate(dateStr);
}

function getDayColorClass(dateStr: string): string {
  const eventDate = new Date(dateStr);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  const eventDay = eventDate.toDateString();
  if (eventDay === today.toDateString()) return "text-blue-600 dark:text-blue-400";
  if (eventDay === tomorrow.toDateString()) return "text-amber-600 dark:text-amber-400";
  return "text-neutral-500 dark:text-neutral-400";
}

function groupByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const groups = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const key = new Date(event.start.dateTime).toDateString();
    const list = groups.get(key) ?? [];
    list.push(event);
    groups.set(key, list);
  }
  return groups;
}

export function EventList({ events, onDelete, deleting }: EventListProps) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-neutral-400 dark:text-neutral-500">
        <svg
          className="mb-3 h-10 w-10"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
          />
        </svg>
        <p className="text-sm">No upcoming events</p>
      </div>
    );
  }

  const sorted = [...events].sort(
    (a, b) =>
      new Date(a.start.dateTime).getTime() -
      new Date(b.start.dateTime).getTime()
  );

  const groups = groupByDay(sorted);

  return (
    <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
      {Array.from(groups.entries()).map(([dayKey, dayEvents]) => (
        <div key={dayKey} className="py-2">
          <h3
            className={`px-4 py-1 text-xs font-semibold uppercase tracking-wide ${getDayColorClass(
              dayEvents[0].start.dateTime
            )}`}
          >
            {getDayLabel(dayEvents[0].start.dateTime)}
          </h3>

          <ul className="space-y-1">
            {dayEvents.map((event) => (
              <li
                key={event.id}
                className="group flex items-start gap-3 rounded-lg px-4 py-2 transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
              >
                <div className="mt-0.5 flex w-16 shrink-0 flex-col text-right">
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    {formatTime(event.start.dateTime)}
                  </span>
                  <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                    {formatTime(event.end.dateTime)}
                  </span>
                </div>

                <div className="mt-0.5 h-full w-0.5 shrink-0 self-stretch rounded-full bg-blue-400 dark:bg-blue-500" />

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    {event.summary}
                  </p>
                  {event.location && (
                    <p className="mt-0.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {event.location}
                    </p>
                  )}
                  {event.description && (
                    <p className="mt-0.5 truncate text-xs text-neutral-400 dark:text-neutral-500">
                      {event.description}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => onDelete(event.id)}
                  disabled={deleting === event.id}
                  className="mt-0.5 shrink-0 rounded p-1 text-neutral-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-500 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-red-400 group-hover:opacity-100 disabled:opacity-50 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                  aria-label={`Delete ${event.summary}`}
                >
                  {deleting === event.id ? (
                    <svg
                      className="h-4 w-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                      />
                    </svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
