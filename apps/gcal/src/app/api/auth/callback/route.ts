import { NextRequest } from "next/server";
import { corsJsonResponse, corsPreflightResponse } from "@/lib/cors";

export async function OPTIONS() {
  return corsPreflightResponse();
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  return corsJsonResponse(
    {
      message:
        "OAuth callback is managed by the ChatBridge platform. " +
        "This endpoint is a stub for future standalone mode. " +
        "The platform handles code exchange and token storage.",
      codeReceived: !!code,
      status: "stub",
    },
    { status: 200 }
  );
}
