import { useState, useEffect, useRef, useCallback } from "react";
import { AlertCircle, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { TeamTable } from "./components/TeamTable";
import { SettingsPanel } from "./components/SettingsPanel";
import { SimulationButton } from "./components/SimulationButton";
import { ScenarioAnalysis } from "./components/ScenarioAnalysis";
import { UpcomingMatches } from "./components/UpcomingMatches";
import { PlayoffProbabilities } from "./components/PlayoffProbabilities";
import { CompletedMatches } from "./components/CompletedMatches";
import { PlayoffBracket } from "./components/PlayoffBracket";
import { runSimulation, fetchMatches } from "./api/simulation";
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
    const [isLoadingData, setIsLoadingData] = useState(true);
    const [result, setResult] = useState<SimulationResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showConfig, setShowConfig] = useState(false);
    const [matchResults, setMatchResults] = useState<Record<number, string>>({});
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

    // Fetch match data from Leaguepedia on load, then auto-run simulation
    useEffect(() => {
        let cancelled = false;

        async function loadData() {
            try {
                const data = await fetchMatches();
                if (cancelled) return;

                setTeams(data.teams);
                setMatches(data.upcoming_matches);
                setCompletedMatches(data.completed_matches);
                setIsLoadingData(false);

                // Auto-run simulation with fetched data
                triggerSimulation(
                    data.teams,
                    data.upcoming_matches,
                    data.completed_matches,
                    AUTO_RUN_SIMS,
                    DEFAULT_SETTINGS.qualificationCutoff,
                );
            } catch (err) {
                if (cancelled) return;
                console.error("Failed to fetch match data from Leaguepedia:", err);
                setError("Failed to load match data. Check backend connection.");
                setIsLoadingData(false);
            }
        }

        loadData();
        return () => { cancelled = true; };
    }, [triggerSimulation]);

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
                {isLoadingData && (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 size={24} className="animate-spin text-[var(--accent)] mr-3" />
                        <span className="text-[var(--text-secondary)]">Loading match data from Leaguepedia...</span>
                    </div>
                )}

                {!isLoadingData && (
                    <>
                        {/* Main two-column layout: Upcoming matches + Probabilities */}
                        <div className="grid lg:grid-cols-[300px_1fr] gap-8 mb-8 animate-fade-in">
                            {/* Left: Upcoming Matches + Previous Results */}
                            <div className="space-y-6">
                                <UpcomingMatches matches={matches} matchResults={matchResults} onSelectWinner={handleSelectWinner} />
                                <CompletedMatches completedMatches={completedMatches} />
                            </div>

                            {/* Right: Probabilities */}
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
                        </div>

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

                        {/* Playoff Bracket */}
                        <PlayoffBracket />

                        {/* Collapsible Configuration */}
                        <div className="mb-6 animate-fade-in">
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

                        {/* Scenario Analysis */}
                        {result && (
                            <div className="animate-fade-in">
                                <ScenarioAnalysis
                                    teams={teams}
                                    matches={matches}
                                    completedMatches={completedMatches}
                                    qualificationCutoff={settings.qualificationCutoff}
                                    numSimulations={settings.numSimulations}
                                    mainResult={result}
                                />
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
