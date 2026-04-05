"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BridgeClient } from "@chatbridge/bridge-types";
import { DrawingCanvas } from "@/components/drawing-canvas";
import { Toolbar } from "@/components/toolbar";
import type { DrawElement, ToolMode } from "@/lib/types";
import { COLORS, STROKE_WIDTHS, CANVAS_BG_DARK, CANVAS_BG_LIGHT } from "@/lib/constants";

const MAX_UNDO_SNAPSHOTS = 30;

export default function WhiteboardPage() {
  const [elements, setElements] = useState<DrawElement[]>([]);
  const [undoStack, setUndoStack] = useState<DrawElement[][]>([]);
  const [tool, setTool] = useState<ToolMode>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState(STROKE_WIDTHS[0]);
  const [darkMode, setDarkMode] = useState(true);
  const [isInIframe, setIsInIframe] = useState(false);

  const bridgeRef = useRef<BridgeClient | null>(null);
  const elementsRef = useRef<DrawElement[]>([]);

  useEffect(() => {
    elementsRef.current = elements;
  }, [elements]);

  // Detect iframe and init bridge
  useEffect(() => {
    const inIframe = typeof window !== "undefined" && window.parent !== window;
    setIsInIframe(inIframe);

    if (inIframe) {
      const client = new BridgeClient({
        pluginId: "whiteboard",
        onInit: () => {},
        onDestroy: () => {
          bridgeRef.current = null;
        },
      });

      client.onGetState(() => {
        const els = elementsRef.current;
        return {
          state: {
            tool,
            elementCount: els.length,
          },
          summary: `Whiteboard: ${els.length} element(s)`,
        };
      });

      bridgeRef.current = client;

      return () => {
        client.destroy();
      };
    }
  }, []);

  const notifyShell = useCallback((elementCount: number) => {
    if (!bridgeRef.current) return;
    bridgeRef.current.sendStateUpdate(
      { elementCount },
      `Whiteboard: ${elementCount} element(s)`
    );
  }, []);

  const pushUndo = useCallback((currentElements: DrawElement[]) => {
    setUndoStack((prev) => {
      const next = [...prev, currentElements];
      if (next.length > MAX_UNDO_SNAPSHOTS) {
        return next.slice(next.length - MAX_UNDO_SNAPSHOTS);
      }
      return next;
    });
  }, []);

  const handleAddElement = useCallback(
    (element: DrawElement) => {
      pushUndo(elements);
      const newElements = [...elements, element];
      setElements(newElements);
      notifyShell(newElements.length);
    },
    [elements, pushUndo, notifyShell]
  );

  const handleUpdateElement = useCallback(
    (id: string, updates: Partial<DrawElement>) => {
      setElements((prev) =>
        prev.map((el) => (el.id === id ? { ...el, ...updates } : el))
      );
    },
    []
  );

  const handleDeleteElement = useCallback(
    (id: string) => {
      pushUndo(elements);
      const newElements = elements.filter((el) => el.id !== id);
      setElements(newElements);
      notifyShell(newElements.length);
    },
    [elements, pushUndo, notifyShell]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setElements(prev);
    notifyShell(prev.length);
  }, [undoStack, notifyShell]);

  const handleClear = useCallback(() => {
    if (elements.length === 0) return;
    pushUndo(elements);
    setElements([]);
    notifyShell(0);
  }, [elements, pushUndo, notifyShell]);

  return (
    <div className={`flex flex-col h-screen w-screen overflow-hidden ${darkMode ? "bg-neutral-900" : "bg-neutral-100"}`}>
      {!isInIframe && (
        <div className={`text-center px-3 py-1.5 text-xs border-b ${darkMode ? "bg-neutral-800 text-neutral-400 border-neutral-700" : "bg-white text-neutral-500 border-neutral-300"}`}>
          Standalone mode &mdash; normally this runs inside ChatBridge
        </div>
      )}

      <Toolbar
        activeTool={tool}
        activeColor={color}
        activeStrokeWidth={strokeWidth}
        darkMode={darkMode}
        onToolChange={setTool}
        onColorChange={setColor}
        onStrokeWidthChange={setStrokeWidth}
        onUndo={handleUndo}
        onClear={handleClear}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        canUndo={undoStack.length > 0}
      />

      <DrawingCanvas
        elements={elements}
        currentTool={tool}
        currentColor={color}
        strokeWidth={strokeWidth}
        canvasBg={darkMode ? CANVAS_BG_DARK : CANVAS_BG_LIGHT}
        onAddElement={handleAddElement}
        onUpdateElement={handleUpdateElement}
        onDeleteElement={handleDeleteElement}
      />
    </div>
  );
}
