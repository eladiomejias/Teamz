/**
 * Modelos de respuesta de API-Football v3 (https://www.api-football.com/documentation-v3)
 * Todas las respuestas envuelven el payload real en la propiedad `response`.
 */

export interface ApiResponse<T> {
  get: string;
  parameters: { [key: string]: any };
  errors: any;
  results: number;
  paging: { current: number; total: number };
  response: T;
}

export interface LeagueInfo {
  id: number;
  name: string;
  type: string;
  logo: string;
}

export interface CountryInfo {
  name: string;
  code: string;
  flag: string;
}

export interface LeagueSeason {
  year: number;
  start: string;
  end: string;
  current: boolean;
  coverage: any;
}

export interface LeagueResponse {
  league: LeagueInfo;
  country: CountryInfo;
  seasons: LeagueSeason[];
}

export interface TeamInfo {
  id: number;
  name: string;
  code?: string;
  country?: string;
  founded?: number;
  national?: boolean;
  logo: string;
}

export interface VenueInfo {
  id: number;
  name: string;
  address?: string;
  city?: string;
  capacity?: number;
  surface?: string;
  image?: string;
}

export interface StandingGoals {
  for: number;
  against: number;
}

export interface StandingStats {
  played: number;
  win: number;
  draw: number;
  lose: number;
  goals: StandingGoals;
}

export interface StandingTeam {
  rank: number;
  team: TeamInfo;
  points: number;
  goalsDiff: number;
  group: string;
  form: string;
  status: string;
  description: string;
  all: StandingStats;
  home: StandingStats;
  away: StandingStats;
  update: string;
}

export interface StandingsResponse {
  league: {
    id: number;
    name: string;
    country: string;
    logo: string;
    flag: string;
    season: number;
    standings: StandingTeam[][];
  };
}

export interface FixtureStatus {
  long: string;
  short: string;
  elapsed: number;
  extra: number;
}

export interface FixtureInfo {
  id: number;
  referee: string;
  timezone: string;
  date: string;
  timestamp: number;
  periods: { first: number; second: number };
  venue: VenueInfo;
  status: FixtureStatus;
}

export interface FixtureLeague {
  id: number;
  name: string;
  country: string;
  logo: string;
  flag: string;
  season: number;
  round: string;
}

export interface FixtureTeam extends TeamInfo {
  winner: boolean;
}

export interface FixtureGoals {
  home: number;
  away: number;
}

export interface FixtureScore {
  halftime: FixtureGoals;
  fulltime: FixtureGoals;
  extratime: FixtureGoals;
  penalty: FixtureGoals;
}

export interface Fixture {
  fixture: FixtureInfo;
  league: FixtureLeague;
  teams: { home: FixtureTeam; away: FixtureTeam };
  goals: FixtureGoals;
  score: FixtureScore;
}

export interface FixtureEvent {
  time: { elapsed: number; extra: number };
  team: TeamInfo;
  player: { id: number; name: string };
  assist: { id: number; name: string };
  type: string;
  detail: string;
  comments: string;
}

export interface LineupPlayer {
  player: {
    id: number;
    name: string;
    number: number;
    pos: string;
    grid: string;
  };
}

export interface Lineup {
  team: TeamInfo & { colors: any };
  coach: { id: number; name: string; photo: string };
  formation: string;
  startXI: LineupPlayer[];
  substitutes: LineupPlayer[];
}

export interface FixtureStatistic {
  type: string;
  value: string | number | null;
}

export interface FixtureStatistics {
  team: TeamInfo;
  statistics: FixtureStatistic[];
}

export interface TopScorerPlayer {
  id: number;
  name: string;
  firstname: string;
  lastname: string;
  age: number;
  nationality: string;
  photo: string;
}

export interface PlayerStatistics {
  team: TeamInfo;
  league: LeagueInfo & { country: string; flag: string; season: number };
  games: {
    appearences: number;
    lineups: number;
    minutes: number;
    position: string;
    rating: string;
    captain: boolean;
  };
  goals: { total: number; conceded: number; assists: number; saves: number };
  cards: { yellow: number; yellowred: number; red: number };
}

export interface TopScorer {
  player: TopScorerPlayer;
  statistics: PlayerStatistics[];
}
