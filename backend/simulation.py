import time
from typing import Optional

import numpy as np

from models import Team, Match, CompletedMatch, SimulationResult, ScenarioResult, KeyMatch, TeamConstraint, ExampleMatchResult, MultiScenarioResult


def _build_h2h_and_wins(
    n_sims: int,
    n_teams: int,
    team_index: dict[str, int],
    initial_wins: np.ndarray,
    completed_matches: list[CompletedMatch],
    remaining_matches: list[Match],
    outcomes: np.ndarray | None,
) -> tuple[np.ndarray, np.ndarray]:
    """
    Build wins array and H2H matrix for all simulations.

    Returns:
        wins: (n_sims, n_teams) int32
        h2h: (n_sims, n_teams, n_teams) int8 where h2h[s,i,j] = wins of i over j in sim s
    """
    wins = np.tile(initial_wins, (n_sims, 1))

    # Build base H2H from completed matches (same for all sims)
    base_h2h = np.zeros((n_teams, n_teams), dtype=np.int8)
    for cm in completed_matches:
        winner_idx = team_index[cm.winner]
        loser = cm.teamB if cm.winner == cm.teamA else cm.teamA
        loser_idx = team_index[loser]
        base_h2h[winner_idx, loser_idx] += 1

    h2h = np.tile(base_h2h, (n_sims, 1, 1))

    # Add simulated match results
    if outcomes is not None and len(remaining_matches) > 0:
        for match_idx, match in enumerate(remaining_matches):
            a_idx = team_index[match.teamA]
            b_idx = team_index[match.teamB]

            a_wins_mask = outcomes[:, match_idx] == 0
            b_wins_mask = ~a_wins_mask

            wins[a_wins_mask, a_idx] += 1
            wins[b_wins_mask, b_idx] += 1

            h2h[a_wins_mask, a_idx, b_idx] += 1
            h2h[b_wins_mask, b_idx, a_idx] += 1

    return wins, h2h


def _compute_positions(
    wins: np.ndarray,
    h2h: np.ndarray,
    n_teams: int,
) -> np.ndarray:
    """
    Compute ranking positions using wins as primary and H2H as tiebreaker.

    Pass 1: Among teams with the same win count, count H2H wins within the
            tie group. This separates e.g. a 5-way tie into sub-groups.
    Pass 2: Among teams still tied (same wins AND same pass-1 H2H count),
            apply direct H2H. This resolves e.g. G2 vs Shifters when both
            had 2 H2H wins in the larger group but G2 beat Shifters directly.
    Pass 3: Strength of victory — sum of final win counts of all beaten
            opponents. Breaks circular H2H ties by rewarding wins against
            stronger teams (e.g. MKOI beat KC at 8 wins → higher score).
    Remaining ties are broken randomly.

    Returns:
        positions: (n_sims, n_teams) where positions[s, team] = rank (0-indexed)
    """
    n_sims = wins.shape[0]

    # Pass 1: H2H wins among all teams with the same total wins
    h2h_count = np.zeros((n_sims, n_teams), dtype=np.int32)
    for i in range(n_teams):
        for j in range(i + 1, n_teams):
            same_wins = wins[:, i] == wins[:, j]
            if not np.any(same_wins):
                continue

            i_won = same_wins & (h2h[:, i, j] > h2h[:, j, i])
            j_won = same_wins & (h2h[:, j, i] > h2h[:, i, j])

            h2h_count[i_won, i] += 1
            h2h_count[j_won, j] += 1

    # Pass 2: Direct H2H between teams still tied (same wins + same h2h_count)
    h2h_direct = np.zeros((n_sims, n_teams), dtype=np.int32)
    for i in range(n_teams):
        for j in range(i + 1, n_teams):
            still_tied = (wins[:, i] == wins[:, j]) & (h2h_count[:, i] == h2h_count[:, j])
            if not np.any(still_tied):
                continue

            i_won = still_tied & (h2h[:, i, j] > h2h[:, j, i])
            j_won = still_tied & (h2h[:, j, i] > h2h[:, i, j])

            h2h_direct[i_won, i] += 1
            h2h_direct[j_won, j] += 1

    # Pass 3: Strength of victory — for each team, sum the final wins of
    # every opponent they beat.  h2h[s,i,j] * wins[s,j] summed over j.
    strength = np.einsum('sij,sj->si', h2h.astype(np.float64), wins.astype(np.float64))

    # Build sort key: wins >> h2h_count >> h2h_direct >> strength >> random
    # Each level's max is smaller than one unit of the level above:
    #   h2h_count  * 0.01    → max 0.11   < 1.0  (one win)
    #   h2h_direct * 0.001   → max 0.011  < 0.01 (one h2h_count unit)
    #   strength   * 0.000005→ max ~0.0006< 0.001(one h2h_direct unit)
    #   noise      * 1e-7    → max ~1e-7  < 5e-6 (min strength gap)
    random_noise = np.random.random((n_sims, n_teams)) * 1e-7
    sort_key = (
        wins.astype(np.float64)
        + h2h_count.astype(np.float64) * 0.01
        + h2h_direct.astype(np.float64) * 0.001
        + strength * 0.000005
        + random_noise
    )

    rankings = np.argsort(-sort_key, axis=1)
    positions = np.argsort(rankings, axis=1)

    return positions


