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
    <div className="card p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="card-header">
          <Users size={18} className="text-[var(--accent)]" />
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
                <td className="py-2.5">
                  <div className="w-7 h-7 rounded flex items-center justify-center text-sm font-semibold bg-[var(--bg-surface)] text-[var(--text-muted)]">
                    {index + 1}
                  </div>
                </td>
                <td className="py-2.5">
                  <input
                    type="text"
                    value={team.name}
                    onChange={(e) => updateTeam(index, 'name', e.target.value)}
                    disabled={disabled}
                    className="input w-full text-sm"
                  />
                </td>
                <td className="py-2.5 px-2">
                  <input
                    type="number"
                    min="0"
                    value={team.wins}
                    onChange={(e) => updateTeam(index, 'wins', e.target.value)}
                    disabled={disabled}
                    className="input w-full text-center font-semibold text-[var(--accent)]"
                  />
                </td>
                <td className="py-2.5">
                  <button
                    onClick={() => removeTeam(index)}
                    disabled={disabled || teams.length <= 2}
                    className="btn btn-ghost p-2 hover:text-[var(--red)]"
                    title="Remove team"
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--border)]">
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>{teams.length} teams registered</span>
          <span className="text-[var(--text-secondary)]">
            Total matches: {(teams.length * (teams.length - 1)) / 2}
          </span>
        </div>
      </div>
    </div>
  );
}
