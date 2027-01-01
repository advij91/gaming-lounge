"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

type GamePhase =
  | "LOBBY"
  | "ROLE_DISTRIBUTION"
  | "NIGHT_MAFIA"
  | "NIGHT_DOCTOR"
  | "NIGHT_DETECTIVE"
  | "NIGHT_RESOLUTION"
  | "DAY_DISCUSSION"
  | "DAY_VOTE"
  | "DAY_RESOLUTION"
  | "GAME_OVER";

interface Player {
  id: string;
  name: string;
  role: "Mafia" | "Doctor" | "Detective" | "Citizen";
  isAlive: boolean;
  roleRevealed: boolean;
}

interface NightActions {
  mafiaTarget: string | null;      // Player ID
  doctorTarget: string | null;     // Player ID
  detectiveTarget: string | null;  // Player ID
}

interface MafiaGameProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  hydrated: boolean;
}

export default function MafiaGame({ playerName, setPlayerName, hydrated }: MafiaGameProps) {
  // Game states
  const [phase, setPhase] = useState<GamePhase>("LOBBY");
  const [players, setPlayers] = useState<Player[]>([]);
  const [mafiaCount, setMafiaCount] = useState<number>(1);
  const [doctorCount, setDoctorCount] = useState<number>(1);
  const [isDetectiveEnabled, setIsDetectiveEnabled] = useState<boolean>(true);
  
  const [nightActions, setNightActions] = useState<NightActions>({
    mafiaTarget: null,
    doctorTarget: null,
    detectiveTarget: null,
  });

  const [viewingIndex, setViewingIndex] = useState<number>(0);
  const [isCardRevealed, setIsCardRevealed] = useState<boolean>(false);
  const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);
  const [autoHideSeconds, setAutoHideSeconds] = useState<number>(0);
  const revealTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [resolutionBanner, setResolutionBanner] = useState<string>("");
  const [resolutionVictimId, setResolutionVictimId] = useState<string | null>(null);
  
  // Who voted whom: VoterId -> TargetId (empty string means Abstain)
  const [votesCast, setVotesCast] = useState<Record<string, string>>({});
  
  // Day Resolution screen states
  const [dayResolutionBanner, setDayResolutionBanner] = useState<string>("");
  const [dayResolutionVictimId, setDayResolutionVictimId] = useState<string | null>(null);
  const [nextPhaseAfterResolution, setNextPhaseAfterResolution] = useState<"GAME_OVER" | "NIGHT_MAFIA">("NIGHT_MAFIA");

  const [dayNumber, setDayNumber] = useState<number>(1);

  // Close Game Confirmation State
  const [isCloseModalOpen, setIsCloseModalOpen] = useState<boolean>(false);
  const [closeConfirmText, setCloseConfirmText] = useState<string>("");

  // Error messages
  const [lobbyError, setLobbyError] = useState<string>("");

  // Stopwatch state (shared across Discussion & Voting)
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [hasLoaded, setHasLoaded] = useState<boolean>(false);

  // Load state from local storage on hydration
  useEffect(() => {
    if (hydrated) {
      const saved = localStorage.getItem("mafia_game_state");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.phase) setPhase(parsed.phase);
          if (parsed.players) setPlayers(parsed.players);
          if (parsed.mafiaCount) setMafiaCount(parsed.mafiaCount);
          if (parsed.doctorCount) setDoctorCount(parsed.doctorCount);
          if (parsed.isDetectiveEnabled !== undefined) setIsDetectiveEnabled(parsed.isDetectiveEnabled);
          if (parsed.nightActions) setNightActions(parsed.nightActions);
          if (parsed.viewingIndex !== undefined) setViewingIndex(parsed.viewingIndex);
          if (parsed.isCardRevealed !== undefined) setIsCardRevealed(parsed.isCardRevealed);
          if (parsed.resolutionBanner !== undefined) setResolutionBanner(parsed.resolutionBanner);
          if (parsed.resolutionVictimId !== undefined) setResolutionVictimId(parsed.resolutionVictimId);
          if (parsed.votesCast) setVotesCast(parsed.votesCast);
          if (parsed.dayResolutionBanner !== undefined) setDayResolutionBanner(parsed.dayResolutionBanner);
          if (parsed.dayResolutionVictimId !== undefined) setDayResolutionVictimId(parsed.dayResolutionVictimId);
          if (parsed.nextPhaseAfterResolution) setNextPhaseAfterResolution(parsed.nextPhaseAfterResolution);
          if (parsed.dayNumber !== undefined) setDayNumber(parsed.dayNumber);
          if (parsed.timerSeconds !== undefined) setTimerSeconds(parsed.timerSeconds);
          if (parsed.timerActive !== undefined) setTimerActive(parsed.timerActive);
        } catch (e) {
          console.error("Failed to load mafia game state:", e);
        }
      } else {
        // Pre-populate with defaults
        const defaultNames = [playerName || "Ashutosh", "Rohit", "Virat", "Rahul", "Hardik", "Jasprit"];
        setPlayers(
          defaultNames.map((name, index) => ({
            id: `player_${index}_${Date.now()}`,
            name,
            role: "Citizen",
            isAlive: true,
            roleRevealed: false,
          }))
        );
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
        mafiaCount,
        doctorCount,
        isDetectiveEnabled,
        nightActions,
        viewingIndex,
        isCardRevealed,
        resolutionBanner,
        resolutionVictimId,
        votesCast,
        dayResolutionBanner,
        dayResolutionVictimId,
        nextPhaseAfterResolution,
        dayNumber,
        timerSeconds,
        timerActive,
      };
      localStorage.setItem("mafia_game_state", JSON.stringify(stateToSave));
    }
  }, [
    hydrated,
    hasLoaded,
    phase,
    players,
    mafiaCount,
    doctorCount,
    isDetectiveEnabled,
    nightActions,
    viewingIndex,
    isCardRevealed,
    resolutionBanner,
    resolutionVictimId,
    votesCast,
    dayResolutionBanner,
    dayResolutionVictimId,
    nextPhaseAfterResolution,
    dayNumber,
    timerSeconds,
    timerActive,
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

  // Reset or initialize voting records
  useEffect(() => {
    if (phase === "DAY_VOTE") {
      const initialVotesCast: Record<string, string> = {};
      players.filter(p => p.isAlive).forEach(p => {
        initialVotesCast[p.id] = ""; // Abstain initially
      });
      setVotesCast(initialVotesCast);
    }
  }, [phase]);

  // Add player to lobby
  const addPlayer = () => {
    setPlayers((prev) => [
      ...prev,
      {
        id: `player_${prev.length}_${Date.now()}`,
        name: `Player ${prev.length + 1}`,
        role: "Citizen",
        isAlive: true,
        roleRevealed: false,
      },
    ]);
  };

  // Remove player from lobby
  const removePlayer = (index: number) => {
    setPlayers((prev) => {
      if (prev.length <= 4) {
        setLobbyError("A minimum of 4 players is required to play Mafia.");
        return prev;
      }
      return prev.filter((_, idx) => idx !== index);
    });
  };

  // Edit player name
  const updatePlayerName = (index: number, newName: string) => {
    setPlayers((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], name: newName };
      return copy;
    });
  };

  // Validate lobby configurations
  const validateConfig = () => {
    const totalRolesNeeded = mafiaCount + doctorCount + (isDetectiveEnabled ? 1 : 0);
    if (players.length < 4) {
      return "You need at least 4 players to start the game.";
    }
    if (totalRolesNeeded >= players.length) {
      return `Total specialized roles (${totalRolesNeeded}) must be less than total players (${players.length}) so there is at least one Citizen.`;
    }
    if (mafiaCount < 1) {
      return "At least 1 Mafia is required.";
    }
    const emptyNames = players.some((p) => p.name.trim() === "");
    if (emptyNames) {
      return "All player names must be filled out.";
    }
    return "";
  };

  // Shuffle roles and start distribution
  const startGame = () => {
    const error = validateConfig();
    if (error) {
      setLobbyError(error);
      return;
    }
    setLobbyError("");

    // Build roles array
    const rolesArray: ("Mafia" | "Doctor" | "Detective" | "Citizen")[] = [];
    for (let i = 0; i < mafiaCount; i++) rolesArray.push("Mafia");
    for (let i = 0; i < doctorCount; i++) rolesArray.push("Doctor");
    if (isDetectiveEnabled) rolesArray.push("Detective");
    while (rolesArray.length < players.length) {
      rolesArray.push("Citizen");
    }

    // Shuffle roles (Fisher-Yates)
    const shuffledRoles = [...rolesArray];
    for (let i = shuffledRoles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = shuffledRoles[i];
      shuffledRoles[i] = shuffledRoles[j];
      shuffledRoles[j] = temp;
    }

    // Map roles to players
    setPlayers((prev) =>
      prev.map((p, index) => ({
        ...p,
        role: shuffledRoles[index],
        isAlive: true,
        roleRevealed: false,
      }))
    );

    // Initialize state parameters
    setNightActions({
      mafiaTarget: null,
      doctorTarget: null,
      detectiveTarget: null,
    });
    setViewingIndex(0);
    setIsCardRevealed(false);
    hideCard();
    setDayNumber(1);
    setPhase("ROLE_DISTRIBUTION");
  };

  // Move to previous player in card distribution
  const prevDistributionCard = () => {
    setIsCardRevealed(false);
    hideCard();
    if (viewingIndex > 0) {
      setViewingIndex((prev) => prev - 1);
    }
  };

  // Move to next player in card distribution
  const nextDistributionCard = () => {
    setIsCardRevealed(false);
    hideCard();
    if (viewingIndex < players.length - 1) {
      setViewingIndex((prev) => prev + 1);
    } else {
      setPhase("NIGHT_MAFIA");
    }
  };

  // Close / Reset game logic with confirmation
  const handleCloseGame = () => {
    if (closeConfirmText.trim().toUpperCase() === "CLOSE") {
      localStorage.removeItem("mafia_game_state");
      setPhase("LOBBY");
      setIsCloseModalOpen(false);
      setCloseConfirmText("");
      hideCard();
      setTimerActive(false);
      setTimerSeconds(0);
      
      setPlayers((prev) =>
        prev.map((p) => ({
          ...p,
          role: "Citizen",
          isAlive: true,
          roleRevealed: false,
        }))
      );
    } else {
      alert("Please type 'CLOSE' to confirm exit.");
    }
  };

  // Check victory conditions
  const checkVictory = (currentPlayers: Player[]) => {
    const activeMafia = currentPlayers.filter((p) => p.isAlive && p.role === "Mafia").length;
    const activeCitizens = currentPlayers.filter((p) => p.isAlive && p.role !== "Mafia").length;

    if (activeMafia >= activeCitizens) {
      return "MAFIA";
    }
    if (activeMafia === 0) {
      return "CITIZENS";
    }
    return null;
  };

  // Resolve night actions
  const resolveNight = () => {
    const { mafiaTarget, doctorTarget } = nightActions;
    let updatedVictimId: string | null = null;
    let textBanner = "NOBODY WAS KILLED";

    const nextPlayersState = players.map((p) => {
      if (p.id === mafiaTarget) {
        if (mafiaTarget === doctorTarget && doctorTarget !== null) {
          textBanner = "NOBODY WAS KILLED";
          return p;
        } else {
          updatedVictimId = p.id;
          textBanner = `${p.name.toUpperCase()} WAS KILLED`;
          return { ...p, isAlive: false };
        }
      }
      return p;
    });

    setPlayers(nextPlayersState);
    setResolutionBanner(textBanner);
    setResolutionVictimId(updatedVictimId);

    setPhase("NIGHT_RESOLUTION");
  };

  // Advance from Resolution to Day Discussion
  const startDayDiscussion = () => {
    setTimerSeconds(0);
    setTimerActive(true);
    setPhase("DAY_DISCUSSION");
  };

  // Compute live vote totals from votesCast state
  // Returns: Record<CandidatePlayerId, ArrayOfVoterNames>
  const computeTally = () => {
    const tally: Record<string, string[]> = {};
    players.filter(p => p.isAlive).forEach(p => {
      tally[p.id] = [];
    });

    Object.entries(votesCast).forEach(([voterId, targetId]) => {
      if (targetId && tally[targetId]) {
        const voter = players.find(p => p.id === voterId);
        if (voter) {
          tally[targetId].push(voter.name);
        }
      }
    });

    return tally;
  };

  // Lock vote based on tracked selections
  const handleLockVote = () => {
    const tally = computeTally();
    let maxVotes = 0;
    let maxVotedIds: string[] = [];

    Object.entries(tally).forEach(([candidateId, voterNames]) => {
      const count = voterNames.length;
      if (count > maxVotes) {
        maxVotes = count;
        maxVotedIds = [candidateId];
      } else if (count === maxVotes && count > 0) {
        maxVotedIds.push(candidateId);
      }
    });

    if (maxVotes === 0) {
      alert("No votes have been cast. You can skip voting or select a target player for voters.");
      return;
    }

    if (maxVotedIds.length > 1) {
      const names = maxVotedIds.map(id => players.find(p => p.id === id)?.name).join(", ");
      alert(`It's a tie between [${names}] with ${maxVotes} votes! Please break the tie by shifting voter selections before locking.`);
      return;
    }

    const victimId = maxVotedIds[0];
    const victim = players.find(p => p.id === victimId);
    if (!victim) return;

    const nextPlayersState = players.map(p => 
      p.id === victimId ? { ...p, isAlive: false } : p
    );

    setPlayers(nextPlayersState);
    setTimerActive(false);

    // Save Day Resolution details
    setDayResolutionBanner(`${victim.name.toUpperCase()} WAS ELIMINATED`);
    setDayResolutionVictimId(victim.id);

    // Check victory
    const winner = checkVictory(nextPlayersState);
    if (winner) {
      setNextPhaseAfterResolution("GAME_OVER");
    } else {
      setNextPhaseAfterResolution("NIGHT_MAFIA");
    }

    setPhase("DAY_RESOLUTION");
  };

  // Skip voting (no one eliminated)
  const handleSkipVoting = () => {
    setTimerActive(false);
    setDayResolutionBanner("NOBODY WAS ELIMINATED");
    setDayResolutionVictimId(null);
    setNextPhaseAfterResolution("NIGHT_MAFIA");
    setPhase("DAY_RESOLUTION");
  };

  // Move from Day Resolution to the next phase
  const handleProceedAfterDayResolution = () => {
    if (nextPhaseAfterResolution === "GAME_OVER") {
      setPhase("GAME_OVER");
    } else {
      setDayNumber((prev) => prev + 1);
      setNightActions({
        mafiaTarget: null,
        doctorTarget: null,
        detectiveTarget: null,
      });
      setPhase("NIGHT_MAFIA");
    }
  };

  // Format Stopwatch
  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleVoteSelection = (voterId: string, targetId: string) => {
    setVotesCast(prev => ({
      ...prev,
      [voterId]: targetId
    }));
  };

  // Render loading state for SSR
  if (!hydrated) {
    return (
      <div className="card-glass p-6 min-h-[420px] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  const liveTally = computeTally();

  // Sort tally in descending order (highest votes first)
  const sortedTally = Object.entries(liveTally).sort((a, b) => {
    const countA = a[1].length;
    const countB = b[1].length;
    if (countB !== countA) {
      return countB - countA;
    }
    // Alphabetical fallback on tie
    const nameA = players.find(p => p.id === a[0])?.name || "";
    const nameB = players.find(p => p.id === b[0])?.name || "";
    return nameA.localeCompare(nameB);
  });

  // Check roles alive status
  const isDoctorAlive = players.some((p) => p.isAlive && p.role === "Doctor");
  const isDetectiveAlive = players.some((p) => p.isAlive && p.role === "Detective");

  return (
    <div className="card-glass p-6 flex flex-col gap-5 min-h-[420px] relative overflow-hidden font-sans">
      
      {/* ── Background Cyber Glow Effects ── */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 dark:bg-[#00B4D8]/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-rose-500/5 dark:bg-[#FF4D6D]/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* ── Consistent Header ── */}
      <div className="flex items-center justify-between gap-3 border-b border-subtle pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-[#00B4D8] to-[#FF4D6D] flex items-center justify-center text-lg shadow-md shadow-[#00B4D8]/10">
            🎭
          </div>
          <div className="min-w-0 flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-foreground truncate whitespace-nowrap">
              Mafia Master
            </h2>
            {phase !== "LOBBY" && phase !== "GAME_OVER" && (
              <span className="text-[9px] bg-rose-500/10 dark:bg-[#FF4D6D]/15 text-rose-600 dark:text-[#FF4D6D] border border-rose-500/20 dark:border-[#FF4D6D]/20 px-1.5 py-0.5 rounded font-mono font-bold whitespace-nowrap self-start xs:self-auto">
                Day {dayNumber}
              </span>
            )}
          </div>
        </div>

        {phase !== "LOBBY" && (
          <button
            onClick={() => setIsCloseModalOpen(true)}
            className="text-xs px-3 py-1.5 border border-rose-500/35 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all font-semibold cursor-pointer shrink-0 whitespace-nowrap"
          >
            Exit Game
          </button>
        )}
      </div>

      {/* ── Phase Screens ── */}

      {/* ── Screen 1: Lobby ── */}
      {phase === "LOBBY" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          {lobbyError && (
            <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-350 px-3 py-2 rounded-xl text-xs">
              ⚠️ {lobbyError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-6">
            {/* Left side: Players list */}
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Players Name ({players.length})</span>
              <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto custom-scroll pr-1">
                {players.map((player, idx) => (
                  <div key={player.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      className="flex-1 px-3 py-2 rounded-xl bg-surface border border-subtle text-xs text-foreground focus:outline-none focus:border-indigo-500 transition-colors"
                      value={player.name}
                      onChange={(e) => updatePlayerName(idx, e.target.value)}
                      placeholder={`Player ${idx + 1}`}
                      maxLength={18}
                    />
                    <button
                      onClick={() => removePlayer(idx)}
                      disabled={players.length <= 4}
                      className="p-2 rounded-xl border border-subtle bg-surface/50 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-300 dark:hover:border-rose-500/30 text-rose-650 dark:text-rose-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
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
                <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add Player
              </button>
            </div>

            {/* Right side: Role Setup */}
            <div className="flex flex-col gap-4 p-4 rounded-2xl bg-surface/40 border border-subtle/60 self-start w-full">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider block">Roles Setup</span>
              
              {/* Mafia Stepper */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold text-secondary">Mafia Count</label>
                <div className="flex items-center justify-between border border-subtle bg-surface rounded-xl p-1">
                  <button
                    onClick={() => setMafiaCount(Math.max(1, mafiaCount - 1))}
                    className="w-8 h-8 rounded-lg bg-surface/85 hover:bg-subtle/50 text-foreground font-bold flex items-center justify-center text-xs cursor-pointer border border-subtle/30"
                  >
                    -
                  </button>
                  <span className="text-xs font-mono font-bold text-[#FF4D6D]">{mafiaCount}</span>
                  <button
                    onClick={() => setMafiaCount(mafiaCount + 1)}
                    className="w-8 h-8 rounded-lg bg-surface/85 hover:bg-subtle/50 text-foreground font-bold flex items-center justify-center text-xs cursor-pointer border border-subtle/30"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Doctor Stepper */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold text-secondary">Doctor Count</label>
                <div className="flex items-center justify-between border border-subtle bg-surface rounded-xl p-1">
                  <button
                    onClick={() => setDoctorCount(Math.max(0, doctorCount - 1))}
                    className="w-8 h-8 rounded-lg bg-surface/85 hover:bg-subtle/50 text-foreground font-bold flex items-center justify-center text-xs cursor-pointer border border-subtle/30"
                  >
                    -
                  </button>
                  <span className="text-xs font-mono font-bold text-[#00B4D8]">{doctorCount}</span>
                  <button
                    onClick={() => setDoctorCount(doctorCount + 1)}
                    className="w-8 h-8 rounded-lg bg-surface/85 hover:bg-subtle/50 text-foreground font-bold flex items-center justify-center text-xs cursor-pointer border border-subtle/30"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Detective Switch */}
              <button
                onClick={() => setIsDetectiveEnabled(!isDetectiveEnabled)}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isDetectiveEnabled
                    ? "bg-indigo-500/10 dark:bg-[#00B4D8]/10 border-indigo-500/30 dark:border-[#00B4D8]/30 text-foreground font-semibold"
                    : "bg-surface border-subtle text-secondary"
                }`}
              >
                <span className="text-[10px] font-semibold">Include Detective</span>
                <div className={`w-9 h-5 rounded-full p-0.5 transition-all ${isDetectiveEnabled ? "bg-indigo-550 dark:bg-[#00B4D8]" : "bg-subtle"}`}>
                  <div className={`w-4 h-4 rounded-full bg-white transition-all transform ${isDetectiveEnabled ? "translate-x-4" : "translate-x-0"}`}></div>
                </div>
              </button>
            </div>
          </div>

          <div className="flex justify-center mt-3">
            <button
              onClick={startGame}
              className="btn-primary px-10 flex items-center justify-center gap-2 whitespace-nowrap bg-indigo-500 text-white font-bold"
            >
              Start Game
            </button>
          </div>
        </div>
      )}

      {/* ── Screen 2: Secret Identity Card (Distribution) ── */}
      {phase === "ROLE_DISTRIBUTION" && players[viewingIndex] && (
        <div className="flex-1 flex flex-col items-center gap-4 fade-in-up py-2">
          <p className="text-xs text-muted text-center max-w-xs">
            Pass the device and tap Flip Card to privately view your secret role (auto-hides in 5s).
          </p>

          {/* 3D Flip Card */}
          <div className="w-full max-w-sm h-80" style={{ perspective: "1000px" }}>
            <button
              type="button"
              onClick={toggleCardFlip}
              aria-label={isCardFlipped ? "Hide card" : `Flip card for ${players[viewingIndex].name}`}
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
                className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center gap-3 border bg-[#FF4D6D] border-[#FF4D6D]/40 text-white shadow-lg shadow-[#FF4D6D]/15 hover:shadow-[#FF4D6D]/30 transition-shadow px-5 text-center"
                style={{ backfaceVisibility: "hidden" }}
              >
                <span className="text-[10px] font-mono font-semibold text-white/90 uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/15 border border-white/20">
                  Player {viewingIndex + 1} of {players.length}
                </span>
                <div className="w-16 h-16 rounded-full bg-black/15 flex items-center justify-center border border-white/25">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <span className="text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-white drop-shadow-sm truncate max-w-full">
                  {players[viewingIndex].name}
                </span>
                <span className="mt-1 px-5 py-2 rounded-xl bg-black/20 border border-white/30 text-xs font-bold text-white tracking-wide">
                  🔄 Flip Card
                </span>
              </div>

              {/* Back Face (Revealed — secret role only mounted while flipped) */}
              <div
                className={`absolute inset-0 rounded-2xl flex flex-col items-center justify-center gap-2.5 border overflow-hidden px-4 text-center ${
                  players[viewingIndex].role === "Mafia"
                    ? "bg-rose-500/10 border-rose-500/40 shadow-lg shadow-rose-500/10"
                    : players[viewingIndex].role === "Doctor"
                    ? "bg-cyan-500/10 border-cyan-500/40 shadow-lg shadow-cyan-500/10"
                    : players[viewingIndex].role === "Detective"
                    ? "bg-purple-500/10 border-purple-500/40 shadow-lg shadow-purple-500/10"
                    : "bg-surface border-subtle shadow-lg shadow-indigo-500/5"
                }`}
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                {isCardFlipped && (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-secondary truncate max-w-full">
                      {players[viewingIndex].name}
                    </span>
                    <span className="text-[10px] font-bold text-secondary uppercase tracking-widest font-mono">
                      Your Role
                    </span>
                    <span
                      className={`text-4xl md:text-5xl font-black uppercase tracking-wider filter drop-shadow-sm ${
                        players[viewingIndex].role === "Mafia"
                          ? "text-rose-500"
                          : players[viewingIndex].role === "Doctor"
                          ? "text-cyan-500"
                          : players[viewingIndex].role === "Detective"
                          ? "text-purple-500"
                          : "text-foreground"
                      }`}
                    >
                      {players[viewingIndex].role.toUpperCase()}
                    </span>

                    {/* Role description */}
                    <div className="p-3 bg-background/80 border border-subtle rounded-xl text-xs max-w-[240px] text-secondary">
                      {players[viewingIndex].role === "Mafia" && (
                        <p className="text-rose-500 font-semibold">You are the threat. Work with fellow Mafia to eliminate citizens at night.</p>
                      )}
                      {players[viewingIndex].role === "Doctor" && (
                        <p className="text-cyan-500 font-semibold">You are the shield. Choose a player to protect every night.</p>
                      )}
                      {players[viewingIndex].role === "Detective" && (
                        <p className="text-purple-500 font-semibold">You are the eye. Inspect a player every night to identify criminals.</p>
                      )}
                      {players[viewingIndex].role === "Citizen" && (
                        <p className="text-secondary font-semibold">You are the town. Share info, discuss, and vote out the Mafia during the day.</p>
                      )}
                    </div>

                    <span className="text-[11px] font-medium text-secondary mt-1">
                      Auto-hides in <span className="font-mono font-bold text-foreground">{autoHideSeconds}s</span> • Tap to hide
                    </span>

                    {/* 5-second countdown progress bar */}
                    <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-subtle/40">
                      <div
                        className={`h-full ${
                          players[viewingIndex].role === "Mafia"
                            ? "bg-rose-500"
                            : players[viewingIndex].role === "Doctor"
                            ? "bg-cyan-500"
                            : players[viewingIndex].role === "Detective"
                            ? "bg-purple-500"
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

          {/* Primary Flip Button */}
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
              onClick={prevDistributionCard}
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
              onClick={nextDistributionCard}
              className="btn-primary py-3 px-3 text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {viewingIndex < players.length - 1 ? (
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
                "Start Night Phase"
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Screen 3: Night - Mafia Selection ── */}
      {phase === "NIGHT_MAFIA" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          <div className="flex justify-between items-center border-b border-subtle pb-2">
            <div>
              <span className="text-[10px] font-bold text-rose-500 dark:text-[#FF4D6D] uppercase tracking-wider">Night Turn</span>
              <h3 className="text-lg font-bold text-foreground">NIGHT - MAFIA</h3>
            </div>
            
            {/* Countdown Widget */}
            <div className="flex items-center gap-2 bg-rose-500/10 dark:bg-[#FF4D6D]/15 border border-rose-500/20 dark:border-[#FF4D6D]/30 px-3 py-1.5 rounded-full">
              <svg className="w-4 h-4 text-rose-600 dark:text-[#FF4D6D]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs font-mono font-bold text-rose-600 dark:text-[#FF4D6D]">NIGHT</span>
            </div>
          </div>

          {/* Simple Compact CTA */}
          <p className="text-xs text-rose-650 dark:text-[#FF4D6D] font-bold px-1 my-1">
            Mafia, select a target to eliminate.
          </p>

          {/* Living targets list */}
          <div className="flex-1 flex flex-col gap-2 max-h-[260px] overflow-y-auto custom-scroll pr-1">
            {players.filter((p) => p.isAlive).map((p) => (
              <label
                key={p.id}
                className={`flex items-center justify-between px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
                  nightActions.mafiaTarget === p.id
                    ? "bg-rose-500/10 border-rose-500/40 text-foreground"
                    : "bg-surface/30 border-subtle text-foreground hover:border-rose-500/30"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${p.role === "Mafia" ? "bg-rose-500" : "bg-slate-400"}`} />
                  <span className="text-xs font-semibold text-foreground">
                    {p.name}
                    {p.role === "Mafia" && (
                      <span className="text-[8px] text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1 rounded ml-1 font-mono">MAFIA</span>
                    )}
                  </span>
                </div>
                <input
                  type="radio"
                  name="mafia_target"
                  checked={nightActions.mafiaTarget === p.id}
                  onChange={() => setNightActions((prev) => ({ ...prev, mafiaTarget: p.id }))}
                  className="w-4 h-4 accent-rose-500 cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-center mt-2">
            <button
              onClick={() => {
                if (!nightActions.mafiaTarget) {
                  alert("Please select a target.");
                  return;
                }
                if (doctorCount === 0) {
                  if (isDetectiveEnabled) {
                    setPhase("NIGHT_DETECTIVE");
                  } else {
                    resolveNight();
                  }
                } else {
                  setPhase("NIGHT_DOCTOR");
                }
              }}
              className="btn-primary px-8 flex items-center justify-center gap-2 bg-[#FF4D6D] text-white font-bold"
            >
              Confirm Target
            </button>
          </div>
        </div>
      )}

      {/* ── Screen 4: Night - Doctor Selection ── */}
      {phase === "NIGHT_DOCTOR" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          <div className="flex justify-between items-center border-b border-subtle pb-2">
            <div>
              <span className="text-[10px] font-bold text-cyan-600 dark:text-[#00B4D8] uppercase tracking-wider">Night Turn</span>
              <h3 className="text-lg font-bold text-foreground">NIGHT - DOCTOR</h3>
            </div>
            
            {/* Clock Widget */}
            <div className="flex items-center gap-2 bg-cyan-500/10 dark:bg-[#00B4D8]/15 border border-cyan-500/20 dark:border-[#00B4D8]/30 px-3 py-1.5 rounded-full">
              <svg className="w-4 h-4 text-cyan-600 dark:text-[#00B4D8]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs font-mono font-bold text-cyan-600 dark:text-[#00B4D8]">NIGHT</span>
            </div>
          </div>

          {/* Simple Compact CTA */}
          {isDoctorAlive ? (
            <p className="text-xs text-cyan-600 dark:text-[#00B4D8] font-bold px-1 my-1">Doctor, select a player to protect.</p>
          ) : (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-bold px-1 my-1">The Doctor is already out of the game. Click Confirm Protection to proceed.</p>
          )}

          {/* Scrolling active players table list */}
          {isDoctorAlive ? (
            <div className="border border-subtle rounded-xl overflow-hidden bg-surface/30 max-h-[260px] overflow-y-auto custom-scroll pr-1">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-subtle bg-surface/65 text-[9px] uppercase font-bold tracking-wider text-muted font-mono">
                    <th className="py-2.5 px-4">Player</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                    <th className="py-2.5 px-4 text-right">Select</th>
                  </tr>
                </thead>
                <tbody>
                  {players.filter((p) => p.isAlive).map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => setNightActions((prev) => ({ ...prev, doctorTarget: p.id }))}
                      className={`border-b border-subtle hover:bg-surface/50 transition-colors cursor-pointer ${
                        nightActions.doctorTarget === p.id ? "bg-cyan-500/10" : ""
                      }`}
                    >
                      <td className="py-2.5 px-4 font-semibold text-foreground animate-fadeIn">
                        {p.name}
                        {p.role === "Doctor" && (
                          <span className="text-[8px] text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-1 rounded ml-1 font-mono">DOCTOR</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span className="text-[8px] font-mono font-bold bg-green-500/10 border border-green-500/25 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full">ALIVE</span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ml-auto ${
                          nightActions.doctorTarget === p.id ? "border-[#00B4D8] bg-[#00B4D8]" : "border-subtle bg-transparent"
                        }`}>
                          {nightActions.doctorTarget === p.id && (
                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center rounded-xl bg-surface/30 border border-subtle text-xs text-muted font-mono leading-relaxed my-2">
              No shield target can be nominated. All Doctor players are eliminated.
            </div>
          )}

          <div className="flex justify-center mt-2">
            <button
              onClick={() => {
                if (isDoctorAlive && !nightActions.doctorTarget) {
                  alert("Please select a target to shield.");
                  return;
                }
                if (!isDoctorAlive) {
                  setNightActions((prev) => ({ ...prev, doctorTarget: null }));
                }

                if (isDetectiveEnabled) {
                  setPhase("NIGHT_DETECTIVE");
                } else {
                  resolveNight();
                }
              }}
              className="btn-primary px-8 flex items-center justify-center gap-2 bg-[#00B4D8] text-white font-bold"
            >
              Confirm Protection
            </button>
          </div>
        </div>
      )}

      {/* ── Screen 5: Night - Detective Interrogation ── */}
      {phase === "NIGHT_DETECTIVE" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          <div className="flex justify-between items-center border-b border-subtle pb-2">
            <div>
              <span className="text-[10px] font-bold text-purple-650 dark:text-purple-400 uppercase tracking-wider">Night Turn</span>
              <h3 className="text-lg font-bold text-foreground">NIGHT - DETECTIVE</h3>
            </div>
            
            {/* Clock Widget */}
            <div className="flex items-center gap-2 bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 dark:border-purple-500/30 px-3 py-1.5 rounded-full">
              <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs font-mono font-bold text-purple-650 dark:text-purple-400">NIGHT</span>
            </div>
          </div>

          {/* Simple Compact CTA */}
          {isDetectiveAlive ? (
            <p className="text-xs text-purple-650 dark:text-purple-400 font-bold px-1 my-1">Detective, select a player to interrogate.</p>
          ) : (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-bold px-1 my-1">The Detective is already out of the game. Click Confirm Inspection to proceed.</p>
          )}

          {/* Interrogation picker panel */}
          {isDetectiveAlive ? (
            <div className="p-4 rounded-xl border border-subtle bg-surface/30 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] uppercase font-bold tracking-wider text-muted font-mono">Select Target Player</label>
                <select
                  value={nightActions.detectiveTarget || ""}
                  onChange={(e) => setNightActions((prev) => ({ ...prev, detectiveTarget: e.target.value || null }))}
                  className="w-full bg-surface border border-subtle rounded-xl px-3 py-2 text-xs text-foreground font-semibold focus:outline-none focus:border-purple-500 transition-colors"
                >
                  <option value="">-- Choose Player --</option>
                  {players.filter((p) => p.isAlive).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Terminal Output */}
              {nightActions.detectiveTarget && (
                <div className="bg-surface border border-subtle rounded-xl p-3 font-mono text-[10px] leading-relaxed shadow-inner">
                  <div className="flex items-center gap-1.5 mb-1.5 text-purple-600 dark:text-purple-400 uppercase tracking-widest font-bold">
                    <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                    Terminal Result
                  </div>
                  <div className="text-foreground">
                    Target: {players.find((p) => p.id === nightActions.detectiveTarget)?.name.toUpperCase()}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-bold mt-1">
                    <span className="text-muted">Record:</span>
                    {players.find((p) => p.id === nightActions.detectiveTarget)?.role === "Mafia" ? (
                      <span className="text-rose-700 dark:text-[#FF4D6D] bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded text-[10px]">
                        CRIMINAL
                      </span>
                    ) : (
                      <span className="text-green-700 dark:text-green-400 bg-green-500/10 border border-green-500/20 px-1.5 py-0.5 rounded text-[10px]">
                        CITIZEN
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center rounded-xl bg-surface/30 border border-subtle text-xs text-muted font-mono leading-relaxed my-2">
              No investigations can be conducted. All Detective players are eliminated.
            </div>
          )}

          <div className="flex justify-center mt-2">
            <button
              onClick={() => {
                if (isDetectiveAlive && !nightActions.detectiveTarget) {
                  alert("Please select a target player to inspect.");
                  return;
                }
                if (!isDetectiveAlive) {
                  setNightActions((prev) => ({ ...prev, detectiveTarget: null }));
                }
                resolveNight();
              }}
              className="btn-primary px-8 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold"
            >
              Confirm Inspection
            </button>
          </div>
        </div>
      )}

      {/* ── Screen 6: Morning Resolution Banner ── */}
      {phase === "NIGHT_RESOLUTION" && (
        <div className="flex-1 flex flex-col items-center gap-5 fade-in-up py-4 max-w-sm mx-auto">
          <div className="text-center">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Morning Report</span>
            <h3 className="text-lg font-bold text-foreground">Night Results</h3>
          </div>

          {/* Narrative Result Box (Theme adapted box styling) */}
          <div className={`w-full border rounded-2xl p-6 text-center shadow-lg relative overflow-hidden transition-all ${
            resolutionVictimId 
              ? "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300" 
              : "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-350"
          }`}>
            {resolutionVictimId ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 animate-pulse">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <h4 className="text-base font-black tracking-widest">{resolutionBanner}</h4>
                <p className="text-[10px] text-muted font-mono leading-tight">Their role remains a secret.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h4 className="text-base font-black tracking-widest">{resolutionBanner}</h4>
                <p className="text-[10px] text-muted font-mono leading-tight">The Doctor successfully shielded the target!</p>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              const winner = checkVictory(players);
              if (winner) {
                setPhase("GAME_OVER");
              } else {
                startDayDiscussion();
              }
            }}
            className="btn-primary px-8 flex items-center justify-center gap-2 bg-[#00B4D8] text-white font-bold"
          >
            Start Day Discussion
          </button>
        </div>
      )}

      {/* ── Screen 7: Day Discussion ── */}
      {phase === "DAY_DISCUSSION" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-[10px] font-bold text-amber-600 dark:text-yellow-500 uppercase tracking-wider">Day Discussion</span>
              <h3 className="text-lg font-bold text-foreground">DAY - DISCUSSION</h3>
            </div>
            
            {/* Stopwatch Timer */}
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-surface border border-subtle min-w-[160px] justify-between shadow-sm">
              <span className="text-[10px] font-bold text-amber-600 dark:text-yellow-500 font-mono">{formatTime(timerSeconds)}</span>
              
              <div className="flex gap-1 border-l border-subtle pl-1.5">
                <button
                  onClick={() => setTimerActive(!timerActive)}
                  className={`w-5 h-5 rounded flex items-center justify-center text-[8px] text-white cursor-pointer ${
                    timerActive ? "bg-amber-500 hover:bg-amber-400" : "bg-green-600 hover:bg-green-500"
                  }`}
                >
                  {timerActive ? "⏸" : "▶"}
                </button>
                <button
                  onClick={() => {
                    setTimerActive(false);
                    setTimerSeconds(0);
                  }}
                  className="w-5 h-5 bg-rose-600 hover:bg-rose-500 text-white rounded flex items-center justify-center text-[8px] cursor-pointer"
                >
                  ⏹
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted text-center max-w-sm mx-auto">
            Organizer can play/pause/reset the stopwatch to manage discussion limits.
          </p>

          {/* Living Players grid */}
          <div className="p-4 rounded-xl border border-subtle bg-surface/30">
            <span className="text-[9px] uppercase font-bold tracking-wider text-muted block mb-3 font-mono">Living Players ({players.filter(p => p.isAlive).length})</span>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {players.filter(p => p.isAlive).map((p) => (
                <div key={p.id} className="p-2 px-3 bg-surface border border-subtle rounded-xl flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#00B4D8]"></div>
                  <span className="text-xs font-semibold text-foreground">{p.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center mt-2">
            <button
              onClick={() => {
                setTimerSeconds(0);
                setTimerActive(true);
                setPhase("DAY_VOTE");
              }}
              className="btn-primary px-8 flex items-center justify-center gap-2 bg-[#00B4D8] text-white font-bold"
            >
              Proceed to Voting
            </button>
          </div>
        </div>
      )}

      {/* ── Screen 8: Day Vote ── */}
      {phase === "DAY_VOTE" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-[10px] font-bold text-rose-500 dark:text-[#FF4D6D] uppercase tracking-wider">Day Voting</span>
              <h3 className="text-lg font-bold text-foreground">DAY - VOTING</h3>
            </div>
            
            {/* Stopwatch Timer */}
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-surface border border-subtle min-w-[160px] justify-between shadow-sm">
              <span className="text-[10px] font-bold text-amber-600 dark:text-yellow-500 font-mono">{formatTime(timerSeconds)}</span>
              
              <div className="flex gap-1 border-l border-subtle pl-1.5">
                <button
                  onClick={() => setTimerActive(!timerActive)}
                  className={`w-5 h-5 rounded flex items-center justify-center text-[8px] text-white cursor-pointer ${
                    timerActive ? "bg-amber-500 hover:bg-amber-400" : "bg-green-600 hover:bg-green-500"
                  }`}
                >
                  {timerActive ? "⏸" : "▶"}
                </button>
                <button
                  onClick={() => {
                    setTimerActive(false);
                    setTimerSeconds(0);
                  }}
                  className="w-5 h-5 bg-rose-600 hover:bg-rose-500 text-white rounded flex items-center justify-center text-[8px] cursor-pointer"
                >
                  ⏹
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted text-center max-w-sm mx-auto leading-normal">
            For each alive voter, select who they cast their single vote against.
          </p>

          {/* Split Matrix Layout: Left=Voter Selections, Right=Tally Summary (Sorted) */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-4">
            {/* Left: Voter Table */}
            <div className="border border-subtle rounded-xl overflow-hidden bg-surface/30 max-h-[220px] overflow-y-auto custom-scroll pr-1">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-subtle bg-surface/65 text-[9px] uppercase font-bold tracking-wider text-muted font-mono">
                    <th className="py-2 px-3">Voter (Alive)</th>
                    <th className="py-2 px-3 text-right">Vote Against</th>
                  </tr>
                </thead>
                <tbody>
                  {players.filter((p) => p.isAlive).map((p) => {
                    const selectedTargetId = votesCast[p.id] || "";
                    return (
                      <tr key={p.id} className="border-b border-subtle hover:bg-surface/50">
                        <td className="py-2 px-3 font-semibold text-foreground">{p.name}</td>
                        <td className="py-2 px-3 text-right">
                          <select
                            value={selectedTargetId}
                            onChange={(e) => handleVoteSelection(p.id, e.target.value)}
                            className="bg-surface border border-subtle rounded px-2 py-1 text-[11px] text-foreground font-semibold focus:outline-none focus:border-[#FF4D6D] w-36 transition-colors"
                          >
                            <option value="">-- Abstain --</option>
                            {players.filter(cand => cand.isAlive && cand.id !== p.id).map(cand => (
                              <option key={cand.id} value={cand.id}>
                                {cand.name}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Right: Sorted Live Tally & Voters Names */}
            <div className="border border-subtle rounded-xl p-3.5 bg-surface/30 flex flex-col gap-3 max-h-[220px] overflow-y-auto custom-scroll">
              <span className="text-[9px] uppercase font-bold tracking-wider text-muted font-mono">Live Tally Tally</span>
              <div className="flex flex-col gap-2 text-xs">
                {sortedTally.map(([candId, voterNames]) => {
                  const candidate = players.find(p => p.id === candId);
                  if (!candidate) return null;
                  return (
                    <div key={candId} className="flex flex-col border-b border-subtle/50 pb-1.5 last:border-b-0">
                      <div className="flex justify-between items-center font-bold text-foreground">
                        <span>{candidate.name}</span>
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          voterNames.length > 0 
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-350 border border-rose-500/20" 
                            : "bg-surface text-muted border border-subtle"
                        }`}>
                          {voterNames.length}
                        </span>
                      </div>
                      {voterNames.length > 0 && (
                        <span className="text-[9px] text-secondary truncate mt-0.5" title={voterNames.join(", ")}>
                          By: {voterNames.join(", ")}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center mt-2">
            <button
              onClick={handleSkipVoting}
              className="text-xs px-4 py-2 border border-subtle text-secondary hover:text-foreground rounded-xl transition-all font-semibold cursor-pointer hover:bg-surface/50"
            >
              Skip / No Vote
            </button>

            <button
              onClick={handleLockVote}
              className="btn-primary px-8 flex items-center justify-center gap-2 bg-[#FF4D6D] text-white font-bold"
            >
              Lock Vote
            </button>
          </div>
        </div>
      )}

      {/* ── Screen 8.5: Day Resolution ── */}
      {phase === "DAY_RESOLUTION" && (
        <div className="flex-1 flex flex-col items-center gap-5 fade-in-up py-4 max-w-sm mx-auto">
          <div className="text-center">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Vote Resolution</span>
            <h3 className="text-lg font-bold text-foreground">Voting Results</h3>
          </div>

          {/* Narrative Result Box */}
          <div className={`w-full border rounded-2xl p-6 text-center shadow-lg relative overflow-hidden transition-all ${
            dayResolutionVictimId 
              ? "bg-rose-55 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300" 
              : "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-350"
          }`}>
            {dayResolutionVictimId ? (
              (() => {
                const victim = players.find(p => p.id === dayResolutionVictimId);
                return (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-450 animate-pulse">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h4 className="text-base font-black tracking-widest">{dayResolutionBanner}</h4>
                    {victim && (
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                        victim.role === "Mafia"
                          ? "bg-rose-500/15 text-rose-700 dark:text-[#FF4D6D] border border-rose-500/25"
                          : victim.role === "Doctor"
                          ? "bg-cyan-500/15 text-cyan-700 dark:text-[#00B4D8] border border-cyan-500/25"
                          : victim.role === "Detective"
                          ? "bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/25"
                          : "bg-surface text-secondary border border-subtle"
                      }`}>
                        Role: {victim.role}
                      </span>
                    )}
                    <p className="text-[10px] text-muted font-mono leading-tight">The town has spoken. They are now out of the game.</p>
                  </div>
                );
              })()
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-550/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h4 className="text-base font-black tracking-widest">{dayResolutionBanner}</h4>
                <p className="text-[10px] text-muted font-mono leading-tight">No player was voted out in this cycle.</p>
              </div>
            )}
          </div>

          <button
            onClick={handleProceedAfterDayResolution}
            className="btn-primary px-8 flex items-center justify-center gap-2 bg-[#00B4D8] text-white font-bold"
          >
            {nextPhaseAfterResolution === "GAME_OVER" ? "View Game Results" : "Proceed to Night"}
          </button>
        </div>
      )}

      {/* ── Screen 9: Game Over ── */}
      {phase === "GAME_OVER" && (
        <div className="flex-1 flex flex-col items-center gap-4 fade-in-up py-2 max-w-md mx-auto text-center">
          <span className="text-[10px] font-bold text-muted uppercase tracking-wider block">Final Result</span>
          
          {checkVictory(players) === "MAFIA" ? (
            <div className="space-y-2.5">
              <h3 className="text-3xl font-black text-rose-650 dark:text-[#FF4D6D] tracking-widest uppercase drop-shadow-sm animate-pulse">
                MAFIA WINS
              </h3>
              <p className="text-xs text-muted max-w-xs leading-relaxed">
                The Mafia has successfully matched or outnumbered the citizen forces. The town has fallen.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <h3 className="text-3xl font-black text-indigo-650 dark:text-[#00B4D8] tracking-widest uppercase drop-shadow-sm">
                CITIZENS WIN
              </h3>
              <p className="text-xs text-muted max-w-xs leading-relaxed">
                The citizens have successfully eliminated all members of the Mafia! Peace is restored.
              </p>
            </div>
          )}

          {/* Role Recap Table */}
          <div className="w-full border border-subtle rounded-xl overflow-hidden bg-surface/30 mt-2">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-subtle bg-surface/65 text-[9px] uppercase font-bold text-muted font-mono">
                  <th className="py-2 px-4">Player</th>
                  <th className="py-2 px-4">Secret Role</th>
                  <th className="py-2 px-4 text-right">Outcome</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p) => (
                  <tr key={p.id} className="border-b border-subtle hover:bg-surface/30">
                    <td className="py-2 px-4 font-semibold text-foreground">{p.name}</td>
                    <td className="py-2 px-4">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        p.role === "Mafia"
                          ? "bg-rose-500/10 text-rose-700 dark:text-[#FF4D6D] border border-rose-500/20"
                          : p.role === "Doctor"
                          ? "bg-cyan-500/10 text-cyan-700 dark:text-[#00B4D8] border border-cyan-500/20"
                          : p.role === "Detective"
                          ? "bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20"
                          : "bg-surface text-secondary border border-subtle"
                      }`}>
                        {p.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-right">
                      {p.isAlive ? (
                        <span className="text-[10px] text-green-600 dark:text-green-450 font-bold bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">SURVIVED</span>
                      ) : (
                        <span className="text-[10px] text-rose-600 dark:text-rose-450 font-bold bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full">ELIMINATED</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("mafia_game_state");
              setPhase("LOBBY");
              setTimerActive(false);
              setTimerSeconds(0);
              setPlayers((prev) =>
                prev.map((p) => ({
                  ...p,
                  role: "Citizen",
                  isAlive: true,
                  roleRevealed: false,
                }))
              );
            }}
            className="btn-primary px-10 mt-2 bg-indigo-500 text-white font-bold"
          >
            Play Again
          </button>
        </div>
      )}

      {/* ── Emergency Close / Exit Game Modal Confirmation ── */}
      {isCloseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-background border border-subtle rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-black text-foreground mb-2 uppercase tracking-wide">Close active game?</h3>
            <p className="text-xs text-secondary mb-4 leading-relaxed font-semibold">
              Warning: This will terminate the current active session. All progress, role assignments, and player statuses will be permanently lost.
            </p>
            
            <div className="mb-4">
              <label className="text-[9px] text-muted font-mono uppercase block mb-1">Type "CLOSE" to confirm:</label>
              <input
                type="text"
                value={closeConfirmText}
                onChange={(e) => setCloseConfirmText(e.target.value)}
                placeholder="Type CLOSE here"
                className="w-full bg-surface border border-subtle focus:border-[#FF4D6D] focus:outline-none rounded-xl px-3 py-2 text-xs text-foreground font-mono font-bold"
              />
            </div>

            <div className="flex gap-3 justify-end text-xs font-semibold">
              <button
                onClick={() => {
                  setIsCloseModalOpen(false);
                  setCloseConfirmText("");
                }}
                className="px-4 py-2 border border-subtle hover:bg-surface text-secondary rounded-xl cursor-pointer"
              >
                Abort
              </button>
              <button
                onClick={handleCloseGame}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl cursor-pointer"
              >
                Confirm Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
