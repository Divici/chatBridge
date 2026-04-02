"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface OAuthConnectPromptProps {
  provider: string;
  providerName: string;
  onConnected?: () => void;
}

const PROVIDER_CONFIG: Record<string, { authUrl: string; icon: string }> = {
  google: {
    authUrl: "/api/auth/google",
    icon: "G",
  },
};

export function OAuthConnectPrompt({
  provider,
  providerName,
  onConnected,
}: OAuthConnectPromptProps) {
  const [status, setStatus] = useState<"idle" | "pending" | "connected" | "error">("idle");

  const handleConnect = useCallback(() => {
    const config = PROVIDER_CONFIG[provider];
    if (!config) return;

    setStatus("pending");

    // Open popup for OAuth flow
    const width = 500;
    const height = 600;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    window.open(
      config.authUrl,
      "oauth_popup",
      `width=${width},height=${height},left=${left},top=${top},popup=yes`
    );
  }, [provider]);

  // Listen for postMessage from OAuth popup
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "oauth_callback") return;
      if (event.data.provider !== provider) return;

      if (event.data.status === "success") {
        setStatus("connected");
        onConnected?.();
      } else {
        setStatus("error");
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [provider, onConnected]);

  if (status === "connected") {
    return (
      <Card className="mx-auto my-3 max-w-md border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950">
        <CardContent className="flex items-center gap-3 p-4">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
          <p className="text-sm text-green-800 dark:text-green-200">
            {providerName} account connected! You can now use {providerName} features.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto my-3 max-w-md">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div className="space-y-1">
            <p className="text-sm font-medium">
              Connect your {providerName} account
            </p>
            <p className="text-xs text-muted-foreground">
              This feature requires access to your {providerName} account. Your
              credentials are stored securely on the server and never shared with
              third-party plugins.
            </p>
          </div>
        </div>
        <Button
          onClick={handleConnect}
          disabled={status === "pending"}
          size="sm"
          className="self-end"
        >
          {status === "pending" ? (
            "Waiting for authorization..."
          ) : status === "error" ? (
            <>
              <ExternalLink className="h-3.5 w-3.5" />
              Retry connection
            </>
          ) : (
            <>
              <ExternalLink className="h-3.5 w-3.5" />
              Connect {providerName}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
