"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

type GamePhase = "setup" | "viewing" | "discussion" | "reveal";

interface PlayerRole {
  name: string;
  role: "IMPOSTER" | "NORMAL";
  word: string;
}

interface ImposterGameProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  hydrated: boolean;
}

export default function ImposterGame({ playerName, setPlayerName, hydrated }: ImposterGameProps) {
  // Game state
  const [phase, setPhase] = useState<GamePhase>("setup");
  const [players, setPlayers] = useState<string[]>([]);
  const [imposterCount, setImposterCount] = useState<number>(1);
  const [giveImposterHint, setGiveImposterHint] = useState<boolean>(false);
  const [category, setCategory] = useState<string>("");
  const [secretWord, setSecretWord] = useState<string>("");
  const [hintWord, setHintWord] = useState<string>("");
  const [playerRoles, setPlayerRoles] = useState<PlayerRole[]>([]);
  const [viewingIndex, setViewingIndex] = useState<number>(0);
  const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);
  const [autoHideSeconds, setAutoHideSeconds] = useState<number>(0);
  const [loadingWord, setLoadingWord] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const revealTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stopwatch state
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [hasLoaded, setHasLoaded] = useState<boolean>(false);

  // Load state from local storage on hydration
  useEffect(() => {
    if (hydrated) {
      const saved = localStorage.getItem("imposter_game_state");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.phase) setPhase(parsed.phase);
          if (parsed.players) setPlayers(parsed.players);
          if (parsed.imposterCount) setImposterCount(parsed.imposterCount);
          if (parsed.giveImposterHint !== undefined) setGiveImposterHint(Boolean(parsed.giveImposterHint));
          if (parsed.category) setCategory(parsed.category);
          if (parsed.secretWord) setSecretWord(parsed.secretWord);
          if (parsed.hintWord) setHintWord(parsed.hintWord);
          if (parsed.playerRoles) setPlayerRoles(parsed.playerRoles);
          if (parsed.viewingIndex !== undefined) setViewingIndex(parsed.viewingIndex);
          if (parsed.timerSeconds !== undefined) setTimerSeconds(parsed.timerSeconds);
        } catch (e) {
          console.error("Failed to load imposter game state from localStorage:", e);
        }
      } else {
        setPlayers([playerName || "Ashu", "Rohit", "Virat", "Rahul"]);
      }
      setHasLoaded(true);
    }
  }, [hydrated, playerName]);

  // Save state to local storage when state changes
  useEffect(() => {
    if (hydrated && hasLoaded) {
      const stateToSave = {
        phase,
        players,
        imposterCount,
        giveImposterHint,
        category,
        secretWord,
        hintWord,
        playerRoles,
        viewingIndex,
        timerSeconds,
      };
      localStorage.setItem("imposter_game_state", JSON.stringify(stateToSave));
    }
  }, [
    hydrated,
    hasLoaded,
    phase,
    players,
    imposterCount,
    giveImposterHint,
    category,
    secretWord,
    hintWord,
    playerRoles,
    viewingIndex,
    timerSeconds,
  ]);

  // Handle stopwatch interval
  useEffect(() => {
    if (timerActive) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerActive]);

  const clearRevealTimer = useCallback(() => {
    if (revealTimerRef.current) {
      clearInterval(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  const hideCard = useCallback(() => {
    clearRevealTimer();
    setIsCardFlipped(false);
    setAutoHideSeconds(0);
  }, [clearRevealTimer]);

  const toggleCardFlip = useCallback(() => {
    if (isCardFlipped) {
      hideCard();
      return;
    }

    clearRevealTimer();
    setIsCardFlipped(true);
    let remaining = 5;
    setAutoHideSeconds(remaining);

    revealTimerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearRevealTimer();
        setIsCardFlipped(false);
        setAutoHideSeconds(0);
      } else {
        setAutoHideSeconds(remaining);
      }
    }, 1000);
  }, [isCardFlipped, clearRevealTimer, hideCard]);

  // Clean up auto-hide timer on unmount
  useEffect(() => {
    return () => clearRevealTimer();
  }, [clearRevealTimer]);

  // Adjust imposter count limit when player count changes
  useEffect(() => {
    const maxImposters = Math.max(1, players.length - 2);
    if (imposterCount > maxImposters) {
      setImposterCount(maxImposters);
    }
  }, [players.length, imposterCount]);

  // Format stopwatch seconds
  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Add a new player
  const addPlayer = useCallback(() => {
    setPlayers((prev) => [...prev, `Player ${prev.length + 1}`]);
  }, []);

  // Update player name
  const updatePlayerName = useCallback((index: number, newName: string) => {
    setPlayers((prev) => {
      const copy = [...prev];
      copy[index] = newName;
      return copy;
    });
  }, []);

  // Remove a player
  const removePlayer = useCallback((index: number) => {
    setPlayers((prev) => {
      if (prev.length <= 3) return prev; // Keep minimum of 3
      return prev.filter((_, idx) => idx !== index);
    });
  }, []);

  // Start the game
  const startGame = async () => {
    // Validate names are not empty
    const cleanedPlayers = players.map((p) => p.trim());
    if (cleanedPlayers.some((p) => p === "")) {
      setErrorMsg("Please fill in all player names.");
      return;
    }
    setErrorMsg("");
    setLoadingWord(true);

    try {
      // Load used words from localStorage
      let usedWords: string[] = [];
      const savedUsedWords = localStorage.getItem("imposter_used_words");
      if (savedUsedWords) {
        try {
          usedWords = JSON.parse(savedUsedWords);
          if (!Array.isArray(usedWords)) usedWords = [];
        } catch {
          usedWords = [];
        }
      }

      const res = await fetch("/api/word", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ usedWords, includeHint: giveImposterHint }),
      });

      if (!res.ok) {
        throw new Error("API call failed");
      }
      const data = await res.json();
      const newWord = data.word.toUpperCase();
      setCategory(data.category);
      setSecretWord(newWord);
      setHintWord(
        giveImposterHint && typeof data.hint === "string" && data.hint.trim().length > 0
          ? data.hint.trim().toUpperCase()
          : ""
      );

      // Add to used words, keeping it unique and capped at 200
      const updatedUsedWords = [...usedWords.filter((w) => w.toUpperCase() !== newWord), newWord];
      if (updatedUsedWords.length > 200) {
        updatedUsedWords.shift(); // Remove the oldest word
      }
      localStorage.setItem("imposter_used_words", JSON.stringify(updatedUsedWords));

      // Randomly assign imposters
      const imposterIndices = new Set<number>();
      const maxImposters = Math.min(imposterCount, cleanedPlayers.length - 2);
      while (imposterIndices.size < maxImposters) {
        const randIdx = Math.floor(Math.random() * cleanedPlayers.length);
        imposterIndices.add(randIdx);
      }

      // Build roles
      const roles: PlayerRole[] = cleanedPlayers.map((name, idx) => {
        const isImposter = imposterIndices.has(idx);
        return {
          name,
          role: isImposter ? "IMPOSTER" : "NORMAL",
          word: isImposter ? "IMPOSTER" : newWord,
        };
      });

      setPlayerRoles(roles);
      setViewingIndex(0);
      hideCard();
      setPhase("viewing");
    } catch (err) {
      console.error("Failed to start game:", err);
      setErrorMsg("Failed to load secret word. Please try again.");
    } finally {
      setLoadingWord(false);
    }
  };

  // Move to previous player in viewing phase
  const prevPlayer = () => {
    hideCard();
    if (viewingIndex > 0) {
      setViewingIndex((prev) => prev - 1);
    }
  };

  // Move to next player in viewing phase
  const nextPlayer = () => {
    hideCard();
    if (viewingIndex < playerRoles.length - 1) {
      setViewingIndex((prev) => prev + 1);
    } else {
      // All players have viewed, start discussion
      setTimerSeconds(0);
      setTimerActive(true);
      setPhase("discussion");
    }
  };

  // Reset the game to setup, keeping current players list
  const playAgain = () => {
    setPhase("setup");
    setTimerActive(false);
    setTimerSeconds(0);
    setViewingIndex(0);
    hideCard();
    setHintWord("");
    setErrorMsg("");
  };

  // Render loading state for SSR
  if (!hydrated) {
    return (
      <div className="card-glass p-6 min-h-[420px] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="card-glass p-6 flex flex-col gap-5 min-h-[420px] relative overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-lg">
          🕵️
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Imposter Hunt</h2>
          <p className="text-xs text-muted">A social deduction local multiplayer game</p>
        </div>
      </div>

      {/* ── 1. Setup Phase ── */}
      {phase === "setup" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          {errorMsg && (
            <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300 px-3 py-2 rounded-xl text-xs">
              ⚠️ {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-6">
            {/* Left side: Players list */}
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Players Name</span>
              <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto custom-scroll pr-1">
                {players.map((player, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      className="flex-1 px-3 py-2 rounded-xl bg-surface border border-subtle text-xs text-foreground focus:outline-none focus:border-indigo-500 transition-colors"
                      value={player}
                      onChange={(e) => updatePlayerName(idx, e.target.value)}
                      placeholder={`Player ${idx + 1}`}
                      maxLength={18}
                    />
                    <button
                      onClick={() => removePlayer(idx)}
                      disabled={players.length <= 3}
                      className="p-2 rounded-xl border border-subtle bg-surface/50 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-300 dark:hover:border-rose-500/30 text-rose-600 dark:text-rose-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                      title="Remove player"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={addPlayer}
                className="mt-1 flex items-center justify-center gap-2 p-2.5 rounded-xl border border-dashed border-subtle hover:border-indigo-500/50 hover:bg-indigo-500/5 text-xs text-secondary font-semibold transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add Player
              </button>
            </div>

            {/* Right side: Settings */}
            <div className="flex flex-col gap-4 p-4 rounded-2xl bg-surface/40 border border-subtle/60 self-start">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-bold text-muted uppercase tracking-wider">
                  How Many Imposters
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, players.length - 2)}
                    value={imposterCount}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      const maxLimit = Math.max(1, players.length - 2);
                      setImposterCount(Math.min(maxLimit, Math.max(1, val)));
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-subtle text-center text-sm font-semibold text-foreground focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <span className="text-[9px] text-muted">
                  Max allowed: {Math.max(1, players.length - 2)} for {players.length} players
                </span>
              </div>

              <div className="h-px bg-subtle/60" />

              {/* Imposter Hint Word Toggle */}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={giveImposterHint}
                  onClick={() => setGiveImposterHint((prev) => !prev)}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    giveImposterHint
                      ? "bg-indigo-500/10 border-indigo-500/40 text-foreground"
                      : "bg-surface border-subtle text-secondary hover:border-indigo-500/30"
                  }`}
                >
                  <span className="text-[11px] font-semibold text-left">
                    Hint Word
                  </span>
                  <div
                    className={`w-9 h-5 shrink-0 rounded-full p-0.5 transition-colors flex items-center ${
                      giveImposterHint ? "bg-indigo-500" : "bg-subtle"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                        giveImposterHint ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </div>
                </button>
                <span className="text-[9px] text-muted leading-snug">
                  {giveImposterHint
                    ? "Imposter gets an AI-suggested 1-word clue on their card (offline fallback if unavailable)"
                    : "Imposter only sees their role with no clue"}
                </span>
              </div>
            </div>
          </div>

          {/* Action button centered below columns */}
          <div className="flex justify-center mt-3">
            <button
              onClick={startGame}
              disabled={loadingWord}
              className="btn-primary px-10 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {loadingWord ? (
                <>
                  <span className="spinner" />
                  Starting...
                </>
              ) : (
                "Start Game"
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── 2. Viewing Phase ── */}
      {phase === "viewing" && playerRoles[viewingIndex] && (
        <div className="flex-1 flex flex-col items-center gap-4 fade-in-up py-2">
          <p className="text-xs text-muted text-center max-w-xs">
            Pass the device and tap Flip Card to privately view your word (auto-hides in 5s).
          </p>

          {/* 3D Flip Card */}
          <div className="w-full max-w-sm h-80" style={{ perspective: "1000px" }}>
            <button
              type="button"
              onClick={toggleCardFlip}
              aria-label={isCardFlipped ? "Hide card" : `Flip card for ${playerRoles[viewingIndex].name}`}
              aria-pressed={isCardFlipped}
              className="relative w-full h-full cursor-pointer outline-none focus:ring-2 focus:ring-indigo-500/50 rounded-2xl"
              style={{
                transformStyle: "preserve-3d",
                transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
                transform: isCardFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              {/* Front Face (Hidden) */}
              <div
                className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center gap-3 border bg-surface border-subtle hover:border-indigo-500/40 text-secondary transition-colors px-5 text-center"
                style={{ backfaceVisibility: "hidden" }}
              >
                <span className="text-[10px] font-mono font-semibold text-muted uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-background/60 border border-subtle">
                  Player {viewingIndex + 1} of {playerRoles.length}
                </span>
                <div className="w-16 h-16 rounded-full bg-subtle/30 flex items-center justify-center border border-subtle/50 text-dimmed/40">
                  <svg
                    className="w-9 h-9"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                    />
                  </svg>
                </div>
                <span className="text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-indigo-300 truncate max-w-full">
                  {playerRoles[viewingIndex].name}
                </span>
                <span className="mt-1 px-5 py-2 rounded-xl bg-indigo-500/15 border border-indigo-500/35 text-xs font-bold text-indigo-300 tracking-wide">
                  🔄 Flip Card
                </span>
              </div>

              {/* Back Face (Revealed — secret text only mounted while flipped) */}
              <div
                className={`absolute inset-0 rounded-2xl flex flex-col items-center justify-center gap-2.5 border overflow-hidden px-4 text-center ${
                  playerRoles[viewingIndex]?.role === "IMPOSTER"
                    ? "bg-rose-500/10 border-rose-500/40 shadow-lg shadow-rose-500/10"
                    : "bg-indigo-500/10 border-indigo-500/40 shadow-lg shadow-indigo-500/10"
                }`}
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                {isCardFlipped && (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-secondary truncate max-w-full">
                      {playerRoles[viewingIndex].name}
                    </span>

                    {playerRoles[viewingIndex]?.role === "IMPOSTER" ? (
                      <>
                        <span className="text-[10px] font-bold text-rose-500 uppercase tracking-widest">
                          Your Role
                        </span>
                        <span className="text-4xl md:text-5xl font-black uppercase tracking-wider text-foreground filter drop-shadow-sm">
                          IMPOSTER
                        </span>
                        {giveImposterHint && hintWord && (
                          <div className="mt-1 px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 flex flex-col items-center gap-0.5">
                            <span className="text-[9px] font-bold uppercase tracking-widest text-secondary">
                              Hint Word
                            </span>
                            <span className="text-lg md:text-xl font-mono font-extrabold uppercase tracking-wider text-foreground">
                              {hintWord}
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                          Your Word Is
                        </span>
                        <span className="text-4xl md:text-5xl font-black uppercase tracking-wider text-foreground filter drop-shadow-sm">
                          {playerRoles[viewingIndex]?.word}
                        </span>
                      </>
                    )}

                    <span className="text-[11px] font-medium text-secondary mt-2">
                      Auto-hides in <span className="font-mono font-bold text-foreground">{autoHideSeconds}s</span> • Tap to hide
                    </span>

                    {/* 5-second countdown progress bar */}
                    <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-subtle/40">
                      <div
                        className={`h-full ${
                          playerRoles[viewingIndex]?.role === "IMPOSTER"
                            ? "bg-rose-500"
                            : "bg-indigo-500"
                        }`}
                        style={{
                          width: `${(autoHideSeconds / 5) * 100}%`,
                          transition: "width 1s linear",
                        }}
                      />
                    </div>
                  </>
                )}
              </div>
            </button>
          </div>

          {/* Primary Flip Button + Player Navigation */}
          <button
            type="button"
            onClick={toggleCardFlip}
            className="w-full max-w-sm py-2.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {isCardFlipped ? (
              <>
                <span>🙈 Hide Card</span>
                <span className="font-mono text-[11px] opacity-80">({autoHideSeconds}s)</span>
              </>
            ) : (
              <span>🔄 Flip Card to Reveal</span>
            )}
          </button>

          {/* Previous / Next Navigation Buttons */}
          <div className="w-full max-w-sm grid grid-cols-[120px_1fr] sm:grid-cols-2 gap-3 mt-1">
            <button
              type="button"
              onClick={prevPlayer}
              disabled={viewingIndex === 0}
              className="py-3 px-3 rounded-xl border border-subtle bg-surface hover:border-indigo-500/40 text-xs sm:text-sm font-semibold text-secondary hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={nextPlayer}
              className="btn-primary py-3 px-3 text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {viewingIndex < playerRoles.length - 1 ? (
                <>
                  <span>Next Player</span>
                  <svg
                    className="w-4 h-4 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </>
              ) : (
                "Start Discussion"
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── 3. Discussion Phase ── */}
      {phase === "discussion" && (
        <div className="flex-1 flex flex-col items-center gap-5 fade-in-up py-2">
          {/* Discussion Header */}
          <div className="text-center">
            <h3 className="text-lg font-bold text-foreground">Discuss & Vote</h3>
            <p className="text-xs text-muted">Category: <span className="text-indigo-400 font-semibold">{category}</span></p>
          </div>

          {/* Stopwatch Timer */}
          <div className="flex flex-col items-center gap-2.5 p-5 rounded-2xl bg-surface/50 border border-subtle/80 min-w-[240px]">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Elapsed Time</span>
            <div className="text-4xl font-mono font-black text-indigo-300 tracking-wider">
              {formatTime(timerSeconds)}
            </div>

            {/* Timer Controls */}
            <div className="flex items-center gap-3 mt-1.5">
              <button
                onClick={() => setTimerActive((prev) => !prev)}
                className={`p-2 rounded-xl border transition-colors cursor-pointer flex items-center justify-center ${timerActive
                    ? "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20"
                    : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20"
                  }`}
                title={timerActive ? "Pause Timer" : "Start Timer"}
              >
                {timerActive ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
              <button
                onClick={() => setTimerSeconds(0)}
                className="p-2 rounded-xl border border-subtle bg-surface/50 hover:bg-surface text-secondary transition-colors cursor-pointer"
                title="Reset Timer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 6.577L20 8" />
                </svg>
              </button>
            </div>
          </div>

          {/* Player Grid List */}
          <div className="w-full max-w-md flex flex-col gap-2">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider px-1">Active Players</span>
            <div className="grid grid-cols-2 gap-2 max-h-[140px] overflow-y-auto custom-scroll pr-1">
              {players.map((name, idx) => (
                <div key={idx} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface border border-subtle/50">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500/40" />
                  <span className="text-xs font-medium text-foreground truncate">{name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Finish Button */}
          <button
            onClick={() => {
              setTimerActive(false);
              setPhase("reveal");
            }}
            className="btn-primary mt-2 px-10"
          >
            🏁 Finish Game & Reveal
          </button>
        </div>
      )}

      {/* ── 4. Reveal Phase ── */}
      {phase === "reveal" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          <div className="text-center">
            <h3 className="text-lg font-bold text-foreground">Round Results</h3>
            <p className="text-xs text-muted">
              Word: <span className="text-indigo-400 font-semibold">{secretWord}</span> | Category: <span className="text-indigo-400 font-semibold">{category}</span>
              {giveImposterHint && hintWord && (
                <>
                  {" "}| Hint: <span className="text-indigo-400 font-semibold">{hintWord}</span>
                </>
              )}
            </p>
          </div>

          {/* Results Table */}
          <div className="flex-1 border border-subtle rounded-2xl overflow-hidden bg-surface/20">
            <div className="grid grid-cols-[1fr_130px] border-b border-subtle bg-surface/50 text-[10px] font-bold text-muted uppercase tracking-wider px-4 py-2.5">
              <div>Player Name</div>
              <div>Role / Word</div>
            </div>
            <div className="flex flex-col max-h-[220px] overflow-y-auto custom-scroll">
              {playerRoles.map((roleObj, idx) => {
                const isImposter = roleObj.role === "IMPOSTER";
                return (
                  <div
                    key={idx}
                    className={`grid grid-cols-[1fr_130px] items-center px-4 py-2.5 border-b border-subtle/50 text-xs transition-colors ${
                      isImposter
                        ? "bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 border-l-4 border-l-rose-500"
                        : "text-foreground"
                    }`}
                  >
                    <div className="font-bold truncate pr-2">{roleObj.name}</div>
                    <div className={`font-mono font-bold text-[10px] uppercase px-2.5 py-1 rounded-lg w-fit ${
                      isImposter
                        ? "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                        : "bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                    }`}>
                      {roleObj.word}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center mt-2">
            <button onClick={playAgain} className="btn-primary flex items-center gap-2">
              🔄 Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