def run_simulation(
    teams: list[Team],
    matches: list[Match],
    completed_matches: list[CompletedMatch] | None = None,
    num_simulations: int = 200000,
    qualification_cutoff: int = 8,
    random_seed: Optional[int] = None
) -> SimulationResult:
    """
    Run Monte Carlo simulation for playoff qualification probabilities.

    Uses vectorized numpy operations to simulate all seasons in parallel.
    Each match outcome is determined by a 50/50 coin flip.
    Ties are broken by head-to-head record, then randomly.
    """
    start_time = time.perf_counter()

    if completed_matches is None:
        completed_matches = []

    if random_seed is not None:
        np.random.seed(random_seed)

    n_teams = len(teams)
    n_sims = num_simulations
    n_matches = len(matches)

    team_names = [t.name for t in teams]
    team_index = {name: i for i, name in enumerate(team_names)}
    initial_wins = np.array([t.wins for t in teams], dtype=np.int32)

    outcomes = None
    if n_matches > 0:
        outcomes = np.random.randint(0, 2, size=(n_sims, n_matches), dtype=np.int8)

    wins, h2h = _build_h2h_and_wins(
        n_sims, n_teams, team_index, initial_wins,
        completed_matches, matches, outcomes,
    )

    positions = _compute_positions(wins, h2h, n_teams)

    position_counts = np.zeros((n_teams, n_teams), dtype=np.int64)
    for team_idx in range(n_teams):
        position_counts[team_idx] = np.bincount(positions[:, team_idx], minlength=n_teams)

    position_distribution = position_counts / n_sims

    qualification_counts = np.sum(positions < qualification_cutoff, axis=0)
    qualification_probability = qualification_counts / n_sims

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
    completed_matches: list[CompletedMatch] | None = None,
    num_simulations: int = 200000,
    qualification_cutoff: int = 8,
) -> ScenarioResult:
    """
    Run simulation and filter results based on a condition for a target team.
    """
    start_time = time.perf_counter()

    if completed_matches is None:
        completed_matches = []

    n_teams = len(teams)
    n_sims = num_simulations
    n_matches = len(matches)

    team_names = [t.name for t in teams]
    team_index = {name: i for i, name in enumerate(team_names)}
    target_idx = team_index[target_team]
    initial_wins = np.array([t.wins for t in teams], dtype=np.int32)

    outcomes = None
    if n_matches > 0:
        outcomes = np.random.randint(0, 2, size=(n_sims, n_matches), dtype=np.int8)

    wins, h2h = _build_h2h_and_wins(
        n_sims, n_teams, team_index, initial_wins,
        completed_matches, matches, outcomes,
    )

    positions = _compute_positions(wins, h2h, n_teams)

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
    if n_matches > 0 and outcomes is not None:
        filtered_outcomes = outcomes[scenario_mask]
        for match_idx, match in enumerate(matches):
            team_a_wins_count = np.sum(filtered_outcomes[:, match_idx] == 0)
            team_a_win_rate = team_a_wins_count / scenario_count
            team_b_win_rate = 1 - team_a_win_rate
            impact = abs(team_a_win_rate - 0.5) + 0.5

            if impact > 0.55:
                key_matches_list.append(KeyMatch(
                    teamA=match.teamA,
                    teamB=match.teamB,
                    teamA_win_rate=float(team_a_win_rate),
                    teamB_win_rate=float(team_b_win_rate),
                    impact=float(impact)
                ))

        key_matches_list.sort(key=lambda x: x.impact, reverse=True)
        key_matches_list = key_matches_list[:10]

    position_counts = np.zeros((n_teams, n_teams), dtype=np.int64)
    for team_idx in range(n_teams):
        position_counts[team_idx] = np.bincount(filtered_positions[:, team_idx], minlength=n_teams)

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


