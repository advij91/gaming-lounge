"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";

interface SudokuGameProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  hydrated: boolean;
}

interface SavedState {
  initialPuzzle: number[][];
  currentPuzzle: number[][];
  solution: number[][];
  difficulty: string;
  hintsUsed: number;
  hintedCells: string[]; // "r-c" keys
}

type StatusMessageType = "success" | "error" | "info" | null;

interface StatusMessage {
  text: string;
  type: StatusMessageType;
}

export default function SudokuGame({ playerName, setPlayerName, hydrated }: SudokuGameProps) {
  // Game state
  const [gameActive, setGameActive] = useState(false);
  const [difficulty, setDifficulty] = useState("easy");
  const [initialPuzzle, setInitialPuzzle] = useState<number[][]>([]);
  const [currentPuzzle, setCurrentPuzzle] = useState<number[][]>([]);
  const [solution, setSolution] = useState<number[][]>([]);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintedCells, setHintedCells] = useState<Set<string>>(new Set());
  const [statusMessage, setStatusMessage] = useState<StatusMessage>({ text: "", type: null });
  const [isLoading, setIsLoading] = useState(false);
  const [isWon, setIsWon] = useState(false);

  // Input editing state
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Save game helper
  const saveGameState = useCallback(
    (
      initial: number[][],
      current: number[][],
      sol: number[][],
      diff: string,
      hints: number,
      hinted: Set<string>
    ) => {
      const state: SavedState = {
        initialPuzzle: initial,
        currentPuzzle: current,
        solution: sol,
        difficulty: diff,
        hintsUsed: hints,
        hintedCells: Array.from(hinted),
      };
      localStorage.setItem("sudoku_game_state", JSON.stringify(state));
    },
    []
  );

  // Resume game on mount/hydration
  useEffect(() => {
    if (hydrated) {
      const saved = localStorage.getItem("sudoku_game_state");
      if (saved) {
        try {
          const state: SavedState = JSON.parse(saved);
          setInitialPuzzle(state.initialPuzzle);
          setCurrentPuzzle(state.currentPuzzle);
          setSolution(state.solution);
          setDifficulty(state.difficulty);
          setHintsUsed(state.hintsUsed);
          setHintedCells(new Set(state.hintedCells));
          setGameActive(true);

          // Check if it's already solved/won
          const allCorrect = state.currentPuzzle.every((row, r) =>
            row.every((val, c) => val === state.solution[r][c])
          );
          if (allCorrect && state.currentPuzzle.some((row) => row.some((v) => v !== 0))) {
            setIsWon(true);
            setStatusMessage({ text: "🎉 Puzzle solved! You're a Sudoku Master!", type: "success" });
          }
        } catch (e) {
          console.error("Failed to load saved Sudoku game state:", e);
        }
      }
    }
  }, [hydrated]);

  // Name inline editor focus
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  const startEditingName = () => {
    setEditNameValue(playerName);
    setIsEditingName(true);
  };

  const commitEditingName = () => {
    setPlayerName(editNameValue);
    setIsEditingName(false);
  };

  // Start new game api fetch
  const handleStartGame = async (diff: string) => {
    setIsLoading(true);
    setStatusMessage({ text: "", type: null });
    setSelectedCell(null);
    setHintedCells(new Set());
    setHintsUsed(0);
    setIsWon(false);

    try {
      const res = await fetch(`/api/sudoku?difficulty=${diff}`);
      if (res.ok) {
        const data = await res.json();
        setInitialPuzzle(data.puzzle);
        setCurrentPuzzle(data.puzzle.map((row: number[]) => [...row]));
        setSolution(data.solution);
        setDifficulty(data.difficulty);
        setGameActive(true);

        // Caching initial state
        saveGameState(data.puzzle, data.puzzle, data.solution, data.difficulty, 0, new Set());
      } else {
        setStatusMessage({ text: "Failed to generate puzzle. Please try again.", type: "error" });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ text: "Network error. Failed to load puzzle.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  // Cell Value editing
  const handleCellInput = useCallback(
    (value: number) => {
      if (!selectedCell || isWon) return;
      const { r, c } = selectedCell;

      // Don't modify initial given values
      if (initialPuzzle[r][c] !== 0) return;

      const newGrid = currentPuzzle.map((row, rowIdx) =>
        row.map((colVal, colIdx) => (rowIdx === r && colIdx === c ? value : colVal))
      );

      setCurrentPuzzle(newGrid);
      saveGameState(initialPuzzle, newGrid, solution, difficulty, hintsUsed, hintedCells);
      setStatusMessage({ text: "", type: null });
    },
    [selectedCell, currentPuzzle, initialPuzzle, solution, difficulty, hintsUsed, hintedCells, saveGameState, isWon]
  );

  // Erase value from cell
  const handleErase = useCallback(() => {
    handleCellInput(0);
  }, [handleCellInput]);

  // Keyboard navigation & inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameActive || !selectedCell || isWon || isEditingName) return;

      const { r, c } = selectedCell;

      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedCell({ r: Math.max(0, r - 1), c });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedCell({ r: Math.min(8, r + 1), c });
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelectedCell({ r, c: Math.max(0, c - 1) });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setSelectedCell({ r, c: Math.min(8, c + 1) });
      } else if (e.key >= "1" && e.key <= "9") {
        handleCellInput(parseInt(e.key));
      } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        handleErase();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameActive, selectedCell, isWon, isEditingName, handleCellInput, handleErase]);

  // Hint Logic
  const handleGetHint = () => {
    if (hintsUsed >= 3 || isWon || !gameActive) return;

    // 1. Loop through empty cells
    let targetCell: { r: number; c: number } | null = null;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (currentPuzzle[r][c] === 0) {
          targetCell = { r, c };
          break;
        }
      }
      if (targetCell) break;
    }

    // 2. If no empty cells, find the first incorrect cell
    if (!targetCell) {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (currentPuzzle[r][c] !== solution[r][c]) {
            targetCell = { r, c };
            break;
          }
        }
        if (targetCell) break;
      }
    }

    if (targetCell) {
      const { r, c } = targetCell;
      const correctVal = solution[r][c];

      // Update grid
      const newGrid = currentPuzzle.map((row, rowIdx) =>
        row.map((val, colIdx) => (rowIdx === r && colIdx === c ? correctVal : val))
      );

      const newHintedCells = new Set(hintedCells);
      newHintedCells.add(`${r}-${c}`);

      const nextHintsCount = hintsUsed + 1;

      setCurrentPuzzle(newGrid);
      setHintedCells(newHintedCells);
      setHintsUsed(nextHintsCount);
      setSelectedCell({ r, c });

      // Save state
      saveGameState(initialPuzzle, newGrid, solution, difficulty, nextHintsCount, newHintedCells);
      setStatusMessage({ text: `Hint placed at row ${r+1}, column ${c+1}!`, type: "info" });
    }
  };

  // Submit/Check logic
  const handleSubmitGame = () => {
    if (!gameActive || isWon) return;

    // Check if there are empty cells
    let emptyCount = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (currentPuzzle[r][c] === 0) {
          emptyCount++;
        }
      }
    }

    if (emptyCount > 0) {
      setStatusMessage({
        text: `Grid is incomplete. ${emptyCount} empty ${emptyCount === 1 ? "cell" : "cells"} remaining!`,
        type: "error",
      });
      return;
    }

    // Check matches index-by-index
    let errorsCount = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (currentPuzzle[r][c] !== solution[r][c]) {
          errorsCount++;
        }
      }
    }

    if (errorsCount === 0) {
      setIsWon(true);
      setStatusMessage({ text: "🎉 Congratulations! You solved the Sudoku correctly!", type: "success" });
      localStorage.removeItem("sudoku_game_state"); // Clean cache on win
    } else {
      setStatusMessage({
        text: `There are ${errorsCount} incorrect ${errorsCount === 1 ? "value" : "values"} in the grid. Keep searching!`,
        type: "error",
      });
    }
  };

  // Clean cache and reset
  const handleLeaveGame = () => {
    localStorage.removeItem("sudoku_game_state");
    setGameActive(false);
    setIsWon(false);
    setSelectedCell(null);
    setInitialPuzzle([]);
    setCurrentPuzzle([]);
    setSolution([]);
    setHintedCells(new Set());
    setHintsUsed(0);
    setStatusMessage({ text: "", type: null });
  };

  // Render Loader
  if (!hydrated) {
    return (
      <div className="card-glass p-6 min-h-[420px] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  // Pre-game Setup Screen
  if (!gameActive) {
    return (
      <div className="card-glass p-6 flex flex-col gap-5 min-h-[420px]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-lg shadow-lg shadow-indigo-500/20 text-white">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="3" x2="9" y2="21" />
                <line x1="15" y1="3" x2="15" y2="21" />
                <line x1="3" y1="9" x2="21" y2="9" />
                <line x1="3" y1="15" x2="21" y2="15" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Sudoku Quest</h2>
              <div className="text-xs text-muted flex items-center gap-1">
                <span>Playing as</span>
                {isEditingName ? (
                  <div className="flex items-center gap-1">
                    <input
                      ref={nameInputRef}
                      className="inline-name-input text-xs font-semibold text-indigo-300 bg-transparent border-b border-indigo-500 focus:outline-none w-24"
                      value={editNameValue}
                      onChange={(e) => setEditNameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitEditingName();
                        if (e.key === "Escape") setIsEditingName(false);
                      }}
                      onBlur={commitEditingName}
                      maxLength={24}
                    />
                    <button
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setIsEditingName(false);
                      }}
                      className="text-[9px] hover:scale-110 transition-transform cursor-pointer select-none px-0.5"
                      title="Cancel editing"
                    >
                      ❌
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={startEditingName}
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
        </div>

        {/* Setup Content */}
        <div className="flex-1 flex flex-col justify-around text-center py-4 fade-in-up">
          <div className="flex flex-col items-center gap-2 mt-2">
            <p className="text-xs text-muted max-w-[320px] mx-auto">
              Fill the 9x9 grid with numbers 1 to 9 so that every row, column, and 3x3 block contains each digit exactly once.
            </p>
          </div>

          {/* Difficulty Selection */}
          <div className="flex flex-col gap-3 px-4 max-w-[300px] mx-auto w-full">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Select Difficulty</span>
            <div className="grid grid-cols-3 gap-2">
              {["easy", "medium", "hard"].map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`py-2 rounded-xl text-xs font-semibold capitalize border cursor-pointer transition-all ${
                    difficulty === d
                      ? "bg-indigo-500/20 border-indigo-500 text-indigo-300 shadow-sm"
                      : "bg-surface/30 border-subtle hover:border-indigo-500/35 hover:bg-surface/50 text-secondary"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-4">
            <button
              onClick={() => handleStartGame(difficulty)}
              disabled={isLoading}
              className="btn-primary w-full max-w-[260px] flex items-center justify-center gap-2 mx-auto"
            >
              {isLoading ? (
                <>
                  <span className="spinner" />
                  <span>Loading Puzzle...</span>
                </>
              ) : (
                "🧩 Start Quest"
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active game highlights calculation
  const getCellClasses = (r: number, c: number) => {
    const val = currentPuzzle[r][c];
    const isOriginal = initialPuzzle[r][c] !== 0;
    const isSelected = selectedCell && selectedCell.r === r && selectedCell.c === c;
    const isHinted = hintedCells.has(`${r}-${c}`);

    // Highlighting row/col/box indicators
    let inGuideRange = false;
    let isSameValue = false;

    if (selectedCell) {
      const { r: sr, c: sc } = selectedCell;
      const sameRow = sr === r;
      const sameCol = sc === c;
      const sameBox = Math.floor(sr / 3) === Math.floor(r / 3) && Math.floor(sc / 3) === Math.floor(c / 3);

      if (sameRow || sameCol || sameBox) {
        inGuideRange = true;
      }

      const selectedVal = currentPuzzle[sr][sc];
      if (selectedVal !== 0 && val === selectedVal && !(sr === r && sc === c)) {
        isSameValue = true;
      }
    }

    let cellBg = "bg-transparent";
    if (isSelected) {
      cellBg = "bg-indigo-500/35 border-indigo-500 dark:bg-indigo-500/40 dark:border-indigo-400";
    } else if (isSameValue) {
      cellBg = "bg-indigo-500/20";
    } else if (isHinted) {
      cellBg = "bg-emerald-500/15";
    } else if (inGuideRange) {
      cellBg = "bg-indigo-500/5 dark:bg-indigo-500/[0.03]";
    }

    let cellText = "text-indigo-400 font-semibold";
    if (isOriginal) {
      cellText = "text-foreground font-bold";
    } else if (isHinted) {
      cellText = "text-emerald-400 font-bold";
    }

    // Grid border thickness layout
    const borderRight = c % 3 === 2 && c !== 8 ? "border-r-[2px] md:border-r-[3px] border-indigo-500/20 dark:border-indigo-400/20" : "border-r border-subtle/30";
    const borderBottom = r % 3 === 2 && r !== 8 ? "border-b-[2px] md:border-b-[3px] border-indigo-500/20 dark:border-indigo-400/20" : "border-b border-subtle/30";

    return `
      aspect-square flex items-center justify-center text-sm md:text-base transition-all duration-150 relative cursor-pointer outline-none select-none
      ${borderRight} ${borderBottom} ${cellBg} ${cellText}
      ${isOriginal ? "bg-surface/5" : "hover:bg-indigo-500/10"}
    `;
  };

  const bannerClass =
    statusMessage.type === "success"
      ? "banner-win"
      : statusMessage.type === "error"
      ? "banner-lose"
      : statusMessage.type === "info"
      ? "banner-info"
      : "";

  return (
    <div className="card-glass p-6 flex flex-col gap-5 min-h-[420px] fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-lg shadow-lg shadow-indigo-500/20 text-white">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
              <line x1="15" y1="3" x2="15" y2="21" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="3" y1="15" x2="21" y2="15" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Sudoku Quest</h2>
            <div className="text-xs text-muted flex items-center gap-1">
              <span>Playing as</span>
              {isEditingName ? (
                <div className="flex items-center gap-1">
                  <input
                    ref={nameInputRef}
                    className="inline-name-input text-xs font-semibold text-indigo-300 bg-transparent border-b border-indigo-500 focus:outline-none w-24"
                    value={editNameValue}
                    onChange={(e) => setEditNameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitEditingName();
                      if (e.key === "Escape") setIsEditingName(false);
                    }}
                    onBlur={commitEditingName}
                    maxLength={24}
                  />
                  <button
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsEditingName(false);
                    }}
                    className="text-[9px] hover:scale-110 transition-transform cursor-pointer select-none px-0.5"
                    title="Cancel editing"
                  >
                    ❌
                  </button>
                </div>
              ) : (
                <button
                  onClick={startEditingName}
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

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Difficulty Badge */}
          <span className="px-2 py-1 rounded-lg text-xs font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 capitalize">
            {difficulty}
          </span>
          {/* Hints Counter */}
          <span className={`px-2 py-1 rounded-lg text-xs font-mono border ${
            hintsUsed >= 3 
              ? "bg-surface/30 border-subtle text-muted" 
              : "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
          }`}>
            Hints: {hintsUsed}/3
          </span>
        </div>
      </div>

      {/* Validation Message Banner */}
      {statusMessage.text && (
        <div className={`${bannerClass} rounded-xl px-4 py-3 text-sm font-medium text-center fade-in-up`}>
          {statusMessage.text}
        </div>
      )}

      {/* 9x9 Sudoku Board */}
      <div className="flex-1 flex items-center justify-center my-2">
        <div className="grid grid-cols-9 aspect-square w-full max-w-[340px] border-2 border-indigo-500/30 dark:border-indigo-400/20 rounded-xl overflow-hidden shadow-md bg-surface/10 select-none">
          {currentPuzzle.map((row, rIdx) =>
            row.map((cellValue, cIdx) => (
              <button
                key={`${rIdx}-${cIdx}`}
                onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                className={getCellClasses(rIdx, cIdx)}
              >
                {cellValue !== 0 ? cellValue : ""}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Custom On-screen Keypad */}
      {!isWon && (
        <div className="flex flex-col gap-2 max-w-[340px] mx-auto w-full fade-in-up">
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                onClick={() => handleCellInput(num)}
                className="py-2.5 rounded-lg text-sm font-bold bg-surface/30 border border-subtle hover:border-indigo-500/40 hover:bg-surface/50 active:scale-95 transition-all cursor-pointer text-indigo-300"
              >
                {num}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[6, 7, 8, 9].map((num) => (
              <button
                key={num}
                onClick={() => handleCellInput(num)}
                className="py-2.5 rounded-lg text-sm font-bold bg-surface/30 border border-subtle hover:border-indigo-500/40 hover:bg-surface/50 active:scale-95 transition-all cursor-pointer text-indigo-300"
              >
                {num}
              </button>
            ))}
            {/* Erase button */}
            <button
              onClick={handleErase}
              className="py-2.5 rounded-lg text-xs font-bold bg-rose-500/10 border border-rose-500/20 text-rose-300 hover:bg-rose-500/20 hover:border-rose-500/40 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-0.5"
            >
              ❌ Erase
            </button>
          </div>
        </div>
      )}

      {/* Action Controls */}
      <div className="flex items-center justify-between gap-2.5 mt-1 w-full max-w-[340px] mx-auto">
        {/* Leave game */}
        <button
          onClick={handleLeaveGame}
          className="h-10 px-2 flex items-center justify-center gap-1.5 rounded-xl border border-subtle bg-surface/20 text-xs font-semibold text-secondary hover:bg-surface/40 hover:text-foreground cursor-pointer transition-all active:scale-95 flex-1 whitespace-nowrap"
        >
          <span>🏳️</span>
          <span className="hidden sm:inline">Leave Game</span>
          <span className="sm:hidden">Leave</span>
        </button>

        {!isWon ? (
          <>
            {/* Hint */}
            <button
              onClick={handleGetHint}
              disabled={hintsUsed >= 3}
              className={`h-10 px-2 flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all active:scale-95 flex-1 whitespace-nowrap ${
                hintsUsed >= 3
                  ? "bg-surface/10 border-subtle text-muted cursor-not-allowed opacity-50"
                  : "bg-emerald-500/10 border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-500/40"
              }`}
            >
              <span>💡</span>
              <span>Hint</span>
            </button>

            {/* Submit */}
            <button
              onClick={handleSubmitGame}
              className="h-10 px-2 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold cursor-pointer transition-all active:scale-95 flex-1 hover:shadow-md hover:shadow-indigo-500/15 whitespace-nowrap border-none"
            >
              <span>🚀</span>
              <span>Submit</span>
            </button>
          </>
        ) : (
          /* Play Again on Win */
          <button
            onClick={handleLeaveGame}
            className="h-10 px-2 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold cursor-pointer transition-all active:scale-95 flex-1 hover:shadow-md hover:shadow-indigo-500/15 whitespace-nowrap border-none"
          >
            <span>🔄</span>
            <span>New Game</span>
          </button>
        )}
      </div>
    </div>
  );
}
