"use client";

import React from "react";
import { useTheme } from "@/hooks/useTheme";

export default function ThemeToggle() {
  const { theme, toggle, hydrated } = useTheme();

  if (!hydrated) {
    // Return a placeholder of the same size to avoid layout shifts during hydration
    return (
      <div className="w-[36px] h-[36px] rounded-[10px] bg-surface border border-subtle" />
    );
  }

  return (
    <button
      onClick={toggle}
      className="theme-toggle"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}
