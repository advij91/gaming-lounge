"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

interface Player {
  id: string;
  name: string;
  teamId: string | null;
}

interface Team {
  id: string;
  name: string;
  color: string;
  score: number;
}

type ViewMode = "setup" | "board";
type SortMode = "order" | "rank";

interface SavedTeamBuilderState {
  view: ViewMode;
  players: Player[];
  teams: Team[];
  sortMode?: SortMode;
}

interface TeamBuilderGameProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  hydrated: boolean;
}

const STORAGE_KEY = "team_builder_state";

const COLOR_PRESETS: { name: string; value: string }[] = [
  { name: "Indigo", value: "#6366f1" },
  { name: "Rose", value: "#f43f5e" },
  { name: "Emerald", value: "#10b981" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Purple", value: "#a855f7" },
  { name: "Orange", value: "#f97316" },
  { name: "Pink", value: "#ec4899" },
];

const DEFAULT_TEAM_NAMES = [
  "Team Alpha",
  "Team Beta",
  "Team Gamma",
  "Team Delta",
  "Team Echo",
  "Team Nova",
  "Team Apex",
  "Team Pulse",
];

const MAX_TEAMS = 8;

let fallbackIdCounter = 0;
function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  fallbackIdCounter += 1;
  return `${prefix}_${Date.now()}_${fallbackIdCounter}`;
}

function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

function getContrastTextColor(hex: string): string {
  if (!isValidHexColor(hex)) return "#ffffff";
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? "#0f172a" : "#ffffff";
}

function pickNextColor(existingTeams: Team[]): string {
  const used = new Set(existingTeams.map((t) => t.color.toLowerCase()));
  const unused = COLOR_PRESETS.find((c) => !used.has(c.value.toLowerCase()));
  return unused ? unused.value : COLOR_PRESETS[existingTeams.length % COLOR_PRESETS.length].value;
}

function createDefaultState(playerName: string): SavedTeamBuilderState {
  const teamAId = createId("team");
  const teamBId = createId("team");
  const firstPlayer = playerName && playerName !== "Guest Player" ? playerName : "Player 1";

  return {
    view: "setup",
    sortMode: "rank",
    teams: [
      { id: teamAId, name: DEFAULT_TEAM_NAMES[0], color: COLOR_PRESETS[0].value, score: 0 },
      { id: teamBId, name: DEFAULT_TEAM_NAMES[1], color: COLOR_PRESETS[1].value, score: 0 },
    ],
    players: [
      { id: createId("player"), name: firstPlayer, teamId: null },
      { id: createId("player"), name: "Player 2", teamId: null },
      { id: createId("player"), name: "Player 3", teamId: null },
      { id: createId("player"), name: "Player 4", teamId: null },
    ],
  };
}

function loadSavedState(playerName: string): SavedTeamBuilderState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState(playerName);
    const parsed = JSON.parse(raw) as Partial<SavedTeamBuilderState>;

    const teams: Team[] = Array.isArray(parsed.teams)
      ? parsed.teams
          .filter(
            (t): t is Team =>
              typeof t === "object" &&
              t !== null &&
              typeof t.id === "string" &&
              typeof t.name === "string"
          )
          .map((t, idx) => ({
            id: t.id,
            name: t.name,
            color: isValidHexColor(t.color) ? t.color : COLOR_PRESETS[idx % COLOR_PRESETS.length].value,
            score: typeof t.score === "number" && Number.isFinite(t.score) ? t.score : 0,
          }))
      : [];

    if (teams.length < 2) {
      return createDefaultState(playerName);
    }

    const teamIds = new Set(teams.map((t) => t.id));
    const players: Player[] = Array.isArray(parsed.players)
      ? parsed.players
          .filter(
            (p): p is Player =>
              typeof p === "object" &&
              p !== null &&
              typeof p.id === "string" &&
              typeof p.name === "string"
          )
          .map((p) => ({
            id: p.id,
            name: p.name,
            teamId: typeof p.teamId === "string" && teamIds.has(p.teamId) ? p.teamId : null,
          }))
      : [];

    const view: ViewMode = parsed.view === "board" ? "board" : "setup";
    const sortMode: SortMode = parsed.sortMode === "order" ? "order" : "rank";
    return { view, teams, players, sortMode };
  } catch {
    return createDefaultState(playerName);
  }
}

