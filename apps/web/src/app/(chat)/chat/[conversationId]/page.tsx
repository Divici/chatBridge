import { getConversation } from "@/lib/db/conversations";
import { getMessages } from "@/lib/db/messages";
import { ChatContainer } from "@/components/chat/chat-container";
import { notFound } from "next/navigation";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;

  let conversation;
  try {
    conversation = await getConversation(conversationId);
  } catch {
    notFound();
  }

  if (!conversation) {
    notFound();
  }

  const messages = await getMessages(conversationId);

  return (
    <ChatContainer
      conversationId={conversationId}
      userId={conversation.user_id}
      initialMessages={messages}
    />
  );
}
