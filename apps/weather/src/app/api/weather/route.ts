import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentWeather } from "@/lib/weather-service";

const RequestSchema = z.object({
  location: z.string().min(1, "Location is required"),
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400, headers: corsHeaders }
      );
    }

    const weather = await getCurrentWeather(parsed.data.location);
    return NextResponse.json(weather, { headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch weather";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
