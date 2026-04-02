"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useChat } from "ai/react";
import { MessageList } from "./message-list";
import { ChatInput } from "./chat-input";
import { PluginPanel } from "./plugin-panel";
import { getPluginForTool } from "@/lib/plugins/client-registry";
import type { Message } from "@/types/database";

interface ActivePlugin {
  pluginId: string;
  pluginUrl: string;
  pluginName: string;
  sessionId: string;
}

interface ChatContainerProps {
  conversationId: string;
  userId: string;
  initialMessages: Message[];
}

export function ChatContainer({
  conversationId,
  userId,
  initialMessages,
}: ChatContainerProps) {
  const [activePlugins, setActivePlugins] = useState<ActivePlugin[]>([]);
  const mountedPluginIds = useRef(new Set<string>());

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

  // Scan messages for plugin tool calls and mount corresponding panels
  useEffect(() => {
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      const parts = msg.toolInvocations ?? [];
      for (const invocation of parts) {
        const plugin = getPluginForTool(invocation.toolName);
        if (!plugin) continue;
        if (mountedPluginIds.current.has(plugin.id)) continue;

        mountedPluginIds.current.add(plugin.id);
        setActivePlugins((prev) => [
          ...prev,
          {
            pluginId: plugin.id,
            pluginUrl: plugin.url,
            pluginName: plugin.name,
            // Use conversation + plugin as a session key for now
            sessionId: `${conversationId}:${plugin.id}`,
          },
        ]);
      }
    }
  }, [messages, conversationId]);

  const handlePluginClose = useCallback((pluginId: string) => {
    mountedPluginIds.current.delete(pluginId);
    setActivePlugins((prev) => prev.filter((p) => p.pluginId !== pluginId));
  }, []);

  return (
    <div className="flex h-full flex-col">
      <MessageList messages={messages} isLoading={isLoading} />

      {/* Active plugin panels */}
      {activePlugins.map((plugin) => (
        <PluginPanel
          key={plugin.pluginId}
          pluginId={plugin.pluginId}
          pluginUrl={plugin.pluginUrl}
          pluginName={plugin.pluginName}
          conversationId={conversationId}
          userId={userId}
          sessionId={plugin.sessionId}
          onClose={() => handlePluginClose(plugin.pluginId)}
        />
      ))}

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
