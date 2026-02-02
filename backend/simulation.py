import time
from typing import Optional

import numpy as np

from models import Team, Match, SimulationResult, ScenarioResult, KeyMatch


def run_simulation(
    teams: list[Team],
    matches: list[Match],
    num_simulations: int = 200000,
    qualification_cutoff: int = 8,
    random_seed: Optional[int] = None
) -> SimulationResult:
    """
    Run Monte Carlo simulation for playoff qualification probabilities.

    Uses vectorized numpy operations to simulate all seasons in parallel.
    Each match outcome is determined by a 50/50 coin flip.
    Ties are broken randomly.

    Args:
        teams: List of teams with current win counts
        matches: List of remaining matches to simulate
        num_simulations: Number of Monte Carlo iterations
        qualification_cutoff: Top X teams qualify for playoffs
        random_seed: Optional seed for reproducible results

    Returns:
        SimulationResult with qualification probabilities and position distributions
    """
    start_time = time.perf_counter()

    if random_seed is not None:
        np.random.seed(random_seed)

    n_teams = len(teams)
    n_sims = num_simulations
    n_matches = len(matches)

    team_names = [t.name for t in teams]
    team_index = {name: i for i, name in enumerate(team_names)}

    initial_wins = np.array([t.wins for t in teams], dtype=np.int32)
    wins = np.tile(initial_wins, (n_sims, 1))

    if n_matches > 0:
        outcomes = np.random.randint(0, 2, size=(n_sims, n_matches), dtype=np.int8)

        for match_idx, match in enumerate(matches):
            team_a_idx = team_index[match.teamA]
            team_b_idx = team_index[match.teamB]

            team_a_wins = (outcomes[:, match_idx] == 0).astype(np.int32)
            team_b_wins = (outcomes[:, match_idx] == 1).astype(np.int32)

            wins[:, team_a_idx] += team_a_wins
            wins[:, team_b_idx] += team_b_wins

    tiebreaker_noise = np.random.random((n_sims, n_teams)) * 0.001
    wins_with_noise = wins.astype(np.float64) + tiebreaker_noise

    rankings = np.argsort(-wins_with_noise, axis=1)

    positions = np.zeros_like(rankings)
    for sim_idx in range(n_sims):
        positions[sim_idx, rankings[sim_idx]] = np.arange(n_teams)

    position_counts = np.zeros((n_teams, n_teams), dtype=np.int64)
    for team_idx in range(n_teams):
        team_positions = positions[:, team_idx]
        for pos in range(n_teams):
            position_counts[team_idx, pos] = np.sum(team_positions == pos)

    position_distribution = position_counts / n_sims

    qualification_counts = np.sum(positions < qualification_cutoff, axis=0)
    qualification_probability = qualification_counts / n_sims

    expected_wins_arr = np.mean(wins, axis=1)
    expected_wins_per_team = np.mean(wins, axis=0)

    qualification_prob_dict = {
        team_names[i]: float(qualification_probability[i])
        for i in range(n_teams)
    }

    position_dist_dict = {
        team_names[i]: [float(position_distribution[i, pos]) for pos in range(n_teams)]
        for i in range(n_teams)
    }

    expected_wins_dict = {
        team_names[i]: float(expected_wins_per_team[i])
        for i in range(n_teams)
    }

    execution_time = (time.perf_counter() - start_time) * 1000

    return SimulationResult(
        qualification_probability=qualification_prob_dict,
        position_distribution=position_dist_dict,
        expected_wins=expected_wins_dict,
        execution_time_ms=round(execution_time, 2)
    )


