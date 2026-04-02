"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BridgeClient } from "@chatbridge/bridge-types";
import type { CalendarEvent } from "@/lib/calendar-service";
import { CalendarHeader } from "@/components/calendar-header";
import { CreateEventForm } from "@/components/create-event-form";
import { EventList } from "@/components/event-list";

type Status = "loading" | "ready" | "error";

export default function GCalPage() {
  const bridgeRef = useRef<BridgeClient | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // ------------------------------------------------------------------
  // Fetch events from the API
  // ------------------------------------------------------------------
  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch("/api/events");
      if (!res.ok) throw new Error(`Failed to fetch events (${res.status})`);
      const data = (await res.json()) as { events: CalendarEvent[] };
      setEvents(data.events);
      setStatus("ready");

      // Notify parent shell of state update
      bridgeRef.current?.sendStateUpdate(
        { eventCount: data.events.length, events: data.events },
        `Loaded ${data.events.length} events`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load events";
      setError(message);
      setStatus("error");
    }
  }, []);

  // ------------------------------------------------------------------
  // Initialize bridge and load events
  // ------------------------------------------------------------------
  useEffect(() => {
    const bridge = new BridgeClient({
      pluginId: "gcal",
      onInit: (payload) => {
        // Check if we have auth info in initialState
        const hasToken = !!(payload.initialState as Record<string, unknown> | undefined)?.accessToken;
        setConnected(hasToken);
        fetchEvents();
      },
      onDestroy: () => {
        // Cleanup handled by bridge.destroy()
      },
    });

    bridgeRef.current = bridge;

    // Fallback: if no BRIDGE_INIT within 2 seconds, load anyway (standalone mode)
    const timeout = setTimeout(() => {
      if (status === "loading") {
        fetchEvents();
      }
    }, 2000);

    return () => {
      clearTimeout(timeout);
      bridge.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------------
  // Create event
  // ------------------------------------------------------------------
  async function handleCreate(event: {
    summary: string;
    description?: string;
    startTime: string;
    endTime: string;
    location?: string;
  }) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/events/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
      });
      if (!res.ok) throw new Error(`Failed to create event (${res.status})`);
      const created = (await res.json()) as CalendarEvent;

      setEvents((prev) =>
        [...prev, created].sort(
          (a, b) =>
            new Date(a.start.dateTime).getTime() -
            new Date(b.start.dateTime).getTime()
        )
      );
      setShowForm(false);

      bridgeRef.current?.sendCompletion(
        { action: "create", event: created },
        `Created event: ${created.summary}`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create event";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  // ------------------------------------------------------------------
  // Delete event
  // ------------------------------------------------------------------
  async function handleDelete(eventId: string) {
    setDeleting(eventId);
    try {
      const res = await fetch("/api/events/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      if (!res.ok) throw new Error(`Failed to delete event (${res.status})`);

      setEvents((prev) => prev.filter((e) => e.id !== eventId));

      bridgeRef.current?.sendCompletion(
        { action: "delete", eventId },
        `Deleted event ${eventId}`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete event";
      setError(message);
    } finally {
      setDeleting(null);
    }
  }

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-neutral-900">
        <div className="flex flex-col items-center gap-3 text-neutral-400">
          <svg
            className="h-8 w-8 animate-spin"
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
          <p className="text-sm">Loading calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-neutral-900">
      <CalendarHeader
        connected={connected}
        showForm={showForm}
        onToggleForm={() => setShowForm((v) => !v)}
      />

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-2 underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {!connected && status === "ready" && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
          Connect your Google account to view real events. Showing demo data.
        </div>
      )}

      {showForm && (
        <CreateEventForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          submitting={submitting}
        />
      )}

      <main className="flex-1 overflow-y-auto">
        <EventList
          events={events}
          onDelete={handleDelete}
          deleting={deleting}
        />
      </main>
    </div>
  );
}
