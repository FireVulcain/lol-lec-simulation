import { Clock, Cpu, TrendingUp } from 'lucide-react';
import { QualificationChart } from '../charts/QualificationChart';
import { PositionHeatmap } from '../charts/PositionHeatmap';
import type { SimulationResult } from '../types';

interface ResultsDisplayProps {
  result: SimulationResult;
  qualificationCutoff: number;
}

export function ResultsDisplay({ result, qualificationCutoff }: ResultsDisplayProps) {
  return (
    <div className="space-y-6">
      {/* Stats Bar */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--green-500)]/20 border border-[var(--green-500)]/30 flex items-center justify-center">
                <TrendingUp size={16} className="text-[var(--green-400)]" />
              </div>
              <div>
                <div className="font-display text-[10px] tracking-wider text-[var(--text-muted)]">
                  Status
                </div>
                <div className="font-mono text-sm font-semibold text-[var(--green-400)]">
                  Complete
                </div>
              </div>
            </div>

            <div className="w-px h-8 bg-[var(--border-subtle)]" />

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--cyan-500)]/20 border border-[var(--cyan-500)]/30 flex items-center justify-center">
                <Clock size={16} className="text-[var(--cyan-400)]" />
              </div>
              <div>
                <div className="font-display text-[10px] tracking-wider text-[var(--text-muted)]">
                  Execution Time
                </div>
                <div className="font-mono text-sm font-semibold text-[var(--cyan-400)]">
                  {result.execution_time_ms.toFixed(0)}ms
                </div>
              </div>
            </div>

            <div className="w-px h-8 bg-[var(--border-subtle)]" />

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--magenta-500)]/20 border border-[var(--magenta-500)]/30 flex items-center justify-center">
                <Cpu size={16} className="text-[var(--magenta-400)]" />
              </div>
              <div>
                <div className="font-display text-[10px] tracking-wider text-[var(--text-muted)]">
                  Algorithm
                </div>
                <div className="font-mono text-sm font-semibold text-[var(--magenta-400)]">
                  Monte Carlo
                </div>
              </div>
            </div>
          </div>

          <div className="badge badge-success">
            Simulation Complete
          </div>
        </div>
      </div>

      {/* Charts */}
      <QualificationChart result={result} qualificationCutoff={qualificationCutoff} />
      <PositionHeatmap result={result} qualificationCutoff={qualificationCutoff} />
    </div>
  );
}
