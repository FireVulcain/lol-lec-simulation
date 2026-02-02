import { Plus, Trash2, Swords, Calendar } from 'lucide-react';
import type { Match, Team } from '../types';

interface MatchEditorProps {
  matches: Match[];
  teams: Team[];
  onChange: (matches: Match[]) => void;
  disabled?: boolean;
}

export function MatchEditor({ matches, teams, onChange, disabled }: MatchEditorProps) {
  const teamNames = teams.map((t) => t.name);

  const addMatch = () => {
    if (teamNames.length >= 2) {
      const newMatch: Match = {
        teamA: teamNames[0],
        teamB: teamNames[1],
      };
      onChange([...matches, newMatch]);
    }
  };

  const updateMatch = (index: number, field: 'teamA' | 'teamB', value: string) => {
    const updated = [...matches];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const removeMatch = (index: number) => {
    onChange(matches.filter((_, i) => i !== index));
  };

  const isInvalidMatch = (match: Match) => {
    return match.teamA === match.teamB;
  };

  return (
    <div className="card card-glow p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="card-header">
          <Calendar size={18} />
          <span>Remaining Matches</span>
        </div>
        <button
          onClick={addMatch}
          disabled={disabled || teamNames.length < 2}
          className="btn btn-secondary flex items-center gap-2 px-3 py-1.5 text-xs"
        >
          <Plus size={14} />
          Add Match
        </button>
      </div>

      {matches.length === 0 ? (
        <div className="text-center py-10">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--bg-deep)] border border-[var(--border-subtle)] flex items-center justify-center">
            <Swords size={24} className="text-[var(--text-muted)]" />
          </div>
          <p className="font-mono text-sm text-[var(--text-muted)]">
            No remaining matches scheduled
          </p>
          <p className="font-mono text-xs text-[var(--text-muted)] mt-1 opacity-60">
            Add matches to simulate the rest of the season
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
          {matches.map((match, index) => (
            <div
              key={index}
              className={`
                flex items-center gap-3 p-3 rounded-lg transition-all
                ${isInvalidMatch(match)
                  ? 'bg-[var(--red-900)]/20 border border-[var(--red-600)]/50'
                  : 'bg-[var(--bg-deep)] border border-[var(--border-subtle)] hover:border-[var(--cyan-700)]'
                }
              `}
            >
              <div className="flex-1 min-w-0">
                <select
                  value={match.teamA}
                  onChange={(e) => updateMatch(index, 'teamA', e.target.value)}
                  disabled={disabled}
                  className="select w-full text-sm"
                >
                  {teamNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 px-2">
                <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center">
                  <Swords size={14} className="text-[var(--magenta-400)]" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <select
                  value={match.teamB}
                  onChange={(e) => updateMatch(index, 'teamB', e.target.value)}
                  disabled={disabled}
                  className="select w-full text-sm"
                >
                  {teamNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => removeMatch(index)}
                disabled={disabled}
                className="btn btn-ghost p-2 text-[var(--text-muted)] hover:text-[var(--red-400)] disabled:opacity-30"
                title="Remove match"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {matches.some(isInvalidMatch) && (
        <div className="mt-4 p-3 rounded-lg bg-[var(--red-900)]/20 border border-[var(--red-600)]/30">
          <p className="font-mono text-xs text-[var(--red-400)]">
            Warning: A team cannot play against itself
          </p>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[var(--text-muted)]">
            {matches.length} match{matches.length !== 1 ? 'es' : ''} remaining
          </span>
          {matches.length > 0 && (
            <span className="text-[var(--magenta-400)]">
              {matches.filter(m => !isInvalidMatch(m)).length} valid
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
