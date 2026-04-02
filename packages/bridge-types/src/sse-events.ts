import { z } from "zod";
import { SSEEventType } from "./constants.js";

export const TokenEventSchema = z.object({
  type: z.literal(SSEEventType.TOKEN),
  data: z.object({
    token: z.string(),
  }),
});

export const ToolCallEventSchema = z.object({
  type: z.literal(SSEEventType.TOOL_CALL),
  data: z.object({
    toolCallId: z.string(),
    tool: z.string(),
    args: z.record(z.unknown()),
  }),
});

export const ToolResultEventSchema = z.object({
  type: z.literal(SSEEventType.TOOL_RESULT),
  data: z.object({
    toolCallId: z.string(),
    result: z.unknown(),
  }),
});

export const MountPluginEventSchema = z.object({
  type: z.literal(SSEEventType.MOUNT_PLUGIN),
  data: z.object({
    pluginId: z.string(),
    url: z.string().url(),
    initialState: z.record(z.unknown()).optional(),
  }),
});

export const UnmountPluginEventSchema = z.object({
  type: z.literal(SSEEventType.UNMOUNT_PLUGIN),
  data: z.object({
    pluginId: z.string(),
  }),
});

export const ApprovalRequiredEventSchema = z.object({
  type: z.literal(SSEEventType.APPROVAL_REQUIRED),
  data: z.object({
    toolCallId: z.string(),
    tool: z.string(),
    description: z.string(),
  }),
});

export const AuthRequiredEventSchema = z.object({
  type: z.literal(SSEEventType.AUTH_REQUIRED),
  data: z.object({
    provider: z.string(),
    redirectUrl: z.string().url(),
  }),
});

export const ErrorEventSchema = z.object({
  type: z.literal(SSEEventType.ERROR),
  data: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export const DoneEventSchema = z.object({
  type: z.literal(SSEEventType.DONE),
  data: z.object({
    messageId: z.string().optional(),
  }),
});

/**
 * Union of all SSE event types.
 */
export const SSEEventSchema = z.discriminatedUnion("type", [
  TokenEventSchema,
  ToolCallEventSchema,
  ToolResultEventSchema,
  MountPluginEventSchema,
  UnmountPluginEventSchema,
  ApprovalRequiredEventSchema,
  AuthRequiredEventSchema,
  ErrorEventSchema,
  DoneEventSchema,
]);

export type SSEEvent = z.infer<typeof SSEEventSchema>;
export type TokenEvent = z.infer<typeof TokenEventSchema>;
export type ToolCallEvent = z.infer<typeof ToolCallEventSchema>;
export type ToolResultEvent = z.infer<typeof ToolResultEventSchema>;
export type MountPluginEvent = z.infer<typeof MountPluginEventSchema>;
export type UnmountPluginEvent = z.infer<typeof UnmountPluginEventSchema>;
export type ApprovalRequiredEvent = z.infer<typeof ApprovalRequiredEventSchema>;
export type AuthRequiredEvent = z.infer<typeof AuthRequiredEventSchema>;
export type ErrorEvent = z.infer<typeof ErrorEventSchema>;
export type DoneEvent = z.infer<typeof DoneEventSchema>;
