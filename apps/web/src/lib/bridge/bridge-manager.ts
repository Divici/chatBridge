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

let stateRequestId = 0;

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
  private stateResolvers = new Map<string, (payload: BridgeStateUpdate["payload"]) => void>();
  private lastState: BridgeStateUpdate["payload"] | null = null;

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

    if (event.origin !== this.pluginOrigin && event.origin !== "null") return;

    const result = parsePluginMessage(event.data);
    if (!result.success) return;

    const message = result.data;

    switch (message.type) {
      case PluginToShellMessageType.BRIDGE_READY:
        this.ready = true;
        this.options.onReady?.();
        break;
      case PluginToShellMessageType.BRIDGE_STATE_UPDATE:
        this.lastState = message.payload;
        this.options.onStateUpdate?.(message.payload);
        // Resolve any pending state requests
        for (const [, resolve] of this.stateResolvers) {
          resolve(message.payload);
        }
        this.stateResolvers.clear();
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

    this.handlers.forEach((h) => h(message));
  }

  /**
   * Request the plugin's current state. Returns a promise that resolves
   * when the plugin responds with BRIDGE_STATE_UPDATE.
   */
  requestState(timeoutMs = 3000): Promise<BridgeStateUpdate["payload"] | null> {
    if (!this.ready) return Promise.resolve(this.lastState);

    const id = `state-${++stateRequestId}`;

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.stateResolvers.delete(id);
        resolve(this.lastState); // Fall back to last known state
      }, timeoutMs);

      this.stateResolvers.set(id, (payload) => {
        clearTimeout(timer);
        resolve(payload);
      });

      this.send({
        type: ShellToPluginMessageType.BRIDGE_GET_STATE,
        payload: { requestId: id },
      });
    });
  }

  getLastState(): BridgeStateUpdate["payload"] | null {
    return this.lastState;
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
    this.send({ type: ShellToPluginMessageType.BRIDGE_DESTROY });
    window.removeEventListener("message", this.handleMessage);
    this.handlers = [];
    this.stateResolvers.clear();
  }
}
