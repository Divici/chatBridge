/**
 * Message types sent from the shell (main app) to plugins (iframes).
 */
export const ShellToPluginMessageType = {
  BRIDGE_INIT: "BRIDGE_INIT",
  BRIDGE_TOOL_RESULT: "BRIDGE_TOOL_RESULT",
  BRIDGE_GET_STATE: "BRIDGE_GET_STATE",
  BRIDGE_DESTROY: "BRIDGE_DESTROY",
} as const;

export type ShellToPluginMessageType =
  (typeof ShellToPluginMessageType)[keyof typeof ShellToPluginMessageType];

/**
 * Message types sent from plugins (iframes) to the shell (main app).
 */
export const PluginToShellMessageType = {
  BRIDGE_READY: "BRIDGE_READY",
  BRIDGE_STATE_UPDATE: "BRIDGE_STATE_UPDATE",
  BRIDGE_TOOL_REQUEST: "BRIDGE_TOOL_REQUEST",
  BRIDGE_COMPLETION: "BRIDGE_COMPLETION",
  BRIDGE_ERROR: "BRIDGE_ERROR",
  BRIDGE_RESIZE: "BRIDGE_RESIZE",
} as const;

export type PluginToShellMessageType =
  (typeof PluginToShellMessageType)[keyof typeof PluginToShellMessageType];

/**
 * SSE event types streamed from the server to the client.
 */
export const SSEEventType = {
  TOKEN: "token",
  TOOL_CALL: "tool_call",
  TOOL_RESULT: "tool_result",
  MOUNT_PLUGIN: "mount_plugin",
  UNMOUNT_PLUGIN: "unmount_plugin",
  APPROVAL_REQUIRED: "approval_required",
  AUTH_REQUIRED: "auth_required",
  ERROR: "error",
  DONE: "done",
} as const;

export type SSEEventType =
  (typeof SSEEventType)[keyof typeof SSEEventType];

/**
 * Timeout for bridge initialization handshake (ms).
 */
export const BRIDGE_TIMEOUT_MS = 5000;
