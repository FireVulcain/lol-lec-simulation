import { useState, useEffect, useRef, useCallback } from "react";
import { AlertCircle, Calendar, ChevronDown, ChevronUp, Loader2, Swords, BarChart3 } from "lucide-react";
import { TeamTable } from "./components/TeamTable";
import { SettingsPanel } from "./components/SettingsPanel";
import { SimulationButton } from "./components/SimulationButton";
import { ScenarioAnalysis } from "./components/ScenarioAnalysis";
import { UpcomingMatches } from "./components/UpcomingMatches";
import { PlayoffProbabilities } from "./components/PlayoffProbabilities";
import { CompletedMatches } from "./components/CompletedMatches";
import { PlayoffBracket } from "./components/PlayoffBracket";
import { runSimulation, fetchMatches, fetchPlayoffBracket, getCached, type BracketMatchData, type MatchesResponse, type BracketResponse } from "./api/simulation";
import { getTeamTag, getTeamLogo } from "./utils/teamTags";
import type { Team, Match, CompletedMatch, SimulationSettings, SimulationResult } from "./types";

const DEFAULT_SETTINGS: SimulationSettings = {
    numSimulations: 1000000,
    qualificationCutoff: 8,
    format: "bo1",
};

const AUTO_RUN_SIMS = 200000;

/** Compute adjusted teams/matches/completedMatches after locking in match winners */
function getAdjustedData(baseTeams: Team[], baseMatches: Match[], baseCompleted: CompletedMatch[], results: Record<number, string>) {
    const extraWins: Record<string, number> = {};
    const newCompleted = [...baseCompleted];

    for (const [indexStr, winner] of Object.entries(results)) {
        const idx = Number(indexStr);
        if (idx >= 0 && idx < baseMatches.length) {
            extraWins[winner] = (extraWins[winner] || 0) + 1;
            const match = baseMatches[idx];
            newCompleted.push({ teamA: match.teamA, teamB: match.teamB, winner });
        }
    }

    const adjustedTeams = baseTeams.map((t) => ({
        ...t,
        wins: t.wins + (extraWins[t.name] || 0),
    }));

    const remainingMatches = baseMatches.filter((_, i) => !(i in results));

    return { adjustedTeams, remainingMatches, completedMatches: newCompleted };
}

