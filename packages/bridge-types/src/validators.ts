import { ShellToPluginMessageSchema, type ShellToPluginMessage } from "./shell-to-plugin.js";
import { PluginToShellMessageSchema, type PluginToShellMessage } from "./plugin-to-shell.js";
import { SSEEventSchema, type SSEEvent } from "./sse-events.js";

export type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * Parse and validate a shell-to-plugin message.
 */
export function parseShellMessage(data: unknown): ParseResult<ShellToPluginMessage> {
  const result = ShellToPluginMessageSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error.message };
}

/**
 * Parse and validate a plugin-to-shell message.
 */
export function parsePluginMessage(data: unknown): ParseResult<PluginToShellMessage> {
  const result = PluginToShellMessageSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error.message };
}

/**
 * Parse and validate an SSE event.
 */
export function parseSSEEvent(data: unknown): ParseResult<SSEEvent> {
  const result = SSEEventSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error.message };
}
