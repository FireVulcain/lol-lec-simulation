import { Grid3X3 } from 'lucide-react';
import type { SimulationResult } from '../types';
import { getTeamTag } from '../utils/teamTags';

interface PositionHeatmapProps {
  result: SimulationResult;
  qualificationCutoff: number;
}

function getHeatmapStyles(probability: number): { bg: string; text: string; glow: boolean } {
  if (probability < 0.01) return { bg: 'bg-[var(--bg-deep)]', text: 'text-[var(--text-muted)]', glow: false };
  if (probability < 0.05) return { bg: 'bg-[var(--cyan-900)]/40', text: 'text-[var(--cyan-400)]/60', glow: false };
  if (probability < 0.10) return { bg: 'bg-[var(--cyan-800)]/50', text: 'text-[var(--cyan-400)]/70', glow: false };
  if (probability < 0.20) return { bg: 'bg-[var(--cyan-700)]/60', text: 'text-[var(--cyan-300)]', glow: false };
  if (probability < 0.30) return { bg: 'bg-[var(--cyan-600)]/70', text: 'text-[var(--cyan-200)]', glow: true };
  if (probability < 0.40) return { bg: 'bg-[var(--cyan-500)]', text: 'text-[var(--bg-void)]', glow: true };
  return { bg: 'bg-[var(--cyan-400)]', text: 'text-[var(--bg-void)]', glow: true };
}

export function PositionHeatmap({ result, qualificationCutoff }: PositionHeatmapProps) {
  const teams = Object.keys(result.position_distribution);
  const numPositions = teams.length;

  const sortedTeams = [...teams].sort((a, b) => {
    return result.expected_wins[b] - result.expected_wins[a];
  });

  return (
    <div className="card card-glow p-5">
      <div className="card-header mb-5">
        <Grid3X3 size={18} />
        <span>Final Position Distribution</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="table-header text-left pb-3 pr-4">Team</th>
              {Array.from({ length: numPositions }, (_, i) => (
                <th
                  key={i}
                  className={`pb-3 px-1 text-center min-w-[38px] font-display text-[10px] tracking-wider ${
                    i < qualificationCutoff
                      ? 'text-[var(--green-400)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <span className="block">{i + 1}</span>
                  {i === qualificationCutoff - 1 && (
                    <span className="block text-[8px] text-[var(--green-500)] mt-0.5 opacity-80">
                      CUT
                    </span>
                  )}
                </th>
              ))}
              <th className="table-header text-right pb-3 pl-4">
                Avg W
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedTeams.map((team, teamIndex) => (
              <tr
                key={team}
                className="table-row"
                style={{ animationDelay: `${teamIndex * 30}ms` }}
              >
                <td className="py-2 pr-4 font-mono font-semibold text-[var(--text-secondary)] truncate max-w-[100px]" title={team}>
                  {getTeamTag(team)}
                </td>
                {result.position_distribution[team].map((prob, pos) => {
                  const styles = getHeatmapStyles(prob);
                  return (
                    <td key={pos} className="py-1 px-0.5">
                      <div
                        className={`
                          rounded text-center py-1.5 text-[10px] font-mono font-bold
                          transition-all duration-200 hover:scale-110 cursor-default
                          ${styles.bg}
                          ${styles.text}
                          ${styles.glow ? 'shadow-[0_0_8px_var(--cyan-glow)]' : ''}
                          ${pos === qualificationCutoff - 1 ? 'ring-1 ring-[var(--green-500)]/50' : ''}
                        `}
                        title={`${(prob * 100).toFixed(1)}% chance of finishing ${pos + 1}${
                          pos === 0 ? 'st' : pos === 1 ? 'nd' : pos === 2 ? 'rd' : 'th'
                        }`}
                      >
                        {prob >= 0.01 ? `${Math.round(prob * 100)}` : '-'}
                      </div>
                    </td>
                  );
                })}
                <td className="py-2 pl-4 text-right">
                  <span className="font-mono font-bold text-[var(--amber-400)]">
                    {result.expected_wins[team].toFixed(1)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-center gap-3 text-xs font-mono">
          <span className="text-[var(--text-muted)]">Probability:</span>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded bg-[var(--bg-deep)] border border-[var(--border-subtle)]" />
            <span className="text-[var(--text-muted)]">0%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded bg-[var(--cyan-700)]/60" />
            <span className="text-[var(--text-muted)]">20%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded bg-[var(--cyan-400)] shadow-[0_0_8px_var(--cyan-glow)]" />
            <span className="text-[var(--text-muted)]">40%+</span>
          </div>
        </div>
      </div>
    </div>
  );
}
