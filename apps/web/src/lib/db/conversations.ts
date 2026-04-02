import { createServerClient } from "@/lib/supabase/server";
import type { Conversation } from "@/types/database";

export async function createConversation(
  title: string = "New conversation"
): Promise<Conversation> {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Authentication required to create a conversation");
  }

  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: user.id, title })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create conversation: ${error.message}`);
  }

  return data as Conversation;
}

export async function listConversations(): Promise<Conversation[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to list conversations: ${error.message}`);
  }

  return (data ?? []) as Conversation[];
}

export async function getConversation(id: string): Promise<Conversation> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    throw new Error(`Failed to get conversation: ${error.message}`);
  }

  return data as Conversation;
}

export async function deleteConversation(id: string): Promise<void> {
  const supabase = await createServerClient();

  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Failed to delete conversation: ${error.message}`);
  }
}

export async function updateConversationTitle(
  id: string,
  title: string
): Promise<Conversation> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("conversations")
    .update({ title })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update conversation title: ${error.message}`);
  }

  return data as Conversation;
}
