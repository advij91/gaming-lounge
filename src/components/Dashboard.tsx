"use client";

import React, { useState, useEffect } from "react";
import DiceGame from "./games/DiceGame/DiceGame";
import CoinFlipGame from "./games/CoinFlipGame/CoinFlipGame";
import RpsGame from "./games/RpsGame/RpsGame";
import SudokuGame from "./games/SudokuGame/SudokuGame";
import ImposterGame from "./games/ImposterGame/ImposterGame";
import MafiaGame from "./games/MafiaGame/MafiaGame";
import TeamBuilderGame from "./games/TeamBuilderGame/TeamBuilderGame";
import Guestbook from "./Guestbook";
import CommentsSidebar from "./CommentsSidebar";
import ThemeToggle from "./common/ThemeToggle";
import { usePlayerName } from "@/hooks/usePlayerName";

export interface Comment {
  id: string;
  author: string;
  message: string;
  timestamp: Date;
}

type GameId = "dice" | "coin" | "rps" | "sudoku" | "imposter" | "mafia" | "teambuilder";

export default function Dashboard() {
  const { name: playerName, setName: setPlayerName, hydrated } = usePlayerName();
  const [comments, setComments] = useState<Comment[]>([]);
  const [activeGame, setActiveGame] = useState<GameId>("dice");
  const [zenMode, setZenMode] = useState(false);

  // Exit Zen Mode with Escape (unless typing in an input/textarea/select)
  useEffect(() => {
    if (!zenMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }
      setZenMode(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [zenMode]);

  // Load and refresh comments
  const fetchComments = async () => {
    try {
      const res = await fetch("/api/comment");
      if (res.ok) {
        const { comments: serverComments } = await res.json();
        const formatted = serverComments.map((c: any) => ({
          ...c,
          timestamp: new Date(c.timestamp),
        }));
        setComments(formatted);
      }
    } catch (err) {
      console.error("Failed to fetch comments:", err);
    }
  };

  useEffect(() => {
    fetchComments();
  }, []);

  const addComment = (author: string, message: string) => {
    // Optimistic local UI update
    setComments((prev) => [
      {
        id: crypto.randomUUID(),
        author,
        message,
        timestamp: new Date(),
      },
      ...prev,
    ]);

    // Refresh list in background
    fetchComments();
  };

  const games = [
    { id: "dice" as const, name: "Dice Duel", icon: "🎲", desc: "Dice vs Computer" },
    { id: "coin" as const, name: "Coin Flipper", icon: "👑", desc: "Toss & Prediction Streaks" },
    { id: "rps" as const, name: "RPS Duel", icon: "✂️", desc: "Rock Paper Scissors vs CPU" },
    {
      id: "sudoku" as const,
      name: "Sudoku Quest",
      icon: (
        <svg className="w-5 h-5 inline-block text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <line x1="9" y1="3" x2="9" y2="21" />
          <line x1="15" y1="3" x2="15" y2="21" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="3" y1="15" x2="21" y2="15" />
        </svg>
      ),
      desc: "Classic Sudoku Puzzle"
    },
    {
      id: "imposter" as const,
      name: "Imposter Hunt",
      icon: "🕵️",
      desc: "Find the undercover player"
    },
    {
      id: "mafia" as const,
      name: "Mafia Master",
      icon: "🎭",
      desc: "Organizer-led session"
    },
    {
      id: "teambuilder" as const,
      name: "Team Builder",
      icon: "👥",
      desc: "Groups, colors & scores"
    },
  ];

  const activeGameMeta = games.find((g) => g.id === activeGame);

  return (
    <div className="min-h-screen bg-background text-foreground grid-bg">
      {/* ── Top Bar ── */}
      <header className="sticky top-0 z-50 border-b border-header-border backdrop-blur-xl bg-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Logo */}
            <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white text-lg shadow-lg shadow-indigo-500/20">
              🎮
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-base font-bold text-foreground tracking-tight truncate">
                Gaming Lounge
              </h1>
              {zenMode && activeGameMeta && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 whitespace-nowrap">
                  <span className="text-xs leading-none">{activeGameMeta.icon}</span>
                  <span>{activeGameMeta.name}</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setZenMode((prev) => !prev)}
              aria-pressed={zenMode}
              title={zenMode ? "Exit Zen Mode (Esc)" : "Focus on the selected game"}
              className={`h-9 px-3 rounded-[10px] border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                zenMode
                  ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300 shadow-sm shadow-indigo-500/10 hover:bg-indigo-500/25"
                  : "bg-surface border-subtle text-secondary hover:border-indigo-500/40 hover:text-foreground"
              }`}
            >
              {zenMode ? (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
                </svg>
              ) : (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                </svg>
              )}
              <span className="hidden sm:inline">{zenMode ? "Exit Zen" : "Zen Mode"}</span>
              <span className="sm:hidden">{zenMode ? "Exit" : "Zen"}</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${zenMode ? "py-4 sm:py-6" : "py-8"}`}>

        {/* ── Game Selection Bar (Full-Width) ── */}
        {!zenMode && (
          <div className="card-glass p-3 mb-6 flex flex-col gap-2">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Select Game Mode</span>
              <span className="text-[9px] text-dimmed font-mono">{games.length} Active Arenas</span>
            </div>
            <div className="h-px bg-gradient-to-r from-transparent via-subtle to-transparent mb-1" />

            <div className="flex items-center gap-3 overflow-x-auto pb-1 custom-scroll">
              {games.map((g) => {
                const isActive = activeGame === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => setActiveGame(g.id)}
                    className={`flex-1 min-w-[160px] md:min-w-0 flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${isActive
                        ? "bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-transparent border-indigo-500/40 shadow-md shadow-indigo-500/5"
                        : "bg-surface/30 border-subtle hover:border-indigo-500/35 hover:bg-surface/50"
                      }`}
                  >
                    <span className="text-2xl filter drop-shadow-sm select-none">{g.icon}</span>
                    <div className="truncate">
                      <h3 className={`text-xs font-bold transition-colors ${isActive ? "text-indigo-300" : "text-foreground"}`}>
                        {g.name}
                      </h3>
                      <p className="text-[9px] text-muted truncate">{g.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Two-column layout (or centered single column in Zen Mode without unmounting the active game) */}
        <div className={zenMode ? "max-w-4xl mx-auto w-full" : "grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6"}>
          {/* Left Column (Game Window + Guestbook) */}
          <div className="flex flex-col gap-6">
            <div className="transition-all duration-300">
              {activeGame === "dice" && (
                <DiceGame
                  playerName={playerName}
                  setPlayerName={setPlayerName}
                  hydrated={hydrated}
                />
              )}
              {activeGame === "coin" && (
                <CoinFlipGame
                  playerName={playerName}
                  setPlayerName={setPlayerName}
                  hydrated={hydrated}
                />
              )}
              {activeGame === "rps" && (
                <RpsGame
                  playerName={playerName}
                  setPlayerName={setPlayerName}
                  hydrated={hydrated}
                />
              )}
              {activeGame === "sudoku" && (
                <SudokuGame
                  playerName={playerName}
                  setPlayerName={setPlayerName}
                  hydrated={hydrated}
                />
              )}
              {activeGame === "imposter" && (
                <ImposterGame
                  playerName={playerName}
                  setPlayerName={setPlayerName}
                  hydrated={hydrated}
                />
              )}
              {activeGame === "mafia" && (
                <MafiaGame
                  playerName={playerName}
                  setPlayerName={setPlayerName}
                  hydrated={hydrated}
                />
              )}
              {activeGame === "teambuilder" && (
                <TeamBuilderGame
                  playerName={playerName}
                  setPlayerName={setPlayerName}
                  hydrated={hydrated}
                />
              )}
            </div>

            {!zenMode && (
              <Guestbook
                playerName={playerName}
                hydrated={hydrated}
                onCommentApproved={addComment}
              />
            )}
          </div>

          {/* Right Sidebar (Comments) */}
          {!zenMode && <CommentsSidebar comments={comments} />}
        </div>

      </main>
    </div>
  );
}
