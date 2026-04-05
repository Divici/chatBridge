"use client";

import { forwardRef, useImperativeHandle, useState } from "react";
import { usePluginBridge } from "@/hooks/use-plugin-bridge";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BridgeStateUpdate } from "@chatbridge/bridge-types";

export interface PluginPanelHandle {
  requestState: () => Promise<BridgeStateUpdate["payload"] | null>;
  pluginId: string;
}

interface PluginPanelProps {
  pluginId: string;
  pluginUrl: string;
  pluginName: string;
  conversationId: string;
  userId: string;
  sessionId: string;
  onClose?: () => void;
  onCompletion?: (summary: string | undefined) => void;
}

export const PluginPanel = forwardRef<PluginPanelHandle, PluginPanelProps>(
  function PluginPanel(
    {
      pluginId,
      pluginUrl,
      pluginName,
      conversationId,
      userId,
      sessionId,
      onClose,
      onCompletion,
    },
    ref
  ) {
    // height is no longer used — iframe fills the container via flex
    const [hasError, setHasError] = useState(false);

    const pluginOrigin = new URL(pluginUrl).origin;

    const { iframeRef, isReady, requestState } = usePluginBridge({
      pluginId,
      pluginOrigin,
      conversationId,
      userId,
      sessionId,
      onCompletion: (payload) => {
        onCompletion?.(payload.summary ?? undefined);
      },
      onError: () => {
        setHasError(true);
      },
    });

    useImperativeHandle(ref, () => ({
      requestState,
      pluginId,
    }), [requestState, pluginId]);

    const sandboxAttr = "allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox";

    return (
      <div className="flex flex-col flex-1 overflow-hidden border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{pluginName}</span>
            {!isReady && !hasError && (
              <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
            )}
            {isReady && (
              <span className="h-2 w-2 rounded-full bg-green-500" />
            )}
          </div>
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onClose}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>

        {hasError && (
          <div className="flex h-32 items-center justify-center text-sm text-destructive">
            Failed to load {pluginName}. Please try again.
          </div>
        )}

        {!hasError && (
          <div className="flex-1 min-h-0">
            <iframe
              ref={iframeRef}
              src={pluginUrl}
              sandbox={sandboxAttr}
              style={{ width: "100%", height: "100%", border: "none", display: "block" }}
              title={`${pluginName} plugin`}
              onError={() => setHasError(true)}
            />
          </div>
        )}
      </div>
    );
  }
);
