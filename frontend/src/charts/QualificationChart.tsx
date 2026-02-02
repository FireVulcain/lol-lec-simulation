import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts';
import { Trophy } from 'lucide-react';
import type { SimulationResult } from '../types';
import { getTeamTag } from '../utils/teamTags';

interface QualificationChartProps {
  result: SimulationResult;
  qualificationCutoff: number;
}

function getBarColor(probability: number): string {
  if (probability >= 0.99) return '#00ff87'; // Locked - neon green
  if (probability >= 0.75) return '#00d4ff'; // Likely - cyan
  if (probability >= 0.50) return '#ffaa00'; // Bubble high - amber
  if (probability >= 0.25) return '#ff6680'; // Bubble low - soft red
  if (probability > 0.01) return '#ff3355';  // Unlikely - red
  return '#64748b'; // Eliminated - gray
}

function getStatusLabel(probability: number): string {
  if (probability >= 0.99) return 'Locked';
  if (probability <= 0.01) return 'Eliminated';
  if (probability >= 0.75) return 'Likely';
  if (probability <= 0.25) return 'Unlikely';
  return 'Bubble';
}

export function QualificationChart({ result, qualificationCutoff }: QualificationChartProps) {
  const data = Object.entries(result.qualification_probability)
    .map(([name, probability]) => ({
      name: getTeamTag(name),
      fullName: name,
      probability: probability * 100,
      expectedWins: result.expected_wins[name],
      color: getBarColor(probability),
      status: getStatusLabel(probability),
    }))
    .sort((a, b) => b.probability - a.probability);

  return (
    <div className="card card-glow p-5">
      <div className="card-header mb-5">
        <Trophy size={18} />
        <span>Playoff Qualification Probability</span>
        <span className="ml-auto font-mono text-xs text-[var(--text-muted)] normal-case tracking-normal">
          Top {qualificationCutoff}
        </span>
      </div>

      <div className="h-96">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 80, left: 80, bottom: 5 }}
          >
            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              stroke="var(--text-muted)"
              tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
              axisLine={{ stroke: 'var(--border-subtle)' }}
              tickLine={{ stroke: 'var(--border-subtle)' }}
            />
            <YAxis
              type="category"
              dataKey="name"
              stroke="var(--text-muted)"
              tick={{ fill: 'var(--text-secondary)', fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
              width={70}
              axisLine={{ stroke: 'var(--border-subtle)' }}
              tickLine={false}
            />
            <Tooltip
              formatter={(value: number, _name: string, props: { payload: { fullName: string } }) => [
                `${value.toFixed(1)}%`,
                props.payload.fullName,
              ]}
              contentStyle={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--cyan-600)',
                borderRadius: '8px',
                boxShadow: '0 0 20px rgba(0, 212, 255, 0.3)',
                fontFamily: 'var(--font-mono)',
              }}
              labelStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
              itemStyle={{ color: 'var(--cyan-400)' }}
            />
            <Bar
              dataKey="probability"
              radius={[0, 4, 4, 0]}
              animationDuration={800}
              animationEasing="ease-out"
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  style={{ filter: `drop-shadow(0 0 6px ${entry.color}40)` }}
                />
              ))}
              <LabelList
                dataKey="probability"
                position="right"
                formatter={(value: number) => `${value.toFixed(1)}%`}
                fill="var(--text-primary)"
                fontSize={11}
                fontFamily="var(--font-mono)"
                fontWeight={600}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex flex-wrap gap-4 justify-center text-xs font-mono">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-[#00ff87] shadow-[0_0_8px_rgba(0,255,135,0.5)]" />
            <span className="text-[var(--text-muted)]">Locked (99%+)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-[#00d4ff] shadow-[0_0_8px_rgba(0,212,255,0.5)]" />
            <span className="text-[var(--text-muted)]">Likely (75%+)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-[#ffaa00] shadow-[0_0_8px_rgba(255,170,0,0.5)]" />
            <span className="text-[var(--text-muted)]">Bubble (25-75%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-[#ff3355] shadow-[0_0_8px_rgba(255,51,85,0.5)]" />
            <span className="text-[var(--text-muted)]">Unlikely (&lt;25%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-[#64748b]" />
            <span className="text-[var(--text-muted)]">Eliminated (&lt;1%)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
