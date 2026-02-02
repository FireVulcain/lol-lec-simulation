from fastapi import APIRouter, HTTPException

from models import SimulationRequest, SimulationResult, ScenarioRequest, ScenarioResult
from simulation import run_simulation, run_scenario_simulation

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
        num_simulations=request.num_simulations,
        qualification_cutoff=request.qualification_cutoff
    )

    return result


@router.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "ok"}
