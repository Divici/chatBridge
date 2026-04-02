"use client";

import type { Conversation } from "@/types/database";
import { ConversationItem } from "./conversation-item";

interface ConversationListProps {
  conversations: Conversation[];
}

export function ConversationList({ conversations }: ConversationListProps) {
  if (conversations.length === 0) {
    return (
      <p className="px-2 py-4 text-center text-sm text-muted-foreground">
        No conversations yet
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {conversations.map((conversation) => (
        <ConversationItem key={conversation.id} conversation={conversation} />
      ))}
    </div>
  );
}
