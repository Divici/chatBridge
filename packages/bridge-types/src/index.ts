// Constants
export {
  ShellToPluginMessageType,
  PluginToShellMessageType,
  SSEEventType,
  BRIDGE_TIMEOUT_MS,
} from "./constants.js";

// Shell-to-plugin messages
export {
  BridgeInitSchema,
  BridgeToolResultSchema,
  BridgeDestroySchema,
  ShellToPluginMessageSchema,
} from "./shell-to-plugin.js";
export type {
  BridgeInit,
  BridgeToolResult,
  BridgeDestroy,
  ShellToPluginMessage,
} from "./shell-to-plugin.js";

// Plugin-to-shell messages
export {
  BridgeReadySchema,
  BridgeStateUpdateSchema,
  BridgeToolRequestSchema,
  BridgeCompletionSchema,
  BridgeErrorSchema,
  BridgeResizeSchema,
  PluginToShellMessageSchema,
} from "./plugin-to-shell.js";
export type {
  BridgeReady,
  BridgeStateUpdate,
  BridgeToolRequest,
  BridgeCompletion,
  BridgeError,
  BridgeResize,
  PluginToShellMessage,
} from "./plugin-to-shell.js";

// SSE events
export {
  TokenEventSchema,
  ToolCallEventSchema,
  ToolResultEventSchema,
  MountPluginEventSchema,
  UnmountPluginEventSchema,
  ApprovalRequiredEventSchema,
  AuthRequiredEventSchema,
  ErrorEventSchema,
  DoneEventSchema,
  SSEEventSchema,
} from "./sse-events.js";
export type {
  SSEEvent,
  TokenEvent,
  ToolCallEvent,
  ToolResultEvent,
  MountPluginEvent,
  UnmountPluginEvent,
  ApprovalRequiredEvent,
  AuthRequiredEvent,
  ErrorEvent,
  DoneEvent,
} from "./sse-events.js";

// Manifest
export { PluginManifestSchema } from "./manifest.js";
export type { PluginManifest } from "./manifest.js";

// Validators
export { parseShellMessage, parsePluginMessage, parseSSEEvent } from "./validators.js";
export type { ParseResult } from "./validators.js";

// Bridge client (for plugin apps)
export { BridgeClient } from "./bridge-client.js";
