import { z } from "zod";
import { ShellToPluginMessageType } from "./constants.js";

/**
 * BRIDGE_INIT — Shell tells the plugin to initialize with context.
 */
export const BridgeInitSchema = z.object({
  type: z.literal(ShellToPluginMessageType.BRIDGE_INIT),
  payload: z.object({
    pluginId: z.string(),
    conversationId: z.string(),
    userId: z.string(),
    theme: z.enum(["light", "dark"]).default("dark"),
    initialState: z.record(z.unknown()).optional(),
  }),
});

export type BridgeInit = z.infer<typeof BridgeInitSchema>;

/**
 * BRIDGE_TOOL_RESULT — Shell sends back the result of a tool call.
 */
export const BridgeToolResultSchema = z.object({
  type: z.literal(ShellToPluginMessageType.BRIDGE_TOOL_RESULT),
  payload: z.object({
    requestId: z.string(),
    result: z.unknown(),
    error: z.string().optional(),
  }),
});

export type BridgeToolResult = z.infer<typeof BridgeToolResultSchema>;

/**
 * BRIDGE_DESTROY — Shell tells the plugin to clean up.
 */
export const BridgeDestroySchema = z.object({
  type: z.literal(ShellToPluginMessageType.BRIDGE_DESTROY),
});

export type BridgeDestroy = z.infer<typeof BridgeDestroySchema>;

/**
 * Union of all shell-to-plugin messages.
 */
export const ShellToPluginMessageSchema = z.discriminatedUnion("type", [
  BridgeInitSchema,
  BridgeToolResultSchema,
  BridgeDestroySchema,
]);

export type ShellToPluginMessage = z.infer<typeof ShellToPluginMessageSchema>;
