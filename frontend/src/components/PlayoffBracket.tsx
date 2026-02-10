import { useMemo } from 'react';
import {
  DoubleEliminationBracket,
  createTheme,
} from '@g-loot/react-tournament-brackets';
import type { MatchComponentProps, MatchType, ParticipantType } from '@g-loot/react-tournament-brackets';
import { Swords } from 'lucide-react';
import type { BracketMatchData } from '../api/simulation';
import { getTeamTag, getTeamLogo } from '../utils/teamTags';

/* ── Theme ─────────────────────────────────────── */

const darkTheme = createTheme({
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  transitionTimingFunction: 'ease',
  disabledColor: '#64748b',
  roundHeaders: { background: '#151d2e' },
  matchBackground: { wonColor: '#1a2438', lostColor: '#151d2e' },
  border: { color: 'rgba(255,255,255,0.08)', highlightedColor: '#3b82f6' },
  textColor: { highlighted: '#3b82f6', main: '#e8ecf1', dark: '#94a3b8', disabled: '#64748b' },
  score: {
    text: { highlightedWonColor: '#22c55e', highlightedLostColor: '#ef4444' },
    background: { wonColor: 'rgba(34,197,94,0.15)', lostColor: 'rgba(239,68,68,0.15)' },
  },
  canvasBackground: 'transparent',
});

/* ── Data transformation ─────────────────────────── */

function transformBracketData(raw: BracketMatchData[]) {
  const rounds: Record<string, BracketMatchData[]> = {};
  for (const m of raw) {
    (rounds[m.round || 'Unknown'] ??= []).push(m);
  }

  const r1 = rounds['Round 1'] ?? [];
  const r2 = rounds['Round 2'] ?? [];
  const r3 = rounds['Round 3'] ?? [];
  const r4 = rounds['Round 4'] ?? [];
  const finals = rounds['Finals'] ?? [];

  // Reorder UB R1 for bracket visual: 1v8, 4v5, 2v7, 3v6
  const ubR1Raw = r1.slice(0, 4);
  const ubR1 = ubR1Raw.length === 4
    ? [ubR1Raw[3], ubR1Raw[2], ubR1Raw[0], ubR1Raw[1]]
    : ubR1Raw;

  const lbR1 = [r1[4], r1[5]];
  const ubR2 = [r2[0], r2[1]];
  const lbR2 = [r2[2], r2[3]];
  const lbSemi = r3[0];
  const ubFinal = r4[0];
  const lbFinal = r4[1];
  const grandFinal = finals[0];

  function mkParticipants(m?: BracketMatchData): ParticipantType[] {
    if (!m) return [
      { id: 'tbd1', name: 'TBD', isWinner: false, status: null, resultText: null },
      { id: 'tbd2', name: 'TBD', isWinner: false, status: null, resultText: null },
    ];
    return [
      { id: m.teamA || 'tbd-a', name: m.teamA || 'TBD', isWinner: !!m.winner && m.winner === m.teamA, status: m.winner ? 'PLAYED' : null, resultText: m.winner === m.teamA ? 'W' : m.winner ? 'L' : null },
      { id: m.teamB || 'tbd-b', name: m.teamB || 'TBD', isWinner: !!m.winner && m.winner === m.teamB, status: m.winner ? 'PLAYED' : null, resultText: m.winner === m.teamB ? 'W' : m.winner ? 'L' : null },
    ];
  }

  function mkState(m?: BracketMatchData): string {
    if (!m) return 'NO_PARTY';
    if (m.winner) return 'DONE';
    if (m.teamA && m.teamB) return 'SCHEDULED';
    return 'NO_PARTY';
  }

  function mk(id: number, nextMatchId: number | null, m: BracketMatchData | undefined, roundText: string, format: string, nextLooserMatchId?: number): MatchType {
    return {
      id,
      nextMatchId,
      ...(nextLooserMatchId != null ? { nextLooserMatchId } : {}),
      tournamentRoundText: roundText,
      startTime: m?.date || '',
      state: mkState(m),
      participants: mkParticipants(m),
      format,
    };
  }

  // Upper bracket: UB R1 → UB R2 → UB Final → Grand Final
  // Losers drop: UB R1 → LR1, UB R2 → LR2, UB Final → LB Final
  const upper: MatchType[] = [
    mk(1, 5, ubR1[0], 'Round 1', 'BO3', 7),
    mk(2, 5, ubR1[1], 'Round 1', 'BO3', 7),
    mk(3, 6, ubR1[2], 'Round 1', 'BO3', 8),
    mk(4, 6, ubR1[3], 'Round 1', 'BO3', 8),
    mk(5, 9, ubR2[0], 'Round 2', 'BO3', 11),
    mk(6, 9, ubR2[1], 'Round 2', 'BO3', 12),
    mk(9, 15, ubFinal, 'UB Final', 'BO5', 14),
    mk(15, null, grandFinal, 'Grand Final', 'BO5'),
  ];

  // Lower bracket: LR1 → LR2 → LB Semi → LB Final → Grand Final
  const lower: MatchType[] = [
    mk(7, 11, lbR1[0], 'LB Round 1', 'BO3'),
    mk(8, 12, lbR1[1], 'LB Round 1', 'BO3'),
    mk(11, 13, lbR2[0], 'LB Round 2', 'BO3'),
    mk(12, 13, lbR2[1], 'LB Round 2', 'BO3'),
    mk(13, 14, lbSemi, 'LB Semi', 'BO5'),
    mk(14, 15, lbFinal, 'LB Final', 'BO5'),
  ];

  return { upper, lower };
}

