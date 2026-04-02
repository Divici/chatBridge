import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  // TODO: Fetch weather data from OpenWeatherMap API
  const { searchParams } = new URL(request.url);
  const location = searchParams.get("location");

  return new Response(
    JSON.stringify({ error: "Weather endpoint not yet implemented", location }),
    {
      status: 501,
      headers: { "Content-Type": "application/json" },
    }
  );
}
