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

  if (activeSessions.length > 0) {
    parts.push("## Active App Sessions");
    for (const session of activeSessions) {
      const plugin = getPlugin(session.plugin_id);
      if (plugin) {
        parts.push(`- **${plugin.name}** is currently active.`);
        if (session.context_summary) {
          parts.push(`  Last known state: ${session.context_summary}`);
        }
        // Include app_state details for richer context
        if (session.app_state && Object.keys(session.app_state).length > 0) {
          const stateStr = JSON.stringify(session.app_state);
          if (stateStr.length < 500) {
            parts.push(`  App state: ${stateStr}`);
          }
        }
      }
    }
  }

  if (completedSessions.length > 0) {
    parts.push("## Completed App Sessions");
    for (const session of completedSessions) {
      const plugin = getPlugin(session.plugin_id);
      if (plugin) {
        parts.push(`- **${plugin.name}** completed.`);
        if (session.context_summary) {
          parts.push(`  Result: ${session.context_summary}`);
        }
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

## How to Use Apps
When a user wants to use an app, call the appropriate tool. For example:
- "Let's play chess" → call chess_start_game (this opens the chess board UI)
- "What's the weather in Tokyo?" → call weather_get_current
- "Show my calendar" → call gcal_list_events

When an app has an active session, prefer using that app's tools for related questions.
When an app completes, you can discuss the results naturally.

## Chess-Specific Instructions
- When chess_start_game is called, a chess board UI appears for the user. The user makes moves by clicking pieces on the board.
- The board state is automatically synced to the session. Look at the "Active App Sessions" section above — if Chess has an active session, the "App state" contains the current FEN, whose turn it is, and the game status.
- **If a Chess session is already active, NEVER call chess_start_game.** The game is already running.
- **Use the FEN from the active session state to understand the current position.** Do NOT call chess_get_board_state — it uses a separate store and may be out of sync.
- When the user asks for advice ("what should I do?", "help", etc.), analyze the FEN from the session state and give specific move recommendations based on the actual position.
- When the user asks you to play as black, call chess_make_move with standard algebraic notation (e.g., "e5", "Nf6", "Bb5").
- After your first response opening the game, keep replies short. The user can see the board.

${pluginContext}

## Guidelines
- Be concise and helpful
- Format responses in markdown when appropriate
- If a tool call fails, explain the error to the user naturally
- Don't invoke app tools for unrelated queries (e.g., don't start chess when asked about math)
- NEVER render ASCII art boards, grids, or visual representations of app state in your messages. The app UI handles all visual rendering in its own panel. Just describe what happened in a short sentence.`;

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

  // Stream with tools
  const result = streamText({
    model: openrouter("anthropic/claude-sonnet-4"),
    system: systemPrompt,
    messages: messages as Array<{
      role: "user" | "assistant" | "system";
      content: string;
    }>,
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
