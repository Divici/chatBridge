import { createServerClient } from "@/lib/supabase/server";
import { createAppSession } from "@/lib/db/app-sessions";

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { conversationId, pluginId } = await request.json();

  if (!conversationId || !pluginId) {
    return new Response("conversationId and pluginId are required", {
      status: 400,
    });
  }

  const session = await createAppSession(conversationId, pluginId);
  return Response.json(session);
}
