import type { PluginManifest } from "@chatbridge/bridge-types";

export interface ToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  route: string; // API route path on the plugin (e.g., "/api/start")
}

export interface PluginConfig extends Omit<PluginManifest, "tools"> {
  tools: ToolDef[];
  authRequired: boolean;
  authProvider?: string;
  authScopes?: string[];
  sideEffectTools: string[];
}

// Plugin URL is determined at runtime from environment
function getPluginUrl(envVar: string, fallback: string): string {
  return process.env[envVar] || fallback;
}

export const PLUGIN_REGISTRY: Record<string, PluginConfig> = {
  chess: {
    id: "chess",
    name: "Chess",
    description:
      "Play chess with an interactive board. The AI can analyze positions and suggest moves.",
    version: "1.0.0",
    url: getPluginUrl("NEXT_PUBLIC_CHESS_APP_URL", "http://localhost:3001"),
    icon: "♟️",
    tools: [
      {
        name: "chess_start_game",
        description:
          "Start a new chess game. Returns the initial board state.",
        route: "/api/start",
        parameters: {
          type: "object",
          properties: {
            color: {
              type: "string",
              enum: ["white", "black"],
              description:
                "The color the user plays as. Defaults to white.",
            },
          },
        },
      },
      {
        name: "chess_make_move",
        description:
          "Make a chess move on the board. Use standard algebraic notation (e.g., 'e4', 'Nf3', 'O-O').",
        route: "/api/move",
        parameters: {
          type: "object",
          properties: {
            move: {
              type: "string",
              description: "The move in standard algebraic notation",
            },
          },
          required: ["move"],
        },
      },
      {
        name: "chess_get_board_state",
        description:
          "Get the current state of the chess board including position, legal moves, and game status.",
        route: "/api/board",
        parameters: { type: "object", properties: {} },
      },
      {
        name: "chess_analyze_position",
        description:
          "Analyze a chess position and suggest the best move. Pass the FEN string of the position to analyze.",
        route: "/api/analyze",
        parameters: {
          type: "object",
          properties: {
            fen: {
              type: "string",
              description: "The FEN string of the position to analyze. Use the FEN from the live chess state shown in the system context.",
            },
          },
        },
      },
    ],
    permissions: [],
    sandbox: { allowScripts: true, allowSameOrigin: false, allowPopups: false },
    authRequired: false,
    sideEffectTools: [],
  },
  weather: {
    id: "weather",
    name: "Weather",
    description:
      "Check current weather conditions and forecasts for any location.",
    version: "1.0.0",
    url: getPluginUrl(
      "NEXT_PUBLIC_WEATHER_APP_URL",
      "http://localhost:3002"
    ),
    icon: "🌤️",
    tools: [
      {
        name: "weather_get_current",
        description: "Get the current weather for a location.",
        route: "/api/weather",
        parameters: {
          type: "object",
          properties: {
            location: {
              type: "string",
              description:
                "City name or location (e.g., 'San Francisco', 'London, UK')",
            },
          },
          required: ["location"],
        },
      },
      {
        name: "weather_get_forecast",
        description: "Get a 5-day weather forecast for a location.",
        route: "/api/forecast",
        parameters: {
          type: "object",
          properties: {
            location: {
              type: "string",
              description: "City name or location",
            },
          },
          required: ["location"],
        },
      },
    ],
    permissions: [],
    sandbox: { allowScripts: true, allowSameOrigin: false, allowPopups: false },
    authRequired: false,
    sideEffectTools: [],
  },
  gcal: {
    id: "gcal",
    name: "Google Calendar",
    description: "View and manage your Google Calendar events.",
    version: "1.0.0",
    url: getPluginUrl("NEXT_PUBLIC_GCAL_APP_URL", "http://localhost:3003"),
    icon: "📅",
    tools: [
      {
        name: "gcal_list_events",
        description: "List upcoming calendar events.",
        route: "/api/events",
        parameters: {
          type: "object",
          properties: {
            maxResults: {
              type: "number",
              description: "Max events to return (default 10)",
            },
            timeMin: {
              type: "string",
              description: "Start time in ISO format",
            },
            timeMax: {
              type: "string",
              description: "End time in ISO format",
            },
          },
        },
      },
      {
        name: "gcal_create_event",
        description: "Create a new calendar event.",
        route: "/api/events/create",
        parameters: {
          type: "object",
          properties: {
            summary: {
              type: "string",
              description: "Event title",
            },
            description: {
              type: "string",
              description: "Event description",
            },
            startTime: {
              type: "string",
              description: "Start time in ISO format",
            },
            endTime: {
              type: "string",
              description: "End time in ISO format",
            },
            location: {
              type: "string",
              description: "Event location",
            },
          },
          required: ["summary", "startTime", "endTime"],
        },
      },
      {
        name: "gcal_delete_event",
        description: "Delete a calendar event by ID.",
        route: "/api/events/delete",
        parameters: {
          type: "object",
          properties: {
            eventId: {
              type: "string",
              description: "The event ID to delete",
            },
          },
          required: ["eventId"],
        },
      },
    ],
    permissions: [],
    sandbox: { allowScripts: true, allowSameOrigin: false, allowPopups: false },
    authRequired: true,
    authProvider: "google",
    authScopes: ["https://www.googleapis.com/auth/calendar"],
    sideEffectTools: ["gcal_create_event", "gcal_delete_event"],
  },
  flashcard: {
    id: "flashcard",
    name: "Flashcards",
    description:
      "Create and study flashcard decks on any topic. The AI generates question/answer cards, and you study them with a flip-card interface.",
    version: "1.0.0",
    url: getPluginUrl(
      "NEXT_PUBLIC_FLASHCARD_APP_URL",
      "http://localhost:3004"
    ),
    icon: "🗂️",
    tools: [
      {
        name: "flashcard_create_deck",
        description:
          "Create a flashcard deck. Generate 8-12 question/answer pairs on the given topic.",
        route: "/api/create-deck",
        parameters: {
          type: "object",
          properties: {
            topic: {
              type: "string",
              description: "The topic for the flashcard deck",
            },
            cards: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  front: {
                    type: "string",
                    description: "Question or prompt",
                  },
                  back: { type: "string", description: "Answer" },
                },
                required: ["front", "back"],
              },
              description:
                "Array of flashcard front/back pairs. Generate 8-12 cards.",
            },
          },
          required: ["topic", "cards"],
        },
      },
      {
        name: "flashcard_get_progress",
        description:
          "Get study progress for the current flashcard deck.",
        route: "/api/get-progress",
        parameters: {
          type: "object",
          properties: {
            deckId: {
              type: "string",
              description: "The deck ID",
            },
          },
        },
      },
    ],
    permissions: [],
    sandbox: { allowScripts: true, allowSameOrigin: false, allowPopups: false },
    authRequired: false,
    sideEffectTools: [],
  },
  whiteboard: {
    id: "whiteboard",
    name: "Whiteboard",
    description:
      "Open an interactive whiteboard for drawing, diagrams, sticky notes, and visual collaboration. Supports real-time multi-user editing.",
    version: "1.0.0",
    url: getPluginUrl(
      "NEXT_PUBLIC_WHITEBOARD_APP_URL",
      "https://theboardforge.vercel.app/board"
    ),
    icon: "🎨",
    tools: [
      {
        name: "whiteboard_open",
        description:
          "Open the interactive whiteboard. The user can draw, add sticky notes, shapes, and diagrams.",
        route: "/",
        parameters: {
          type: "object",
          properties: {},
        },
      },
    ],
    permissions: [],
    sandbox: { allowScripts: true, allowSameOrigin: false, allowPopups: false },
    authRequired: false,
    sideEffectTools: [],
  },
};

export function getPlugin(id: string): PluginConfig | undefined {
  return PLUGIN_REGISTRY[id];
}

export function getAllPlugins(): PluginConfig[] {
  return Object.values(PLUGIN_REGISTRY);
}

export function getPluginByToolName(
  toolName: string
): PluginConfig | undefined {
  return Object.values(PLUGIN_REGISTRY).find((p) =>
    p.tools.some((t) => t.name === toolName)
  );
}
