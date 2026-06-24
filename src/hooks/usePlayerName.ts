"use client";

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "player_name";
const DEFAULT_NAME = "Guest Player";

export function usePlayerName() {
  // Start with default to avoid SSR hydration mismatch
  const [name, setNameState] = useState<string>(DEFAULT_NAME);
  const [hydrated, setHydrated] = useState(false);

  // Read from localStorage after mount (client-only)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && stored.trim().length > 0) {
        setNameState(stored.trim());
      }
    } catch {
      // localStorage unavailable (e.g., privacy mode)
    }
    setHydrated(true);
  }, []);

  const setName = useCallback((newName: string) => {
    const trimmed = newName.trim();
    const finalName = trimmed.length > 0 ? trimmed : DEFAULT_NAME;
    setNameState(finalName);
    try {
      localStorage.setItem(STORAGE_KEY, finalName);
    } catch {
      // Silently fail if localStorage is unavailable
    }
  }, []);

  return { name, setName, hydrated };
}
