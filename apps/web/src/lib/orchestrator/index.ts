import { streamText, tool, jsonSchema, type CoreTool } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import {
  PLUGIN_REGISTRY,
  getPlugin,
  type PluginConfig,
} from "@/lib/plugins/registry";
import {
  getActiveSessions,
  getCompletedSessions,
} from "@/lib/db/app-sessions";
import { saveMessage } from "@/lib/db/messages";
import { updateConversationTitle } from "@/lib/db/conversations";
import { getAccessToken } from "@/lib/oauth/google";
import type { JSONSchema7 } from "@ai-sdk/provider";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY!,
});

interface OrchestratorParams {
  messages: Array<{ role: string; content: string }>;
  conversationId: string;
  userId: string;
}

/**
 * Convert a plugin's JSON Schema tool definitions into AI SDK tool objects.
 * Uses `jsonSchema()` from the AI SDK so we pass raw JSON Schema directly
 * instead of trying to dynamically construct Zod types.
 *
 * For auth-required plugins, the tool checks for a valid OAuth token before
 * executing. If no token exists, it returns an auth_required error so the
 * client can prompt the user to connect their account.
 */
function buildToolsFromPlugins(plugins: PluginConfig[], userId: string) {
  const tools: Record<string, CoreTool> = {};

  for (const plugin of plugins) {
    for (const t of plugin.tools) {
      tools[t.name] = tool({
        description: t.description,
        parameters: jsonSchema(t.parameters as JSONSchema7),
        execute: async (args) => {
          // For auth-required plugins, check for a valid access token
          if (plugin.authRequired && plugin.authProvider) {
            const accessToken = await getAccessToken(userId, plugin.authProvider);

            if (!accessToken) {
              return {
                error: "auth_required",
                provider: plugin.authProvider,
                message: `Please connect your ${plugin.name} account to use this feature.`,
              };
            }

            // Call plugin API with the OAuth access token
            const pluginUrl = plugin.url;
            const endpoint = `${pluginUrl}${t.route}`;

            try {
              const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify(args),
              });

              if (!response.ok) {
                const errorText = await response.text();
                return {
                  error: `Plugin API error: ${response.status} - ${errorText}`,
                };
              }

              return await response.json();
            } catch (error) {
              return {
                error: `Failed to call plugin: ${error instanceof Error ? error.message : "Unknown error"}`,
              };
            }
          }

          // Non-auth plugins: call directly without token
          const pluginUrl = plugin.url;
          const endpoint = `${pluginUrl}${t.route}`;

          try {
            const response = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(args),
            });

            if (!response.ok) {
              const errorText = await response.text();
              return {
                error: `Plugin API error: ${response.status} - ${errorText}`,
              };
            }

            return await response.json();
          } catch (error) {
            return {
              error: `Failed to call plugin: ${error instanceof Error ? error.message : "Unknown error"}`,
            };
          }
        },
      });
    }
  }

  return tools;
}

/**
 * Build context about active plugin sessions for the system prompt.
 */
function buildPluginContext(
  activeSessions: Array<{
    plugin_id: string;
    app_state: Record<string, unknown>;
    context_summary: string | null;
  }>,
  completedSessions: Array<{
    plugin_id: string;
    context_summary: string | null;
  }>
): string {
  const parts: string[] = [];

  for (const session of activeSessions) {
    const plugin = getPlugin(session.plugin_id);
    if (!plugin) continue;

    if (session.plugin_id === "chess" && session.app_state) {
      const fen = session.app_state.fen as string | undefined;
      const turn = session.app_state.turn as string | undefined;
      const status = session.app_state.status as string | undefined;
      parts.push(`## CURRENT CHESS GAME STATE (LIVE — THIS IS THE REAL BOARD)`);
      parts.push(`FEN: ${fen ?? "unknown"}`);
      parts.push(`Turn: ${turn === "w" ? "White" : "Black"}`);
      parts.push(`Status: ${status ?? "active"}`);
      if (session.context_summary) {
        parts.push(`Last move: ${session.context_summary}`);
      }
      parts.push(`IMPORTANT: The position above is the ACTUAL current board. Base ALL chess advice on this FEN. Do NOT assume it is the starting position.`);
    } else {
      parts.push(`## Active: ${plugin.name}`);
      if (session.context_summary) {
        parts.push(`State: ${session.context_summary}`);
      }
      if (session.app_state && Object.keys(session.app_state).length > 0) {
        const stateStr = JSON.stringify(session.app_state);
        if (stateStr.length < 500) {
          parts.push(`Data: ${stateStr}`);
        }
      }
    }
  }

  for (const session of completedSessions) {
    const plugin = getPlugin(session.plugin_id);
    if (plugin) {
      parts.push(`## Completed: ${plugin.name}`);
      if (session.context_summary) {
        parts.push(`Result: ${session.context_summary}`);
      }
    }
  }

  return parts.join("\n");
}

