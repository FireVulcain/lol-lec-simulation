import type { SimulationResult } from '../types';
import { getTeamTag, getTeamLogo } from '../utils/teamTags';

interface PlayoffProbabilitiesProps {
  result: SimulationResult;
  qualificationCutoff: number;
}

function getBarColor(probability: number): string {
  if (probability >= 0.99) return '#22c55e';
  if (probability >= 0.85) return '#4ade80';
  if (probability >= 0.70) return '#84cc16';
  if (probability >= 0.55) return '#eab308';
  if (probability >= 0.40) return '#f59e0b';
  if (probability >= 0.20) return '#f97316';
  if (probability > 0.01) return '#ef4444';
  return '#475569';
}

export function PlayoffProbabilities({ result, qualificationCutoff }: PlayoffProbabilitiesProps) {
  const sortedTeams = Object.entries(result.qualification_probability)
    .map(([name, probability]) => ({ name, probability }))
    .sort((a, b) => b.probability - a.probability);

  const totalScenarios = Math.pow(2, Object.keys(result.expected_wins).length > 0 ?
    // Approximate match count from the simulation
    Math.round(Math.log2(Math.max(2, Object.keys(result.qualification_probability).length)))
    : 0);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-lg font-bold">Playoffs probabilities</h2>
        <span className="text-xs text-[var(--text-muted)]">
          {result.execution_time_ms.toFixed(0)}ms
        </span>
      </div>

      <div className="space-y-1.5">
        {sortedTeams.map(({ name, probability }, index) => {
          const rank = index + 1;
          const pct = probability * 100;
          const isQualified = rank <= qualificationCutoff;
          const barColor = getBarColor(probability);

          return (
            <div
              key={name}
              className="flex items-center gap-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] px-3 py-2.5"
            >
              {/* Rank */}
              <div
                className={`
                  w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0
                  ${isQualified
                    ? 'bg-[var(--green)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }
                `}
              >
                {rank}
              </div>

              {/* Team logo */}
              <img
                src={getTeamLogo(name)}
                alt={name}
                className="w-6 h-6 object-contain flex-shrink-0"
              />

              {/* Team name */}
              <span className="text-sm font-semibold text-[var(--text-primary)] w-14 flex-shrink-0" title={name}>
                {getTeamTag(name)}
              </span>

              {/* Progress bar */}
              <div className="flex-1 h-3 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(pct, 0.5)}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>

              {/* Percentage */}
              <span className="text-sm font-bold text-[var(--text-primary)] w-16 text-right flex-shrink-0">
                {pct.toFixed(1)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
