import React, { useState, useCallback, useEffect, useRef } from "react";
import Coin from "./Coin";

type Choice = "heads" | "tails";
type GamePhase = "ready" | "flipping" | "result";
type Outcome = "win" | "lose" | null;

interface CoinFlipGameProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  hydrated: boolean;
}

export default function CoinFlipGame({ playerName, setPlayerName, hydrated }: CoinFlipGameProps) {
  // Inline edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // State
  const [playerChoice, setPlayerChoice] = useState<Choice>("heads");
  const [phase, setPhase] = useState<GamePhase>("ready");
  const [result, setResult] = useState<"heads" | "tails" | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [scores, setScores] = useState({ wins: 0, losses: 0, streak: 0 });

  // Begin inline editing
  const startEditing = useCallback(() => {
    setEditValue(playerName);
    setIsEditing(true);
  }, [playerName]);

  // Commit edit
  const commitEdit = useCallback(() => {
    setPlayerName(editValue);
    setIsEditing(false);
  }, [editValue, setPlayerName]);

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Toss Coin handler
  const tossCoin = useCallback(() => {
    if (phase === "flipping") return;

    setPhase("flipping");
    // Pre-calculate final result so the coin knows which animation to run
    const finalResult = Math.random() < 0.5 ? "heads" : "tails";
    setResult(finalResult);
    setOutcome(null);

    // Wait for the Y-axis spin animation to finish (1.5s)
    setTimeout(() => {
      const isWin = playerChoice === finalResult;
      setOutcome(isWin ? "win" : "lose");
      setScores((prev) => {
        const nextWins = isWin ? prev.wins + 1 : prev.wins;
        const nextLosses = !isWin ? prev.losses + 1 : prev.losses;
        const nextStreak = isWin ? prev.streak + 1 : 0;
        return { wins: nextWins, losses: nextLosses, streak: nextStreak };
      });
      setPhase("result");
    }, 1500);
  }, [phase, playerChoice]);

  // Reset mat
  const playAgain = useCallback(() => {
    setPhase("ready");
    setOutcome(null);
  }, []);

  const bannerClass =
    outcome === "win"
      ? "banner-win"
      : outcome === "lose"
      ? "banner-lose"
      : "";

  const bannerText =
    outcome === "win"
      ? `🎉 Brilliant guess! It landed on ${result?.toUpperCase()}. (+1 Win)`
      : outcome === "lose"
      ? `💻 Unlucky! It landed on ${result?.toUpperCase()}.`
      : "";

  if (!hydrated) {
    return (
      <div className="card-glass p-6 min-h-[420px] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="card-glass p-6 flex flex-col gap-5 min-h-[420px]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center text-lg shadow-lg shadow-amber-500/20">
            👑
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Coin Flipper</h2>
            <div className="text-xs text-muted flex items-center gap-1">
              <span>Playing as</span>
              {isEditing ? (
                <div className="flex items-center gap-1">
                  <input
                    ref={inputRef}
                    className="inline-name-input text-xs font-semibold text-indigo-300 bg-transparent border-b border-indigo-500 focus:outline-none w-24"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitEdit();
                      if (e.key === "Escape") setIsEditing(false);
                    }}
                    onBlur={commitEdit}
                    maxLength={24}
                  />
                  <button
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsEditing(false);
                    }}
                    className="text-[9px] hover:scale-110 transition-transform cursor-pointer select-none px-0.5"
                    title="Cancel editing"
                  >
                    ❌
                  </button>
                </div>
              ) : (
                <button
                  onClick={startEditing}
                  className="font-semibold text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer border-b border-dashed border-transparent hover:border-indigo-400/50 flex items-center gap-1"
                  title="Click to edit name"
                >
                  <span>{playerName}</span>
                  <span className="text-[10px] opacity-70">✏️</span>
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2 text-xs font-mono self-start sm:self-auto">
          <span className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
            Wins: {scores.wins}
          </span>
          <span className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20">
            Losses: {scores.losses}
          </span>
          {scores.streak > 0 && (
            <span className="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 animate-pulse">
              🔥 Streak: {scores.streak}
            </span>
          )}
        </div>
      </div>

      {/* Result Banner */}
      {outcome && (
        <div className={`${bannerClass} rounded-xl px-4 py-3 text-sm font-medium text-center fade-in-up`}>
          {bannerText}
        </div>
      )}

      {/* Coin Display Area */}
      <div className="flex-1 flex flex-col items-center justify-center py-6 gap-6">
        <Coin result={result} flipping={phase === "flipping"} />
        
        {phase === "ready" && (
          <div className="text-center">
            <p className="text-xs text-muted mb-2">Hey <span className="font-semibold text-indigo-300">{playerName}</span>, make your choice:</p>
            <div className="flex gap-4">
              <button
                onClick={() => setPlayerChoice("heads")}
                className={`px-6 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                  playerChoice === "heads"
                    ? "choice-btn-active"
                    : "bg-surface border-subtle text-secondary hover:text-foreground hover:border-muted"
                }`}
              >
                👑 Heads
              </button>
              <button
                onClick={() => setPlayerChoice("tails")}
                className={`px-6 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                  playerChoice === "tails"
                    ? "choice-btn-active"
                    : "bg-surface border-subtle text-secondary hover:text-foreground hover:border-muted"
                }`}
              >
                🛡️ Tails
              </button>
            </div>
          </div>
        )}

        {phase === "flipping" && (
          <p className="text-sm text-amber-300/80 animate-pulse font-mono tracking-wider">
            SPINNING IN THE AIR...
          </p>
        )}

        {phase === "result" && (
          <p className="text-sm text-secondary">
            Landed on <span className="font-bold text-foreground capitalize">{result}</span>!
          </p>
        )}
      </div>

      {/* Action Trigger */}
      <div className="flex justify-center">
        {phase === "ready" && (
          <button onClick={tossCoin} className="btn-primary flex items-center gap-2">
            🚀 Toss Coin
          </button>
        )}
        {phase === "flipping" && (
          <button disabled className="btn-primary flex items-center gap-2 opacity-80 cursor-not-allowed">
            <span className="spinner" />
            Flipping...
          </button>
        )}
        {phase === "result" && (
          <button onClick={playAgain} className="btn-primary">
            🔄 Flip Again
          </button>
        )}
      </div>
    </div>
  );
}