export async function orchestrate({
  messages,
  conversationId,
  userId,
}: OrchestratorParams) {
  // Get active and completed plugin sessions for context
  const activeSessions = await getActiveSessions(conversationId);
  const completedSessions = await getCompletedSessions(conversationId);

  // Build available tools from ALL enabled plugins (pass userId for auth-gated tools)
  const availablePlugins = Object.values(PLUGIN_REGISTRY);
  const tools = buildToolsFromPlugins(availablePlugins, userId);

  // Build plugin-aware system prompt
  const pluginContext = buildPluginContext(activeSessions, completedSessions);
  const availableApps = availablePlugins
    .map((p) => `- **${p.name}**: ${p.description}`)
    .join("\n");

  const systemPrompt = `You are ChatBridge, a helpful AI assistant with access to third-party apps.

## Available Apps
${availableApps}

${pluginContext}

## How to Use Apps
- "Let's play chess" → call chess_start_game (this opens the chess board UI)
- "What's the weather in Tokyo?" → call weather_get_current
- "Show my calendar" → call gcal_list_events
- If an app session is already active (see above), do NOT start it again.

## Chess-Specific Instructions
- chess_start_game opens an interactive board. The user clicks to move pieces. You do NOT need to explain how chess works.
- After starting a game, just say "Game started! You're playing white — make your first move on the board." Keep it to ONE sentence.
- The board state is synced to the active session. If a Chess session is listed above with "App state", that FEN is the CURRENT board position. Trust it completely.
- **If a Chess session is active, NEVER call chess_start_game or chess_get_board_state.** Read the FEN from the session state instead.
- When the user asks for advice, analyze the FEN from the session and recommend a specific move for the position shown.
- When the user asks you to play as black, call chess_make_move with standard algebraic notation (e.g., "e5", "Nf6").

## Guidelines
- Be concise. Keep responses to 1-3 sentences unless the user asks for detail.
- NEVER render ASCII boards, grids, or diagrams. The app UI handles visuals.
- If a tool call fails, explain briefly.
- Don't invoke app tools for unrelated queries.`;

  // Save the latest user message
  const lastMessage = messages[messages.length - 1];
  if (lastMessage?.role === "user") {
    await saveMessage(conversationId, "user", lastMessage.content);

    // Auto-title from first user message
    const userMessages = messages.filter((m) => m.role === "user");
    if (userMessages.length === 1) {
      await updateConversationTitle(
        conversationId,
        lastMessage.content.substring(0, 100)
      );
    }
  }

  // Build the final messages array, injecting current app state before the
  // last user message so the AI sees fresh context instead of stale tool results
  const augmentedMessages = [...messages] as Array<{
    role: "user" | "assistant" | "system";
    content: string;
  }>;

  // Inject current chess state into conversation context
  for (const session of activeSessions) {
    if (session.plugin_id === "chess" && session.app_state) {
      const fen = session.app_state.fen as string | undefined;
      const turn = session.app_state.turn as string | undefined;
      const summary = session.context_summary;
      if (fen) {
        // Insert a system message right before the last user message
        const stateMsg = {
          role: "system" as const,
          content: `[LIVE CHESS BOARD STATE — this overrides any earlier board data]\nFEN: ${fen}\nTurn: ${turn === "w" ? "White" : "Black"}\n${summary ? `Last move: ${summary}` : ""}\nYou MUST base all chess advice on this position, not on any earlier tool results.`,
        };
        // Insert before the last message
        augmentedMessages.splice(augmentedMessages.length - 1, 0, stateMsg);
      }
    }
  }

  // Stream with tools
  const result = streamText({
    model: openrouter("anthropic/claude-sonnet-4"),
    system: systemPrompt,
    messages: augmentedMessages,
    tools,
    maxSteps: 5,
    onFinish: async ({ text }) => {
      if (text) {
        await saveMessage(conversationId, "assistant", text);
      }
    },
  });

  return result;
}
