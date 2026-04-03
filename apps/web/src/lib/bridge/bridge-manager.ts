import {
  parsePluginMessage,
  ShellToPluginMessageType,
  PluginToShellMessageType,
  type ShellToPluginMessage,
  type PluginToShellMessage,
  type BridgeStateUpdate,
  type BridgeCompletion,
  type BridgeError,
  type BridgeResize,
} from "@chatbridge/bridge-types";

type MessageHandler = (message: PluginToShellMessage) => void;

interface BridgeManagerOptions {
  iframe: HTMLIFrameElement;
  pluginId: string;
  pluginOrigin: string;
  conversationId: string;
  userId: string;
  onStateUpdate?: (payload: BridgeStateUpdate["payload"]) => void;
  onCompletion?: (payload: BridgeCompletion["payload"]) => void;
  onError?: (payload: BridgeError["payload"]) => void;
  onResize?: (payload: BridgeResize["payload"]) => void;
  onReady?: () => void;
}

export class BridgeManager {
  private iframe: HTMLIFrameElement;
  private pluginId: string;
  private pluginOrigin: string;
  private conversationId: string;
  private userId: string;
  private handlers: MessageHandler[] = [];
  private options: BridgeManagerOptions;
  private ready = false;
  private destroyed = false;

  constructor(options: BridgeManagerOptions) {
    this.iframe = options.iframe;
    this.pluginId = options.pluginId;
    this.pluginOrigin = options.pluginOrigin;
    this.conversationId = options.conversationId;
    this.userId = options.userId;
    this.options = options;

    this.handleMessage = this.handleMessage.bind(this);
    window.addEventListener("message", this.handleMessage);
  }

  private handleMessage(event: MessageEvent) {
    if (this.destroyed) return;

    // Validate origin — sandboxed iframes without allow-same-origin
    // report origin as "null" (the string), so accept that too
    if (event.origin !== this.pluginOrigin && event.origin !== "null") return;

    // Validate and parse message
    const result = parsePluginMessage(event.data);
    if (!result.success) return;

    const message = result.data;

    switch (message.type) {
      case PluginToShellMessageType.BRIDGE_READY:
        this.ready = true;
        this.options.onReady?.();
        break;
      case PluginToShellMessageType.BRIDGE_STATE_UPDATE:
        this.options.onStateUpdate?.(message.payload);
        break;
      case PluginToShellMessageType.BRIDGE_COMPLETION:
        this.options.onCompletion?.(message.payload);
        break;
      case PluginToShellMessageType.BRIDGE_ERROR:
        this.options.onError?.(message.payload);
        break;
      case PluginToShellMessageType.BRIDGE_RESIZE:
        this.options.onResize?.(message.payload);
        break;
    }

    // Notify all generic handlers
    this.handlers.forEach((h) => h(message));
  }

  sendInit(initialState?: Record<string, unknown>) {
    this.send({
      type: ShellToPluginMessageType.BRIDGE_INIT,
      payload: {
        pluginId: this.pluginId,
        conversationId: this.conversationId,
        userId: this.userId,
        theme: document.documentElement.classList.contains("dark")
          ? "dark"
          : "light",
        initialState,
      },
    });
  }

  sendToolResult(requestId: string, result: unknown, error?: string) {
    this.send({
      type: ShellToPluginMessageType.BRIDGE_TOOL_RESULT,
      payload: { requestId, result, error },
    });
  }

  private send(message: ShellToPluginMessage) {
    if (!this.iframe.contentWindow) return;
    // Sandboxed iframes without allow-same-origin have a "null" origin,
    // so we must use "*" as the target origin for postMessage
    this.iframe.contentWindow.postMessage(message, "*");
  }

  onMessage(handler: MessageHandler) {
    this.handlers.push(handler);
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  }

  isReady() {
    return this.ready;
  }

  destroy() {
    this.destroyed = true;
    // Send destroy message to plugin
    this.send({ type: ShellToPluginMessageType.BRIDGE_DESTROY });
    window.removeEventListener("message", this.handleMessage);
    this.handlers = [];
  }
}
