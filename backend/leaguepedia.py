import time
import threading
from collections import defaultdict

from mwrogue.esports_client import EsportsClient

from models import Team, Match, CompletedMatch

# Simple in-memory cache
_cache: dict[str, tuple[float, dict]] = {}
CACHE_TTL = 3600  # 1 hour

# Shared client + lock to avoid concurrent requests hitting rate limits
_client: EsportsClient | None = None
_lock = threading.Lock()
_last_query_time: float = 0.0
_MIN_QUERY_INTERVAL = 3.0  # seconds between Leaguepedia requests

DEFAULT_OVERVIEW_PAGE = "LEC/2026 Season/Versus Season"


def _get_client() -> EsportsClient:
    global _client
    if _client is None:
        _client = EsportsClient("lol")
    return _client


def _query(overview_page: str) -> list[dict]:
    """Run a Cargo query under the shared lock with rate-limit spacing."""
    global _last_query_time
    with _lock:
        # Enforce minimum interval between queries to avoid rate limits
        elapsed = time.time() - _last_query_time
        if elapsed < _MIN_QUERY_INTERVAL:
            time.sleep(_MIN_QUERY_INTERVAL - elapsed)

        site = _get_client()
        result = site.cargo_client.query(
            tables="MatchSchedule",
            fields="Team1, Team2, Winner, DateTime_UTC, Tab, MatchDay",
            where=f'OverviewPage="{overview_page}"',
            limit=200,
            order_by="DateTime_UTC",
        )
        _last_query_time = time.time()
        return result


def fetch_matches(overview_page: str = DEFAULT_OVERVIEW_PAGE) -> dict:
    """
    Fetch all matches for a tournament from Leaguepedia.

    Returns dict with:
        teams: list[Team]
        completed_matches: list[CompletedMatch]
        upcoming_matches: list[Match]
    """
    now = time.time()
    if overview_page in _cache:
        cached_time, cached_data = _cache[overview_page]
        if now - cached_time < CACHE_TTL:
            return cached_data

    response = _query(overview_page)

    completed_matches: list[CompletedMatch] = []
    upcoming_matches: list[Match] = []
    wins: dict[str, int] = defaultdict(int)
    all_teams: set[str] = set()

    for row in response:
        team1 = row["Team1"]
        team2 = row["Team2"]
        winner_flag = row["Winner"]
        tab = row.get("Tab", "")
        match_day = row.get("MatchDay", "")

        all_teams.add(team1)
        all_teams.add(team2)

        day_label = f"{tab} D{match_day}" if tab and match_day else ""

        if winner_flag and winner_flag in ("1", "2"):
            winner = team1 if winner_flag == "1" else team2
            completed_matches.append(
                CompletedMatch(teamA=team1, teamB=team2, winner=winner, day=day_label)
            )
            wins[winner] += 1
        else:
            upcoming_matches.append(
                Match(teamA=team1, teamB=team2, day=day_label)
            )

    teams = [
        Team(name=name, wins=wins.get(name, 0))
        for name in sorted(all_teams, key=lambda n: -wins.get(n, 0))
    ]

    result = {
        "teams": teams,
        "completed_matches": completed_matches,
        "upcoming_matches": upcoming_matches,
    }

    _cache[overview_page] = (now, result)
    return result


def fetch_bracket(overview_page: str = "LEC/2026 Season/Versus Playoffs") -> list[dict]:
    """
    Fetch all playoff matches in schedule order with round info.
    Returns a flat list of matches suitable for bracket display.
    """
    cache_key = f"bracket:{overview_page}"
    now = time.time()
    if cache_key in _cache:
        cached_time, cached_data = _cache[cache_key]
        if now - cached_time < CACHE_TTL:
            return cached_data

    response = _query(overview_page)

    matches = []
    for row in response:
        team1 = row["Team1"] or None
        team2 = row["Team2"] or None
        if team1 == "TBD":
            team1 = None
        if team2 == "TBD":
            team2 = None
        winner_flag = row["Winner"]
        tab = row.get("Tab", "")

        winner = None
        if winner_flag == "1" and team1:
            winner = team1
        elif winner_flag == "2" and team2:
            winner = team2

        matches.append({
            "teamA": team1,
            "teamB": team2,
            "winner": winner,
            "round": tab,
            "date": row.get("DateTime UTC") or row.get("DateTime_UTC") or "",
        })

    _cache[cache_key] = (now, matches)
    return matches
