import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  // TODO: Fetch events from Google Calendar API
  return new Response(
    JSON.stringify({ error: "Events endpoint not yet implemented" }),
    {
      status: 501,
      headers: { "Content-Type": "application/json" },
    }
  );
}
