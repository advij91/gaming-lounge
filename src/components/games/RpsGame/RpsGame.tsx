import React, { useState, useCallback, useEffect, useRef } from "react";
import RpsChoice, { RpsType } from "./RpsChoice";

type GamePhase = "ready" | "shaking" | "result";
type Result = "win" | "lose" | "tie" | null;

interface RpsGameProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  hydrated: boolean;
}

const EMOJIS: Record<RpsType, string> = {
  rock: "✊",
  paper: "🖐️",
  scissors: "✌️",
};

// Fun AI commentary database
const COMMENTS = {
  win: [
    "A calculative fluke. Don't get too comfortable!",
    "Okay, you got me there. Enjoy it!",
    "Beginner's luck? Let's see you do it again.",
    "A masterful choice. I tip my digital hat.",
  ],
  lose: [
    "Calculated. I read your mind!",
    "Is that the best you can do?",
    "Flesh and blood are no match for my algorithms!",
    "Better luck next round. Focus up!",
  ],
  tie: [
    "Stalemate. I knew exactly what you were thinking.",
    "Great minds think alike, eh?",
    "A perfect balance. Let's break it!",
    "Equally matched. The tension builds!",
  ],
};

export default function RpsGame({ playerName, setPlayerName, hydrated }: RpsGameProps) {
  // Inline edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // State
  const [phase, setPhase] = useState<GamePhase>("ready");
  const [playerChoice, setPlayerChoice] = useState<RpsType | null>(null);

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
  const [computerChoice, setComputerChoice] = useState<RpsType | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [scores, setScores] = useState({ player: 0, computer: 0, ties: 0 });
  const [aiComment, setAiComment] = useState("Make your move. I'm waiting...");

  // Generate random move for CPU
  const getRandomMove = (): RpsType => {
    const moves: RpsType[] = ["rock", "paper", "scissors"];
    return moves[Math.floor(Math.random() * moves.length)];
  };

  // Play a move
  const playMove = useCallback((choice: RpsType) => {
    if (phase === "shaking") return;

    setPlayerChoice(choice);
    setPhase("shaking");
    setResult(null);
    setAiComment("Evaluating options...");

    // Pre-calculate CPU move
    const cpuMove = getRandomMove();
    setComputerChoice(cpuMove);

    // Let hands shake for 1.2s before revealing
    setTimeout(() => {
      // Determine winner
      let outcome: Result;
      if (choice === cpuMove) {
        outcome = "tie";
      } else if (
        (choice === "rock" && cpuMove === "scissors") ||
        (choice === "paper" && cpuMove === "rock") ||
        (choice === "scissors" && cpuMove === "paper")
      ) {
        outcome = "win";
      } else {
        outcome = "lose";
      }

      setResult(outcome);
      setScores((prev) => ({
        player: outcome === "win" ? prev.player + 1 : prev.player,
        computer: outcome === "lose" ? prev.computer + 1 : prev.computer,
        ties: outcome === "tie" ? prev.ties + 1 : prev.ties,
      }));

      // Pick a random comment matching outcome
      const commentsPool = COMMENTS[outcome];
      const comment = commentsPool[Math.floor(Math.random() * commentsPool.length)];
      setAiComment(comment);
      
      setPhase("result");
    }, 1200);
  }, [phase]);

  // Restart
  const playAgain = useCallback(() => {
    setPhase("ready");
    setPlayerChoice(null);
    setComputerChoice(null);
    setResult(null);
    setAiComment("Make your move. I'm waiting...");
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
      ? `🎉 ${playerName} wins! ${playerChoice?.toUpperCase()} beats ${computerChoice?.toUpperCase()}`
      : result === "lose"
      ? `💻 Computer wins! ${computerChoice?.toUpperCase()} beats ${playerChoice?.toUpperCase()}`
      : result === "tie"
      ? `⚡ It's a Tie! Both chose ${playerChoice?.toUpperCase()}`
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
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-lg shadow-lg shadow-indigo-500/20">
            ✂️
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">RPS Duel</h2>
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
          <span className="px-2 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            You: {scores.player}
          </span>
          <span className="px-2 py-1 rounded-lg bg-purple-500/10 text-purple-300 border border-purple-500/20">
            CPU: {scores.computer}
          </span>
          {scores.ties > 0 && (
            <span className="px-2 py-1 rounded-lg bg-slate-500/10 text-slate-300 border border-slate-500/20">
              Ties: {scores.ties}
            </span>
          )}
        </div>
      </div>

      {/* Outcome Banner */}
      {result && (
        <div className={`${bannerClass} rounded-xl px-4 py-3 text-sm font-medium text-center fade-in-up`}>
          {bannerText}
        </div>
      )}

      {/* Battle Mat */}
      <div className="flex-1 flex flex-col items-center justify-center py-4 gap-6 min-h-[220px]">
        {phase === "ready" && (
          <div className="flex flex-col items-center gap-5 w-full fade-in-up">
            <p className="text-xs text-muted">
              Choose your weapon, <span className="font-semibold text-indigo-300">{playerName}</span>:
            </p>
            <div className="flex gap-4">
              <RpsChoice type="rock" selected={false} disabled={false} onClick={() => playMove("rock")} />
              <RpsChoice type="paper" selected={false} disabled={false} onClick={() => playMove("paper")} />
              <RpsChoice type="scissors" selected={false} disabled={false} onClick={() => playMove("scissors")} />
            </div>
          </div>
        )}

        {phase === "shaking" && (
          <div className="flex justify-center items-center gap-12 py-4">
            {/* Player Hand */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-sm font-semibold text-muted">{playerName}</span>
              <span className="text-5xl animate-bounce filter drop-shadow-md select-none transform rotate-90 scale-x-[-1]">
                ✊
              </span>
            </div>

            <span className="text-lg font-bold text-dimmed font-mono animate-pulse">VS</span>

            {/* CPU Hand */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-sm font-semibold text-muted">Computer</span>
              <span className="text-5xl animate-bounce filter drop-shadow-md select-none transform -rotate-90">
                ✊
              </span>
            </div>
          </div>
        )}

        {phase === "result" && playerChoice && computerChoice && (
          <div className="flex flex-col items-center gap-6 w-full fade-in-up">
            <div className="flex justify-center items-center gap-12">
              {/* Player Reveal */}
              <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-surface border border-indigo-500/20 min-w-[100px]">
                <span className="text-xs font-semibold text-indigo-300">{playerName}</span>
                <span className="text-5xl filter drop-shadow-sm select-none">{EMOJIS[playerChoice]}</span>
                <span className="text-[10px] font-bold text-muted capitalize">{playerChoice}</span>
              </div>

              <span className="text-sm font-bold text-dimmed font-mono">VS</span>

              {/* CPU Reveal */}
              <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-surface border border-purple-500/20 min-w-[100px]">
                <span className="text-xs font-semibold text-purple-300">Computer</span>
                <span className="text-5xl filter drop-shadow-sm select-none">{EMOJIS[computerChoice]}</span>
                <span className="text-[10px] font-bold text-muted capitalize">{computerChoice}</span>
              </div>
            </div>
          </div>
        )}

        {/* AI Comment Bubble */}
        <div className="max-w-[80%] px-4 py-2 bg-surface/50 border border-subtle/50 rounded-2xl relative text-center">
          <p className="text-xs text-secondary italic">
            🤖 <span className="text-foreground/90 font-medium">CPU:</span> "{aiComment}"
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center">
        {phase === "result" && (
          <button onClick={playAgain} className="btn-primary">
            🔄 Duel Again
          </button>
        )}
      </div>
    </div>
  );
}
