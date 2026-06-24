"use client";

import React from "react";

export type RpsType = "rock" | "paper" | "scissors";

interface RpsChoiceProps {
  type: RpsType;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}

const DETAILS: Record<RpsType, { emoji: string; label: string; border: string; glow: string; color: string }> = {
  rock: {
    emoji: "✊",
    label: "Rock",
    border: "border-rose-500/20 hover:border-rose-500/40 focus:border-rose-500/50",
    glow: "shadow-rose-500/10",
    color: "text-rose-400",
  },
  paper: {
    emoji: "🖐️",
    label: "Paper",
    border: "border-emerald-500/20 hover:border-emerald-500/40 focus:border-emerald-500/50",
    glow: "shadow-emerald-500/10",
    color: "text-emerald-400",
  },
  scissors: {
    emoji: "✌️",
    label: "Scissors",
    border: "border-sky-500/20 hover:border-sky-500/40 focus:border-sky-500/50",
    glow: "shadow-sky-500/10",
    color: "text-sky-400",
  },
};

export default function RpsChoice({ type, selected, disabled, onClick }: RpsChoiceProps) {
  const details = DETAILS[type];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex flex-col items-center gap-2 p-4 rounded-xl border bg-surface transition-all select-none ${
        selected
          ? `scale-[1.05] border-indigo-500 ${details.glow} shadow-lg ring-1 ring-indigo-500/30`
          : `${details.border} hover:-translate-y-0.5`
      } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span className="text-4xl filter drop-shadow-sm">{details.emoji}</span>
      <span className={`text-xs font-bold ${details.color}`}>{details.label}</span>
    </button>
  );
}
