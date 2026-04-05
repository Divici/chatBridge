// Client-side plugin registry (no server env vars)

export interface ClientPluginInfo {
  id: string;
  name: string;
  url: string;
}

export const CLIENT_PLUGINS: Record<string, ClientPluginInfo> = {
  chess: {
    id: "chess",
    name: "Chess",
    url: process.env.NEXT_PUBLIC_CHESS_APP_URL || "http://localhost:3001",
  },
  weather: {
    id: "weather",
    name: "Weather",
    url: process.env.NEXT_PUBLIC_WEATHER_APP_URL || "http://localhost:3002",
  },
  gcal: {
    id: "gcal",
    name: "Google Calendar",
    url: process.env.NEXT_PUBLIC_GCAL_APP_URL || "http://localhost:3003",
  },
  flashcard: {
    id: "flashcard",
    name: "Flashcards",
    url: process.env.NEXT_PUBLIC_FLASHCARD_APP_URL || "http://localhost:3004",
  },
  whiteboard: {
    id: "whiteboard",
    name: "Whiteboard",
    url: process.env.NEXT_PUBLIC_WHITEBOARD_APP_URL || "https://theboardforge.vercel.app/board",
  },
};

// Map tool names to plugin IDs
const TOOL_TO_PLUGIN: Record<string, string> = {
  chess_start_game: "chess",
  chess_make_move: "chess",
  chess_get_board_state: "chess",
  chess_analyze_position: "chess",
  weather_get_current: "weather",
  weather_get_forecast: "weather",
  gcal_list_events: "gcal",
  gcal_create_event: "gcal",
  gcal_delete_event: "gcal",
  flashcard_create_deck: "flashcard",
  flashcard_get_progress: "flashcard",
  whiteboard_open: "whiteboard",
};

export function getPluginForTool(
  toolName: string
): ClientPluginInfo | undefined {
  const pluginId = TOOL_TO_PLUGIN[toolName];
  return pluginId ? CLIENT_PLUGINS[pluginId] : undefined;
}
