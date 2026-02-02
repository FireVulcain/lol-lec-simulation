import { useState } from "react";
import { Trophy, AlertCircle, Zap, BarChart3 } from "lucide-react";
import { TeamTable } from "./components/TeamTable";
import { MatchEditor } from "./components/MatchEditor";
import { SettingsPanel } from "./components/SettingsPanel";
import { SimulationButton } from "./components/SimulationButton";
import { ResultsDisplay } from "./components/ResultsDisplay";
import { ScenarioAnalysis } from "./components/ScenarioAnalysis";
import { runSimulation } from "./api/simulation";
import type { Team, Match, SimulationSettings, SimulationResult } from "./types";

// LEC 2026 Winter Split - Current standings after Week 3 Day 2
const DEFAULT_TEAMS: Team[] = [
    { name: "Karmine Corp", wins: 6 },
    { name: "GIANTX", wins: 5 },
    { name: "Movistar KOI", wins: 5 },
    { name: "Natus Vincere", wins: 5 },
    { name: "Team Vitality", wins: 5 },
    { name: "Fnatic", wins: 5 },
    { name: "G2 Esports", wins: 4 },
    { name: "Los Ratones", wins: 4 },
    { name: "Shifters", wins: 3 },
    { name: "SK Gaming", wins: 3 },
    { name: "Team Heretics", wins: 3 },
    { name: "Karmine Corp Blue", wins: 1 },
];

// Remaining matches: Week 3 Mon + Week 4
const DEFAULT_MATCHES: Match[] = [
    // Week 3 - Monday 2026-02-02
    { teamA: "SK Gaming", teamB: "GIANTX" },
    { teamA: "Natus Vincere", teamB: "Los Ratones" },
    { teamA: "Team Vitality", teamB: "G2 Esports" },
    { teamA: "Team Heretics", teamB: "Movistar KOI" },
    { teamA: "Shifters", teamB: "Karmine Corp" },
    // Week 4 - Saturday 2026-02-07
    { teamA: "Team Heretics", teamB: "Fnatic" },
    { teamA: "Shifters", teamB: "Karmine Corp Blue" },
    { teamA: "SK Gaming", teamB: "Los Ratones" },
    { teamA: "Natus Vincere", teamB: "G2 Esports" },
    { teamA: "Team Vitality", teamB: "Movistar KOI" },
    { teamA: "Karmine Corp", teamB: "GIANTX" },
    // Week 4 - Sunday 2026-02-08
    { teamA: "Team Vitality", teamB: "Los Ratones" },
    { teamA: "Karmine Corp Blue", teamB: "GIANTX" },
    { teamA: "SK Gaming", teamB: "Shifters" },
    { teamA: "Natus Vincere", teamB: "Movistar KOI" },
    { teamA: "Team Heretics", teamB: "Karmine Corp" },
    { teamA: "Fnatic", teamB: "G2 Esports" },
];

const DEFAULT_SETTINGS: SimulationSettings = {
    numSimulations: 1000000,
    qualificationCutoff: 8,
    format: "bo1",
};

