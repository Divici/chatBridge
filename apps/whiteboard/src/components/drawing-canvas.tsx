"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Stage, Layer, Line, Rect, Circle, Text, Group } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { nanoid } from "nanoid";
import type { DrawElement, ToolMode, Point } from "@/lib/types";
import { DEFAULT_STICKY_SIZE, STICKY_COLORS } from "@/lib/constants";

interface DrawingCanvasProps {
  elements: DrawElement[];
  currentTool: ToolMode;
  currentColor: string;
  strokeWidth: number;
  canvasBg: string;
  onAddElement: (element: DrawElement) => void;
  onUpdateElement: (id: string, updates: Partial<DrawElement>) => void;
  onDeleteElement: (id: string) => void;
}

export function DrawingCanvas({
  elements,
  currentTool,
  currentColor,
  strokeWidth,
  canvasBg,
  onAddElement,
  onUpdateElement,
  onDeleteElement,
}: DrawingCanvasProps) {
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [viewPosition, setViewPosition] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point | null>(null);
  const [draftElement, setDraftElement] = useState<DrawElement | null>(null);
  const [dragStartPos, setDragStartPos] = useState<Point | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const stickyColorIdx = useRef(0);

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setStageSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    observer.observe(container);
    setStageSize({
      width: container.clientWidth,
      height: container.clientHeight,
    });

    return () => observer.disconnect();
  }, []);

  // Space key for panning
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setIsSpaceHeld(true);
      }
    }
    function handleKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") {
        setIsSpaceHeld(false);
        setIsPanning(false);
        setPanStart(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Delete selected element
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId && currentTool === "pointer") {
        onDeleteElement(selectedId);
        setSelectedId(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedId, currentTool, onDeleteElement]);

  const getPointerPosition = useCallback(
    (e: KonvaEventObject<MouseEvent | TouchEvent>): Point | null => {
      const stage = e.target.getStage();
      if (!stage) return null;
      const pointer = stage.getPointerPosition();
      if (!pointer) return null;
      return {
        x: (pointer.x - viewPosition.x) / scale,
        y: (pointer.y - viewPosition.y) / scale,
      };
    },
    [viewPosition, scale]
  );

  const handleMouseDown = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      const pos = getPointerPosition(e);
      if (!pos) return;

      // Pan mode
      if (isSpaceHeld) {
        setIsPanning(true);
        setPanStart({ x: e.evt.clientX - viewPosition.x, y: e.evt.clientY - viewPosition.y });
        return;
      }

      if (currentTool === "pointer") {
        // Clicking empty space deselects
        if (e.target === e.target.getStage()) {
          setSelectedId(null);
        }
        return;
      }

      if (currentTool === "pen" || currentTool === "eraser") {
        const draft: DrawElement = {
          id: nanoid(),
          type: currentTool,
          points: [pos.x, pos.y],
          x: 0,
          y: 0,
          color: currentTool === "eraser" ? canvasBg : currentColor,
          strokeWidth: currentTool === "eraser" ? strokeWidth * 4 : strokeWidth,
        };
        setDraftElement(draft);
        setIsDrawing(true);
        return;
      }

      if (currentTool === "rectangle") {
        const draft: DrawElement = {
          id: nanoid(),
          type: "rectangle",
          x: pos.x,
          y: pos.y,
          width: 0,
          height: 0,
          color: currentColor,
          strokeWidth,
        };
        setDraftElement(draft);
        setDragStartPos(pos);
        setIsDrawing(true);
        return;
      }

      if (currentTool === "circle") {
        const draft: DrawElement = {
          id: nanoid(),
          type: "circle",
          x: pos.x,
          y: pos.y,
          radius: 0,
          color: currentColor,
          strokeWidth,
        };
        setDraftElement(draft);
        setDragStartPos(pos);
        setIsDrawing(true);
        return;
      }

      if (currentTool === "sticky") {
        const stickyColor = STICKY_COLORS[stickyColorIdx.current % STICKY_COLORS.length];
        stickyColorIdx.current += 1;
        const element: DrawElement = {
          id: nanoid(),
          type: "sticky",
          x: pos.x - DEFAULT_STICKY_SIZE.width / 2,
          y: pos.y - DEFAULT_STICKY_SIZE.height / 2,
          width: DEFAULT_STICKY_SIZE.width,
          height: DEFAULT_STICKY_SIZE.height,
          color: "#000000",
          strokeWidth: 0,
          stickyColor,
          text: "Note",
        };
        onAddElement(element);
        return;
      }

      if (currentTool === "text") {
        const text = window.prompt("Enter text:");
        if (text) {
          const element: DrawElement = {
            id: nanoid(),
            type: "text",
            x: pos.x,
            y: pos.y,
            color: currentColor,
            strokeWidth: 0,
            text,
          };
          onAddElement(element);
        }
        return;
      }
    },
    [
      currentTool,
      currentColor,
      strokeWidth,
      getPointerPosition,
      isSpaceHeld,
      viewPosition,
      onAddElement,
    ]
  );

  const handleMouseMove = useCallback(
    (e: KonvaEventObject<MouseEvent>) => {
      // Panning
      if (isPanning && panStart) {
        setViewPosition({
          x: e.evt.clientX - panStart.x,
          y: e.evt.clientY - panStart.y,
        });
        return;
      }

      if (!isDrawing || !draftElement) return;

      const pos = getPointerPosition(e);
      if (!pos) return;

      if (draftElement.type === "pen" || draftElement.type === "eraser") {
        setDraftElement({
          ...draftElement,
          points: [...(draftElement.points ?? []), pos.x, pos.y],
        });
        return;
      }

      if (draftElement.type === "rectangle" && dragStartPos) {
        setDraftElement({
          ...draftElement,
          x: Math.min(dragStartPos.x, pos.x),
          y: Math.min(dragStartPos.y, pos.y),
          width: Math.abs(pos.x - dragStartPos.x),
          height: Math.abs(pos.y - dragStartPos.y),
        });
        return;
      }

      if (draftElement.type === "circle" && dragStartPos) {
        const dx = pos.x - dragStartPos.x;
        const dy = pos.y - dragStartPos.y;
        const radius = Math.sqrt(dx * dx + dy * dy);
        setDraftElement({
          ...draftElement,
          radius,
        });
        return;
      }
    },
    [isDrawing, draftElement, getPointerPosition, isPanning, panStart, dragStartPos]
  );

  const handleMouseUp = useCallback(() => {
    if (isPanning) {
      setIsPanning(false);
      setPanStart(null);
      return;
    }

    if (!isDrawing || !draftElement) return;

    // Only add elements that have meaningful size
    const shouldAdd =
      draftElement.type === "pen" || draftElement.type === "eraser"
        ? (draftElement.points?.length ?? 0) > 2
        : draftElement.type === "rectangle"
          ? (draftElement.width ?? 0) > 2 || (draftElement.height ?? 0) > 2
          : draftElement.type === "circle"
            ? (draftElement.radius ?? 0) > 2
            : true;

    if (shouldAdd) {
      onAddElement(draftElement);
    }

    setDraftElement(null);
    setIsDrawing(false);
    setDragStartPos(null);
  }, [isDrawing, draftElement, isPanning, onAddElement]);

  // Zoom via mouse wheel
  const handleWheel = useCallback(
    (e: KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = e.target.getStage();
      if (!stage) return;

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const scaleBy = 1.08;
      const oldScale = scale;
      const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
      const clampedScale = Math.min(Math.max(newScale, 0.1), 5);

      const mousePointTo = {
        x: (pointer.x - viewPosition.x) / oldScale,
        y: (pointer.y - viewPosition.y) / oldScale,
      };

      setScale(clampedScale);
      setViewPosition({
        x: pointer.x - mousePointTo.x * clampedScale,
        y: pointer.y - mousePointTo.y * clampedScale,
      });
    },
    [scale, viewPosition]
  );

  // Handle pointer-tool dragging of elements
  const handleElementDragEnd = useCallback(
    (id: string, e: KonvaEventObject<DragEvent>) => {
      const node = e.target;
      onUpdateElement(id, {
        x: node.x(),
        y: node.y(),
      });
    },
    [onUpdateElement]
  );

  const handleElementClick = useCallback(
    (id: string) => {
      if (currentTool === "pointer") {
        setSelectedId(id);
      }
    },
    [currentTool]
  );

  const renderElement = useCallback(
    (el: DrawElement) => {
      const isSelected = selectedId === el.id;
      const draggable = currentTool === "pointer";

      switch (el.type) {
        case "pen":
        case "eraser":
          return (
            <Line
              key={el.id}
              points={el.points ?? []}
              stroke={el.type === "eraser" ? canvasBg : el.color}
              strokeWidth={el.strokeWidth}
              lineCap="round"
              lineJoin="round"
              tension={0.3}
              globalCompositeOperation={
                el.type === "eraser" ? "destination-out" : "source-over"
              }
              draggable={draggable}
              onClick={() => handleElementClick(el.id)}
              onTap={() => handleElementClick(el.id)}
              onDragEnd={(e) => handleElementDragEnd(el.id, e)}
            />
          );

        case "rectangle":
          return (
            <Rect
              key={el.id}
              x={el.x}
              y={el.y}
              width={el.width ?? 0}
              height={el.height ?? 0}
              stroke={el.color}
              strokeWidth={el.strokeWidth}
              cornerRadius={2}
              draggable={draggable}
              onClick={() => handleElementClick(el.id)}
              onTap={() => handleElementClick(el.id)}
              onDragEnd={(e) => handleElementDragEnd(el.id, e)}
              {...(isSelected && {
                shadowColor: "#3b82f6",
                shadowBlur: 8,
                shadowOpacity: 0.6,
              })}
            />
          );

        case "circle":
          return (
            <Circle
              key={el.id}
              x={el.x}
              y={el.y}
              radius={el.radius ?? 0}
              stroke={el.color}
              strokeWidth={el.strokeWidth}
              draggable={draggable}
              onClick={() => handleElementClick(el.id)}
              onTap={() => handleElementClick(el.id)}
              onDragEnd={(e) => handleElementDragEnd(el.id, e)}
              {...(isSelected && {
                shadowColor: "#3b82f6",
                shadowBlur: 8,
                shadowOpacity: 0.6,
              })}
            />
          );

        case "sticky":
          return (
            <Group
              key={el.id}
              x={el.x}
              y={el.y}
              draggable={draggable}
              onClick={() => handleElementClick(el.id)}
              onTap={() => handleElementClick(el.id)}
              onDragEnd={(e) => handleElementDragEnd(el.id, e)}
            >
              <Rect
                width={el.width ?? DEFAULT_STICKY_SIZE.width}
                height={el.height ?? DEFAULT_STICKY_SIZE.height}
                fill={el.stickyColor ?? "#fef08a"}
                cornerRadius={4}
                shadowColor="#000"
                shadowBlur={4}
                shadowOpacity={0.2}
                shadowOffsetY={2}
                {...(isSelected && {
                  stroke: "#3b82f6",
                  strokeWidth: 2,
                })}
              />
              <Text
                x={10}
                y={10}
                width={(el.width ?? DEFAULT_STICKY_SIZE.width) - 20}
                height={(el.height ?? DEFAULT_STICKY_SIZE.height) - 20}
                text={el.text ?? ""}
                fontSize={16}
                fill="#000000"
                wrap="word"
              />
            </Group>
          );

        case "text":
          return (
            <Text
              key={el.id}
              x={el.x}
              y={el.y}
              text={el.text ?? ""}
              fontSize={20}
              fill={el.color}
              draggable={draggable}
              onClick={() => handleElementClick(el.id)}
              onTap={() => handleElementClick(el.id)}
              onDragEnd={(e) => handleElementDragEnd(el.id, e)}
              {...(isSelected && {
                shadowColor: "#3b82f6",
                shadowBlur: 8,
                shadowOpacity: 0.6,
              })}
            />
          );

        default:
          return null;
      }
    },
    [currentTool, selectedId, handleElementClick, handleElementDragEnd]
  );

  const renderDraft = useCallback(() => {
    if (!draftElement) return null;

    switch (draftElement.type) {
      case "pen":
      case "eraser":
        return (
          <Line
            points={draftElement.points ?? []}
            stroke={draftElement.type === "eraser" ? canvasBg : draftElement.color}
            strokeWidth={draftElement.strokeWidth}
            lineCap="round"
            lineJoin="round"
            tension={0.3}
            globalCompositeOperation={
              draftElement.type === "eraser" ? "destination-out" : "source-over"
            }
          />
        );

      case "rectangle":
        return (
          <Rect
            x={draftElement.x}
            y={draftElement.y}
            width={draftElement.width ?? 0}
            height={draftElement.height ?? 0}
            stroke={draftElement.color}
            strokeWidth={draftElement.strokeWidth}
            dash={[8, 4]}
          />
        );

      case "circle":
        return (
          <Circle
            x={draftElement.x}
            y={draftElement.y}
            radius={draftElement.radius ?? 0}
            stroke={draftElement.color}
            strokeWidth={draftElement.strokeWidth}
            dash={[8, 4]}
          />
        );

      default:
        return null;
    }
  }, [draftElement]);

  const cursor = isSpaceHeld
    ? isPanning
      ? "grabbing"
      : "grab"
    : currentTool === "pointer"
      ? "default"
      : currentTool === "eraser"
        ? "cell"
        : "crosshair";

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-hidden"
      style={{ cursor, backgroundColor: canvasBg }}
    >
      <Stage
        width={stageSize.width}
        height={stageSize.height}
        x={viewPosition.x}
        y={viewPosition.y}
        scaleX={scale}
        scaleY={scale}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
      >
        <Layer>
          {elements.map(renderElement)}
          {renderDraft()}
        </Layer>
      </Stage>
    </div>
  );
}
