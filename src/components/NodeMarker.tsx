"use client";

import React from "react";
import type { NodeType } from "@/types/firmament";

export type NodeMarkerShape = "star" | "dot" | "ring";

/** Mirrors the 3D marker hierarchy: ayah = 8-point rosette, narrator = ring, else dot. */
export function markerShapeForNodeType(type: NodeType): NodeMarkerShape {
  if (type === "ayah") return "star";
  if (type === "narrator") return "ring";
  return "dot";
}

interface NodeMarkerProps {
  shape: NodeMarkerShape;
  color: string;
  className?: string;
}

export default function NodeMarker({
  shape,
  color,
  className = "h-2.5 w-2.5",
}: NodeMarkerProps) {
  if (shape === "star") {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
        style={{ filter: `drop-shadow(0 0 3px ${color}aa)` }}
      >
        <rect x="4" y="4" width="8" height="8" fill={color} />
        <rect
          x="4"
          y="4"
          width="8"
          height="8"
          fill={color}
          transform="rotate(45 8 8)"
        />
      </svg>
    );
  }

  if (shape === "ring") {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
        style={{ filter: `drop-shadow(0 0 3px ${color}77)` }}
      >
        <circle
          cx="8"
          cy="8"
          r="5.2"
          fill="none"
          stroke={color}
          strokeWidth="2"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={{ filter: `drop-shadow(0 0 3px ${color}aa)` }}
    >
      <circle cx="8" cy="8" r="5" fill={color} opacity="0.22" />
      <circle cx="8" cy="8" r="3.2" fill={color} />
    </svg>
  );
}
