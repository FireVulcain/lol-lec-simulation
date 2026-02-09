import { Settings, Target } from 'lucide-react';
import type { SimulationSettings } from '../types';

interface SettingsPanelProps {
  settings: SimulationSettings;
  teamCount: number;
  onChange: (settings: SimulationSettings) => void;
  disabled?: boolean;
}

const SIMULATION_PRESETS = [
  { label: '10K - Fast', value: 10000 },
  { label: '50K - Quick', value: 50000 },
  { label: '100K - Standard', value: 100000 },
  { label: '200K - Precise', value: 200000 },
  { label: '500K - High', value: 500000 },
  { label: '1M - Maximum', value: 1000000 },
];

export function SettingsPanel({ settings, teamCount, onChange, disabled }: SettingsPanelProps) {
  const qualificationOptions = Array.from(
    { length: Math.max(1, teamCount - 1) },
    (_, i) => i + 1
  );

  return (
    <div className="card p-5">
      <div className="card-header mb-5">
        <Settings size={18} className="text-[var(--accent)]" />
        <span>Settings</span>
      </div>

      <div className="space-y-5">
        {/* Simulation Count */}
        <div>
          <label className="text-xs font-medium text-[var(--text-muted)] mb-2 block">
            Iterations
          </label>
          <select
            value={settings.numSimulations}
            onChange={(e) =>
              onChange({ ...settings, numSimulations: Number(e.target.value) })
            }
            disabled={disabled}
            className="select w-full"
          >
            {SIMULATION_PRESETS.map((preset) => (
              <option key={preset.value} value={preset.value}>
                {preset.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-[var(--text-muted)] mt-1.5">
            Higher iterations = more accurate results
          </p>
        </div>

        {/* Qualification Cutoff */}
        <div>
          <label className="text-xs font-medium text-[var(--text-muted)] mb-2 block">
            Playoff Cutoff
          </label>
          <select
            value={settings.qualificationCutoff}
            onChange={(e) =>
              onChange({ ...settings, qualificationCutoff: Number(e.target.value) })
            }
            disabled={disabled}
            className="select w-full"
          >
            {qualificationOptions.map((n) => (
              <option key={n} value={n}>
                Top {n} qualify
              </option>
            ))}
          </select>
        </div>

        {/* Match Format */}
        <div>
          <label className="text-xs font-medium text-[var(--text-muted)] mb-2 block">
            Match Format
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onChange({ ...settings, format: 'bo1' })}
              disabled={disabled}
              className={`
                btn text-xs py-2.5 transition-all
                ${settings.format === 'bo1' ? 'btn-primary' : 'btn-secondary'}
              `}
            >
              Best of 1
            </button>
            <button
              onClick={() => onChange({ ...settings, format: 'bo3' })}
              disabled={disabled}
              className={`
                btn text-xs py-2.5 transition-all
                ${settings.format === 'bo3' ? 'btn-primary' : 'btn-secondary'}
              `}
            >
              Best of 3
            </button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-1.5">
            Display only - all matches simulated as single wins
          </p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="mt-6 pt-4 border-t border-[var(--border)]">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)] mb-1">Total Sims</div>
            <div className="text-lg font-bold text-[var(--accent)]">
              {(settings.numSimulations / 1000).toFixed(0)}K
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[var(--bg-surface)]">
            <div className="text-[11px] text-[var(--text-muted)] mb-1">Cutoff</div>
            <div className="text-lg font-bold text-[var(--green)]">
              <span className="flex items-center gap-1">
                <Target size={14} />
                #{settings.qualificationCutoff}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
