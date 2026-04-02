import { NextRequest } from "next/server";
import { z } from "zod";
import { createEvent } from "@/lib/calendar-service";
import { corsJsonResponse, corsPreflightResponse } from "@/lib/cors";

const CreateEventSchema = z.object({
  summary: z.string().min(1, "Summary is required"),
  description: z.string().optional(),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  location: z.string().optional(),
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
    const parsed = CreateEventSchema.safeParse(body);

    if (!parsed.success) {
      return corsJsonResponse(
        { error: "Validation error", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const event = await createEvent(token, parsed.data);
    return corsJsonResponse(event, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return corsJsonResponse({ error: message }, { status: 500 });
  }
}
