import { createServerClient } from "@/lib/supabase/server";
import type { Message, MessageRole } from "@/types/database";

export async function saveMessage(
  conversationId: string,
  role: MessageRole,
  content: string,
  metadata: Record<string, unknown> = {}
): Promise<Message> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      role,
      content,
      metadata,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to save message: ${error.message}`);
  }

  return data as Message;
}

export async function getMessages(
  conversationId: string
): Promise<Message[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to get messages: ${error.message}`);
  }

  return (data ?? []) as Message[];
}
