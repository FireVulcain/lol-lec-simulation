import { useState } from 'react';
import { Crosshair, TrendingUp, TrendingDown, Loader2, Swords, Target, Activity } from 'lucide-react';
import { runScenario } from '../api/simulation';
import type { Team, Match, ScenarioResult } from '../types';
import { getTeamTag } from '../utils/teamTags';

interface ScenarioAnalysisProps {
  teams: Team[];
  matches: Match[];
  qualificationCutoff: number;
  numSimulations: number;
  mainResult: {
    qualification_probability: Record<string, number>;
  } | null;
}

export function ScenarioAnalysis({
  teams,
  matches,
  qualificationCutoff,
  numSimulations,
  mainResult,
}: ScenarioAnalysisProps) {
  const [selectedTeam, setSelectedTeam] = useState<string>('Karmine Corp');
  const [condition, setCondition] = useState<'misses_playoffs' | 'makes_playoffs'>('misses_playoffs');
  const [isLoading, setIsLoading] = useState(false);
  const [scenarioResult, setScenarioResult] = useState<ScenarioResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runScenarioAnalysis = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await runScenario({
        teams,
        matches,
        target_team: selectedTeam,
        condition,
        num_simulations: numSimulations,
        qualification_cutoff: qualificationCutoff,
      });
      setScenarioResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run scenario');
    } finally {
      setIsLoading(false);
    }
  };

  const getTeamMainProb = (teamName: string) => {
    if (!mainResult) return null;
    return mainResult.qualification_probability[teamName];
  };

  const sortedTeamsByImpact = scenarioResult
    ? Object.entries(scenarioResult.qualification_probability)
        .map(([name, prob]) => {
          const mainProb = getTeamMainProb(name);
          const diff = mainProb !== null ? prob - mainProb : 0;
          return { name, prob, mainProb, diff };
        })
        .filter((t) => t.name !== selectedTeam)
        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    : [];

  return (
    <div className="card card-glow p-5 mt-6">
      <div className="card-header mb-5">
        <Crosshair size={18} />
        <span>Scenario Analysis</span>
      </div>

      {/* Controls */}
      <div className="grid md:grid-cols-3 gap-4 mb-5">
        <div>
          <label className="flex items-center gap-2 text-xs font-display tracking-wider text-[var(--text-muted)] mb-2">
            <Target size={12} />
            Target Team
          </label>
          <select
            value={selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            disabled={isLoading}
            className="select w-full"
          >
            {teams.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs font-display tracking-wider text-[var(--text-muted)] mb-2">
            <Activity size={12} />
            Condition
          </label>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as 'misses_playoffs' | 'makes_playoffs')}
            disabled={isLoading}
            className="select w-full"
          >
            <option value="misses_playoffs">Misses Playoffs</option>
            <option value="makes_playoffs">Makes Playoffs</option>
          </select>
        </div>

        <div className="flex items-end">
          <button
            onClick={runScenarioAnalysis}
            disabled={isLoading}
            className={`
              btn w-full py-2.5 text-sm flex items-center justify-center gap-2
              ${isLoading
                ? 'bg-[var(--magenta-700)] cursor-wait text-white'
                : 'bg-gradient-to-r from-[var(--magenta-600)] to-[var(--magenta-500)] text-white border border-[var(--magenta-400)] hover:shadow-[0_0_20px_var(--magenta-glow)]'
              }
            `}
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Analyzing...
              </>
            ) : (
              'Analyze Scenario'
            )}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 rounded-lg bg-[var(--red-900)]/20 border border-[var(--red-600)]/30 mb-4">
          <p className="font-mono text-xs text-[var(--red-400)]">{error}</p>
        </div>
      )}

      {/* Results */}
      {scenarioResult && (
        <div className="space-y-5 animate-fade-in">
          {/* Scenario Summary */}
          <div className="rounded-lg bg-[var(--bg-deep)] border border-[var(--border-subtle)] p-4">
            <h4 className="font-display text-sm tracking-wider mb-3">
              Scenario:{' '}
              <span className="text-[var(--cyan-400)]">{getTeamTag(scenarioResult.target_team)}</span>{' '}
              <span className={condition === 'misses_playoffs' ? 'text-[var(--red-400)]' : 'text-[var(--green-400)]'}>
                {condition === 'misses_playoffs' ? 'misses' : 'makes'} playoffs
              </span>
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <p className="font-display text-[10px] tracking-wider text-[var(--text-muted)] mb-1">Probability</p>
                <p className="font-mono text-2xl font-bold text-[var(--magenta-400)]">
                  {(scenarioResult.scenario_probability * 100).toFixed(1)}%
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <p className="font-display text-[10px] tracking-wider text-[var(--text-muted)] mb-1">Occurrences</p>
                <p className="font-mono text-xl font-bold text-[var(--text-primary)]">
                  {scenarioResult.scenario_count.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <p className="font-display text-[10px] tracking-wider text-[var(--text-muted)] mb-1">Out Of</p>
                <p className="font-mono text-xl font-bold text-[var(--text-primary)]">
                  {scenarioResult.total_simulations.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <p className="font-display text-[10px] tracking-wider text-[var(--text-muted)] mb-1">{getTeamTag(selectedTeam)} Avg W</p>
                <p className="font-mono text-xl font-bold text-[var(--amber-400)]">
                  {scenarioResult.expected_wins[selectedTeam]?.toFixed(1) ?? '-'}
                </p>
              </div>
            </div>
          </div>

          {/* Impact Table */}
          {scenarioResult.scenario_count > 0 && (
            <div>
              <h4 className="font-display text-xs tracking-wider text-[var(--text-muted)] mb-3">
                Impact on Other Teams
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="table-header text-left">
                      <th className="pb-2">Team</th>
                      <th className="pb-2 text-right">Normal %</th>
                      <th className="pb-2 text-right">In Scenario</th>
                      <th className="pb-2 text-right">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedTeamsByImpact.slice(0, 8).map(({ name, prob, mainProb, diff }) => (
                      <tr key={name} className="table-row">
                        <td className="py-2 font-mono font-semibold text-[var(--text-secondary)]" title={name}>
                          {getTeamTag(name)}
                        </td>
                        <td className="py-2 text-right font-mono text-[var(--text-muted)]">
                          {mainProb !== null ? `${(mainProb * 100).toFixed(1)}%` : '-'}
                        </td>
                        <td className="py-2 text-right font-mono text-[var(--text-primary)]">
                          {(prob * 100).toFixed(1)}%
                        </td>
                        <td className="py-2 text-right">
                          <span
                            className={`flex items-center justify-end gap-1 font-mono font-semibold ${
                              diff > 0.01
                                ? 'text-[var(--green-400)]'
                                : diff < -0.01
                                  ? 'text-[var(--red-400)]'
                                  : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {diff > 0.01 && <TrendingUp size={14} />}
                            {diff < -0.01 && <TrendingDown size={14} />}
                            {diff > 0 ? '+' : ''}
                            {(diff * 100).toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Key Matches */}
          {scenarioResult.scenario_count > 0 && scenarioResult.key_matches && scenarioResult.key_matches.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Swords size={16} className="text-[var(--magenta-400)]" />
                <h4 className="font-display text-xs tracking-wider text-[var(--text-muted)]">
                  Key Match Results in This Scenario
                </h4>
              </div>
              <div className="grid gap-2">
                {scenarioResult.key_matches.map((match, idx) => {
                  const winnerTag = match.teamA_win_rate > match.teamB_win_rate
                    ? getTeamTag(match.teamA)
                    : getTeamTag(match.teamB);
                  const loserTag = match.teamA_win_rate > match.teamB_win_rate
                    ? getTeamTag(match.teamB)
                    : getTeamTag(match.teamA);
                  const winnerName = match.teamA_win_rate > match.teamB_win_rate
                    ? match.teamA
                    : match.teamB;
                  const loserName = match.teamA_win_rate > match.teamB_win_rate
                    ? match.teamB
                    : match.teamA;
                  const winRate = Math.max(match.teamA_win_rate, match.teamB_win_rate);

                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-[var(--bg-deep)] border border-[var(--border-subtle)] rounded-lg px-4 py-2.5 hover:border-[var(--magenta-600)] transition-colors"
                    >
                      <div className="flex items-center gap-3 font-mono">
                        <span
                          className="font-bold text-[var(--green-400)]"
                          title={winnerName}
                        >
                          {winnerTag}
                        </span>
                        <span className="text-[var(--text-muted)] text-xs">beats</span>
                        <span
                          className="font-bold text-[var(--red-400)]"
                          title={loserName}
                        >
                          {loserTag}
                        </span>
                      </div>
                      <div className="font-mono font-bold text-[var(--magenta-400)]">
                        {(winRate * 100).toFixed(0)}%
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="font-mono text-[10px] text-[var(--text-muted)] mt-3 opacity-70">
                Matches where one outcome is significantly more common when this scenario occurs
              </p>
            </div>
          )}

          {/* Empty State */}
          {scenarioResult.scenario_count === 0 && (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--bg-deep)] border border-[var(--border-subtle)] flex items-center justify-center">
                <Crosshair size={24} className="text-[var(--text-muted)]" />
              </div>
              <p className="font-mono text-sm text-[var(--text-muted)]">
                This scenario never occurred in {scenarioResult.total_simulations.toLocaleString()} simulations.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
