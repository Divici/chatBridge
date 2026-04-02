import { createServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { data: connections } = await supabase
    .from("oauth_connections")
    .select("provider, created_at")
    .eq("user_id", user.id);

  const connectedProviders = (connections ?? []).map((c) => ({
    provider: c.provider,
    connected: true,
    connectedAt: c.created_at,
  }));

  return NextResponse.json({ connections: connectedProviders });
}