def run_scenario_simulation(
    teams: list[Team],
    matches: list[Match],
    target_team: str,
    condition: str = "misses_playoffs",
    num_simulations: int = 200000,
    qualification_cutoff: int = 8,
) -> ScenarioResult:
    """
    Run simulation and filter results based on a condition for a target team.

    Args:
        teams: List of teams with current win counts
        matches: List of remaining matches to simulate
        target_team: Team to analyze
        condition: 'misses_playoffs' or 'makes_playoffs'
        num_simulations: Number of Monte Carlo iterations
        qualification_cutoff: Top X teams qualify for playoffs

    Returns:
        ScenarioResult with statistics for the filtered scenarios
    """
    start_time = time.perf_counter()

    n_teams = len(teams)
    n_sims = num_simulations
    n_matches = len(matches)

    team_names = [t.name for t in teams]
    team_index = {name: i for i, name in enumerate(team_names)}
    target_idx = team_index[target_team]

    initial_wins = np.array([t.wins for t in teams], dtype=np.int32)
    wins = np.tile(initial_wins, (n_sims, 1))

    if n_matches > 0:
        outcomes = np.random.randint(0, 2, size=(n_sims, n_matches), dtype=np.int8)

        for match_idx, match in enumerate(matches):
            team_a_idx = team_index[match.teamA]
            team_b_idx = team_index[match.teamB]

            team_a_wins = (outcomes[:, match_idx] == 0).astype(np.int32)
            team_b_wins = (outcomes[:, match_idx] == 1).astype(np.int32)

            wins[:, team_a_idx] += team_a_wins
            wins[:, team_b_idx] += team_b_wins

    tiebreaker_noise = np.random.random((n_sims, n_teams)) * 0.001
    wins_with_noise = wins.astype(np.float64) + tiebreaker_noise

    rankings = np.argsort(-wins_with_noise, axis=1)

    positions = np.zeros_like(rankings)
    for sim_idx in range(n_sims):
        positions[sim_idx, rankings[sim_idx]] = np.arange(n_teams)

    target_positions = positions[:, target_idx]
    if condition == "misses_playoffs":
        scenario_mask = target_positions >= qualification_cutoff
    else:
        scenario_mask = target_positions < qualification_cutoff

    scenario_count = int(np.sum(scenario_mask))

    if scenario_count == 0:
        execution_time = (time.perf_counter() - start_time) * 1000
        return ScenarioResult(
            target_team=target_team,
            condition=condition,
            scenario_probability=0.0,
            scenario_count=0,
            total_simulations=n_sims,
            qualification_probability={name: 0.0 for name in team_names},
            position_distribution={name: [0.0] * n_teams for name in team_names},
            expected_wins={name: 0.0 for name in team_names},
            key_matches=[],
            execution_time_ms=round(execution_time, 2)
        )

    filtered_positions = positions[scenario_mask]
    filtered_wins = wins[scenario_mask]

    # Analyze key match outcomes in the filtered scenarios
    key_matches_list = []
    if n_matches > 0:
        filtered_outcomes = outcomes[scenario_mask]
        for match_idx, match in enumerate(matches):
            team_a_wins_count = np.sum(filtered_outcomes[:, match_idx] == 0)
            team_a_win_rate = team_a_wins_count / scenario_count
            team_b_win_rate = 1 - team_a_win_rate
            # Impact measures how far from 50/50 this match is
            impact = abs(team_a_win_rate - 0.5) + 0.5

            # Only include matches with significant skew (>55% one way)
            if impact > 0.55:
                key_matches_list.append(KeyMatch(
                    teamA=match.teamA,
                    teamB=match.teamB,
                    teamA_win_rate=float(team_a_win_rate),
                    teamB_win_rate=float(team_b_win_rate),
                    impact=float(impact)
                ))

        # Sort by impact (most impactful first)
        key_matches_list.sort(key=lambda x: x.impact, reverse=True)
        # Keep top 10 most impactful matches
        key_matches_list = key_matches_list[:10]

    position_counts = np.zeros((n_teams, n_teams), dtype=np.int64)
    for team_idx in range(n_teams):
        team_positions = filtered_positions[:, team_idx]
        for pos in range(n_teams):
            position_counts[team_idx, pos] = np.sum(team_positions == pos)

    position_distribution = position_counts / scenario_count

    qualification_counts = np.sum(filtered_positions < qualification_cutoff, axis=0)
    qualification_probability = qualification_counts / scenario_count

    expected_wins_per_team = np.mean(filtered_wins, axis=0)

    qualification_prob_dict = {
        team_names[i]: float(qualification_probability[i])
        for i in range(n_teams)
    }

    position_dist_dict = {
        team_names[i]: [float(position_distribution[i, pos]) for pos in range(n_teams)]
        for i in range(n_teams)
    }

    expected_wins_dict = {
        team_names[i]: float(expected_wins_per_team[i])
        for i in range(n_teams)
    }

    execution_time = (time.perf_counter() - start_time) * 1000

    return ScenarioResult(
        target_team=target_team,
        condition=condition,
        scenario_probability=scenario_count / n_sims,
        scenario_count=scenario_count,
        total_simulations=n_sims,
        qualification_probability=qualification_prob_dict,
        position_distribution=position_dist_dict,
        expected_wins=expected_wins_dict,
        key_matches=key_matches_list,
        execution_time_ms=round(execution_time, 2)
    )
