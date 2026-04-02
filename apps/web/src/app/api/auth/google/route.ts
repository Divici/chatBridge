import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getGoogleAuthUrl } from "@/lib/oauth/google";
import { cookies } from "next/headers";

export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Generate state param for CSRF protection
  const state = crypto.randomUUID();

  // Store state in cookie so we can validate it on callback
  const cookieStore = await cookies();
  cookieStore.set("oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600, // 10 minutes
    path: "/",
  });

  const authUrl = getGoogleAuthUrl(state);
  return NextResponse.redirect(authUrl);
}
