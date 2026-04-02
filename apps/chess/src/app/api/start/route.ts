import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  // TODO: Initialize a new chess game
  return new Response(
    JSON.stringify({ error: "Start game endpoint not yet implemented" }),
    {
      status: 501,
      headers: { "Content-Type": "application/json" },
    }
  );
}
