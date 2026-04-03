"use client";

import { useState } from "react";
import { usePluginBridge } from "@/hooks/use-plugin-bridge";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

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

export function PluginPanel({
  pluginId,
  pluginUrl,
  pluginName,
  conversationId,
  userId,
  sessionId,
  onClose,
  onCompletion,
}: PluginPanelProps) {
  const [height, setHeight] = useState(400);
  const [hasError, setHasError] = useState(false);

  // Derive origin from URL
  const pluginOrigin = new URL(pluginUrl).origin;

  const { iframeRef, isReady } = usePluginBridge({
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

  // Sandbox attributes: allow-same-origin is required for Next.js hydration
  // and postMessage origin identification inside the iframe.
  // Security is maintained because each plugin runs on a separate origin.
  const sandboxAttr = "allow-scripts allow-forms allow-same-origin";

  return (
    <div className="my-2 overflow-hidden rounded-lg border border-border bg-card">
      {/* Header */}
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

      {/* Error state */}
      {hasError && (
        <div className="flex h-32 items-center justify-center text-sm text-destructive">
          Failed to load {pluginName}. Please try again.
        </div>
      )}

      {/* iframe */}
      {!hasError && (
        <iframe
          ref={iframeRef}
          src={pluginUrl}
          sandbox={sandboxAttr}
          style={{ width: "100%", height: `${height}px`, border: "none" }}
          title={`${pluginName} plugin`}
          onError={() => setHasError(true)}
        />
      )}
    </div>
  );
}
