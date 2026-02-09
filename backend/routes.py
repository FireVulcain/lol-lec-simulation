from fastapi import APIRouter, HTTPException, Query

from models import SimulationRequest, SimulationResult, ScenarioRequest, ScenarioResult, MultiScenarioRequest, MultiScenarioResult
from simulation import run_simulation, run_scenario_simulation, run_multi_scenario_simulation
from leaguepedia import fetch_matches, fetch_bracket, DEFAULT_OVERVIEW_PAGE

router = APIRouter()


@router.post("/simulate", response_model=SimulationResult)
async def simulate(request: SimulationRequest) -> SimulationResult:
    """
    Run Monte Carlo simulation for LEC playoff qualification.

    Simulates the remaining season with 50/50 match outcomes
    and returns qualification probabilities and position distributions.
    """
    if len(request.teams) < 2:
        raise HTTPException(
            status_code=400,
            detail="At least 2 teams are required"
        )

    if request.qualification_cutoff > len(request.teams):
        raise HTTPException(
            status_code=400,
            detail="Qualification cutoff cannot exceed number of teams"
        )

    team_names = {t.name for t in request.teams}
    for match in request.matches:
        if match.teamA not in team_names:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown team in match: {match.teamA}"
            )
        if match.teamB not in team_names:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown team in match: {match.teamB}"
            )
        if match.teamA == match.teamB:
            raise HTTPException(
                status_code=400,
                detail=f"Team cannot play against itself: {match.teamA}"
            )

    result = run_simulation(
        teams=request.teams,
        matches=request.matches,
        completed_matches=request.completed_matches,
        num_simulations=request.num_simulations,
        qualification_cutoff=request.qualification_cutoff,
        random_seed=request.random_seed
    )

    return result


@router.post("/scenario", response_model=ScenarioResult)
async def scenario(request: ScenarioRequest) -> ScenarioResult:
    """
    Run simulation filtered by a specific scenario condition.

    Returns statistics for simulations where the target team
    either misses or makes playoffs.
    """
    if len(request.teams) < 2:
        raise HTTPException(
            status_code=400,
            detail="At least 2 teams are required"
        )

    team_names = {t.name for t in request.teams}
    if request.target_team not in team_names:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown target team: {request.target_team}"
        )

    if request.condition not in ["misses_playoffs", "makes_playoffs"]:
        raise HTTPException(
            status_code=400,
            detail="Condition must be 'misses_playoffs' or 'makes_playoffs'"
        )

    for match in request.matches:
        if match.teamA not in team_names or match.teamB not in team_names:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown team in match"
            )

    result = run_scenario_simulation(
        teams=request.teams,
        matches=request.matches,
        target_team=request.target_team,
        condition=request.condition,
        completed_matches=request.completed_matches,
        num_simulations=request.num_simulations,
        qualification_cutoff=request.qualification_cutoff
    )

    return result


@router.post("/multi-scenario", response_model=MultiScenarioResult)
async def multi_scenario(request: MultiScenarioRequest) -> MultiScenarioResult:
    """
    Run simulation filtered by multiple team constraints.

    Returns statistics and an example scenario for simulations where
    all constraints are satisfied simultaneously.
    """
    if len(request.teams) < 2:
        raise HTTPException(
            status_code=400,
            detail="At least 2 teams are required"
        )

    team_names = {t.name for t in request.teams}
    for constraint in request.constraints:
        if constraint.team not in team_names:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown team in constraint: {constraint.team}"
            )
        if constraint.condition not in ["must_qualify", "must_not_qualify"]:
            raise HTTPException(
                status_code=400,
                detail="Constraint condition must be 'must_qualify' or 'must_not_qualify'"
            )

    for match in request.matches:
        if match.teamA not in team_names or match.teamB not in team_names:
            raise HTTPException(
                status_code=400,
                detail="Unknown team in match"
            )

    result = run_multi_scenario_simulation(
        teams=request.teams,
        matches=request.matches,
        constraints=request.constraints,
        completed_matches=request.completed_matches,
        num_simulations=request.num_simulations,
        qualification_cutoff=request.qualification_cutoff
    )

    return result


@router.get("/matches")
async def get_matches(
    tournament: str = Query(default=DEFAULT_OVERVIEW_PAGE, description="Leaguepedia overview page")
):
    """
    Fetch match data from Leaguepedia for a given tournament.

    Returns teams with current wins, completed match results, and upcoming matches.
    """
    try:
        data = fetch_matches(tournament)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to fetch from Leaguepedia: {e}")

    return {
        "teams": [{"name": t.name, "wins": t.wins} for t in data["teams"]],
        "completed_matches": [
            {"teamA": m.teamA, "teamB": m.teamB, "winner": m.winner, "day": m.day}
            for m in data["completed_matches"]
        ],
        "upcoming_matches": [
            {"teamA": m.teamA, "teamB": m.teamB, "day": m.day}
            for m in data["upcoming_matches"]
        ],
    }


@router.get("/playoff-bracket")
async def get_playoff_bracket(
    tournament: str = Query(default="LEC/2026 Season/Versus Playoffs", description="Leaguepedia playoffs overview page")
):
    """Fetch playoff bracket data from Leaguepedia."""
    try:
        matches = fetch_bracket(tournament)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to fetch from Leaguepedia: {e}")
    return {"matches": matches}


@router.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "ok"}
