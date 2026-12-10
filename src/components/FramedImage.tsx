import {
  getAlignClass,
  getClipStyle,
  getShapeStyles,
  getSizeWidthClass,
} from "@/lib/frames";
import type { ImageFrameConfig } from "@/lib/types";

interface FramedImageProps {
  src: string;
  alt: string;
  caption?: string;
  frame: ImageFrameConfig;
  previewMode?: boolean;
}

export function FramedImage({
  src,
  alt,
  caption,
  frame,
  previewMode = false,
}: FramedImageProps) {
  const { aspectClass, shapeClass, clipPath } = getShapeStyles(frame.shape);
  const sizeClass = previewMode
    ? "w-full"
    : `w-full ${getSizeWidthClass(frame.size, frame.shape)} ${getAlignClass(frame.align)}`;

  const isPolaroid = frame.shape === "polaroid";
  const hasClipPath = Boolean(clipPath);

  const wrapperBorderClass = isPolaroid
    ? "bg-white p-3 pb-8 shadow-md border border-[#e7e2d8] rounded-sm"
    : frame.border === "mat" && !hasClipPath
      ? `bg-white p-2.5 sm:p-3 shadow-sm border border-[#e7e2d8] ${shapeClass}`
      : frame.border === "thin" && !hasClipPath
        ? `ring-1 ring-[#18181b]/20 ${shapeClass}`
        : "";

  // For clip-path shapes (hexagon, diamond), wrap in a clipped outer frame when border/mat is active
  const clippedOuterStyle =
    hasClipPath && frame.border !== "none"
      ? {
          ...getClipStyle(clipPath),
          padding: frame.border === "mat" ? "10px" : "3px",
          backgroundColor: frame.border === "mat" ? "#ffffff" : "#18181b",
        }
      : undefined;

  return (
    <figure className={`${sizeClass} ${previewMode ? "" : "my-7"}`}>
      <div
        className={`${wrapperBorderClass} ${
          hasClipPath && frame.border === "mat" ? "drop-shadow-sm" : ""
        }`}
        style={clippedOuterStyle}
      >
        <div
          className={`relative w-full overflow-hidden bg-[#efebe2] ${aspectClass} ${
            hasClipPath ? "" : shapeClass
          }`}
          style={getClipStyle(clipPath)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt || "Post image"}
            className="w-full h-full object-cover"
          />
        </div>

        {isPolaroid && caption && !previewMode && (
          <figcaption className="mt-3 text-center font-editorial italic text-sm text-[#52525b]">
            {caption}
          </figcaption>
        )}
      </div>

      {!isPolaroid && caption && !previewMode && (
        <figcaption className="mt-2.5 text-center text-xs sm:text-sm text-[#64625c] italic">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
