export type ToolMode =
  | "pointer"
  | "pen"
  | "rectangle"
  | "circle"
  | "sticky"
  | "text"
  | "eraser";

export interface Point {
  x: number;
  y: number;
}

export interface DrawElement {
  id: string;
  type: ToolMode;
  points?: number[]; // flattened [x1,y1,x2,y2,...] for pen strokes
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  text?: string;
  color: string;
  strokeWidth: number;
  stickyColor?: string; // for sticky notes
}

export interface CanvasState {
  elements: DrawElement[];
  viewPosition: { x: number; y: number };
  scale: number;
}
