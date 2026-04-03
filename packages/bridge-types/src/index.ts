// Constants
export {
  ShellToPluginMessageType,
  PluginToShellMessageType,
  SSEEventType,
  BRIDGE_TIMEOUT_MS,
} from "./constants";

// Shell-to-plugin messages
export {
  BridgeInitSchema,
  BridgeToolResultSchema,
  BridgeGetStateSchema,
  BridgeDestroySchema,
  ShellToPluginMessageSchema,
} from "./shell-to-plugin";
export type {
  BridgeInit,
  BridgeToolResult,
  BridgeGetState,
  BridgeDestroy,
  ShellToPluginMessage,
} from "./shell-to-plugin";

// Plugin-to-shell messages
export {
  BridgeReadySchema,
  BridgeStateUpdateSchema,
  BridgeToolRequestSchema,
  BridgeCompletionSchema,
  BridgeErrorSchema,
  BridgeResizeSchema,
  PluginToShellMessageSchema,
} from "./plugin-to-shell";
export type {
  BridgeReady,
  BridgeStateUpdate,
  BridgeToolRequest,
  BridgeCompletion,
  BridgeError,
  BridgeResize,
  PluginToShellMessage,
} from "./plugin-to-shell";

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
} from "./sse-events";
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
} from "./sse-events";

// Manifest
export { PluginManifestSchema } from "./manifest";
export type { PluginManifest } from "./manifest";

// Validators
export { parseShellMessage, parsePluginMessage, parseSSEEvent } from "./validators";
export type { ParseResult } from "./validators";

// Bridge client (for plugin apps)
export { BridgeClient } from "./bridge-client";
