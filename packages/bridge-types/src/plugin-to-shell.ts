import { z } from "zod";
import { PluginToShellMessageType } from "./constants.js";

/**
 * BRIDGE_READY — Plugin signals it has loaded and is ready.
 */
export const BridgeReadySchema = z.object({
  type: z.literal(PluginToShellMessageType.BRIDGE_READY),
  payload: z.object({
    pluginId: z.string(),
    version: z.string().optional(),
  }),
});

export type BridgeReady = z.infer<typeof BridgeReadySchema>;

/**
 * BRIDGE_STATE_UPDATE — Plugin sends updated state to the shell.
 */
export const BridgeStateUpdateSchema = z.object({
  type: z.literal(PluginToShellMessageType.BRIDGE_STATE_UPDATE),
  payload: z.object({
    state: z.record(z.unknown()),
    summary: z.string().optional(),
  }),
});

export type BridgeStateUpdate = z.infer<typeof BridgeStateUpdateSchema>;

/**
 * BRIDGE_TOOL_REQUEST — Plugin requests the shell invoke a tool.
 */
export const BridgeToolRequestSchema = z.object({
  type: z.literal(PluginToShellMessageType.BRIDGE_TOOL_REQUEST),
  payload: z.object({
    requestId: z.string(),
    tool: z.string(),
    args: z.record(z.unknown()),
  }),
});

export type BridgeToolRequest = z.infer<typeof BridgeToolRequestSchema>;

/**
 * BRIDGE_COMPLETION — Plugin signals it has finished its task.
 */
export const BridgeCompletionSchema = z.object({
  type: z.literal(PluginToShellMessageType.BRIDGE_COMPLETION),
  payload: z.object({
    result: z.unknown(),
    summary: z.string().optional(),
  }),
});

export type BridgeCompletion = z.infer<typeof BridgeCompletionSchema>;

/**
 * BRIDGE_ERROR — Plugin reports an error.
 */
export const BridgeErrorSchema = z.object({
  type: z.literal(PluginToShellMessageType.BRIDGE_ERROR),
  payload: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type BridgeError = z.infer<typeof BridgeErrorSchema>;

/**
 * BRIDGE_RESIZE — Plugin requests a size change.
 */
export const BridgeResizeSchema = z.object({
  type: z.literal(PluginToShellMessageType.BRIDGE_RESIZE),
  payload: z.object({
    width: z.number().optional(),
    height: z.number(),
  }),
});

export type BridgeResize = z.infer<typeof BridgeResizeSchema>;

/**
 * Union of all plugin-to-shell messages.
 */
export const PluginToShellMessageSchema = z.discriminatedUnion("type", [
  BridgeReadySchema,
  BridgeStateUpdateSchema,
  BridgeToolRequestSchema,
  BridgeCompletionSchema,
  BridgeErrorSchema,
  BridgeResizeSchema,
]);

export type PluginToShellMessage = z.infer<typeof PluginToShellMessageSchema>;
