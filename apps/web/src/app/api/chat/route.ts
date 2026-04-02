import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  // TODO: Implement SSE chat endpoint with Vercel AI SDK + OpenRouter
  const { messages } = await request.json();

  return new Response(
    JSON.stringify({ error: "Chat endpoint not yet implemented" }),
    {
      status: 501,
      headers: { "Content-Type": "application/json" },
    }
  );
}
