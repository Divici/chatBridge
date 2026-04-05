import { ShellToPluginMessageType, PluginToShellMessageType } from "./constants";
import type { BridgeInit } from "./shell-to-plugin";
import { ShellToPluginMessageSchema } from "./shell-to-plugin";

type StateProvider = () => { state: Record<string, unknown>; summary?: string };

interface BridgeClientOptions {
  pluginId: string;
  onInit?: (payload: BridgeInit["payload"]) => void;
  onDestroy?: () => void;
}

export class BridgeClient {
  private pluginId: string;
  private parentOrigin: string | null = null;
  private options: BridgeClientOptions;
  private stateProvider: StateProvider | null = null;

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

  /**
   * Register a callback that returns the plugin's current state.
   * Called when the shell sends BRIDGE_GET_STATE.
   */
  onGetState(provider: StateProvider) {
    this.stateProvider = provider;
  }

  private handleMessage(event: MessageEvent) {
    const result = ShellToPluginMessageSchema.safeParse(event.data);
    if (!result.success) return;

    this.parentOrigin = event.origin;
    const message = result.data;

    switch (message.type) {
      case ShellToPluginMessageType.BRIDGE_INIT:
        this.options.onInit?.(message.payload);
        break;
      case ShellToPluginMessageType.BRIDGE_GET_STATE:
        // Respond with current state
        if (this.stateProvider) {
          const { state, summary } = this.stateProvider();
          this.sendStateUpdate(state, summary);
        }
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
    window.parent.postMessage(message, "*");
  }

  destroy() {
    if (typeof window !== "undefined") {
      window.removeEventListener("message", this.handleMessage);
    }
  }
}
