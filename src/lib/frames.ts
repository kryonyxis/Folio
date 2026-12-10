import type { CSSProperties } from "react";
import type { FrameAlign, FrameBorder, FrameShape, FrameSize } from "./types";

export interface FrameShapeMeta {
  id: FrameShape;
  label: string;
  description: string;
}

export const FRAME_SHAPES: FrameShapeMeta[] = [
  { id: "rectangle", label: "Rectangle", description: "Classic editorial frame" },
  { id: "rounded", label: "Rounded", description: "Soft curved corners" },
  { id: "circle", label: "Circle", description: "1:1 circular crop" },
  { id: "oval", label: "Oval", description: "Portrait ellipse" },
  { id: "arch", label: "Arch", description: "Architectural arch" },
  { id: "hexagon", label: "Hexagon", description: "Six-sided geometric" },
  { id: "diamond", label: "Diamond", description: "Rotated rhombus crop" },
  { id: "polaroid", label: "Polaroid", description: "Instant print border" },
];

export const FRAME_SIZES: { id: FrameSize; label: string }[] = [
  { id: "compact", label: "Compact" },
  { id: "medium", label: "Medium" },
  { id: "wide", label: "Wide" },
];

export const FRAME_ALIGNS: { id: FrameAlign; label: string }[] = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
];

export const FRAME_BORDERS: { id: FrameBorder; label: string }[] = [
  { id: "none", label: "Clean" },
  { id: "thin", label: "Ink Line" },
  { id: "mat", label: "Gallery Mat" },
];

export function getShapeStyles(shape: FrameShape): {
  aspectClass: string;
  shapeClass: string;
  clipPath?: string;
} {
  switch (shape) {
    case "rectangle":
      return {
        aspectClass: "aspect-[16/10]",
        shapeClass: "rounded-sm",
      };
    case "rounded":
      return {
        aspectClass: "aspect-[16/10]",
        shapeClass: "rounded-3xl",
      };
    case "circle":
      return {
        aspectClass: "aspect-square",
        shapeClass: "rounded-full",
      };
    case "oval":
      return {
        aspectClass: "aspect-[3/4]",
        shapeClass: "rounded-[50%]",
      };
    case "arch":
      return {
        aspectClass: "aspect-[4/5]",
        shapeClass: "rounded-t-full rounded-b-md",
      };
    case "hexagon":
      return {
        aspectClass: "aspect-square",
        shapeClass: "",
        clipPath: "polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)",
      };
    case "diamond":
      return {
        aspectClass: "aspect-square",
        shapeClass: "",
        clipPath: "polygon(50% 2%, 98% 50%, 50% 98%, 2% 50%)",
      };
    case "polaroid":
      return {
        aspectClass: "aspect-square",
        shapeClass: "rounded-xs",
      };
  }
}

export function getSizeWidthClass(size: FrameSize, shape: FrameShape): string {
  const isSquareOrTall =
    shape === "circle" ||
    shape === "oval" ||
    shape === "arch" ||
    shape === "hexagon" ||
    shape === "diamond" ||
    shape === "polaroid";

  if (isSquareOrTall) {
    switch (size) {
      case "compact":
        return "max-w-[220px]";
      case "medium":
        return "max-w-[340px]";
      case "wide":
        return "max-w-[460px]";
    }
  }

  switch (size) {
    case "compact":
      return "max-w-[320px]";
    case "medium":
      return "max-w-[540px]";
    case "wide":
      return "max-w-full";
  }
}

export function getAlignClass(align: FrameAlign): string {
  switch (align) {
    case "left":
      return "mr-auto";
    case "center":
      return "mx-auto";
    case "right":
      return "ml-auto";
  }
}

export function getClipStyle(clipPath?: string): CSSProperties | undefined {
  return clipPath ? { clipPath } : undefined;
}
