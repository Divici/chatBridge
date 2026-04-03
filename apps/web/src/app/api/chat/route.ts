import { createServerClient } from "@/lib/supabase/server";
import { orchestrate } from "@/lib/orchestrator";

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { messages, conversationId, pluginStates } = await request.json();

  if (!conversationId) {
    return new Response("conversationId is required", { status: 400 });
  }

  try {
    const result = await orchestrate({
      messages,
      conversationId,
      userId: user.id,
      pluginStates,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("[chat/route] Orchestrator error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
