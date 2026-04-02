import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  // TODO: Process a chess move
  return new Response(
    JSON.stringify({ error: "Move endpoint not yet implemented" }),
    {
      status: 501,
      headers: { "Content-Type": "application/json" },
    }
  );
}
