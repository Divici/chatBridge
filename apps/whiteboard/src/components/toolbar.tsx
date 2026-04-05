"use client";

import type { ToolMode } from "@/lib/types";
import { COLORS, STROKE_WIDTHS } from "@/lib/constants";

interface ToolbarProps {
  activeTool: ToolMode;
  activeColor: string;
  activeStrokeWidth: number;
  darkMode: boolean;
  onToolChange: (tool: ToolMode) => void;
  onColorChange: (color: string) => void;
  onStrokeWidthChange: (width: number) => void;
  onUndo: () => void;
  onClear: () => void;
  onToggleDarkMode: () => void;
  canUndo: boolean;
}

type ToolDef = {
  mode: ToolMode;
  label: string;
  /** SVG path d attribute for 18x18 viewBox */
  path: string;
};

// SVG icon paths (18x18 viewBox, stroke-based) extracted from Lucide icon set
const TOOLS: ToolDef[] = [
  {
    mode: "pointer",
    label: "Pointer",
    // mouse-pointer-2
    path: "M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z M13 13l4 4",
  },
  {
    mode: "pen",
    label: "Pen",
    // pencil
    path: "M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z M15 5l4 4",
  },
  {
    mode: "rectangle",
    label: "Rectangle",
    // square
    path: "M3 3h18v18H3z",
  },
  {
    mode: "circle",
    label: "Circle",
    // circle
    path: "M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10z",
  },
  {
    mode: "text",
    label: "Text",
    // type
    path: "M4 7V4h16v3 M9 20h6 M12 4v16",
  },
  {
    mode: "sticky",
    label: "Sticky Note",
    // sticky-note
    path: "M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8l-5-5z M15 3v6h6",
  },
  {
    mode: "eraser",
    label: "Eraser",
    // eraser
    path: "M7 21h10 M5.6 13.4l7.8-7.8a2 2 0 0 1 2.83 0l2.12 2.12a2 2 0 0 1 0 2.83l-7.8 7.8a2 2 0 0 1-1.41.59H5.17a2 2 0 0 1-1.41-.59l-.59-.58a2 2 0 0 1 0-2.83Z",
  },
];

function ToolIcon({ d }: { d: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

function UndoIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function Toolbar({
  activeTool,
  activeColor,
  activeStrokeWidth,
  darkMode,
  onToolChange,
  onColorChange,
  onStrokeWidthChange,
  onUndo,
  onClear,
  onToggleDarkMode,
  canUndo,
}: ToolbarProps) {
  return (
    <div className={`flex items-center gap-1 px-3 py-2 border-b select-none ${darkMode ? "bg-neutral-800 border-neutral-700" : "bg-white border-neutral-300"}`}>
      {/* Tool buttons */}
      {TOOLS.map((tool) => (
        <button
          key={tool.mode}
          title={tool.label}
          onClick={() => onToolChange(tool.mode)}
          className={`flex items-center justify-center w-9 h-9 rounded-md transition-colors ${
            activeTool === tool.mode
              ? darkMode ? "bg-neutral-600 text-white" : "bg-neutral-300 text-neutral-900"
              : darkMode ? "text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200" : "text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800"
          }`}
        >
          <ToolIcon d={tool.path} />
        </button>
      ))}

      {/* Separator */}
      <div className={`w-px h-6 mx-2 ${darkMode ? "bg-neutral-600" : "bg-neutral-300"}`} />

      {/* Color swatches */}
      {COLORS.map((color) => (
        <button
          key={color}
          title={color}
          onClick={() => onColorChange(color)}
          className={`w-6 h-6 rounded-full border-2 transition-colors ${
            activeColor === color
              ? darkMode ? "border-white" : "border-neutral-900"
              : darkMode ? "border-neutral-600" : "border-neutral-300"
          }`}
          style={{ backgroundColor: color }}
        />
      ))}

      {/* Separator */}
      <div className={`w-px h-6 mx-2 ${darkMode ? "bg-neutral-600" : "bg-neutral-300"}`} />

      {/* Stroke width buttons */}
      {STROKE_WIDTHS.map((width) => (
        <button
          key={width}
          title={`Stroke width ${width}`}
          onClick={() => onStrokeWidthChange(width)}
          className={`flex items-center justify-center w-9 h-9 rounded-md transition-colors ${
            activeStrokeWidth === width
              ? darkMode ? "bg-neutral-600 text-white" : "bg-neutral-300 text-neutral-900"
              : darkMode ? "text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200" : "text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800"
          }`}
        >
          <div
            className="rounded-full bg-current"
            style={{ width: width + 4, height: width + 4 }}
          />
        </button>
      ))}

      {/* Separator */}
      <div className={`w-px h-6 mx-2 ${darkMode ? "bg-neutral-600" : "bg-neutral-300"}`} />

      {/* Undo */}
      <button
        title="Undo"
        onClick={onUndo}
        disabled={!canUndo}
        className={`flex items-center justify-center w-9 h-9 rounded-md transition-colors ${
          canUndo
            ? darkMode ? "text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200" : "text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800"
            : darkMode ? "text-neutral-600 cursor-not-allowed" : "text-neutral-300 cursor-not-allowed"
        }`}
      >
        <UndoIcon />
      </button>

      {/* Clear */}
      <button
        title="Clear canvas"
        onClick={onClear}
        className={`flex items-center justify-center w-9 h-9 rounded-md transition-colors ${
          darkMode ? "text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200" : "text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800"
        }`}
      >
        <TrashIcon />
      </button>

      {/* Separator */}
      <div className={`w-px h-6 mx-2 ${darkMode ? "bg-neutral-600" : "bg-neutral-300"}`} />

      {/* Dark/Light mode toggle */}
      <button
        title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
        onClick={onToggleDarkMode}
        className={`flex items-center justify-center w-9 h-9 rounded-md transition-colors ${
          darkMode ? "text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200" : "text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800"
        }`}
      >
        {darkMode ? <SunIcon /> : <MoonIcon />}
      </button>
    </div>
  );
}
