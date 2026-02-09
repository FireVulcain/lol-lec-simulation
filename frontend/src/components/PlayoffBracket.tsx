import { useState, useEffect, type ReactNode } from 'react';
import { Swords, Loader2 } from 'lucide-react';
import { fetchPlayoffBracket, type BracketMatchData } from '../api/simulation';
import { getTeamTag, getTeamLogo } from '../utils/teamTags';

/* ── Data types ─────────────────────────────────────── */

interface BracketMatch {
  teamA: string | null;
  teamB: string | null;
  winner: string | null;
  format: string;
}

interface ParsedBracket {
  upperR1: BracketMatch[];   // 4
  upperR2: BracketMatch[];   // 2
  upperFinal: BracketMatch;  // Round 4, match 1
  lowerR1: BracketMatch[];   // 2
  lowerR2: BracketMatch[];   // 2
  lowerSemi: BracketMatch;   // Round 3
  lowerFinal: BracketMatch;  // Round 4, match 2
  grandFinal: BracketMatch;  // Finals
}

const empty = (fmt: string): BracketMatch => ({ teamA: null, teamB: null, winner: null, format: fmt });

function parseBracket(raw: BracketMatchData[]): ParsedBracket {
  const rounds: Record<string, BracketMatchData[]> = {};
  for (const m of raw) {
    const r = m.round || 'Unknown';
    (rounds[r] ??= []).push(m);
  }

  const r1 = rounds['Round 1'] ?? [];
  const r2 = rounds['Round 2'] ?? [];
  const r3 = rounds['Round 3'] ?? [];
  const r4 = rounds['Round 4'] ?? [];
  const finals = rounds['Finals'] ?? [];

  const toMatch = (d: BracketMatchData | undefined, fmt: string): BracketMatch =>
    d ? { teamA: d.teamA, teamB: d.teamB, winner: d.winner, format: fmt } : empty(fmt);

  // R1 schedule order: [0]=2v7, [1]=3v6, [2]=4v5, [3]=1v8, [4]=LR1a, [5]=LR1b
  // Bracket visual order (top→bottom): 1v8, 4v5, 2v7, 3v6
  const upperR1Raw = r1.slice(0, 4);
  const upperR1Reordered = upperR1Raw.length === 4
    ? [upperR1Raw[3], upperR1Raw[2], upperR1Raw[0], upperR1Raw[1]]
    : upperR1Raw;

  return {
    upperR1: upperR1Reordered.map(m => toMatch(m, 'BO3')),
    upperR2: [toMatch(r2[0], 'BO3'), toMatch(r2[1], 'BO3')],
    upperFinal: toMatch(r4[0], 'BO5'),
    lowerR1: [toMatch(r1[4], 'BO3'), toMatch(r1[5], 'BO3')],
    lowerR2: [toMatch(r2[2], 'BO3'), toMatch(r2[3], 'BO3')],
    lowerSemi: toMatch(r3[0], 'BO5'),
    lowerFinal: toMatch(r4[1], 'BO5'),
    grandFinal: toMatch(finals[0], 'BO5'),
  };
}

/* ── Sub-components ─────────────────────────────────── */