def run_multi_scenario_simulation(
    teams: list[Team],
    matches: list[Match],
    constraints: list[TeamConstraint],
    completed_matches: list[CompletedMatch] | None = None,
    num_simulations: int = 200000,
    qualification_cutoff: int = 8,
) -> MultiScenarioResult:
    """
    Run simulation filtered by multiple team constraints.

    Supports constraining multiple teams to must qualify or must not qualify,
    and returns an example set of match results that satisfies all constraints.
    """
    start_time = time.perf_counter()

    if completed_matches is None:
        completed_matches = []

    n_teams = len(teams)
    n_sims = num_simulations
    n_matches = len(matches)

    team_names = [t.name for t in teams]
    team_index = {name: i for i, name in enumerate(team_names)}
    initial_wins = np.array([t.wins for t in teams], dtype=np.int32)

    outcomes = None
    if n_matches > 0:
        outcomes = np.random.randint(0, 2, size=(n_sims, n_matches), dtype=np.int8)

    wins, h2h = _build_h2h_and_wins(
        n_sims, n_teams, team_index, initial_wins,
        completed_matches, matches, outcomes,
    )

    positions = _compute_positions(wins, h2h, n_teams)

    # Build scenario mask from all constraints
    scenario_mask = np.ones(n_sims, dtype=bool)
    for constraint in constraints:
        c_idx = team_index[constraint.team]
        team_positions = positions[:, c_idx]
        if constraint.condition == "must_qualify":
            scenario_mask &= (team_positions < qualification_cutoff)
        else:
            scenario_mask &= (team_positions >= qualification_cutoff)

    scenario_count = int(np.sum(scenario_mask))

    if scenario_count == 0:
        execution_time = (time.perf_counter() - start_time) * 1000
        return MultiScenarioResult(
            constraints=constraints,
            scenario_probability=0.0,
            scenario_count=0,
            total_simulations=n_sims,
            qualification_probability={name: 0.0 for name in team_names},
            position_distribution={name: [0.0] * n_teams for name in team_names},
            expected_wins={name: 0.0 for name in team_names},
            key_matches=[],
            example_scenario=[],
            execution_time_ms=round(execution_time, 2)
        )

    filtered_positions = positions[scenario_mask]
    filtered_wins = wins[scenario_mask]

    # Build example scenario from the first matching simulation
    example_scenario = []
    if outcomes is not None and n_matches > 0:
        matching_indices = np.where(scenario_mask)[0]
        example_idx = matching_indices[0]
        for match_idx, match in enumerate(matches):
            winner = match.teamA if outcomes[example_idx, match_idx] == 0 else match.teamB
            example_scenario.append(ExampleMatchResult(
                teamA=match.teamA,
                teamB=match.teamB,
                winner=winner
            ))

    # Analyze key match outcomes
    key_matches_list = []
    if outcomes is not None and n_matches > 0:
        filtered_outcomes = outcomes[scenario_mask]
        for match_idx, match in enumerate(matches):
            team_a_wins_count = np.sum(filtered_outcomes[:, match_idx] == 0)
            team_a_win_rate = team_a_wins_count / scenario_count
            team_b_win_rate = 1 - team_a_win_rate
            impact = abs(team_a_win_rate - 0.5) + 0.5

            if impact > 0.55:
                key_matches_list.append(KeyMatch(
                    teamA=match.teamA,
                    teamB=match.teamB,
                    teamA_win_rate=float(team_a_win_rate),
                    teamB_win_rate=float(team_b_win_rate),
                    impact=float(impact)
                ))

        key_matches_list.sort(key=lambda x: x.impact, reverse=True)
        key_matches_list = key_matches_list[:10]

    position_counts = np.zeros((n_teams, n_teams), dtype=np.int64)
    for team_idx in range(n_teams):
        position_counts[team_idx] = np.bincount(filtered_positions[:, team_idx], minlength=n_teams)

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

    return MultiScenarioResult(
        constraints=constraints,
        scenario_probability=scenario_count / n_sims,
        scenario_count=scenario_count,
        total_simulations=n_sims,
        qualification_probability=qualification_prob_dict,
        position_distribution=position_dist_dict,
        expected_wins=expected_wins_dict,
        key_matches=key_matches_list,
        example_scenario=example_scenario,
        execution_time_ms=round(execution_time, 2)
    )
