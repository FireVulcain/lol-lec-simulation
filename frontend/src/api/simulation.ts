import axios from 'axios';
import type { SimulationRequest, SimulationResult, ScenarioRequest, ScenarioResult } from '../types';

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

export async function healthCheck(): Promise<boolean> {
  try {
    const response = await api.get('/health');
    return response.data.status === 'ok';
  } catch {
    return false;
  }
}
