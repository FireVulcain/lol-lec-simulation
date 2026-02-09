import type { Match } from '../types';
import { getTeamTag, getTeamLogo } from '../utils/teamTags';

interface UpcomingMatchesProps {
  matches: Match[];
  matchResults: Record<number, string>;
  onSelectWinner: (matchIndex: number, winner: string) => void;
  disabled?: boolean;
}

export function UpcomingMatches({ matches, matchResults, onSelectWinner, disabled }: UpcomingMatchesProps) {
  // Group matches by day, keeping track of global index
  const dayGroups: { day: string; items: { match: Match; globalIndex: number }[] }[] = [];
  const dayMap = new Map<string, { match: Match; globalIndex: number }[]>();

  matches.forEach((match, i) => {
    const day = match.day || 'Matches';
    if (!dayMap.has(day)) dayMap.set(day, []);
    dayMap.get(day)!.push({ match, globalIndex: i });
  });

  dayMap.forEach((items, day) => {
    dayGroups.push({ day, items });
  });

  return (
    <div>
      <h2 className="text-lg font-bold mb-4">Upcoming matches</h2>

      <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] p-4">
        {/* Week header */}
        <div className="mb-3">
          <span className="text-xs font-semibold tracking-wide text-[var(--amber)]">
            WEEK OF 6 F&Eacute;VR. - 9 F&Eacute;VR.
          </span>
        </div>

        {/* Day groups */}
        {dayGroups.map(({ day, items }) => (
          <div key={day}>
            <h4 className="text-sm text-[var(--text-secondary)] mb-2">{day}</h4>
            <div className="space-y-1.5">
              {items.map(({ match, globalIndex }) => {
                const selectedWinner = matchResults[globalIndex];
                const hasSelection = selectedWinner !== undefined;

                return (
                  <div
                    key={globalIndex}
                    className="flex items-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] overflow-hidden"
                  >
                    {/* Team A button */}
                    <button
                      onClick={() => onSelectWinner(globalIndex, match.teamA)}
                      disabled={disabled}
                      className={`
                        flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 transition-all cursor-pointer
                        ${selectedWinner === match.teamA
                          ? 'bg-[var(--accent-muted)] border-r border-[var(--accent-border)]'
                          : hasSelection
                            ? 'opacity-40 border-r border-[var(--border)]'
                            : 'hover:bg-[rgba(255,255,255,0.03)] border-r border-[var(--border)]'
                        }
                        ${disabled ? 'pointer-events-none' : ''}
                      `}
                    >
                      <span
                        className={`text-xs font-semibold ${
                          selectedWinner === match.teamA ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {getTeamTag(match.teamA)}
                      </span>
                      <img
                        src={getTeamLogo(match.teamA)}
                        alt={match.teamA}
                        className="w-5 h-5 object-contain flex-shrink-0"
                      />
                    </button>

                    {/* VS divider */}
                    <span className="text-[10px] text-[var(--text-muted)] px-1.5 flex-shrink-0">vs</span>

                    {/* Team B button */}
                    <button
                      onClick={() => onSelectWinner(globalIndex, match.teamB)}
                      disabled={disabled}
                      className={`
                        flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 transition-all cursor-pointer
                        ${selectedWinner === match.teamB
                          ? 'bg-[var(--accent-muted)] border-l border-[var(--accent-border)]'
                          : hasSelection
                            ? 'opacity-40 border-l border-[var(--border)]'
                            : 'hover:bg-[rgba(255,255,255,0.03)] border-l border-[var(--border)]'
                        }
                        ${disabled ? 'pointer-events-none' : ''}
                      `}
                    >
                      <img
                        src={getTeamLogo(match.teamB)}
                        alt={match.teamB}
                        className="w-5 h-5 object-contain flex-shrink-0"
                      />
                      <span
                        className={`text-xs font-semibold ${
                          selectedWinner === match.teamB ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {getTeamTag(match.teamB)}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
