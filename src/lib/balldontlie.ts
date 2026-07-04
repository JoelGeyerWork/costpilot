// Server-only: Ball Don't Lie NBA API client.

const BDL_API = 'https://api.balldontlie.io/v1';

function authHeaders(apiKey: string) {
  return { Authorization: apiKey };
}

// ─── Tiers ───────────────────────────────────────────────────────────────────

export type BDLTier = 'FREE' | 'ALL_STAR' | 'GOAT';

export interface BDLTierInfo {
  tier:             BDLTier;
  label:            string;
  monthlyCostCents: number;
  requestsPerMin:   number;
}

export const TIER_INFO: Record<BDLTier, BDLTierInfo> = {
  FREE:     { tier: 'FREE',     label: 'Free',     monthlyCostCents: 0,    requestsPerMin: 5   },
  ALL_STAR: { tier: 'ALL_STAR', label: 'All-Star', monthlyCostCents: 999,  requestsPerMin: 60  },
  GOAT:     { tier: 'GOAT',     label: 'GOAT',     monthlyCostCents: 3999, requestsPerMin: 600 },
};

async function probe(apiKey: string, path: string): Promise<boolean> {
  try {
    const res = await fetch(`${BDL_API}${path}`, { headers: authHeaders(apiKey) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function detectTier(apiKey: string): Promise<BDLTier> {
  if (await probe(apiKey, '/standings?season=2024')) return 'GOAT';
  if (await probe(apiKey, '/player_injuries?per_page=1')) return 'ALL_STAR';
  return 'FREE';
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface BDLTeam {
  id:           number;
  name:         string;
  full_name:    string;
  abbreviation: string;
  city:         string;
  conference:   string;
  division:     string;
}

export interface BDLGame {
  id:                 number;
  date:               string;
  status:             string;
  season:             number;
  home_team:          { full_name: string; abbreviation: string };
  visitor_team:       { full_name: string; abbreviation: string };
  home_team_score:    number;
  visitor_team_score: number;
}

export interface BDLStanding {
  team:             { full_name: string; abbreviation: string; conference: string };
  wins:             number;
  losses:           number;
  conference_rank:  number;
  win_pct:          number;
}

export interface BDLInjury {
  player:      { first_name: string; last_name: string };
  team:        { full_name: string; abbreviation: string };
  return_date: string | null;
  description: string;
}

export interface BDLAggregatedData {
  tier:        BDLTier;
  tierInfo:    BDLTierInfo;
  teamCount:   number;
  teams:       BDLTeam[];
  recentGames: BDLGame[];
  standings:   BDLStanding[];
  injuries:    BDLInjury[];
}

// ─── API functions ────────────────────────────────────────────────────────────

export async function verifyBDLKey(
  apiKey: string,
): Promise<{ tier: BDLTier; teamCount: number }> {
  const res = await fetch(`${BDL_API}/teams`, { headers: authHeaders(apiKey) });
  if (!res.ok) throw new Error('Invalid API key — check your Ball Don\'t Lie API key.');
  const data = await res.json();
  const tier = await detectTier(apiKey);
  return { tier, teamCount: data.meta?.total_count ?? 30 };
}

export async function getBDLAggregatedData(apiKey: string): Promise<BDLAggregatedData> {
  const tier = await detectTier(apiKey);
  const tierInfo = TIER_INFO[tier];

  const [teamsRes, gamesRes] = await Promise.allSettled([
    fetch(`${BDL_API}/teams?per_page=100`, { headers: authHeaders(apiKey) }).then((r) => r.json()),
    fetch(`${BDL_API}/games?per_page=15&seasons[]=2024`, { headers: authHeaders(apiKey) }).then((r) => r.json()),
  ]);

  const teams: BDLTeam[]       = teamsRes.status === 'fulfilled' ? (teamsRes.value.data ?? []) : [];
  const recentGames: BDLGame[] = gamesRes.status === 'fulfilled'
    ? ((gamesRes.value.data ?? []) as BDLGame[]).sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      )
    : [];

  let standings: BDLStanding[] = [];
  let injuries:  BDLInjury[]   = [];

  if (tier === 'GOAT') {
    const [eastRes, westRes, injRes] = await Promise.allSettled([
      fetch(`${BDL_API}/standings?season=2024&conference=East`, { headers: authHeaders(apiKey) }).then((r) => r.json()),
      fetch(`${BDL_API}/standings?season=2024&conference=West`, { headers: authHeaders(apiKey) }).then((r) => r.json()),
      fetch(`${BDL_API}/player_injuries?per_page=20`, { headers: authHeaders(apiKey) }).then((r) => r.json()),
    ]);
    const east = eastRes.status === 'fulfilled' ? (eastRes.value.data ?? []) : [];
    const west = westRes.status === 'fulfilled' ? (westRes.value.data ?? []) : [];
    standings = [...east, ...west].sort((a, b) => a.conference_rank - b.conference_rank);
    injuries  = injRes.status === 'fulfilled' ? (injRes.value.data ?? []) : [];
  } else if (tier === 'ALL_STAR') {
    const injRes = await fetch(`${BDL_API}/player_injuries?per_page=20`, { headers: authHeaders(apiKey) })
      .then((r) => r.json())
      .catch(() => ({ data: [] }));
    injuries = injRes.data ?? [];
  }

  return { tier, tierInfo, teamCount: teams.length, teams, recentGames, standings, injuries };
}
