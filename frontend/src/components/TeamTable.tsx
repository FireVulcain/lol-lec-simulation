import { Plus, Trash2, Users } from 'lucide-react';
import type { Team } from '../types';

interface TeamTableProps {
  teams: Team[];
  onChange: (teams: Team[]) => void;
  disabled?: boolean;
}

export function TeamTable({ teams, onChange, disabled }: TeamTableProps) {
  const updateTeam = (index: number, field: keyof Team, value: string | number) => {
    const updated = [...teams];
    if (field === 'wins') {
      updated[index] = { ...updated[index], wins: Math.max(0, Number(value)) };
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    onChange(updated);
  };

  const addTeam = () => {
    onChange([...teams, { name: `Team ${teams.length + 1}`, wins: 0 }]);
  };

  const removeTeam = (index: number) => {
    if (teams.length > 2) {
      onChange(teams.filter((_, i) => i !== index));
    }
  };

  return (
    <div className="card card-glow p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="card-header">
          <Users size={18} />
          <span>Current Standings</span>
        </div>
        <button
          onClick={addTeam}
          disabled={disabled}
          className="btn btn-secondary flex items-center gap-2 px-3 py-1.5 text-xs"
        >
          <Plus size={14} />
          Add Team
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="table-header text-left">
              <th className="pb-3 w-14">Rank</th>
              <th className="pb-3">Team Name</th>
              <th className="pb-3 w-24 text-center">Wins</th>
              <th className="pb-3 w-12"></th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team, index) => (
              <tr key={index} className="table-row group">
                <td className="py-3">
                  <div className="w-8 h-8 rounded flex items-center justify-center font-display text-sm font-bold bg-[var(--bg-deep)] border border-[var(--border-subtle)] text-[var(--text-muted)] group-hover:border-[var(--cyan-600)] group-hover:text-[var(--cyan-400)] transition-all">
                    {index + 1}
                  </div>
                </td>
                <td className="py-3">
                  <input
                    type="text"
                    value={team.name}
                    onChange={(e) => updateTeam(index, 'name', e.target.value)}
                    disabled={disabled}
                    className="input w-full text-sm"
                  />
                </td>
                <td className="py-3 px-2">
                  <input
                    type="number"
                    min="0"
                    value={team.wins}
                    onChange={(e) => updateTeam(index, 'wins', e.target.value)}
                    disabled={disabled}
                    className="input w-full text-center font-mono font-semibold text-[var(--cyan-400)]"
                  />
                </td>
                <td className="py-3">
                  <button
                    onClick={() => removeTeam(index)}
                    disabled={disabled || teams.length <= 2}
                    className="btn btn-ghost p-2 text-[var(--text-muted)] hover:text-[var(--red-400)] disabled:opacity-30"
                    title="Remove team"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
          <span>{teams.length} teams registered</span>
          <span className="text-[var(--cyan-500)]">
            Total matches: {(teams.length * (teams.length - 1)) / 2}
          </span>
        </div>
      </div>
    </div>
  );
}
