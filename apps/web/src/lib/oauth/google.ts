import { createServerClient } from "@/lib/supabase/server";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const REDIRECT_URI = process.env.NEXT_PUBLIC_APP_URL + "/api/auth/google/callback";

export function getGoogleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/calendar",
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export async function exchangeCodeForTokens(code: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) throw new Error("Token exchange failed");
  return response.json();
}

export async function refreshAccessToken(refreshToken: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) throw new Error("Token refresh failed");
  return response.json();
}

// Get valid access token for a user+provider, refreshing if needed
export async function getAccessToken(userId: string, provider: string): Promise<string | null> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("oauth_connections")
    .select()
    .eq("user_id", userId)
    .eq("provider", provider)
    .maybeSingle();

  if (error || !data) return null;

  // Check if token is expired (with 5 min buffer)
  if (data.expires_at && new Date(data.expires_at) < new Date(Date.now() + 300000)) {
    if (data.refresh_token) {
      try {
        const tokens = await refreshAccessToken(data.refresh_token);
        // Update stored tokens
        await supabase
          .from("oauth_connections")
          .update({
            access_token: tokens.access_token,
            expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", data.id);
        return tokens.access_token;
      } catch {
        return null; // Refresh failed, user needs to re-auth
      }
    }
    return null;
  }

  return data.access_token;
}

export async function saveTokens(
  userId: string,
  provider: string,
  tokens: { access_token: string; refresh_token?: string; expires_in?: number }
) {
  const supabase = await createServerClient();
  await supabase.from("oauth_connections").upsert({
    user_id: userId,
    provider,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: tokens.expires_in
      ? new Date(Date.now() + tokens.expires_in * 1000).toISOString()
      : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,provider" });
}

export async function hasConnection(userId: string, provider: string): Promise<boolean> {
  const token = await getAccessToken(userId, provider);
  return token !== null;
}