function App() {
    const [teams, setTeams] = useState<Team[]>([]);
    const [matches, setMatches] = useState<Match[]>([]);
    const [completedMatches, setCompletedMatches] = useState<CompletedMatch[]>([]);
    const [settings, setSettings] = useState<SimulationSettings>(DEFAULT_SETTINGS);
    const [isRunning, setIsRunning] = useState(false);
    const [isLoadingBracket, setIsLoadingBracket] = useState(true);
    const [isLoadingMatches, setIsLoadingMatches] = useState(false);
    const matchesLoadedRef = useRef(false);
    const [result, setResult] = useState<SimulationResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showConfig, setShowConfig] = useState(false);
    const [matchResults, setMatchResults] = useState<Record<number, string>>({});
    const [bracketMatches, setBracketMatches] = useState<BracketMatchData[]>([]);
    const [activeTab, setActiveTab] = useState<"playoffs" | "predictions">("playoffs");
    const requestIdRef = useRef(0);

    const hasInvalidMatches = matches.some((m) => m.teamA === m.teamB);
    const canRunSimulation = teams.length >= 2 && !hasInvalidMatches;

    // Run simulation, discarding stale responses via request counter
    const triggerSimulation = useCallback(
        async (simTeams: Team[], simMatches: Match[], simCompleted: CompletedMatch[], numSims: number, cutoff: number) => {
            const thisRequestId = ++requestIdRef.current;
            setIsRunning(true);
            setError(null);

            try {
                const response = await runSimulation({
                    teams: simTeams,
                    matches: simMatches,
                    completed_matches: simCompleted,
                    num_simulations: numSims,
                    qualification_cutoff: cutoff,
                });
                if (requestIdRef.current === thisRequestId) {
                    setResult(response);
                }
            } catch (err) {
                if (requestIdRef.current === thisRequestId) {
                    console.error("Simulation failed:", err);
                    setError(err instanceof Error ? err.message : "Failed to run simulation.");
                }
            } finally {
                if (requestIdRef.current === thisRequestId) {
                    setIsRunning(false);
                }
            }
        },
        [],
    );

    // Load bracket data on mount (playoffs tab is default)
    useEffect(() => {
        let cancelled = false;

        async function fetchBracketFresh() {
            try {
                const bracketData = await fetchPlayoffBracket();
                if (!cancelled) {
                    setBracketMatches(bracketData.matches);
                    setIsLoadingBracket(false);
                }
            } catch (err) {
                if (!cancelled) {
                    console.error("Failed to fetch bracket data:", err);
                    setIsLoadingBracket(false);
                }
            }
        }

        const cached = getCached<BracketResponse>('bracket');
        if (cached) {
            setBracketMatches(cached.data.matches);
            setIsLoadingBracket(false);
            if (cached.stale) fetchBracketFresh();
        } else {
            fetchBracketFresh();
        }

        return () => { cancelled = true; };
    }, []);

    // Load matches/teams data lazily when predictions tab is first opened
    useEffect(() => {
        if (activeTab !== "predictions" || matchesLoadedRef.current) return;

        let cancelled = false;
        setIsLoadingMatches(true);

        function applyMatchesData(data: MatchesResponse) {
            if (cancelled) return;
            setTeams(data.teams);
            setMatches(data.upcoming_matches);
            setCompletedMatches(data.completed_matches);
            matchesLoadedRef.current = true;
            setIsLoadingMatches(false);

            triggerSimulation(
                data.teams,
                data.upcoming_matches,
                data.completed_matches,
                AUTO_RUN_SIMS,
                DEFAULT_SETTINGS.qualificationCutoff,
            );
        }

        async function fetchMatchesFresh() {
            try {
                const data = await fetchMatches();
                applyMatchesData(data);
            } catch (err) {
                if (!cancelled) {
                    console.error("Failed to fetch match data:", err);
                    setError("Failed to load match data. Check backend connection.");
                    setIsLoadingMatches(false);
                }
            }
        }

        const cached = getCached<MatchesResponse>('matches');
        if (cached) {
            applyMatchesData(cached.data);
            if (cached.stale) fetchMatchesFresh();
        } else {
            fetchMatchesFresh();
        }

        return () => { cancelled = true; };
    }, [activeTab, triggerSimulation]);

    // Handle clicking a team as winner in a match
    const handleSelectWinner = useCallback(
        (matchIndex: number, winner: string) => {
            setMatchResults((prev) => {
                const next = { ...prev };
                if (next[matchIndex] === winner) {
                    delete next[matchIndex];
                } else {
                    next[matchIndex] = winner;
                }

                const { adjustedTeams, remainingMatches, completedMatches: merged } = getAdjustedData(teams, matches, completedMatches, next);
                triggerSimulation(adjustedTeams, remainingMatches, merged, AUTO_RUN_SIMS, settings.qualificationCutoff);

                return next;
            });
        },
        [teams, matches, completedMatches, settings.qualificationCutoff, triggerSimulation],
    );

    // Manual simulation from configuration panel
    const handleRunSimulation = () => {
        if (!canRunSimulation) return;
        const { adjustedTeams, remainingMatches, completedMatches: merged } = getAdjustedData(teams, matches, completedMatches, matchResults);
        triggerSimulation(adjustedTeams, remainingMatches, merged, settings.numSimulations, settings.qualificationCutoff);
    };

    return (
        <div className="min-h-screen p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <header className="mb-8 animate-fade-in">
                    <h1 className="text-3xl md:text-4xl font-bold mb-2">LEC Playoff Predictor</h1>
                    <p className="text-[var(--text-secondary)] text-sm">Monte Carlo simulation for playoff qualification scenarios</p>
                </header>

                {/* Loading state */}
                {isLoadingBracket && (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 size={24} className="animate-spin text-[var(--accent)] mr-3" />
                        <span className="text-[var(--text-secondary)]">Loading playoff data from Leaguepedia...</span>
                    </div>
                )}

                {!isLoadingBracket && (
                    <>
                        {/* Error State */}
                        {error && (
                            <div className="mb-6 card p-4 border-[var(--red)] animate-fade-in">
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="text-[var(--red)] flex-shrink-0 mt-0.5" size={18} />
                                    <div>
                                        <p className="text-sm font-semibold text-[var(--red)] mb-0.5">Simulation Error</p>
                                        <p className="text-sm text-[var(--text-secondary)]">{error}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Tab navigation */}
                        <div className="flex gap-1 mb-8 border-b border-[var(--border)] animate-fade-in">
                            <button
                                onClick={() => setActiveTab("playoffs")}
                                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer ${
                                    activeTab === "playoffs"
                                        ? "border-[var(--accent)] text-[var(--accent)]"
                                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                }`}
                            >
                                <Swords size={16} />
                                Playoffs
                            </button>
                            <button
                                onClick={() => setActiveTab("predictions")}
                                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer ${
                                    activeTab === "predictions"
                                        ? "border-[var(--accent)] text-[var(--accent)]"
                                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                }`}
                            >
                                <BarChart3 size={16} />
                                Predictions
                            </button>
                        </div>

                        {/* ── Playoffs Tab ── */}
                        {activeTab === "playoffs" && (
                            <div className="animate-fade-in">
                                {bracketMatches.length > 0 ? (
                                    <div className="grid lg:grid-cols-[280px_1fr] gap-6 mb-8">
                                        {/* Left: Upcoming playoff matches stacked vertically */}
                                        {(() => {
                                            const upcoming = bracketMatches.filter(m => m.teamA && m.teamB && !m.winner);
                                            if (upcoming.length === 0) return <div />;

                                            const formatDate = (dateStr?: string) => {
                                                if (!dateStr) return null;
                                                try {
                                                    const d = new Date(dateStr);
                                                    if (isNaN(d.getTime())) return null;
                                                    return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
                                                } catch { return null; }
                                            };

                                            const grouped = new Map<string, BracketMatchData[]>();
                                            for (const m of upcoming) {
                                                const dayKey = formatDate(m.date) ?? m.round ?? "Unknown";
                                                if (!grouped.has(dayKey)) grouped.set(dayKey, []);
                                                grouped.get(dayKey)!.push(m);
                                            }

                                            return (
                                                <div>
                                                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                                                        <Calendar size={18} className="text-[var(--accent)]" />
                                                        Upcoming Matches
                                                    </h2>
                                                    <div className="space-y-4">
                                                        {Array.from(grouped.entries()).map(([label, dayMatches]) => (
                                                            <div key={label} className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] p-4">
                                                                <span className="text-xs font-semibold tracking-wide text-[var(--accent)] uppercase">{label}</span>
                                                                <div className="mt-2 space-y-1.5">
                                                                    {dayMatches.map((m, i) => (
                                                                        <div key={i}>
                                                                            <div className="flex items-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] overflow-hidden">
                                                                                <div className="flex items-center justify-center gap-1.5 px-3 py-2">
                                                                                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                                                                                        {getTeamTag(m.teamA!)}
                                                                                    </span>
                                                                                    <img src={getTeamLogo(m.teamA!)} alt={m.teamA!} className="w-5 h-5 object-contain" />
                                                                                </div>
                                                                                <span className="text-[10px] text-[var(--text-muted)] px-1.5">vs</span>
                                                                                <div className="flex items-center justify-center gap-1.5 px-3 py-2">
                                                                                    <img src={getTeamLogo(m.teamB!)} alt={m.teamB!} className="w-5 h-5 object-contain" />
                                                                                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                                                                                        {getTeamTag(m.teamB!)}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-center justify-center mt-0.5">
                                                                                <span className="text-[10px] text-[var(--text-muted)]">{m.round}</span>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        {/* Right: Bracket */}
                                        <PlayoffBracket matches={bracketMatches} />
                                    </div>
                                ) : (
                                    <div className="card p-8 text-center">
                                        <p className="text-sm text-[var(--text-muted)]">Playoff bracket data not available yet.</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ── Predictions Tab ── */}
                        {activeTab === "predictions" && (
                            <div className="animate-fade-in">
                                {isLoadingMatches && (
                                    <div className="flex items-center justify-center py-20">
                                        <Loader2 size={24} className="animate-spin text-[var(--accent)] mr-3" />
                                        <span className="text-[var(--text-secondary)]">Loading match data from Leaguepedia...</span>
                                    </div>
                                )}
                                {!isLoadingMatches && (
                                    <>
                                        <div className="grid lg:grid-cols-[300px_1fr] gap-8 mb-8">
                                            {/* Left: Remaining regular season matches + Previous Results */}
                                            <div className="space-y-6">
                                                {matches.length > 0 && (
                                                    <UpcomingMatches matches={matches} matchResults={matchResults} onSelectWinner={handleSelectWinner} />
                                                )}
                                                <CompletedMatches completedMatches={completedMatches} />
                                            </div>

                                            {/* Right: Probabilities + Configuration */}
                                            <div className="space-y-6">
                                                <div className="relative">
                                                    {isRunning && result && (
                                                        <div className="absolute top-0 right-0 z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]">
                                                            <Loader2 size={14} className="animate-spin text-[var(--accent)]" />
                                                            <span className="text-xs text-[var(--text-muted)]">Updating...</span>
                                                        </div>
                                                    )}

                                                    {isRunning && !result && (
                                                        <div className="flex items-center justify-center py-20">
                                                            <Loader2 size={24} className="animate-spin text-[var(--accent)] mr-3" />
                                                            <span className="text-[var(--text-secondary)]">Running simulation...</span>
                                                        </div>
                                                    )}
                                                    {result && <PlayoffProbabilities result={result} qualificationCutoff={settings.qualificationCutoff} />}
                                                </div>

                                                {/* Configuration */}
                                                <div>
                                                    <button
                                                        onClick={() => setShowConfig(!showConfig)}
                                                        className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors mb-4"
                                                    >
                                                        {showConfig ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                                        Configuration
                                                    </button>

                                                    {showConfig && (
                                                        <div className="space-y-6 animate-fade-in">
                                                            <div className="grid lg:grid-cols-3 gap-6">
                                                                <div className="lg:col-span-2">
                                                                    <TeamTable teams={teams} onChange={setTeams} disabled={isRunning} />
                                                                </div>
                                                                <div>
                                                                    <SettingsPanel settings={settings} teamCount={teams.length} onChange={setSettings} disabled={isRunning} />
                                                                </div>
                                                            </div>

                                                            <div>
                                                                <SimulationButton onClick={handleRunSimulation} isRunning={isRunning} disabled={!canRunSimulation} />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Scenario Analysis */}
                                        {result && (
                                            <ScenarioAnalysis
                                                teams={teams}
                                                matches={matches}
                                                completedMatches={completedMatches}
                                                qualificationCutoff={settings.qualificationCutoff}
                                                numSimulations={settings.numSimulations}
                                                mainResult={result}
                                            />
                                        )}
                                    </>
                                )}
                            </div>
                        )}
                    </>
                )}

                {/* Footer */}
                <footer className="mt-16 text-center">
                    <div className="divider mb-6" />
                    <p className="text-xs text-[var(--text-muted)]">
                        Data from Leaguepedia. Simulations assume 50/50 win probability. Ties broken by H2H, then strength of victory.
                    </p>
                </footer>
            </div>
        </div>
    );
}

export default App;
