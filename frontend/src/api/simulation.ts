import axios from 'axios';
import type { Team, Match, CompletedMatch, SimulationRequest, SimulationResult, ScenarioRequest, ScenarioResult, MultiScenarioRequest, MultiScenarioResult } from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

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
  return response.data;
}

export interface BracketMatchData {
  teamA: string | null;
  teamB: string | null;
  winner: string | null;
  round: string;
}

export interface BracketResponse {
  matches: BracketMatchData[];
}

export async function fetchPlayoffBracket(): Promise<BracketResponse> {
  const response = await api.get<BracketResponse>('/playoff-bracket');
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
