"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "ai/react";
import { MessageList } from "./message-list";
import { ChatInput } from "./chat-input";
import { PluginPanel, type PluginPanelHandle } from "./plugin-panel";
import { ResizeHandle } from "./resize-handle";
import { getPluginForTool } from "@/lib/plugins/client-registry";
import type { Message } from "@/types/database";

const MIN_CHAT_WIDTH_PX = 360;

interface ActivePlugin {
  pluginId: string;
  pluginUrl: string;
  pluginName: string;
  sessionId: string;
}

interface PluginState {
  pluginId: string;
  state: Record<string, unknown>;
  summary?: string;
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
  const pluginRefs = useRef<Map<string, PluginPanelHandle>>(new Map());

  const stableInitialMessages = useMemo(
    () =>
      initialMessages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant" | "system",
        content: m.content,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversationId]
  );

  const { messages, input, handleInputChange, handleSubmit, isLoading, error } =
    useChat({
      api: "/api/chat",
      body: { conversationId },
      initialMessages: stableInitialMessages,
    });

  // Collect live state from all active plugin iframes
  const collectPluginStates = useCallback(async (): Promise<PluginState[]> => {
    const states: PluginState[] = [];
    const promises = Array.from(pluginRefs.current.entries()).map(
      async ([pluginId, handle]) => {
        const result = await handle.requestState();
        if (result) {
          states.push({
            pluginId,
            state: result.state,
            summary: result.summary,
          });
        }
      }
    );
    await Promise.all(promises);
    return states;
  }, []);

  // Custom submit that fetches plugin states first, then sends the message
  const handleChatSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!input.trim() || isLoading) return;

      // Request fresh state from all active plugins before sending
      const pluginStates = await collectPluginStates();

      // Submit with plugin states attached in the body
      // The body here merges with the hook-level body ({ conversationId })
      handleSubmit(e, {
        body: {
          pluginStates: pluginStates.length > 0 ? pluginStates : undefined,
        },
      });
    },
    [input, isLoading, collectPluginStates, handleSubmit, conversationId]
  );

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
          });
      }
    }
  }, [messages, conversationId, closedPlugins]);

  const handlePluginClose = useCallback((pluginId: string) => {
    mountedPluginIds.current.delete(pluginId);
    pluginRefs.current.delete(pluginId);
    setClosedPlugins((prev) => new Set(prev).add(pluginId));
    setActivePlugins((prev) => prev.filter((p) => p.pluginId !== pluginId));
  }, []);

  const setPluginRef = useCallback(
    (pluginId: string) => (handle: PluginPanelHandle | null) => {
      if (handle) {
        pluginRefs.current.set(pluginId, handle);
      } else {
        pluginRefs.current.delete(pluginId);
      }
    },
    []
  );

  const hasActivePlugins = activePlugins.length > 0;
  const containerRef = useRef<HTMLDivElement>(null);
  const [pluginWidth, setPluginWidth] = useState<number | null>(null);

  // Initialize plugin width to 50% of container when first plugin mounts
  useEffect(() => {
    if (hasActivePlugins && pluginWidth === null && containerRef.current) {
      setPluginWidth(Math.floor(containerRef.current.offsetWidth * 0.5));
    }
    if (!hasActivePlugins) {
      setPluginWidth(null);
    }
  }, [hasActivePlugins, pluginWidth]);

  const handleResize = useCallback(
    (deltaX: number) => {
      // Dragging right makes plugin smaller, dragging left makes it bigger
      setPluginWidth((prev) => {
        if (prev === null || !containerRef.current) return prev;
        const containerWidth = containerRef.current.offsetWidth;
        const next = prev - deltaX;
        const minPlugin = 200;
        const maxPlugin = containerWidth - MIN_CHAT_WIDTH_PX;
        return Math.max(minPlugin, Math.min(maxPlugin, next));
      });
    },
    []
  );

  return (
    <div ref={containerRef} className="flex h-full">
      {/* Left column: chat — takes remaining space */}
      <div
        className="flex flex-col min-w-0 flex-1"
        style={hasActivePlugins ? { minWidth: MIN_CHAT_WIDTH_PX } : undefined}
      >
        <div className="flex-1 min-h-0 overflow-y-auto">
          <MessageList messages={messages} isLoading={isLoading} />
        </div>
        <ChatInput
          input={input}
          onInputChange={handleInputChange}
          onSubmit={handleChatSubmit}
          isLoading={isLoading}
        />
        {error && (
          <div className="px-4 py-2 text-sm text-destructive">
            Error: {error.message}
          </div>
        )}
      </div>

      {/* Resize handle */}
      {hasActivePlugins && <ResizeHandle onResize={handleResize} />}

      {/* Right column: plugin panels — fixed width, resizable, full height */}
      {hasActivePlugins && (
        <div
          className="flex flex-col h-full overflow-hidden"
          style={{ width: pluginWidth ?? "50%", flexShrink: 0 }}
        >
          {activePlugins.map((plugin) => (
            <PluginPanel
              key={plugin.pluginId}
              ref={setPluginRef(plugin.pluginId)}
              pluginId={plugin.pluginId}
              pluginUrl={plugin.pluginUrl}
              pluginName={plugin.pluginName}
              conversationId={conversationId}
              userId={userId}
              sessionId={plugin.sessionId}
              onClose={() => handlePluginClose(plugin.pluginId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
