import { useState } from 'react';
import { ChevronDown, ChevronUp, Trophy } from 'lucide-react';
import type { CompletedMatch } from '../types';
import { getTeamTag, getTeamLogo } from '../utils/teamTags';

interface CompletedMatchesProps {
  completedMatches: CompletedMatch[];
}

export function CompletedMatches({ completedMatches }: CompletedMatchesProps) {
  const [isOpen, setIsOpen] = useState(true);

  if (completedMatches.length === 0) return null;

  // Group by day, then nest days under weeks
  const dayMap = new Map<string, CompletedMatch[]>();

  for (const match of completedMatches) {
    const day = match.day || 'Results';
    if (!dayMap.has(day)) dayMap.set(day, []);
    dayMap.get(day)!.push(match);
  }

  // Build week groups: { week: "Week 3", days: [{ day: "Week 3 D1", matches }] }
  const weekMap = new Map<string, { day: string; matches: CompletedMatch[] }[]>();

  dayMap.forEach((matches, day) => {
    // Extract week from day label like "Week 3 D1" → "Week 3"
    const weekMatch = day.match(/^(Week \d+)/i);
    const week = weekMatch ? weekMatch[1] : 'Other';
    if (!weekMap.has(week)) weekMap.set(week, []);
    weekMap.get(week)!.push({ day, matches });
  });

  const weekGroups = Array.from(weekMap.entries()).map(([week, days]) => ({ week, days }));

  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 text-lg font-bold mb-4 hover:text-[var(--accent)] transition-colors cursor-pointer"
      >
        <Trophy size={18} className="text-[var(--amber)]" />
        Previous results
        <span className="text-sm font-normal text-[var(--text-muted)]">({completedMatches.length})</span>
        {isOpen ? <ChevronUp size={16} className="text-[var(--text-muted)]" /> : <ChevronDown size={16} className="text-[var(--text-muted)]" />}
      </button>

      {isOpen && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border)] animate-fade-in max-h-[500px] overflow-y-auto">
          {weekGroups.map(({ week, days }, weekIdx) => (
            <div key={week}>
              {/* Week divider (not before first) */}
              {weekIdx > 0 && <div className="h-px bg-[var(--border)]" />}

              {/* Week header */}
              <div className="sticky top-0 z-10 px-4 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border)]">
                <span className="text-xs font-semibold tracking-wide text-[var(--amber)] uppercase">{week}</span>
              </div>

              {/* Days within week */}
              <div className="p-3 space-y-3">
                {days.map(({ day, matches }) => {
                  // Show short day label: "Week 3 D1" → "Day 1"
                  const dayLabel = day.replace(/^Week \d+\s*/i, '').replace(/^D/, 'Day ') || day;

                  return (
                    <div key={day}>
                      <h4 className="text-[11px] font-medium text-[var(--text-muted)] mb-1.5 ml-0.5">{dayLabel}</h4>
                      <div className="space-y-1">
                        {matches.map((match, i) => {
                          const teamAWon = match.winner === match.teamA;
                          const teamBWon = match.winner === match.teamB;

                          return (
                            <div
                              key={`${day}-${i}`}
                              className="flex items-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] overflow-hidden"
                            >
                              {/* Team A */}
                              <div
                                className={`
                                  flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border-r border-[var(--border)]
                                  ${teamAWon ? 'bg-[var(--green-muted)]' : 'opacity-40'}
                                `}
                              >
                                <span
                                  className={`text-xs font-semibold ${teamAWon ? 'text-[var(--green)]' : 'text-[var(--text-primary)]'}`}
                                >
                                  {getTeamTag(match.teamA)}
                                </span>
                                <img
                                  src={getTeamLogo(match.teamA)}
                                  alt={match.teamA}
                                  className="w-5 h-5 object-contain flex-shrink-0"
                                />
                              </div>

                              {/* Score indicator */}
                              <div className="px-2 flex-shrink-0 flex items-center gap-1">
                                <span className={`text-[10px] font-bold ${teamAWon ? 'text-[var(--green)]' : 'text-[var(--text-muted)]'}`}>W</span>
                                <span className="text-[10px] text-[var(--text-muted)]">-</span>
                                <span className={`text-[10px] font-bold ${teamBWon ? 'text-[var(--green)]' : 'text-[var(--text-muted)]'}`}>W</span>
                              </div>

                              {/* Team B */}
                              <div
                                className={`
                                  flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border-l border-[var(--border)]
                                  ${teamBWon ? 'bg-[var(--green-muted)]' : 'opacity-40'}
                                `}
                              >
                                <img
                                  src={getTeamLogo(match.teamB)}
                                  alt={match.teamB}
                                  className="w-5 h-5 object-contain flex-shrink-0"
                                />
                                <span
                                  className={`text-xs font-semibold ${teamBWon ? 'text-[var(--green)]' : 'text-[var(--text-primary)]'}`}
                                >
                                  {getTeamTag(match.teamB)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
