"use client";

import React, { useState, useEffect } from "react";
import DiceGame from "./games/DiceGame/DiceGame";
import CoinFlipGame from "./games/CoinFlipGame/CoinFlipGame";
import RpsGame from "./games/RpsGame/RpsGame";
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

type GameId = "dice" | "coin" | "rps";

export default function Dashboard() {
  const { name: playerName, setName: setPlayerName, hydrated } = usePlayerName();
  const [comments, setComments] = useState<Comment[]>([]);
  const [activeGame, setActiveGame] = useState<GameId>("dice");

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
  ];

  return (
    <div className="min-h-screen bg-background text-foreground grid-bg">
      {/* ── Top Bar ── */}
      <header className="sticky top-0 z-50 border-b border-header-border backdrop-blur-xl bg-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Logo */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white text-lg shadow-lg shadow-indigo-500/20">
              🎮
            </div>
            <div>
              <h1 className="text-base font-bold text-foreground tracking-tight">
                Gaming Lounge
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* ── Game Selection Bar (Full-Width) ── */}
        <div className="card-glass p-3 mb-6 flex flex-col gap-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Select Game Mode</span>
            <span className="text-[9px] text-dimmed font-mono">3 Active Arenas</span>
          </div>
          <div className="h-px bg-gradient-to-r from-transparent via-subtle to-transparent mb-1" />
          
          <div className="flex items-center gap-3 overflow-x-auto pb-1 custom-scroll">
            {games.map((g) => {
              const isActive = activeGame === g.id;
              return (
                <button
                  key={g.id}
                  onClick={() => setActiveGame(g.id)}
                  className={`flex-1 min-w-[160px] md:min-w-0 flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isActive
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

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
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
            </div>

            <Guestbook
              playerName={playerName}
              hydrated={hydrated}
              onCommentApproved={addComment}
            />
          </div>

          {/* Right Sidebar (Comments) */}
          <CommentsSidebar comments={comments} />
        </div>

      </main>
    </div>
  );
}
