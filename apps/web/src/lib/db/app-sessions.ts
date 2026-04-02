import { createServerClient } from "@/lib/supabase/server";

export interface AppSession {
  id: string;
  conversation_id: string;
  plugin_id: string;
  user_id: string;
  status: "active" | "completed" | "error";
  app_state: Record<string, unknown>;
  context_summary: string | null;
  created_at: string;
  updated_at: string;
}

export async function createAppSession(
  conversationId: string,
  pluginId: string
): Promise<AppSession> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("app_sessions")
    .insert({
      conversation_id: conversationId,
      plugin_id: pluginId,
      user_id: user.id,
    })
    .select()
    .single();

  if (error)
    throw new Error(`Failed to create app session: ${error.message}`);
  return data as AppSession;
}

export async function getActiveSession(
  conversationId: string,
  pluginId: string
): Promise<AppSession | null> {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("app_sessions")
    .select()
    .eq("conversation_id", conversationId)
    .eq("plugin_id", pluginId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  return (data as AppSession) ?? null;
}

export async function getActiveSessions(
  conversationId: string
): Promise<AppSession[]> {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("app_sessions")
    .select()
    .eq("conversation_id", conversationId)
    .eq("status", "active");

  return (data as AppSession[]) ?? [];
}

export async function getCompletedSessions(
  conversationId: string
): Promise<AppSession[]> {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("app_sessions")
    .select()
    .eq("conversation_id", conversationId)
    .eq("status", "completed");

  return (data as AppSession[]) ?? [];
}

export async function updateAppSession(
  sessionId: string,
  updates: {
    status?: string;
    app_state?: Record<string, unknown>;
    context_summary?: string;
  }
): Promise<void> {
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("app_sessions")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", sessionId);

  if (error)
    throw new Error(`Failed to update app session: ${error.message}`);
}
