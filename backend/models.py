from pydantic import BaseModel, Field
from typing import Optional


class Team(BaseModel):
    name: str
    wins: int = Field(ge=0, description="Current number of wins")


class Match(BaseModel):
    teamA: str
    teamB: str


class SimulationRequest(BaseModel):
    teams: list[Team]
    matches: list[Match]
    num_simulations: int = Field(
        default=200000,
        ge=1000,
        le=1000000,
        description="Number of Monte Carlo simulations to run"
    )
    qualification_cutoff: int = Field(
        default=8,
        ge=1,
        description="Top X teams qualify for playoffs"
    )
    random_seed: Optional[int] = Field(
        default=None,
        description="Optional seed for reproducible results"
    )


class SimulationResult(BaseModel):
    qualification_probability: dict[str, float]
    position_distribution: dict[str, list[float]]
    expected_wins: dict[str, float]
    execution_time_ms: float


class ScenarioRequest(BaseModel):
    teams: list[Team]
    matches: list[Match]
    target_team: str = Field(description="Team to analyze scenario for")
    condition: str = Field(
        default="misses_playoffs",
        description="Condition: 'misses_playoffs' or 'makes_playoffs'"
    )
    num_simulations: int = Field(default=200000, ge=1000, le=1000000)
    qualification_cutoff: int = Field(default=8, ge=1)


class KeyMatch(BaseModel):
    teamA: str
    teamB: str
    teamA_win_rate: float = Field(description="Rate at which teamA wins in this scenario")
    teamB_win_rate: float = Field(description="Rate at which teamB wins in this scenario")
    impact: float = Field(description="How skewed this match is (0.5 = neutral, 1.0 = always same winner)")


class ScenarioResult(BaseModel):
    target_team: str
    condition: str
    scenario_probability: float
    scenario_count: int
    total_simulations: int
    qualification_probability: dict[str, float]
    position_distribution: dict[str, list[float]]
    expected_wins: dict[str, float]
    key_matches: list[KeyMatch] = Field(default_factory=list, description="Matches with significant outcome bias in this scenario")
    execution_time_ms: float
