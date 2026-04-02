import { NextRequest } from "next/server";
import { listEvents } from "@/lib/calendar-service";
import { corsJsonResponse, corsPreflightResponse } from "@/lib/cors";

function extractToken(request: NextRequest): string {
  const auth = request.headers.get("authorization") ?? "";
  return auth.startsWith("Bearer ") ? auth.slice(7) : "";
}

export async function OPTIONS() {
  return corsPreflightResponse();
}

export async function GET(request: NextRequest) {
  try {
    const token = extractToken(request);
    const { searchParams } = new URL(request.url);

    const events = await listEvents(token, {
      maxResults: Number(searchParams.get("maxResults")) || undefined,
      timeMin: searchParams.get("timeMin") ?? undefined,
      timeMax: searchParams.get("timeMax") ?? undefined,
    });

    return corsJsonResponse({ events });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return corsJsonResponse({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = extractToken(request);
    const body = (await request.json()) as {
      maxResults?: number;
      timeMin?: string;
      timeMax?: string;
    };

    const events = await listEvents(token, {
      maxResults: body.maxResults,
      timeMin: body.timeMin,
      timeMax: body.timeMax,
    });

    return corsJsonResponse({ events });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return corsJsonResponse({ error: message }, { status: 500 });
  }
}
