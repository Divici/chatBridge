"use client";

import { useChat } from "ai/react";
import { MessageList } from "./message-list";
import { ChatInput } from "./chat-input";
import type { Message } from "@/types/database";

interface ChatContainerProps {
  conversationId: string;
  initialMessages: Message[];
}

export function ChatContainer({
  conversationId,
  initialMessages,
}: ChatContainerProps) {
  const { messages, input, handleInputChange, handleSubmit, isLoading, error } =
    useChat({
      api: "/api/chat",
      body: { conversationId },
      initialMessages: initialMessages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
      })),
    });

  return (
    <div className="flex h-full flex-col">
      <MessageList messages={messages} isLoading={isLoading} />
      <ChatInput
        input={input}
        onInputChange={handleInputChange}
        onSubmit={handleSubmit}
        isLoading={isLoading}
      />
      {error && (
        <div className="px-4 py-2 text-sm text-destructive">
          Error: {error.message}
        </div>
      )}
    </div>
  );
}
