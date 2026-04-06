import { streamText, tool, jsonSchema, type CoreTool } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import {
  PLUGIN_REGISTRY,
  getPlugin,
  getPluginByToolName,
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

interface PluginStateFromClient {
  pluginId: string;
  state: Record<string, unknown>;
  summary?: string;
}

interface OrchestratorParams {
  messages: Array<{ role: string; content: string }>;
  conversationId: string;
  userId: string;
  pluginStates?: PluginStateFromClient[];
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
function buildToolsFromPlugins(
  plugins: PluginConfig[],
  userId: string,
  livePluginStates?: PluginStateFromClient[]
) {
  const tools: Record<string, CoreTool> = {};

  // Build a map of pluginId -> live state for quick lookup
  const liveStateMap = new Map<string, PluginStateFromClient>();
  if (livePluginStates) {
    for (const ps of livePluginStates) {
      liveStateMap.set(ps.pluginId, ps);
    }
  }

  for (const plugin of plugins) {
    for (const t of plugin.tools) {
      tools[t.name] = tool({
        description: t.description,
        parameters: jsonSchema(t.parameters as JSONSchema7),
        execute: async (args) => {
          // For tools that just open a plugin UI (route is "/"), skip the API call
          // and return a success message. The iframe mounting is handled by the client.
          if (t.route === "/") {
            return { success: true, message: `${plugin.name} is now open.` };
          }

          // Auto-inject live state into tool args for the matching plugin.
          const liveState = liveStateMap.get(plugin.id);
          let enrichedArgs = args as Record<string, unknown>;
          if (liveState && liveState.state.fen) {
            enrichedArgs = { ...enrichedArgs, fen: liveState.state.fen };
          }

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

            const endpoint = `${plugin.url}${t.route}`;

            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10000);
            try {
              const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify(enrichedArgs),
                signal: controller.signal,
              });
              clearTimeout(timeout);

              if (!response.ok) {
                const errorText = await response.text();
                return { error: `Plugin API error: ${response.status} - ${errorText}` };
              }

              return await response.json();
            } catch (error) {
              clearTimeout(timeout);
              if (error instanceof Error && error.name === 'AbortError') {
                return { error: `Tool call timed out after 10 seconds. The ${plugin.name} app may be unavailable.` };
              }
              return { error: `Failed to call plugin: ${error instanceof Error ? error.message : "Unknown error"}` };
            }
          }

          // Non-auth plugins
          const endpoint = `${plugin.url}${t.route}`;

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 10000);
          try {
            const response = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(enrichedArgs),
              signal: controller.signal,
            });
            clearTimeout(timeout);

            if (!response.ok) {
              const errorText = await response.text();
              return { error: `Plugin API error: ${response.status} - ${errorText}` };
            }

            return await response.json();
          } catch (error) {
            clearTimeout(timeout);
            if (error instanceof Error && error.name === 'AbortError') {
              return { error: `Tool call timed out after 10 seconds. The ${plugin.name} app may be unavailable.` };
            }
            return { error: `Failed to call plugin: ${error instanceof Error ? error.message : "Unknown error"}` };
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
    } else if (session.plugin_id === "flashcard" && session.app_state) {
      const topic = session.app_state.topic as string | undefined;
      const currentCard = session.app_state.currentCard as number | undefined;
      const totalCards = session.app_state.totalCards as number | undefined;
      const completed = session.app_state.completed as boolean | undefined;
      const score = session.app_state.score as { correct: number; total: number } | undefined;
      parts.push(`## CURRENT FLASHCARD SESSION (LIVE FROM APP)`);
      parts.push(`Topic: ${topic ?? "unknown"}`);
      parts.push(`Progress: Card ${currentCard ?? "?"} of ${totalCards ?? "?"}`);
      if (completed && score) {
        parts.push(`Completed! Score: ${score.correct}/${score.total} (${Math.round((score.correct / score.total) * 100)}%)`);
      }
      if (session.app_state.results) {
        const missed = (session.app_state.results as Array<{ cardIndex: number; correct: boolean }>).filter(r => !r.correct);
        if (missed.length > 0) {
          parts.push(`Missed card indices: ${missed.map(m => m.cardIndex).join(", ")}`);
        }
      }
      parts.push(`This is the REAL current state.`);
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
  pluginStates,
}: OrchestratorParams) {
  // Get completed sessions for context (history)
  const completedSessions = await getCompletedSessions(conversationId);

  // Build available tools from ALL enabled plugins, passing live state
  // so tool execute functions can inject the real FEN into API calls
  const availablePlugins = Object.values(PLUGIN_REGISTRY);
  const tools = buildToolsFromPlugins(availablePlugins, userId, pluginStates);

  // Build context from live plugin states (sent from client) + completed sessions
  const pluginContext = buildPluginContext([], completedSessions);
  const availableApps = availablePlugins
    .map((p) => `- **${p.name}**: ${p.description}`)
    .join("\n");

  // Build live state context from client-provided plugin states
  let liveStateContext = "";
  if (pluginStates && pluginStates.length > 0) {
    const parts: string[] = [];
    for (const ps of pluginStates) {
      const plugin = getPlugin(ps.pluginId);
      if (!plugin) continue;
      parts.push(`## CURRENT ${plugin.name.toUpperCase()} STATE (LIVE FROM APP)`);
      if (ps.pluginId === "chess") {
        const fen = ps.state.fen as string | undefined;
        const turn = ps.state.turn as string | undefined;
        const status = ps.state.status as string | undefined;
        parts.push(`FEN: ${fen ?? "unknown"}`);
        parts.push(`Turn: ${turn === "w" ? "White" : "Black"}`);
        parts.push(`Status: ${status ?? "active"}`);
      } else if (ps.pluginId === "flashcard") {
        parts.push(`Topic: ${ps.state.topic ?? "unknown"}`);
        parts.push(`Progress: Card ${ps.state.currentCard ?? "?"} of ${ps.state.totalCards ?? "?"}`);
        if (ps.state.completed) {
          const score = ps.state.score as { correct: number; total: number } | undefined;
          if (score) parts.push(`Score: ${score.correct}/${score.total}`);
        }
        if (ps.summary) parts.push(`Last update: ${ps.summary}`);
      } else if (ps.pluginId === "whiteboard") {
        if (ps.state.boardId) parts.push(`Board ID: ${ps.state.boardId}`);
        if (ps.state.userEmail) parts.push(`User: ${ps.state.userEmail}`);
      } else {
        parts.push(`Data: ${JSON.stringify(ps.state)}`);
      }
      if (ps.summary) parts.push(`Last update: ${ps.summary}`);
      parts.push(`This is the REAL current state. Do NOT use data from earlier tool results.`);
    }
    liveStateContext = parts.join("\n");
  }

  const hasActivePlugins = (pluginStates ?? []).length > 0;

  const systemPrompt = `You are ChatBridge, a helpful AI assistant with access to third-party apps.

## Available Apps
${availableApps}

${liveStateContext}

${pluginContext}

## How to Use Apps
- "Let's play chess" → call chess_start_game (this opens the chess board UI)
- "What's the weather in Tokyo?" → call weather_get_current
- "Show my calendar" → call gcal_list_events
- "Make flashcards about X" → call flashcard_create_deck with topic and 8-12 generated Q&A cards
- "Open the whiteboard" or "I want to draw" → call whiteboard_open
${hasActivePlugins ? "- Active app states are shown above. Do NOT start an app that is already active." : ""}

## Chess-Specific Instructions
- chess_start_game opens an interactive board. The user clicks to move pieces.
- After starting a game, respond with ONE short sentence only.
${hasActivePlugins ? "- A live chess state is shown above. That FEN is the CURRENT board. NEVER call chess_start_game or chess_get_board_state when you can see a live state above." : ""}
- When the user asks for advice or "what should I do?", ALWAYS call chess_analyze_position to get engine-recommended moves. Do NOT try to analyze the FEN yourself — the engine gives better suggestions.
- When the user asks you to play as black, call chess_analyze_position first, then call chess_make_move with the suggested move.

## Routing Rules
- Only invoke a tool when the user CLEARLY wants to use that app. If unsure, ask the user which app they mean.
- "play a game" → ask if they mean chess or something else, don't assume
- "show me something" → ask what they want (weather? whiteboard? flashcards?)
- If the user is talking about a topic that happens to match an app name (e.g., discussing weather in a science class), do NOT invoke the weather tool unless they explicitly ask for weather data
- Never invoke multiple app tools in the same response unless the user specifically asks for it
- If a tool call fails, explain what happened and suggest the user try again. Do not retry automatically.

## Guidelines
- Be concise. 1-3 sentences unless the user asks for detail.
- NEVER render ASCII boards, grids, or diagrams.
- If a tool call fails, explain briefly.
- Don't invoke app tools for unrelated queries.
- Talk like a friendly person, not a chess textbook. No jargon. Bad: "The chess engine suggests playing Bb5+ — developing your bishop with check." Good: "Try moving your bishop to b5 — it puts their king in check!" Always tell them which piece to click and where to move it.`;

  // Save the latest user message
  const lastMessage = messages[messages.length - 1];
  if (lastMessage?.role === "user") {
    await saveMessage(conversationId, "user", lastMessage.content);

    const userMessages = messages.filter((m) => m.role === "user");
    if (userMessages.length === 1) {
      await updateConversationTitle(
        conversationId,
        lastMessage.content.substring(0, 100)
      );
    }
  }

  // Build the messages array for the LLM
  // When we have live plugin state, strip tool call messages that contain
  // stale data (e.g., chess_start_game returning the initial FEN) so the
  // AI can only see the fresh state we inject.
  const activePluginIds = new Set((pluginStates ?? []).map((ps) => ps.pluginId));

  let augmentedMessages = messages
    .filter((msg: { role: string; toolInvocations?: Array<{ toolName: string }> }) => {
      // Remove assistant messages that only contain tool calls for active plugins
      // These have stale board data that confuses the AI
      if (msg.role === "assistant" && msg.toolInvocations && activePluginIds.size > 0) {
        const allToolsAreActivePlugins = msg.toolInvocations.every((inv: { toolName: string }) => {
          const plugin = getPluginByToolName(inv.toolName);
          return plugin && activePluginIds.has(plugin.id);
        });
        // Only filter if the message ONLY has tool calls (no text content)
        if (allToolsAreActivePlugins && (!('content' in msg) || !msg.content || msg.content === '')) {
          return false;
        }
      }
      return true;
    }) as Array<{ role: "user" | "assistant" | "system"; content: string }>;

  // Inject live plugin state as a system message right before the user's last message
  if (pluginStates && pluginStates.length > 0) {
    const stateParts = pluginStates.map((ps) => {
      const plugin = getPlugin(ps.pluginId);
      const name = plugin?.name ?? ps.pluginId;
      if (ps.pluginId === "chess") {
        return `[CURRENT ${name} BOARD — LIVE] FEN: ${ps.state.fen} | Turn: ${ps.state.turn === "w" ? "White" : "Black"} | Moves played: ${ps.state.moveCount ?? "?"} | ${ps.summary ?? ""}`;
      }
      return `[CURRENT ${name} STATE — LIVE] ${JSON.stringify(ps.state)} | ${ps.summary ?? ""}`;
    });

    augmentedMessages = [...augmentedMessages];
    augmentedMessages.splice(augmentedMessages.length - 1, 0, {
      role: "system",
      content: stateParts.join("\n") + "\nThis is the ACTUAL current state. Respond based on THIS, not on any earlier data.",
    });
  }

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
