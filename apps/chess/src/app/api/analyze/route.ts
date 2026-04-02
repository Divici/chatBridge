import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  // TODO: Analyze chess position using OpenRouter LLM
  return new Response(
    JSON.stringify({ error: "Analyze endpoint not yet implemented" }),
    {
      status: 501,
      headers: { "Content-Type": "application/json" },
    }
  );
}
