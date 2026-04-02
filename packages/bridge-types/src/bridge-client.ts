import { ShellToPluginMessageType, PluginToShellMessageType } from "./constants.js";
import type { BridgeInit } from "./shell-to-plugin.js";
import { ShellToPluginMessageSchema } from "./shell-to-plugin.js";

interface BridgeClientOptions {
  pluginId: string;
  onInit?: (payload: BridgeInit["payload"]) => void;
  onDestroy?: () => void;
}

export class BridgeClient {
  private pluginId: string;
  private parentOrigin: string | null = null;
  private options: BridgeClientOptions;

  constructor(options: BridgeClientOptions) {
    this.pluginId = options.pluginId;
    this.options = options;
    this.handleMessage = this.handleMessage.bind(this);

    if (typeof window !== "undefined") {
      window.addEventListener("message", this.handleMessage);
      // Signal ready
      this.sendToParent({
        type: PluginToShellMessageType.BRIDGE_READY,
        payload: { pluginId: this.pluginId },
      });
    }
  }

  private handleMessage(event: MessageEvent) {
    const result = ShellToPluginMessageSchema.safeParse(event.data);
    if (!result.success) return;

    // Remember parent origin for future messages
    this.parentOrigin = event.origin;

    const message = result.data;

    switch (message.type) {
      case ShellToPluginMessageType.BRIDGE_INIT:
        this.options.onInit?.(message.payload);
        break;
      case ShellToPluginMessageType.BRIDGE_DESTROY:
        this.options.onDestroy?.();
        this.destroy();
        break;
    }
  }

  sendStateUpdate(state: Record<string, unknown>, summary?: string) {
    this.sendToParent({
      type: PluginToShellMessageType.BRIDGE_STATE_UPDATE,
      payload: { state, summary },
    });
  }

  sendCompletion(result: unknown, summary?: string) {
    this.sendToParent({
      type: PluginToShellMessageType.BRIDGE_COMPLETION,
      payload: { result, summary },
    });
  }

  sendError(code: string, message: string, details?: unknown) {
    this.sendToParent({
      type: PluginToShellMessageType.BRIDGE_ERROR,
      payload: { code, message, details },
    });
  }

  sendResize(height: number, width?: number) {
    this.sendToParent({
      type: PluginToShellMessageType.BRIDGE_RESIZE,
      payload: { height, width },
    });
  }

  private sendToParent(message: unknown) {
    if (typeof window === "undefined") return;
    // Use "*" for the target origin since we're in a sandboxed iframe
    // (sandboxed iframes without allow-same-origin have a null origin)
    window.parent.postMessage(message, "*");
  }

  destroy() {
    if (typeof window !== "undefined") {
      window.removeEventListener("message", this.handleMessage);
    }
  }
}
