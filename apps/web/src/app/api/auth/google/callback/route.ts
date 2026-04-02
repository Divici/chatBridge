import { NextRequest } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { exchangeCodeForTokens, saveTokens } from "@/lib/oauth/google";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  // Google returned an error (e.g. user denied access)
  if (error) {
    return new Response(popupResponseHtml("error", "OAuth authorization was denied."), {
      headers: { "Content-Type": "text/html" },
    });
  }

  if (!code || !state) {
    return new Response(popupResponseHtml("error", "Missing code or state parameter."), {
      headers: { "Content-Type": "text/html" },
    });
  }

  // Validate state against cookie for CSRF protection
  const cookieStore = await cookies();
  const storedState = cookieStore.get("oauth_state")?.value;

  if (!storedState || storedState !== state) {
    return new Response(popupResponseHtml("error", "Invalid state parameter."), {
      headers: { "Content-Type": "text/html" },
    });
  }

  // Clear the state cookie
  cookieStore.delete("oauth_state");

  // Get the authenticated user
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response(popupResponseHtml("error", "Not authenticated."), {
      headers: { "Content-Type": "text/html" },
    });
  }

  try {
    // Exchange authorization code for tokens
    const tokens = await exchangeCodeForTokens(code);

    // Save tokens to database
    await saveTokens(user.id, "google", {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_in: tokens.expires_in,
    });

    return new Response(popupResponseHtml("success", "Google account connected!"), {
      headers: { "Content-Type": "text/html" },
    });
  } catch {
    return new Response(popupResponseHtml("error", "Failed to exchange authorization code."), {
      headers: { "Content-Type": "text/html" },
    });
  }
}

/**
 * Returns an HTML page that sends a postMessage to the parent window
 * and closes the popup.
 */
function popupResponseHtml(status: "success" | "error", message: string): string {
  return `<!DOCTYPE html>
<html>
<head><title>OAuth Callback</title></head>
<body>
  <p>${message}</p>
  <script>
    if (window.opener) {
      window.opener.postMessage(
        { type: "oauth_callback", provider: "google", status: "${status}", message: "${message}" },
        window.location.origin
      );
      window.close();
    } else {
      // If not in a popup, redirect to chat
      window.location.href = "/chat";
    }
  </script>
</body>
</html>`;
}