function getTeamDisplayName(team: Team, fallbackIndex?: number): string {
  const trimmed = team.name.trim();
  if (trimmed.length > 0) return trimmed;
  return fallbackIndex !== undefined ? `Team ${fallbackIndex + 1}` : "Unnamed Team";
}

function TeamBuilderContent({ playerName, setPlayerName }: Omit<TeamBuilderGameProps, "hydrated">) {
  const [initialState] = useState<SavedTeamBuilderState>(() => loadSavedState(playerName));
  const [view, setView] = useState<ViewMode>(initialState.view);
  const [players, setPlayers] = useState<Player[]>(initialState.players);
  const [teams, setTeams] = useState<Team[]>(initialState.teams);

  // Quick-add player input
  const [newPlayerInput, setNewPlayerInput] = useState("");
  const [feedback, setFeedback] = useState<{ type: "info" | "error" | "success"; text: string } | null>(null);
  const [openColorTeamId, setOpenColorTeamId] = useState<string | null>(null);
  const [customPoints, setCustomPoints] = useState<Record<string, string>>({});
  const [sortMode, setSortMode] = useState<SortMode>(initialState.sortMode ?? "rank");
  const [confirmResetScores, setConfirmResetScores] = useState(false);

  // Shared "Playing as" inline editor
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      const payload: SavedTeamBuilderState = { view, players, teams, sortMode };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, [view, players, teams, sortMode]);

  // Focus inline player profile name input
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  const startEditingName = useCallback(() => {
    setEditNameValue(playerName);
    setIsEditingName(true);
  }, [playerName]);

  const commitEditingName = useCallback(() => {
    setPlayerName(editNameValue);
    setIsEditingName(false);
  }, [editNameValue, setPlayerName]);

  const showMessage = useCallback((type: "info" | "error" | "success", text: string) => {
    setFeedback({ type, text });
  }, []);

  // ── Player Actions ──
  const addPlayer = useCallback(
    (nameOverride?: string) => {
      const trimmed = (nameOverride ?? "").trim();
      setPlayers((prev) => [
        ...prev,
        {
          id: createId("player"),
          name: trimmed || `Player ${prev.length + 1}`,
          teamId: null,
        },
      ]);
      setNewPlayerInput("");
      setFeedback(null);
    },
    []
  );

  const updatePlayerName = useCallback((playerId: string, name: string) => {
    setPlayers((prev) => prev.map((p) => (p.id === playerId ? { ...p, name } : p)));
    setFeedback(null);
  }, []);

  const assignPlayerToTeam = useCallback((playerId: string, teamId: string | null) => {
    setPlayers((prev) => prev.map((p) => (p.id === playerId ? { ...p, teamId } : p)));
    setFeedback(null);
  }, []);

  const removePlayer = useCallback((playerId: string) => {
    setPlayers((prev) => prev.filter((p) => p.id !== playerId));
    setFeedback(null);
  }, []);

  // ── Team Actions ──
  const addTeam = useCallback(() => {
    setTeams((prev) => {
      if (prev.length >= MAX_TEAMS) return prev;
      const defaultName =
        DEFAULT_TEAM_NAMES[prev.length] ?? `Team ${prev.length + 1}`;
      return [
        ...prev,
        {
          id: createId("team"),
          name: defaultName,
          color: pickNextColor(prev),
          score: 0,
        },
      ];
    });
    setFeedback(null);
  }, []);

  const updateTeamName = useCallback((teamId: string, name: string) => {
    setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, name } : t)));
  }, []);

  const updateTeamColor = useCallback((teamId: string, color: string) => {
    if (!isValidHexColor(color)) return;
    setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, color } : t)));
  }, []);

  const removeTeam = useCallback((teamId: string) => {
    setTeams((prev) => {
      if (prev.length <= 2) return prev;
      return prev.filter((t) => t.id !== teamId);
    });
    // Keep players instead of deleting them; return them to unassigned
    setPlayers((prev) =>
      prev.map((p) => (p.teamId === teamId ? { ...p, teamId: null } : p))
    );
    setOpenColorTeamId((prev) => (prev === teamId ? null : prev));
    setFeedback(null);
  }, []);

  // ── Assignment Actions ──
  const randomlyAssignPlayers = useCallback(() => {
    if (teams.length < 2) {
      showMessage("error", "Define at least 2 teams before assigning players.");
      return;
    }
    if (players.length === 0) {
      showMessage("error", "Add at least one player to assign into teams.");
      return;
    }
    if (players.some((p) => p.name.trim() === "")) {
      showMessage("error", "Please fill in all player names before randomizing.");
      return;
    }

    // Fisher-Yates shuffle on player IDs, then round-robin across teams for even sizes
    const shuffledIds = players.map((p) => p.id);
    for (let i = shuffledIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffledIds[i];
      shuffledIds[i] = shuffledIds[j];
      shuffledIds[j] = tmp;
    }

    const startOffset = Math.floor(Math.random() * teams.length);
    const assignment = new Map<string, string>();
    shuffledIds.forEach((pid, idx) => {
      const team = teams[(idx + startOffset) % teams.length];
      assignment.set(pid, team.id);
    });

    setPlayers((prev) =>
      prev.map((p) => ({ ...p, teamId: assignment.get(p.id) ?? null }))
    );
    showMessage(
      "success",
      `Randomly assigned ${players.length} ${players.length === 1 ? "player" : "players"} across ${teams.length} teams.`
    );
  }, [players, teams, showMessage]);

  const clearAssignments = useCallback(() => {
    setPlayers((prev) => prev.map((p) => ({ ...p, teamId: null })));
    showMessage("info", "All players moved back to unassigned.");
  }, [showMessage]);

  // ── Scoring Actions ──
  const adjustScore = useCallback((teamId: string, delta: number) => {
    if (!Number.isFinite(delta) || delta === 0) return;
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, score: t.score + delta } : t))
    );
    setConfirmResetScores(false);
  }, []);

  const applyCustomScore = useCallback(
    (teamId: string) => {
      const raw = (customPoints[teamId] ?? "").trim();
      const parsed = Number(raw);
      if (raw === "" || !Number.isFinite(parsed) || parsed === 0) {
        showMessage("error", "Enter a non-zero number to add or subtract points.");
        return;
      }
      const delta = Math.trunc(parsed);
      adjustScore(teamId, delta);
      setCustomPoints((prev) => ({ ...prev, [teamId]: "" }));
      setFeedback(null);
    },
    [customPoints, adjustScore, showMessage]
  );

  const resetAllScores = useCallback(() => {
    if (!confirmResetScores) {
      setConfirmResetScores(true);
      return;
    }
    setTeams((prev) => prev.map((t) => ({ ...t, score: 0 })));
    setConfirmResetScores(false);
    showMessage("info", "All team scores reset to 0.");
  }, [confirmResetScores, showMessage]);

  const openScoreboard = useCallback(() => {
    setOpenColorTeamId(null);
    setConfirmResetScores(false);
    setFeedback(null);
    setView("board");
  }, []);

  // Derived data
  const unassignedPlayers = players.filter((p) => !p.teamId || !teams.some((t) => t.id === p.teamId));
  const assignedCount = players.length - unassignedPlayers.length;
  const maxScore = teams.length > 0 ? Math.max(...teams.map((t) => t.score)) : 0;
  const hasLeader = maxScore > 0;
  const leaderCount = hasLeader ? teams.filter((t) => t.score === maxScore).length : 0;

  const displayedTeams =
    sortMode === "rank"
      ? [...teams].sort((a, b) => b.score - a.score)
      : teams;

  const feedbackClass =
    feedback?.type === "error"
      ? "banner-lose"
      : feedback?.type === "success"
      ? "banner-win"
      : "banner-info";

  return (
    <div className="card-glass p-4 sm:p-6 flex flex-col gap-4 sm:gap-5 min-h-[420px]">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-lg shadow-lg shadow-emerald-500/20">
            👥
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground truncate">Team Builder</h2>
            <div className="text-xs text-muted flex flex-wrap items-center gap-1">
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
                  className="font-semibold text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer border-b border-dashed border-transparent hover:border-indigo-400/50 flex items-center gap-1 max-w-full"
                  title="Click to edit name"
                >
                  <span className="truncate">{playerName}</span>
                  <span className="text-[10px] opacity-70 shrink-0">✏️</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* View Switcher */}
        <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 rounded-xl bg-surface border border-subtle w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setOpenColorTeamId(null);
              setView("setup");
            }}
            className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold text-center transition-all cursor-pointer whitespace-nowrap ${
              view === "setup"
                ? "bg-indigo-500 text-white shadow-sm"
                : "text-secondary hover:text-foreground"
            }`}
          >
            Setup & Assign
          </button>
          <button
            type="button"
            onClick={openScoreboard}
            className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold text-center transition-all cursor-pointer whitespace-nowrap ${
              view === "board"
                ? "bg-indigo-500 text-white shadow-sm"
                : "text-secondary hover:text-foreground"
            }`}
          >
            Teams & Scores
          </button>
        </div>
      </div>

      {/* ── Feedback Banner ── */}
      {feedback && (
        <div className={`${feedbackClass} rounded-xl px-3.5 sm:px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-2 fade-in-up`}>
          <span className="min-w-0 break-words">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0 p-0.5"
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── View 1: Setup & Assign ── */}
      {view === "setup" && (
        <div className="flex-1 flex flex-col gap-4 sm:gap-5 fade-in-up">
          <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-4 sm:gap-5">
            {/* Players Column */}
            <div className="flex flex-col gap-3 p-3 sm:p-4 rounded-2xl bg-surface/40 border border-subtle/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                  Players ({players.length})
                </span>
                <span className="text-[10px] font-mono text-secondary">
                  {assignedCount}/{players.length} assigned
                </span>
              </div>

              {/* Quick-add Player */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addPlayer(newPlayerInput);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={newPlayerInput}
                  onChange={(e) => setNewPlayerInput(e.target.value)}
                  placeholder="Enter player name..."
                  maxLength={20}
                  className="flex-1 min-w-0 px-3 py-2.5 sm:py-2 rounded-xl bg-surface border border-subtle text-sm sm:text-xs text-foreground focus:outline-none focus:border-indigo-500 transition-colors"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  + Add
                </button>
              </form>

              {/* Player Rows with Manual Team Dropdown */}
              <div className="flex flex-col gap-2 max-h-[300px] sm:max-h-[280px] overflow-y-auto custom-scroll pr-1">
                {players.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted border border-dashed border-subtle rounded-xl">
                    No players yet. Add players above to build teams.
                  </div>
                ) : (
                  players.map((player, idx) => {
                    const currentTeam = teams.find((t) => t.id === player.teamId);
                    return (
                      <div
                        key={player.id}
                        className="grid grid-cols-[auto_1fr_auto] sm:flex sm:items-center gap-2 p-2 sm:p-0 rounded-xl sm:rounded-none bg-surface/50 sm:bg-transparent border border-subtle/60 sm:border-0"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-subtle self-center"
                          style={{ backgroundColor: currentTeam ? currentTeam.color : "transparent" }}
                          title={currentTeam ? getTeamDisplayName(currentTeam) : "Unassigned"}
                        />
                        <input
                          type="text"
                          value={player.name}
                          onChange={(e) => updatePlayerName(player.id, e.target.value)}
                          placeholder={`Player ${idx + 1}`}
                          maxLength={20}
                          aria-label={`Player ${idx + 1} name`}
                          className="flex-1 min-w-0 px-2.5 py-2 sm:py-1.5 rounded-xl bg-surface border border-subtle text-sm sm:text-xs text-foreground focus:outline-none focus:border-indigo-500 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => removePlayer(player.id)}
                          className="p-2 sm:p-1.5 rounded-xl border border-subtle bg-surface/50 hover:bg-rose-500/10 hover:border-rose-500/40 text-rose-500 transition-all cursor-pointer shrink-0 sm:order-last"
                          title="Remove player"
                          aria-label={`Remove ${player.name || `Player ${idx + 1}`}`}
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                        <select
                          value={currentTeam ? currentTeam.id : ""}
                          onChange={(e) =>
                            assignPlayerToTeam(player.id, e.target.value || null)
                          }
                          aria-label={`Assign ${player.name || `Player ${idx + 1}`} to team`}
                          className="col-span-3 w-full sm:w-32 shrink-0 px-2.5 sm:px-2 py-2 sm:py-1.5 rounded-xl bg-surface border border-subtle text-xs sm:text-[11px] font-medium text-foreground focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                          style={
                            currentTeam
                              ? { borderColor: `${currentTeam.color}88` }
                              : undefined
                          }
                        >
                          <option value="">Unassigned</option>
                          {teams.map((t, tIdx) => (
                            <option key={t.id} value={t.id}>
                              {getTeamDisplayName(t, tIdx)}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addPlayer()}
                  className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 p-2.5 sm:p-2 rounded-xl border border-dashed border-subtle hover:border-indigo-500/50 hover:bg-indigo-500/5 text-xs text-secondary font-semibold transition-all cursor-pointer"
                >
                  <span>+ Add Player</span>
                </button>
                {assignedCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAssignments}
                    className="px-3 py-2.5 sm:py-2 rounded-xl border border-subtle hover:bg-surface text-[11px] text-secondary hover:text-foreground font-semibold transition-all cursor-pointer whitespace-nowrap"
                  >
                    Unassign All
                  </button>
                )}
              </div>
            </div>

            {/* Teams Column */}
            <div className="flex flex-col gap-3 p-3 sm:p-4 rounded-2xl bg-surface/40 border border-subtle/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                  Teams ({teams.length}/{MAX_TEAMS})
                </span>
                <span className="text-[10px] text-secondary">Rename & pick colors</span>
              </div>

              <div className="flex flex-col gap-2.5 max-h-[340px] sm:max-h-[325px] overflow-y-auto custom-scroll pr-1">
                {teams.map((team, idx) => {
                  const memberCount = players.filter((p) => p.teamId === team.id).length;
                  const isColorOpen = openColorTeamId === team.id;

                  return (
                    <div
                      key={team.id}
                      className="flex flex-col gap-2 p-2.5 rounded-xl bg-surface border border-subtle transition-colors"
                      style={{ borderLeftWidth: "4px", borderLeftColor: team.color }}
                    >
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenColorTeamId(isColorOpen ? null : team.id)
                          }
                          className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg shrink-0 border border-white/20 shadow-sm cursor-pointer transition-transform hover:scale-105"
                          style={{ backgroundColor: team.color }}
                          title="Change team color"
                          aria-label={`Change color for ${getTeamDisplayName(team, idx)}`}
                        />
                        <input
                          type="text"
                          value={team.name}
                          onChange={(e) => updateTeamName(team.id, e.target.value)}
                          placeholder={`Team ${idx + 1}`}
                          maxLength={24}
                          aria-label={`Team ${idx + 1} name`}
                          className="flex-1 min-w-0 px-2.5 py-2 sm:py-1.5 rounded-lg bg-background/50 border border-subtle text-sm sm:text-xs font-semibold text-foreground focus:outline-none focus:border-indigo-500 transition-colors"
                        />
                        <span className="text-[10px] font-mono text-muted shrink-0 px-1">
                          {memberCount}p
                        </span>
                        <button
                          type="button"
                          onClick={() => removeTeam(team.id)}
                          disabled={teams.length <= 2}
                          className="p-2 sm:p-1.5 rounded-lg border border-subtle hover:bg-rose-500/10 hover:border-rose-500/40 text-rose-500 disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
                          title={teams.length <= 2 ? "At least 2 teams required" : "Remove team"}
                          aria-label={`Remove ${getTeamDisplayName(team, idx)}`}
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>

                      {isColorOpen && (
                        <div className="flex flex-wrap items-center gap-2 sm:gap-1.5 pt-1 pl-0 sm:pl-9 fade-in-up">
                          {COLOR_PRESETS.map((preset) => {
                            const selected =
                              team.color.toLowerCase() === preset.value.toLowerCase();
                            return (
                              <button
                                key={preset.value}
                                type="button"
                                onClick={() => updateTeamColor(team.id, preset.value)}
                                className={`w-7 h-7 sm:w-6 sm:h-6 rounded-full cursor-pointer transition-transform hover:scale-110 ${
                                  selected ? "ring-2 ring-offset-2 ring-indigo-400 scale-105" : ""
                                }`}
                                style={{ backgroundColor: preset.value }}
                                title={preset.name}
                                aria-label={`Set ${getTeamDisplayName(team, idx)} color to ${preset.name}`}
                              />
                            );
                          })}
                          <label
                            className="flex items-center gap-1 px-2.5 py-1 sm:px-2 sm:py-0.5 rounded-full border border-subtle bg-background/60 text-[11px] sm:text-[10px] font-medium text-secondary cursor-pointer hover:border-indigo-500/50"
                            title="Pick a custom color"
                          >
                            <span>Custom</span>
                            <input
                              type="color"
                              value={team.color}
                              onChange={(e) => updateTeamColor(team.id, e.target.value)}
                              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={addTeam}
                disabled={teams.length >= MAX_TEAMS}
                className="flex items-center justify-center gap-1.5 p-2.5 sm:p-2 rounded-xl border border-dashed border-subtle hover:border-indigo-500/50 hover:bg-indigo-500/5 text-xs text-secondary font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>+ Add Team</span>
              </button>
            </div>
          </div>

          {/* Primary Setup Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-1">
            <button
              type="button"
              onClick={randomlyAssignPlayers}
              className="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>🎲</span>
              <span>Randomly Assign Players</span>
            </button>

            <button
              type="button"
              onClick={openScoreboard}
              className="btn-primary w-full sm:w-auto px-7 py-3 sm:py-2.5 text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>🏆</span>
              <span>View Teams & Scores</span>
            </button>
          </div>
        </div>
      )}

      {/* ── View 2: Teams & Scoreboard ── */}
      {view === "board" && (
        <div className="flex-1 flex flex-col gap-4 fade-in-up">
          {/* Board Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-subtle">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">Sort:</span>
              <button
                type="button"
                onClick={() => setSortMode("rank")}
                className={`flex-1 sm:flex-none px-3 sm:px-2.5 py-2 sm:py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  sortMode === "rank"
                    ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300"
                    : "bg-surface border-subtle text-secondary hover:text-foreground"
                }`}
              >
                By Score
              </button>
              <button
                type="button"
                onClick={() => setSortMode("order")}
                className={`flex-1 sm:flex-none px-3 sm:px-2.5 py-2 sm:py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  sortMode === "order"
                    ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300"
                    : "bg-surface border-subtle text-secondary hover:text-foreground"
                }`}
              >
                Team Order
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={randomlyAssignPlayers}
                className="flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-xl border border-subtle bg-surface hover:border-indigo-500/40 text-[11px] font-semibold text-secondary hover:text-foreground transition-colors cursor-pointer whitespace-nowrap"
              >
                🎲 Reshuffle
              </button>
              <button
                type="button"
                onClick={resetAllScores}
                className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  confirmResetScores
                    ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                    : "border-subtle bg-surface hover:border-rose-500/40 text-secondary hover:text-rose-500"
                }`}
              >
                {confirmResetScores ? "Click again to reset" : "Reset Scores"}
              </button>
              {confirmResetScores && (
                <button
                  type="button"
                  onClick={() => setConfirmResetScores(false)}
                  className="px-2.5 py-2 sm:py-1.5 rounded-xl text-[11px] text-muted hover:text-foreground cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* Team Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {displayedTeams.map((team, idx) => {
              const members = players.filter((p) => p.teamId === team.id);
              const isLeader = hasLeader && team.score === maxScore;
              const isColorOpen = openColorTeamId === team.id;

              return (
                <div
                  key={team.id}
                  className="rounded-2xl border border-subtle bg-surface/50 overflow-hidden flex flex-col gap-3 p-3.5 sm:p-4 transition-all"
                  style={{
                    borderTopWidth: "4px",
                    borderTopColor: team.color,
                    background: `linear-gradient(180deg, ${team.color}18 0%, transparent 110px)`,
                  }}
                >
                  {/* Team Header (editable name, color dot, score) */}
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenColorTeamId(isColorOpen ? null : team.id)
                          }
                          className="w-7 h-7 sm:w-6 sm:h-6 rounded-md shrink-0 border border-white/25 cursor-pointer hover:scale-105 transition-transform"
                          style={{ backgroundColor: team.color }}
                          title="Update team color"
                          aria-label={`Update color for ${getTeamDisplayName(team, idx)}`}
                        />
                        <input
                          type="text"
                          value={team.name}
                          onChange={(e) => updateTeamName(team.id, e.target.value)}
                          placeholder={`Team ${idx + 1}`}
                          maxLength={24}
                          aria-label={`Edit name for ${getTeamDisplayName(team, idx)}`}
                          className="flex-1 min-w-0 bg-transparent border-b border-dashed border-transparent hover:border-subtle focus:border-indigo-500 text-sm font-bold text-foreground focus:outline-none py-0.5"
                        />
                      </div>

                      {isLeader && (
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider w-fit px-2 py-0.5 rounded-full text-foreground border"
                          style={{
                            backgroundColor: `${team.color}24`,
                            borderColor: `${team.color}66`,
                          }}
                        >
                          {leaderCount > 1 ? "👑 Tied Lead" : "👑 Leading"}
                        </span>
                      )}
                    </div>

                    {/* Score Badge */}
                    <div
                      className="text-2xl sm:text-3xl font-mono font-black tracking-tight shrink-0 leading-none px-2.5 py-1.5 rounded-xl bg-background/70 text-foreground border-2"
                      style={{ borderColor: `${team.color}88` }}
                      data-testid={`team-score-${team.id}`}
                    >
                      {team.score}
                    </div>
                  </div>

                  {/* Color Picker Drawer */}
                  {isColorOpen && (
                    <div className="flex flex-wrap items-center gap-2 sm:gap-1.5 p-2 rounded-xl bg-background/50 border border-subtle fade-in-up">
                      {COLOR_PRESETS.map((preset) => {
                        const selected =
                          team.color.toLowerCase() === preset.value.toLowerCase();
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => updateTeamColor(team.id, preset.value)}
                            className={`w-7 h-7 sm:w-5 sm:h-5 rounded-full cursor-pointer transition-transform hover:scale-110 ${
                              selected ? "ring-2 ring-offset-1 ring-indigo-400 scale-105" : ""
                            }`}
                            style={{ backgroundColor: preset.value }}
                            title={preset.name}
                          />
                        );
                      })}
                      <label className="flex items-center gap-1 px-2.5 py-1 sm:px-1.5 sm:py-0.5 rounded-full border border-subtle text-[11px] sm:text-[10px] text-secondary cursor-pointer">
                        <span>Custom</span>
                        <input
                          type="color"
                          value={team.color}
                          onChange={(e) => updateTeamColor(team.id, e.target.value)}
                          className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                    </div>
                  )}

                  {/* Quick Score Controls */}
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[-5, -1, 1, 5].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => adjustScore(team.id, delta)}
                          className={`py-2.5 sm:py-1.5 rounded-lg text-xs font-mono font-bold border transition-all active:scale-95 cursor-pointer ${
                            delta > 0
                              ? "border-subtle bg-surface hover:border-emerald-500/50 text-foreground"
                              : "border-subtle bg-surface hover:border-rose-500/50 text-secondary"
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        applyCustomScore(team.id);
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="number"
                        step="1"
                        value={customPoints[team.id] ?? ""}
                        onChange={(e) =>
                          setCustomPoints((prev) => ({
                            ...prev,
                            [team.id]: e.target.value,
                          }))
                        }
                        placeholder="Pts (e.g. 10 or -3)"
                        aria-label={`Custom points for ${getTeamDisplayName(team, idx)}`}
                        className="flex-1 min-w-0 px-2.5 py-2 sm:py-1.5 rounded-lg bg-surface border border-subtle text-sm sm:text-xs font-mono text-foreground focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="submit"
                        className="px-4 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 shrink-0"
                        style={{
                          backgroundColor: team.color,
                          color: getContrastTextColor(team.color),
                        }}
                      >
                        Add
                      </button>
                    </form>
                  </div>

                  {/* Team Roster */}
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-subtle/60">
                    <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                      Members ({members.length})
                    </span>
                    {members.length === 0 ? (
                      <p className="text-[11px] text-muted italic">
                        No players assigned to this team yet.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {members.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center gap-1 pl-2.5 pr-1.5 py-1.5 sm:py-1 rounded-full bg-surface border border-subtle text-[11px] font-medium text-foreground max-w-full"
                          >
                            <span className="truncate max-w-[140px] sm:max-w-[110px]">
                              {member.name.trim() || "Unnamed"}
                            </span>
                            <select
                              value={member.teamId ?? ""}
                              onChange={(e) =>
                                assignPlayerToTeam(member.id, e.target.value || null)
                              }
                              aria-label={`Move ${member.name || "player"} to another team`}
                              className="bg-transparent text-[11px] sm:text-[10px] text-muted hover:text-foreground focus:outline-none cursor-pointer min-w-[20px] max-w-[22px] py-0.5"
                              title="Move player to another team"
                            >
                              <option value="">Unassign</option>
                              {teams.map((target, tIdx) => (
                                <option key={target.id} value={target.id}>
                                  {getTeamDisplayName(target, tIdx)}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Unassigned Players Strip */}
          {unassignedPlayers.length > 0 && (
            <div className="p-3 sm:p-3.5 rounded-2xl border border-dashed border-subtle bg-surface/30 flex flex-col gap-2">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                Unassigned Players ({unassignedPlayers.length})
              </span>
              <div className="flex flex-wrap gap-2">
                {unassignedPlayers.map((player) => (
                  <div
                    key={player.id}
                    className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2 px-3 sm:px-2.5 py-2 sm:py-1.5 rounded-xl bg-surface border border-subtle text-xs"
                  >
                    <span className="font-medium text-foreground truncate min-w-0">
                      {player.name.trim() || "Unnamed"}
                    </span>
                    <select
                      value=""
                      onChange={(e) =>
                        assignPlayerToTeam(player.id, e.target.value || null)
                      }
                      aria-label={`Assign ${player.name || "player"} to a team`}
                      className="text-xs sm:text-[11px] bg-background/60 border border-subtle rounded-lg px-2 sm:px-1.5 py-1 sm:py-0.5 text-secondary cursor-pointer focus:outline-none focus:border-indigo-500 shrink-0"
                    >
                      <option value="">Assign...</option>
                      {teams.map((t, tIdx) => (
                        <option key={t.id} value={t.id}>
                          {getTeamDisplayName(t, tIdx)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => {
                setOpenColorTeamId(null);
                setView("setup");
              }}
              className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-xl border border-subtle bg-surface hover:bg-surface/80 hover:border-indigo-500/40 text-xs font-semibold text-secondary hover:text-foreground transition-all cursor-pointer"
            >
              ✏️ Edit Players & Teams
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeamBuilderGame({ playerName, setPlayerName, hydrated }: TeamBuilderGameProps) {
  if (!hydrated) {
    return (
      <div className="card-glass p-6 min-h-[420px] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return <TeamBuilderContent playerName={playerName} setPlayerName={setPlayerName} />;
}
