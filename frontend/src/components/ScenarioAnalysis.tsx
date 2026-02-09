import { useState } from 'react';
import { Crosshair, TrendingUp, TrendingDown, Loader2, Swords, Check, X, Calendar } from 'lucide-react';
import { runMultiScenario } from '../api/simulation';
import type { Team, Match, CompletedMatch, MultiScenarioResult, TeamConstraint, ExampleMatchResult } from '../types';
import { getTeamTag, getTeamLogo } from '../utils/teamTags';

interface ScenarioAnalysisProps {
  teams: Team[];
  matches: Match[];
  completedMatches: CompletedMatch[];
  qualificationCutoff: number;
  numSimulations: number;
  mainResult: {
    qualification_probability: Record<string, number>;
  } | null;
}

type ConstraintState = 'none' | 'must_qualify' | 'must_not_qualify';

export function ScenarioAnalysis({
  teams,
  matches,
  completedMatches,
  qualificationCutoff,
  numSimulations,
  mainResult,
}: ScenarioAnalysisProps) {
  const [constraints, setConstraints] = useState<Record<string, ConstraintState>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [scenarioResult, setScenarioResult] = useState<MultiScenarioResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleConstraint = (teamName: string, target: 'must_qualify' | 'must_not_qualify') => {
    setConstraints((prev) => {
      const current = prev[teamName] || 'none';
      if (current === target) {
        const next = { ...prev };
        delete next[teamName];
        return next;
      }
      return { ...prev, [teamName]: target };
    });
  };

  const activeConstraints: TeamConstraint[] = Object.entries(constraints)
    .filter(([, state]) => state !== 'none')
    .map(([team, condition]) => ({
      team,
      condition: condition as 'must_qualify' | 'must_not_qualify',
    }));

  const mustQualifyTeams = activeConstraints.filter((c) => c.condition === 'must_qualify');
  const mustNotQualifyTeams = activeConstraints.filter((c) => c.condition === 'must_not_qualify');

  const runScenarioAnalysis = async () => {
    if (activeConstraints.length === 0) return;
    setIsLoading(true);
    setError(null);

    try {
      const result = await runMultiScenario({
        teams,
        matches,
        completed_matches: completedMatches,
        constraints: activeConstraints,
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
        .filter((t) => !activeConstraints.some((c) => c.team === t.name))
        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    : [];

  const groupMatchesByDay = (exampleScenario: ExampleMatchResult[]) => {
    const groups: { day: string; matches: { match: Match; result: ExampleMatchResult }[] }[] = [];
    const dayMap = new Map<string, { match: Match; result: ExampleMatchResult }[]>();

    exampleScenario.forEach((result, idx) => {
      const match = matches[idx];
      const day = match?.day || 'Matches';

      if (!dayMap.has(day)) {
        dayMap.set(day, []);
      }
      dayMap.get(day)!.push({ match, result });
    });

    dayMap.forEach((matchList, day) => {
      groups.push({ day, matches: matchList });
    });

    return groups;
  };

  return (
    <div className="card p-5 mt-6">
      <div className="card-header mb-5">
        <Crosshair size={18} className="text-[var(--accent)]" />
        <span>Scenario Analysis</span>
      </div>

      {/* Qualification Constraints Grid */}
      <div className="mb-5">
        <h4 className="text-sm font-semibold mb-1">Qualification constraints</h4>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Select teams that must qualify (top {qualificationCutoff}) and those that must not qualify.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {teams.map((team) => {
            const state = constraints[team.name] || 'none';
            return (
              <div
                key={team.name}
                className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] p-3"
              >
                <div className="flex items-center gap-2 mb-2">
                  <img
                    src={getTeamLogo(team.name)}
                    alt={team.name}
                    className="w-5 h-5 object-contain flex-shrink-0"
                  />
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate" title={team.name}>
                    {getTeamTag(team.name)}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => toggleConstraint(team.name, 'must_qualify')}
                    disabled={isLoading}
                    className={`
                      flex-1 flex items-center justify-center rounded py-1.5 text-xs font-medium transition-all
                      ${state === 'must_qualify'
                        ? 'bg-[var(--green)] text-white'
                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border)] hover:border-[var(--green-border)] hover:text-[var(--green)]'
                      }
                    `}
                  >
                    <Check size={14} />
                  </button>
                  <button
                    onClick={() => toggleConstraint(team.name, 'must_not_qualify')}
                    disabled={isLoading}
                    className={`
                      flex-1 flex items-center justify-center rounded py-1.5 text-xs font-medium transition-all
                      ${state === 'must_not_qualify'
                        ? 'bg-[var(--red)] text-white'
                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border)] hover:border-[var(--red-border)] hover:text-[var(--red)]'
                      }
                    `}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Constraint Badges */}
      {activeConstraints.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {mustQualifyTeams.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--green-muted)] border border-[var(--green-border)]">
              <span className="text-[11px] font-medium text-[var(--green)]">Must qualify:</span>
              {mustQualifyTeams.map((c) => (
                <span key={c.team} className="text-xs font-bold text-[var(--green)]">
                  {getTeamTag(c.team)}
                </span>
              ))}
            </div>
          )}
          {mustNotQualifyTeams.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--red-muted)] border border-[var(--red-border)]">
              <span className="text-[11px] font-medium text-[var(--red)]">Must not qualify:</span>
              {mustNotQualifyTeams.map((c) => (
                <span key={c.team} className="text-xs font-bold text-[var(--red)]">
                  {getTeamTag(c.team)}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Analyze Button */}
      <div className="mb-5">
        <button
          onClick={runScenarioAnalysis}
          disabled={isLoading || activeConstraints.length === 0}
          className={`
            btn w-full md:w-auto px-8 py-2.5 text-sm flex items-center justify-center gap-2
            ${isLoading
              ? 'bg-[var(--magenta)] opacity-80 cursor-wait text-white'
              : activeConstraints.length === 0
                ? 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border)] cursor-not-allowed'
                : 'bg-[var(--magenta)] text-white hover:opacity-90'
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

      {/* Error */}
      {error && (
        <div className="p-3 rounded-lg bg-[var(--red-muted)] border border-[var(--red-border)] mb-4">
          <p className="text-xs text-[var(--red)]">{error}</p>
        </div>
      )}

      {/* Results */}
      {scenarioResult && (
        <div className="space-y-5 animate-fade-in">
          {/* Scenario Summary */}
          <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] p-4">
            <h4 className="text-sm font-semibold mb-3">Scenario Probability</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="p-3 rounded-lg bg-[var(--bg-card)]">
                <p className="text-[11px] text-[var(--text-muted)] mb-1">Probability</p>
                <p className="text-2xl font-bold text-[var(--magenta)]">
                  {(scenarioResult.scenario_probability * 100).toFixed(1)}%
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-card)]">
                <p className="text-[11px] text-[var(--text-muted)] mb-1">Occurrences</p>
                <p className="text-xl font-bold text-[var(--text-primary)]">
                  {scenarioResult.scenario_count.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-card)]">
                <p className="text-[11px] text-[var(--text-muted)] mb-1">Out Of</p>
                <p className="text-xl font-bold text-[var(--text-primary)]">
                  {scenarioResult.total_simulations.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Example Scenario */}
          {scenarioResult.scenario_count > 0 && scenarioResult.example_scenario.length > 0 && (
            <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] p-4">
              <div className="flex items-center gap-2 mb-4">
                <Calendar size={16} className="text-[var(--amber)]" />
                <h4 className="text-sm font-semibold">Example scenario</h4>
              </div>

              {/* Week Header */}
              <div className="mb-4">
                <span className="text-xs font-semibold tracking-wide text-[var(--amber)]">
                  WEEK OF 6 F&Eacute;VR. - 9 F&Eacute;VR.
                </span>
              </div>

              {/* Match Groups by Day */}
              <div className="flex flex-col md:flex-row gap-6">
                {groupMatchesByDay(scenarioResult.example_scenario).map((group) => (
                  <div key={group.day} className="flex-1">
                    <h5 className="text-sm text-[var(--text-secondary)] mb-3 pb-2 border-b border-[var(--border)]">
                      {group.day}
                    </h5>
                    <div className="space-y-2">
                      {group.matches.map(({ result }, idx) => {
                        const isTeamAWinner = result.winner === result.teamA;
                        const isTeamBWinner = result.winner === result.teamB;

                        return (
                          <div
                            key={idx}
                            className="flex items-center gap-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] px-3 py-2"
                          >
                            {/* Team A */}
                            <div
                              className={`
                                flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all
                                ${isTeamAWinner ? 'bg-[var(--accent-muted)] border border-[var(--accent-border)]' : ''}
                              `}
                            >
                              <img
                                src={getTeamLogo(result.teamA)}
                                alt={result.teamA}
                                className="w-4 h-4 object-contain flex-shrink-0"
                              />
                              <span
                                className={`text-xs font-bold ${
                                  isTeamAWinner ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                                }`}
                              >
                                {getTeamTag(result.teamA)}
                              </span>
                            </div>

                            <span className="text-[10px] text-[var(--text-muted)]">vs</span>

                            {/* Team B */}
                            <div
                              className={`
                                flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all
                                ${isTeamBWinner ? 'bg-[var(--accent-muted)] border border-[var(--accent-border)]' : ''}
                              `}
                            >
                              <img
                                src={getTeamLogo(result.teamB)}
                                alt={result.teamB}
                                className="w-4 h-4 object-contain flex-shrink-0"
                              />
                              <span
                                className={`text-xs font-bold ${
                                  isTeamBWinner ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                                }`}
                              >
                                {getTeamTag(result.teamB)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-[var(--text-muted)] mt-4">
                One possible set of match results where all constraints are satisfied
              </p>
            </div>
          )}

          {/* Impact Table */}
          {scenarioResult.scenario_count > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide mb-3">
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
                        <td className="py-2 font-semibold text-[var(--text-secondary)]" title={name}>
                          {getTeamTag(name)}
                        </td>
                        <td className="py-2 text-right text-[var(--text-muted)]">
                          {mainProb !== null ? `${(mainProb * 100).toFixed(1)}%` : '-'}
                        </td>
                        <td className="py-2 text-right text-[var(--text-primary)]">
                          {(prob * 100).toFixed(1)}%
                        </td>
                        <td className="py-2 text-right">
                          <span
                            className={`flex items-center justify-end gap-1 font-semibold ${
                              diff > 0.01
                                ? 'text-[var(--green)]'
                                : diff < -0.01
                                  ? 'text-[var(--red)]'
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
                <Swords size={16} className="text-[var(--magenta)]" />
                <h4 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wide">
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
                      className="flex items-center justify-between bg-[var(--bg-surface)] border border-[var(--border)] rounded-lg px-4 py-2.5 hover:border-[var(--border-hover)] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[var(--green)]" title={winnerName}>
                          {winnerTag}
                        </span>
                        <span className="text-[var(--text-muted)] text-xs">beats</span>
                        <span className="font-bold text-[var(--red)]" title={loserName}>
                          {loserTag}
                        </span>
                      </div>
                      <div className="font-bold text-[var(--magenta)]">
                        {(winRate * 100).toFixed(0)}%
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-3">
                Matches where one outcome is significantly more common when this scenario occurs
              </p>
            </div>
          )}

          {/* Empty State */}
          {scenarioResult.scenario_count === 0 && (
            <div className="text-center py-8">
              <Crosshair size={24} className="mx-auto mb-3 text-[var(--text-muted)]" />
              <p className="text-sm text-[var(--text-muted)]">
                This scenario never occurred in {scenarioResult.total_simulations.toLocaleString()} simulations.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
