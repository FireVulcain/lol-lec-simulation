import axios from 'axios';
import type { Team, Match, CompletedMatch, SimulationRequest, SimulationResult, ScenarioRequest, ScenarioResult, MultiScenarioRequest, MultiScenarioResult } from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* ── localStorage cache ─────────────────────────────── */

const CACHE_VERSION = 2; // bump to invalidate old cache entries
const CACHE_PREFIX = `lec-predictor:v${CACHE_VERSION}:`;
const CACHE_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

function readCache<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch { /* localStorage full or unavailable */ }
}

export function getCached<T>(key: string): { data: T; stale: boolean } | null {
  const entry = readCache<T>(key);
  if (!entry) return null;
  return { data: entry.data, stale: Date.now() - entry.timestamp > CACHE_MAX_AGE_MS };
}

export async function runSimulation(request: SimulationRequest): Promise<SimulationResult> {
  const response = await api.post<SimulationResult>('/simulate', request);
  return response.data;
}

export async function runScenario(request: ScenarioRequest): Promise<ScenarioResult> {
  const response = await api.post<ScenarioResult>('/scenario', request);
  return response.data;
}

export async function runMultiScenario(request: MultiScenarioRequest): Promise<MultiScenarioResult> {
  const response = await api.post<MultiScenarioResult>('/multi-scenario', request);
  return response.data;
}

export interface MatchesResponse {
  teams: Team[];
  completed_matches: CompletedMatch[];
  upcoming_matches: Match[];
}

export async function fetchMatches(tournament?: string): Promise<MatchesResponse> {
  const params = tournament ? { tournament } : {};
  const response = await api.get<MatchesResponse>('/matches', { params });
  writeCache('matches', response.data);
  return response.data;
}

export interface BracketMatchData {
  teamA: string | null;
  teamB: string | null;
  winner: string | null;
  round: string;
  date?: string;
}

export interface BracketResponse {
  matches: BracketMatchData[];
}

export async function fetchPlayoffBracket(): Promise<BracketResponse> {
  const response = await api.get<BracketResponse>('/playoff-bracket');
  writeCache('bracket', response.data);
  return response.data;
}

export async function healthCheck(): Promise<boolean> {
  try {
    const response = await api.get('/health');
    return response.data.status === 'ok';
  } catch {
    return false;
  }
}