function App() {
    const [teams, setTeams] = useState<Team[]>(DEFAULT_TEAMS);
    const [matches, setMatches] = useState<Match[]>(DEFAULT_MATCHES);
    const [settings, setSettings] = useState<SimulationSettings>(DEFAULT_SETTINGS);
    const [isRunning, setIsRunning] = useState(false);
    const [result, setResult] = useState<SimulationResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const hasInvalidMatches = matches.some((m) => m.teamA === m.teamB);
    const canRunSimulation = teams.length >= 2 && !hasInvalidMatches;

    const handleRunSimulation = async () => {
        if (!canRunSimulation) return;

        setIsRunning(true);
        setError(null);

        try {
            const response = await runSimulation({
                teams,
                matches,
                num_simulations: settings.numSimulations,
                qualification_cutoff: settings.qualificationCutoff,
            });
            setResult(response);
        } catch (err) {
            console.error("Simulation failed:", err);
            setError(err instanceof Error ? err.message : "Failed to run simulation. Make sure the backend is running.");
        } finally {
            setIsRunning(false);
        }
    };

    return (
        <div className="min-h-screen p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <header className="text-center mb-10 animate-fade-in">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[var(--cyan-600)] bg-[var(--cyan-900)]/30 mb-4">
                        <Zap size={14} className="text-[var(--cyan-400)]" />
                        <span className="font-display text-xs tracking-wider text-[var(--cyan-400)]">Monte Carlo Engine</span>
                    </div>

                    <div className="flex items-center justify-center gap-4 mb-3">
                        <div className="w-16 h-[2px] bg-gradient-to-r from-transparent via-[var(--cyan-400)] to-transparent" />
                        <Trophy size={40} className="text-[var(--amber-400)] drop-shadow-[0_0_20px_rgba(255,170,0,0.5)]" />
                        <div className="w-16 h-[2px] bg-gradient-to-r from-transparent via-[var(--cyan-400)] to-transparent" />
                    </div>

                    <h1 className="font-display text-4xl md:text-5xl font-bold tracking-wider mb-3 glow-text">LEC Playoff Predictor</h1>

                    <p className="font-mono text-[var(--text-secondary)] max-w-xl mx-auto">
                        High-precision probability simulation for playoff qualification scenarios
                    </p>

                    <div className="flex items-center justify-center gap-6 mt-6 text-xs font-mono text-[var(--text-muted)]">
                        <div className="flex items-center gap-2">
                            <BarChart3 size={14} className="text-[var(--cyan-500)]" />
                            <span>{settings.numSimulations.toLocaleString()} simulations</span>
                        </div>
                        <div className="w-1 h-1 rounded-full bg-[var(--text-muted)]" />
                        <div>Top {settings.qualificationCutoff} qualify</div>
                        <div className="w-1 h-1 rounded-full bg-[var(--text-muted)]" />
                        <div>{teams.length} teams</div>
                    </div>
                </header>

                {/* Main Grid */}
                <div className="grid lg:grid-cols-3 gap-6 mb-6">
                    <div className="lg:col-span-2 animate-fade-in stagger-1">
                        <TeamTable teams={teams} onChange={setTeams} disabled={isRunning} />
                    </div>
                    <div className="animate-fade-in stagger-2">
                        <SettingsPanel settings={settings} teamCount={teams.length} onChange={setSettings} disabled={isRunning} />
                    </div>
                </div>

                <div className="mb-6 animate-fade-in stagger-3">
                    <MatchEditor matches={matches} teams={teams} onChange={setMatches} disabled={isRunning} />
                </div>

                <div className="mb-8 animate-fade-in stagger-4">
                    <SimulationButton onClick={handleRunSimulation} isRunning={isRunning} disabled={!canRunSimulation} />
                </div>

                {/* Error State */}
                {error && (
                    <div className="mb-6 card p-4 border-[var(--red-600)] animate-fade-in">
                        <div className="flex items-start gap-3">
                            <div className="p-2 rounded-lg bg-[var(--red-600)]/20">
                                <AlertCircle className="text-[var(--red-400)]" size={20} />
                            </div>
                            <div>
                                <p className="font-display text-sm font-semibold text-[var(--red-400)] tracking-wide mb-1">Simulation Error</p>
                                <p className="text-sm text-[var(--red-400)]/80">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Results */}
                {result && (
                    <div className="animate-fade-in">
                        <ResultsDisplay result={result} qualificationCutoff={settings.qualificationCutoff} />
                        <ScenarioAnalysis
                            teams={teams}
                            matches={matches}
                            qualificationCutoff={settings.qualificationCutoff}
                            numSimulations={settings.numSimulations}
                            mainResult={result}
                        />
                    </div>
                )}

                {/* Footer */}
                <footer className="mt-16 text-center animate-fade-in">
                    <div className="divider mb-6" />
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                        Simulations assume 50/50 win probability for all matches. Ties are broken randomly.
                    </p>
                    <p className="font-display text-[10px] tracking-widest text-[var(--text-muted)] mt-2 opacity-50">ESPORTS COMMAND CENTER</p>
                </footer>
            </div>
        </div>
    );
}

export default App;
