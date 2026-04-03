"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  const [closedPlugins, setClosedPlugins] = useState<Set<string>>(new Set());

  // Memoize initial messages so useChat only initializes once per conversation
  // and doesn't reset when the server component re-renders
  const stableInitialMessages = useMemo(
    () =>
      initialMessages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
      })),
    // Only recompute when conversation changes, not on every re-render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversationId]
  );

  const { messages, input, handleInputChange, handleSubmit, isLoading, error } =
    useChat({
      api: "/api/chat",
      body: { conversationId },
      initialMessages: stableInitialMessages,
    });

  // Scan streaming messages for plugin tool calls and mount panels
  useEffect(() => {
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      const parts = msg.toolInvocations ?? [];
      for (const invocation of parts) {
        const plugin = getPluginForTool(invocation.toolName);
        if (!plugin) continue;
        if (mountedPluginIds.current.has(plugin.id)) continue;
        if (closedPlugins.has(plugin.id)) continue;

        mountedPluginIds.current.add(plugin.id);

        // Create a real app session in the DB, then mount the plugin
        fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId,
            pluginId: plugin.id,
          }),
        })
          .then((res) => res.json())
          .then((session) => {
            setActivePlugins((prev) => {
              if (prev.some((p) => p.pluginId === plugin.id)) return prev;
              return [
                ...prev,
                {
                  pluginId: plugin.id,
                  pluginUrl: plugin.url,
                  pluginName: plugin.name,
                  sessionId: session.id,
                },
              ];
            });
          })
          .catch((err) => {
            console.error("Failed to create app session:", err);
            // Don't remove from mountedPluginIds — prevents infinite retry loop
          });
      }
    }
  }, [messages, conversationId, closedPlugins]);

  const handlePluginClose = useCallback((pluginId: string) => {
    mountedPluginIds.current.delete(pluginId);
    setClosedPlugins((prev) => new Set(prev).add(pluginId));
    setActivePlugins((prev) => prev.filter((p) => p.pluginId !== pluginId));
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-hidden">
        <MessageList messages={messages} isLoading={isLoading} />
      </div>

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