/* ── Custom Match Component ─────────────────────── */

function PartyRow({ party, isWinner, isLoser, isHovered, onMouseEnter, onMouseLeave }: {
  party: ParticipantType;
  isWinner: boolean;
  isLoser: boolean;
  isHovered: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const isTBD = !party.name || party.name === 'TBD';
  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 8px',
        background: isWinner ? 'rgba(34,197,94,0.15)' : isHovered ? 'rgba(59,130,246,0.08)' : 'transparent',
        opacity: isLoser ? 0.35 : 1,
        transition: 'background 0.15s',
        cursor: 'default',
      }}
    >
      {isTBD ? (
        <>
          <div style={{ width: 14, height: 14, borderRadius: 2, background: '#1f2b42', flexShrink: 0 }} />
          <span style={{ fontSize: 10, color: '#64748b', fontStyle: 'italic' }}>TBD</span>
        </>
      ) : (
        <>
          <img src={getTeamLogo(party.name!)} alt="" style={{ width: 14, height: 14, objectFit: 'contain', flexShrink: 0 }} />
          <span style={{ fontSize: 10, fontWeight: 600, color: isWinner ? '#22c55e' : '#e8ecf1', whiteSpace: 'nowrap' }}>
            {getTeamTag(party.name!)}
          </span>
        </>
      )}
    </div>
  );
}

function CustomMatch({ match, topParty, bottomParty, topWon, bottomWon, topHovered, bottomHovered, onMouseEnter, onMouseLeave }: MatchComponentProps) {
  const format = (match as MatchType & { format?: string }).format || '';

  return (
    <div style={{
      background: '#1a2438',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 6,
      overflow: 'hidden',
      width: '100%',
      fontFamily: "'Inter', -apple-system, sans-serif",
    }}>
      <PartyRow
        party={topParty}
        isWinner={topWon}
        isLoser={bottomWon}
        isHovered={topHovered}
        onMouseEnter={() => onMouseEnter(topParty.id)}
        onMouseLeave={onMouseLeave}
      />
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }} />
      <PartyRow
        party={bottomParty}
        isWinner={bottomWon}
        isLoser={topWon}
        isHovered={bottomHovered}
        onMouseEnter={() => onMouseEnter(bottomParty.id)}
        onMouseLeave={onMouseLeave}
      />
      {format && (
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.08)',
          background: '#1f2b42',
          textAlign: 'center',
          padding: '1px 0',
        }}>
          <span style={{ fontSize: 8, fontWeight: 600, color: '#64748b' }}>{format}</span>
        </div>
      )}
    </div>
  );
}

/* ── Main component ─────────────────────────────── */

interface PlayoffBracketProps {
  matches: BracketMatchData[];
}

const ROUND_LABELS: Record<string, string[]> = {
  upper: ['Round 1', 'Round 2', 'UB Final', 'Semi-Final', 'Grand Final'],
  lower: ['LB Round 1', 'LB Round 2', 'LB Semi', 'LB Final'],
};

export function PlayoffBracket({ matches: rawMatches }: PlayoffBracketProps) {
  const bracketData = useMemo(() => transformBracketData(rawMatches), [rawMatches]);

  return (
    <div>
      <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
        <Swords size={18} className="text-[var(--accent)]" />
        Playoff Bracket
      </h2>

      <div className="card p-5 overflow-x-auto">
        <DoubleEliminationBracket
          matches={bracketData}
          matchComponent={CustomMatch}
          theme={darkTheme}
          options={{
            style: {
              width: 140,
              boxHeight: 75,
              spaceBetweenColumns: 48,
              spaceBetweenRows: 12,
              connectorColor: 'rgba(255,255,255,0.2)',
              connectorColorHighlight: '#3b82f6',
              roundHeader: {
                isShown: true,
                height: 28,
                marginBottom: 8,
                fontSize: 10,
                fontColor: '#94a3b8',
                backgroundColor: '#1a2438',
                fontFamily: "'Inter', sans-serif",
                roundTextGenerator: (round, totalRounds) => {
                  // The library calls this for upper and lower separately
                  // Upper has 5 rounds, lower has 4
                  const labels = totalRounds >= 5 ? ROUND_LABELS.upper : ROUND_LABELS.lower;
                  return labels[round - 1] || `Round ${round}`;
                },
              },
            },
          }}
          svgWrapper={({ children, ...props }) => (
            <svg
              width={props.bracketWidth}
              height={props.bracketHeight}
              viewBox={`0 0 ${props.bracketWidth} ${props.bracketHeight}`}
              style={{ background: 'transparent' }}
            >
              {children}
            </svg>
          )}
        />
      </div>
    </div>
  );
}
