"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import Dice from "./Dice";

type GamePhase = "ready" | "rolling" | "result";
type Result = "win" | "lose" | "tie" | null;

interface DiceGameProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  hydrated: boolean;
}

function randomDice(): number {
  return Math.floor(Math.random() * 6) + 1;
}

export default function DiceGame({ playerName, setPlayerName, hydrated }: DiceGameProps) {
  // Inline edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Game state
  const [phase, setPhase] = useState<GamePhase>("ready");
  const [playerDice, setPlayerDice] = useState(1);
  const [computerDice, setComputerDice] = useState(1);
  const [playerRolling, setPlayerRolling] = useState(false);
  const [computerRolling, setComputerRolling] = useState(false);
  const [playerLanded, setPlayerLanded] = useState(false);
  const [computerLanded, setComputerLanded] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [scores, setScores] = useState({ player: 0, computer: 0 });

  // Ref for animation interval
  const rollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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


  // Roll dice
  const rollDice = useCallback(() => {
    setPhase("rolling");
    setResult(null);
    setPlayerRolling(true);
    setComputerRolling(true);
    setPlayerLanded(false);
    setComputerLanded(false);

    // Animate random faces during roll
    rollIntervalRef.current = setInterval(() => {
      setPlayerDice(randomDice());
      setComputerDice(randomDice());
    }, 80);

    // Player stops at 2s
    setTimeout(() => {
      // Stop the shared interval immediately so it can't overwrite the final value
      if (rollIntervalRef.current) {
        clearInterval(rollIntervalRef.current);
        rollIntervalRef.current = null;
      }

      const pFinal = randomDice();
      setPlayerDice(pFinal);
      setPlayerRolling(false);
      setPlayerLanded(true);

      // Keep only the computer dice spinning for a short beat
      const computerInterval = setInterval(() => {
        setComputerDice(randomDice());
      }, 80);

      // Computer stops 300ms after player
      setTimeout(() => {
        clearInterval(computerInterval);
        const cFinal = randomDice();
        setComputerDice(cFinal);
        setComputerRolling(false);
        setComputerLanded(true);

        // Determine result
        let r: Result;
        if (pFinal > cFinal) {
          r = "win";
          setScores((prev) => ({ ...prev, player: prev.player + 1 }));
        } else if (pFinal < cFinal) {
          r = "lose";
          setScores((prev) => ({ ...prev, computer: prev.computer + 1 }));
        } else {
          r = "tie";
        }
        setResult(r);
        setPhase("result");
      }, 300);
    }, 2000);
  }, []);

  // Play again (reset mat)
  const playAgain = useCallback(() => {
    setPhase("ready");
    setResult(null);
    setPlayerDice(1);
    setComputerDice(1);
    setPlayerLanded(false);
    setComputerLanded(false);
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    };
  }, []);

  const bannerClass =
    result === "win"
      ? "banner-win"
      : result === "lose"
      ? "banner-lose"
      : result === "tie"
      ? "banner-tie"
      : "";

  const bannerText =
    result === "win"
      ? `🎉 ${playerName} wins this round!`
      : result === "lose"
      ? `💻 Computer takes this round!`
      : result === "tie"
      ? `⚡ It's a Tie! Roll again to break the stalemate`
      : "";

  // SSR placeholder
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
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-lg">
            🎲
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Dice Duel</h2>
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
        <div className="flex gap-3 text-xs font-mono self-start sm:self-auto">
          <span className="px-2 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            You: {scores.player}
          </span>
          <span className="px-2 py-1 rounded-lg bg-purple-500/10 text-purple-300 border border-purple-500/20">
            CPU: {scores.computer}
          </span>
        </div>
      </div>

      {/* Result Banner */}
      {result && (
        <div className={`${bannerClass} rounded-xl px-4 py-3 text-sm font-medium text-center fade-in-up`}>
          {bannerText}
        </div>
      )}

      {/* Game Mat */}
      <div className="flex-1 flex flex-col gap-5 fade-in-up">
        {/* Dice Areas */}
        <div className="grid grid-cols-2 gap-4">
          {/* Player */}
          <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-surface border border-subtle">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
              <span className="text-sm font-semibold text-indigo-300">
                {playerName}
              </span>
            </div>
            <Dice value={playerDice} rolling={playerRolling} landed={playerLanded} />
            {phase === "result" && !playerRolling && (
              <span className="text-2xl font-bold text-indigo-300 font-mono">{playerDice}</span>
            )}
          </div>

          {/* Computer */}
          <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-surface border border-subtle">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
              <span className="text-sm font-semibold text-purple-300">Computer</span>
            </div>
            <Dice value={computerDice} rolling={computerRolling} landed={computerLanded} />
            {phase === "result" && !computerRolling && (
              <span className="text-2xl font-bold text-purple-300 font-mono">{computerDice}</span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center">
          {(phase === "ready" || (phase === "result" && result === "tie")) && (
            <button onClick={rollDice} className="btn-primary">
              🎲 Roll Dice
            </button>
          )}
          {phase === "rolling" && (
            <button disabled className="btn-primary flex items-center gap-2">
              <span className="spinner" />
              Rolling...
            </button>
          )}
          {phase === "result" && result !== "tie" && (
            <button onClick={playAgain} className="btn-primary">
              🔄 Play Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
