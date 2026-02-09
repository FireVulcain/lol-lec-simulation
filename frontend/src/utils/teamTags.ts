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

// Team brand colors for visual display
const TEAM_COLORS: Record<string, string> = {
    "Karmine Corp": "#0055ff",
    GIANTX: "#a8b4c0",
    "Movistar KOI": "#00a0dc",
    "Natus Vincere": "#ffd700",
    "Team Vitality": "#ffd600",
    Fnatic: "#ff5900",
    "G2 Esports": "#b4b4b4",
    "Los Ratones": "#8b8b8b",
    Shifters: "#c8a600",
    "SK Gaming": "#8c8c8c",
    "Team Heretics": "#00c8b4",
    "Karmine Corp Blue": "#3377cc",
};

export function getTeamTag(teamName: string): string {
    return TEAM_TAGS[teamName] ?? teamName;
}

export function getTeamColor(teamName: string): string {
    return TEAM_COLORS[teamName] ?? "#94a3b8";
}

export function getTeamLogo(teamName: string): string {
    const filename = teamName.replace(/ /g, "_") + "logo_std.png";
    return `/${filename}`;
}
