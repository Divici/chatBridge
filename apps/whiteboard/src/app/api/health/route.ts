import { jsonResponse, optionsResponse } from "../cors";

export async function GET() {
  return jsonResponse({ ok: true, plugin: "whiteboard" });
}

export async function POST() {
  return jsonResponse({ ok: true, plugin: "whiteboard" });
}

export async function OPTIONS() {
  return optionsResponse();
}