function TeamSlot({ team, isWinner, isLoser }: { team: string | null; isWinner: boolean; isLoser: boolean }) {
  if (!team) {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1.5">
        <div className="w-4 h-4 rounded bg-[var(--bg-elevated)] flex-shrink-0" />
        <span className="text-[11px] text-[var(--text-muted)] italic">TBD</span>
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 transition-colors ${isWinner ? 'bg-[var(--green-muted)]' : ''} ${isLoser ? 'opacity-35' : ''}`}>
      <img src={getTeamLogo(team)} alt={team} className="w-4 h-4 object-contain flex-shrink-0" />
      <span className={`text-[11px] font-semibold whitespace-nowrap ${isWinner ? 'text-[var(--green)]' : 'text-[var(--text-primary)]'}`}>
        {getTeamTag(team)}
      </span>
    </div>
  );
}

function MatchCard({ match, label }: { match: BracketMatch; label?: string }) {
  const has = match.winner !== null;
  return (
    <div className="flex flex-col items-center flex-shrink-0">
      {label && <span className="text-[9px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1">{label}</span>}
      <div className="rounded-md bg-[var(--bg-surface)] border border-[var(--border)] overflow-hidden w-[100px]">
        <TeamSlot team={match.teamA} isWinner={has && match.winner === match.teamA} isLoser={has && match.winner !== match.teamA} />
        <div className="border-t border-[var(--border)]" />
        <TeamSlot team={match.teamB} isWinner={has && match.winner === match.teamB} isLoser={has && match.winner !== match.teamB} />
        <div className="flex justify-center py-0.5 bg-[var(--bg-elevated)] border-t border-[var(--border)]">
          <span className="text-[9px] font-semibold text-[var(--text-muted)]">{match.format}</span>
        </div>
      </div>
    </div>
  );
}

/** ] bracket connector merging two seeds into one */
function Connector() {
  return (
    <div className="flex flex-col self-stretch w-5 flex-shrink-0">
      <div className="flex-1 border-t-2 border-r-2 border-[var(--border-hover)] rounded-tr-sm" />
      <div className="flex-1 border-b-2 border-r-2 border-[var(--border-hover)] rounded-br-sm" />
    </div>
  );
}

function HLine() {
  return <div className="w-4 border-t-2 border-[var(--border-hover)] flex-shrink-0 self-center" />;
}

/** Recursive bracket tree node */
function BracketNode({ match, seedA, seedB, label }: {
  match: BracketMatch;
  seedA?: ReactNode;
  seedB?: ReactNode;
  label?: string;
}) {
  const hasSources = !!(seedA || seedB);
  return (
    <div className="flex items-center">
      {hasSources && (
        <>
          <div className="flex flex-col gap-2">
            {seedA}
            {seedB}
          </div>
          <Connector />
          <HLine />
        </>
      )}
      <MatchCard match={match} label={label} />
    </div>
  );
}

/* ── Main component ─────────────────────────────────── */

export function PlayoffBracket() {
  const [bracket, setBracket] = useState<ParsedBracket | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchPlayoffBracket();
        if (!cancelled) setBracket(parseBracket(data.matches));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load playoff data');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="mb-8 animate-fade-in">
      <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
        <Swords size={18} className="text-[var(--accent)]" />
        Playoff Bracket
      </h2>

      {isLoading && (
        <div className="card p-8 flex items-center justify-center gap-2">
          <Loader2 size={16} className="animate-spin text-[var(--accent)]" />
          <span className="text-sm text-[var(--text-secondary)]">Loading bracket...</span>
        </div>
      )}

      {error && (
        <div className="card p-4">
          <p className="text-sm text-[var(--text-muted)]">{error}</p>
        </div>
      )}

      {bracket && (
        <div className="card p-5 overflow-x-auto">
          {/* ── UPPER BRACKET ── */}
          <div className="mb-3">
            <span className="text-[11px] font-semibold text-[var(--accent)] uppercase tracking-wider">Winners Bracket</span>
          </div>
          <div className="mb-8">
            <BracketNode
              match={bracket.upperFinal}
              label="UB Final"
              seedA={
                <BracketNode
                  match={bracket.upperR2[0]}
                  seedA={<MatchCard match={bracket.upperR1[0]} />}
                  seedB={<MatchCard match={bracket.upperR1[1]} />}
                />
              }
              seedB={
                <BracketNode
                  match={bracket.upperR2[1]}
                  seedA={<MatchCard match={bracket.upperR1[2]} />}
                  seedB={<MatchCard match={bracket.upperR1[3]} />}
                />
              }
            />
          </div>

          {/* ── GRAND FINAL ── */}
          <div className="mb-8 flex items-center justify-center gap-6">
            <div className="flex-1 h-px bg-[var(--border)]" />
            <MatchCard match={bracket.grandFinal} label="Grand Final" />
            <div className="flex-1 h-px bg-[var(--border)]" />
          </div>

          {/* ── LOWER BRACKET ── */}
          <div className="mb-3">
            <span className="text-[11px] font-semibold text-[var(--red)] uppercase tracking-wider">Losers Bracket</span>
          </div>
          <div className="flex items-center gap-0">
            {/* LR1 → LR2 */}
            <BracketNode
              match={bracket.lowerR2[0]}
              seedA={<MatchCard match={bracket.lowerR1[0]} />}
              seedB={
                <div className="w-[100px] flex-shrink-0 flex items-center justify-center">
                  <span className="text-[10px] text-[var(--text-muted)] italic">UB R2 loser</span>
                </div>
              }
            />
            <div className="mx-1" />
            <BracketNode
              match={bracket.lowerR2[1]}
              seedA={<MatchCard match={bracket.lowerR1[1]} />}
              seedB={
                <div className="w-[100px] flex-shrink-0 flex items-center justify-center">
                  <span className="text-[10px] text-[var(--text-muted)] italic">UB R2 loser</span>
                </div>
              }
            />
          </div>

          <div className="flex items-center gap-0 mt-4">
            {/* LR2 winners → LB Semi → LB Final */}
            <BracketNode
              match={bracket.lowerFinal}
              label="LB Final"
              seedA={
                <BracketNode
                  match={bracket.lowerSemi}
                  label="LB Semi"
                />
              }
              seedB={
                <div className="w-[100px] flex-shrink-0 flex items-center justify-center">
                  <span className="text-[10px] text-[var(--text-muted)] italic">UB Final loser</span>
                </div>
              }
            />
          </div>

          {/* ── Round labels ── */}
          <div className="mt-6 pt-3 border-t border-[var(--border)] flex justify-between px-2">
            {['Round 1', 'Round 2', 'UB Final / LB Semi', 'LB Final', 'Grand Final'].map(label => (
              <span key={label} className="text-[10px] text-[var(--text-muted)] font-medium">{label}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
