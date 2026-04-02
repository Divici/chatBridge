import { createServerClient } from "@/lib/supabase/server";
import { updateAppSession } from "@/lib/db/app-sessions";
import { NextRequest } from "next/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { sessionId } = await params;
  const body = await request.json();

  await updateAppSession(sessionId, body);

  return Response.json({ ok: true });
}
