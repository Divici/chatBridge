interface ConversationPageProps {
  params: Promise<{ conversationId: string }>;
}

export default async function ConversationPage({
  params,
}: ConversationPageProps) {
  const { conversationId } = await params;

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 overflow-y-auto p-4">
        {/* TODO: Message list */}
        <p className="text-muted-foreground">
          Conversation: {conversationId}
        </p>
      </div>
      <div className="border-t border-border p-4">
        {/* TODO: Message input */}
      </div>
    </div>
  );
}
