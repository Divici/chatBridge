import { streamText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { createServerClient } from "@/lib/supabase/server";
import { saveMessage } from "@/lib/db/messages";
import { updateConversationTitle } from "@/lib/db/conversations";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY!,
});

export async function POST(request: Request) {
  // 1. Auth check
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  // 2. Parse request body
  // The `useChat` hook from ai/react sends: { messages: CoreMessage[], ...body }
  // We also pass conversationId in the body
  const { messages, conversationId } = await request.json();

  if (!conversationId) {
    return new Response("conversationId is required", { status: 400 });
  }

  // 3. Save the latest user message to DB
  const lastMessage = messages[messages.length - 1];
  if (lastMessage?.role === "user") {
    await saveMessage(conversationId, "user", lastMessage.content);

    // Auto-generate title from first user message
    if (
      messages.filter((m: { role: string }) => m.role === "user").length === 1
    ) {
      const title = lastMessage.content.substring(0, 100);
      await updateConversationTitle(conversationId, title);
    }
  }

  // 4. Stream response
  const result = streamText({
    model: openrouter("anthropic/claude-sonnet-4-20250514"),
    system:
      "You are ChatBridge, a helpful AI assistant. Be concise and helpful. Format responses in markdown when appropriate.",
    messages,
    onFinish: async ({ text }) => {
      // 5. Save assistant response to DB
      await saveMessage(conversationId, "assistant", text);
    },
  });

  // 6. Return streaming response
  return result.toDataStreamResponse();
}
