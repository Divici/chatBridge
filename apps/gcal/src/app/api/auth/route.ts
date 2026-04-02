import { corsJsonResponse, corsPreflightResponse } from "@/lib/cors";

export async function OPTIONS() {
  return corsPreflightResponse();
}

export async function GET() {
  return corsJsonResponse(
    {
      message:
        "OAuth is managed by the ChatBridge platform. " +
        "Use the platform's authentication flow to connect your Google account. " +
        "The platform will pass OAuth tokens to this plugin via request headers.",
      status: "stub",
    },
    { status: 200 }
  );
}
