export interface Team {
  name: string;
  wins: number;
}

export interface Match {
  teamA: string;
  teamB: string;
}

export interface SimulationRequest {
  teams: Team[];
  matches: Match[];
  num_simulations: number;
  qualification_cutoff: number;
  random_seed?: number;
}

export interface SimulationResult {
  qualification_probability: Record<string, number>;
  position_distribution: Record<string, number[]>;
  expected_wins: Record<string, number>;
  execution_time_ms: number;
}

export interface SimulationSettings {
  numSimulations: number;
  qualificationCutoff: number;
  format: 'bo1' | 'bo3';
}

export interface ScenarioRequest {
  teams: Team[];
  matches: Match[];
  target_team: string;
  condition: 'misses_playoffs' | 'makes_playoffs';
  num_simulations: number;
  qualification_cutoff: number;
}

export interface KeyMatch {
  teamA: string;
  teamB: string;
  teamA_win_rate: number;
  teamB_win_rate: number;
  impact: number;
}

export interface ScenarioResult {
  target_team: string;
  condition: string;
  scenario_probability: number;
  scenario_count: number;
  total_simulations: number;
  qualification_probability: Record<string, number>;
  position_distribution: Record<string, number[]>;
  expected_wins: Record<string, number>;
  key_matches: KeyMatch[];
  execution_time_ms: number;
}
