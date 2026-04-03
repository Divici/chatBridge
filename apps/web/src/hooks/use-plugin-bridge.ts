"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { BridgeManager } from "@/lib/bridge/bridge-manager";
import type {
  BridgeStateUpdate,
  BridgeCompletion,
  BridgeError,
} from "@chatbridge/bridge-types";

interface UsePluginBridgeOptions {
  pluginId: string;
  pluginOrigin: string;
  conversationId: string;
  userId: string;
  sessionId: string;
  onStateUpdate?: (payload: BridgeStateUpdate["payload"]) => void;
  onCompletion?: (payload: BridgeCompletion["payload"]) => void;
  onError?: (payload: BridgeError["payload"]) => void;
}

export function usePluginBridge(options: UsePluginBridgeOptions) {
  const bridgeRef = useRef<BridgeManager | null>(null);
  const [isReady, setIsReady] = useState(false);

  const iframeRef = useCallback(
    (iframe: HTMLIFrameElement | null) => {
      if (bridgeRef.current) {
        bridgeRef.current.destroy();
        bridgeRef.current = null;
        setIsReady(false);
      }

      if (!iframe) return;

      const bridge = new BridgeManager({
        iframe,
        pluginId: options.pluginId,
        pluginOrigin: options.pluginOrigin,
        conversationId: options.conversationId,
        userId: options.userId,
        onReady: () => {
          setIsReady(true);
          bridge.sendInit();
        },
        onStateUpdate: async (payload) => {
          await fetch(`/api/sessions/${options.sessionId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              app_state: payload.state,
              context_summary: payload.summary,
            }),
          });
          options.onStateUpdate?.(payload);
        },
        onCompletion: async (payload) => {
          await fetch(`/api/sessions/${options.sessionId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "completed",
              context_summary: payload.summary,
            }),
          });
          options.onCompletion?.(payload);
        },
        onError: (payload) => {
          options.onError?.(payload);
        },
      });

      bridgeRef.current = bridge;
    },
    [
      options.pluginId,
      options.pluginOrigin,
      options.conversationId,
      options.userId,
      options.sessionId,
    ]
  );

  // Request current state from the plugin iframe
  const requestState = useCallback(async () => {
    if (!bridgeRef.current) return null;
    return bridgeRef.current.requestState();
  }, []);

  useEffect(() => {
    return () => {
      bridgeRef.current?.destroy();
    };
  }, []);

  return { iframeRef, isReady, bridge: bridgeRef, requestState };
}
