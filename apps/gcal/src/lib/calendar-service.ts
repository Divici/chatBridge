const GOOGLE_API_BASE = "https://www.googleapis.com/calendar/v3";

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: { dateTime: string; timeZone?: string };
  end: { dateTime: string; timeZone?: string };
  status: string;
  htmlLink?: string;
}

// ---------------------------------------------------------------------------
// Mock data — used when no access token is available
// ---------------------------------------------------------------------------

function buildMockEvents(): CalendarEvent[] {
  const now = Date.now();
  return [
    {
      id: "mock-1",
      summary: "Team Standup",
      start: { dateTime: new Date(now + 3_600_000).toISOString() },
      end: { dateTime: new Date(now + 5_400_000).toISOString() },
      status: "confirmed",
    },
    {
      id: "mock-2",
      summary: "Lunch with Alice",
      description: "At the Italian place downtown",
      location: "Mario's Restaurant",
      start: { dateTime: new Date(now + 14_400_000).toISOString() },
      end: { dateTime: new Date(now + 18_000_000).toISOString() },
      status: "confirmed",
    },
    {
      id: "mock-3",
      summary: "Project Review",
      description: "Quarterly review of the ChatBridge project",
      start: { dateTime: new Date(now + 86_400_000).toISOString() },
      end: { dateTime: new Date(now + 90_000_000).toISOString() },
      status: "confirmed",
    },
    {
      id: "mock-4",
      summary: "Dentist Appointment",
      location: "123 Health St",
      start: { dateTime: new Date(now + 172_800_000).toISOString() },
      end: { dateTime: new Date(now + 176_400_000).toISOString() },
      status: "confirmed",
    },
    {
      id: "mock-5",
      summary: "Coffee Chat with Bob",
      location: "Blue Bottle Coffee",
      start: { dateTime: new Date(now + 7_200_000).toISOString() },
      end: { dateTime: new Date(now + 9_000_000).toISOString() },
      status: "confirmed",
    },
  ];
}

// ---------------------------------------------------------------------------
// List events
// ---------------------------------------------------------------------------

export async function listEvents(
  accessToken: string,
  options?: { maxResults?: number; timeMin?: string; timeMax?: string }
): Promise<CalendarEvent[]> {
  if (!accessToken) {
    return buildMockEvents();
  }

  const params = new URLSearchParams({
    orderBy: "startTime",
    singleEvents: "true",
    maxResults: String(options?.maxResults ?? 10),
    timeMin: options?.timeMin ?? new Date().toISOString(),
  });

  if (options?.timeMax) {
    params.set("timeMax", options.timeMax);
  }

  const res = await fetch(
    `${GOOGLE_API_BASE}/calendars/primary/events?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Calendar API error (${res.status}): ${text}`);
  }

  const data = (await res.json()) as { items?: CalendarEvent[] };
  return data.items ?? [];
}

// ---------------------------------------------------------------------------
// Create event
// ---------------------------------------------------------------------------

export async function createEvent(
  accessToken: string,
  event: {
    summary: string;
    description?: string;
    startTime: string;
    endTime: string;
    location?: string;
  }
): Promise<CalendarEvent> {
  if (!accessToken) {
    const mockEvent: CalendarEvent = {
      id: `mock-${Date.now()}`,
      summary: event.summary,
      description: event.description,
      location: event.location,
      start: { dateTime: event.startTime },
      end: { dateTime: event.endTime },
      status: "confirmed",
    };
    return mockEvent;
  }

  const body = {
    summary: event.summary,
    description: event.description,
    location: event.location,
    start: { dateTime: event.startTime },
    end: { dateTime: event.endTime },
  };

  const res = await fetch(
    `${GOOGLE_API_BASE}/calendars/primary/events`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Calendar API error (${res.status}): ${text}`);
  }

  return (await res.json()) as CalendarEvent;
}

// ---------------------------------------------------------------------------
// Delete event
// ---------------------------------------------------------------------------

export async function deleteEvent(
  accessToken: string,
  eventId: string
): Promise<void> {
  if (!accessToken) {
    // Mock mode — just return without error
    return;
  }

  const res = await fetch(
    `${GOOGLE_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Calendar API error (${res.status}): ${text}`);
  }
}
