// LEC 2026 team name to tag mapping
const TEAM_TAGS: Record<string, string> = {
    "Karmine Corp": "KC",
    GIANTX: "GX",
    "Movistar KOI": "KOI",
    "Natus Vincere": "NAVI",
    "Team Vitality": "VIT",
    Fnatic: "FNC",
    "G2 Esports": "G2",
    "Los Ratones": "LR",
    Shifters: "SFT",
    "SK Gaming": "SK",
    "Team Heretics": "TH",
    "Karmine Corp Blue": "KCB",
};

export function getTeamTag(teamName: string): string {
    return TEAM_TAGS[teamName] ?? teamName;
}
