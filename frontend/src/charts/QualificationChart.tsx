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
  if (probability >= 0.99) return '#22c55e'; // Locked - green
  if (probability >= 0.75) return '#3b82f6'; // Likely - blue
  if (probability >= 0.50) return '#f59e0b'; // Bubble high - amber
  if (probability >= 0.25) return '#f97316'; // Bubble low - orange
  if (probability > 0.01) return '#ef4444';  // Unlikely - red
  return '#475569'; // Eliminated - slate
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
    <div className="card p-5">
      <div className="card-header mb-5">
        <Trophy size={18} className="text-[var(--amber)]" />
        <span>Playoff Qualification Probability</span>
        <span className="ml-auto text-xs text-[var(--text-muted)] font-normal">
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
              tick={{ fill: 'var(--text-muted)', fontSize: 12, fontFamily: "'Inter', sans-serif" }}
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={{ stroke: 'var(--border)' }}
            />
            <YAxis
              type="category"
              dataKey="name"
              stroke="var(--text-muted)"
              tick={{ fill: 'var(--text-secondary)', fontSize: 13, fontFamily: "'Inter', sans-serif", fontWeight: 600 }}
              width={70}
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
            />
            <Tooltip
              formatter={(value: number, _name: string, props: { payload: { fullName: string } }) => [
                `${value.toFixed(1)}%`,
                props.payload.fullName,
              ]}
              contentStyle={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-hover)',
                borderRadius: '8px',
                fontFamily: "'Inter', sans-serif",
                fontSize: '13px',
              }}
              labelStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
              itemStyle={{ color: 'var(--accent)' }}
            />
            <Bar
              dataKey="probability"
              radius={[0, 4, 4, 0]}
              animationDuration={600}
              animationEasing="ease-out"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
              <LabelList
                dataKey="probability"
                position="right"
                formatter={(value: number) => `${value.toFixed(1)}%`}
                fill="var(--text-primary)"
                fontSize={12}
                fontFamily="'Inter', sans-serif"
                fontWeight={600}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-[var(--border)]">
        <div className="flex flex-wrap gap-4 justify-center text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ background: '#22c55e' }} />
            <span className="text-[var(--text-muted)]">Locked (99%+)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ background: '#3b82f6' }} />
            <span className="text-[var(--text-muted)]">Likely (75%+)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ background: '#f59e0b' }} />
            <span className="text-[var(--text-muted)]">Bubble (25-75%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ background: '#ef4444' }} />
            <span className="text-[var(--text-muted)]">Unlikely (&lt;25%)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ background: '#475569' }} />
            <span className="text-[var(--text-muted)]">Eliminated (&lt;1%)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
