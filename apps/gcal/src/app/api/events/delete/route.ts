import { NextRequest } from "next/server";
import { z } from "zod";
import { deleteEvent } from "@/lib/calendar-service";
import { corsJsonResponse, corsPreflightResponse } from "@/lib/cors";

const DeleteEventSchema = z.object({
  eventId: z.string().min(1, "Event ID is required"),
});

function extractToken(request: NextRequest): string {
  const auth = request.headers.get("authorization") ?? "";
  return auth.startsWith("Bearer ") ? auth.slice(7) : "";
}

export async function OPTIONS() {
  return corsPreflightResponse();
}

export async function POST(request: NextRequest) {
  try {
    const token = extractToken(request);
    const body = await request.json();
    const parsed = DeleteEventSchema.safeParse(body);

    if (!parsed.success) {
      return corsJsonResponse(
        { error: "Validation error", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await deleteEvent(token, parsed.data.eventId);
    return corsJsonResponse({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return corsJsonResponse({ error: message }, { status: 500 });
  }
}
