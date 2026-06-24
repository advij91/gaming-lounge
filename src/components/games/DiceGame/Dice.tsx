"use client";

import React from "react";

interface DiceProps {
  value: number;
  rolling?: boolean;
  landed?: boolean;
}

/**
 * Renders a single dice face using CSS grid dots.
 * The 3x3 grid uses positions: tl, tc, tr, ml, mc, mr, bl, bc, br
 */
const DOT_LAYOUTS: Record<number, string[]> = {
  1: ["mc"],
  2: ["tr", "bl"],
  3: ["tr", "mc", "bl"],
  4: ["tl", "tr", "bl", "br"],
  5: ["tl", "tr", "mc", "bl", "br"],
  6: ["tl", "tr", "ml", "mr", "bl", "br"],
};

export default function Dice({ value, rolling = false, landed = false }: DiceProps) {
  const clampedValue = Math.max(1, Math.min(6, value));
  const dots = DOT_LAYOUTS[clampedValue] || DOT_LAYOUTS[1];

  const faceClasses = [
    "dice-face",
    rolling ? "rolling" : "",
    landed ? "dice-landed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={faceClasses} aria-label={`Dice showing ${clampedValue}`}>
      {dots.map((pos) => (
        <div key={pos} className={`dice-dot dot-${pos}`} />
      ))}
    </div>
  );
}
