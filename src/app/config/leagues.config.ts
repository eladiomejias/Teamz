/**
 * Ligas soportadas (IDs de API-Football) y temporadas accesibles.
 * El plan Free de API-Football solo permite consultar temporadas 2022-2024.
 */

export interface LeagueConfig {
  id: number;
  name: string;
  country: string;
  flag: string;
  type: 'League' | 'Cup';
}

export const SEASONS: number[] = [2026, 2025, 2024, 2023, 2022];

export const DEFAULT_SEASON = 2026;

export const LEAGUE_LOGO = (id: number) =>
  `https://media.api-sports.io/football/leagues/${id}.png`;

export const TOP_LEAGUES: LeagueConfig[] = [
  { id: 39, name: 'Premier League', country: 'England', flag: 'gb-eng', type: 'League' },
  { id: 140, name: 'La Liga', country: 'Spain', flag: 'es', type: 'League' },
  { id: 135, name: 'Serie A', country: 'Italy', flag: 'it', type: 'League' },
  { id: 78, name: 'Bundesliga', country: 'Germany', flag: 'de', type: 'League' },
  { id: 61, name: 'Ligue 1', country: 'France', flag: 'fr', type: 'League' },
  { id: 2, name: 'UEFA Champions League', country: 'World', flag: 'eu', type: 'Cup' },
  { id: 3, name: 'UEFA Europa League', country: 'World', flag: 'eu', type: 'Cup' }
];

export const COUNTRY_FLAG = (code: string) =>
  `https://media.api-sports.io/flags/${code}.svg`;

export const LIVE_STATUSES = ['1H', '2H', 'HT', 'ET', 'BT', 'P', 'SUSP', 'INT', 'LIVE'];
export const FINISHED_STATUSES = ['FT', 'AET', 'PEN'];
export const UPCOMING_STATUSES = ['TBD', 'NS'];

/**
 * football-data.org (fuente gratuita) para temporadas recientes.
 * El plan Free incluye estas competiciones (la Europa League no está incluida).
 */
export const FD_SEASON_MIN = 2025;

export const FD_CODE: { [leagueId: number]: string } = {
  39: 'PL',
  140: 'PD',
  135: 'SA',
  78: 'BL1',
  61: 'FL1',
  2: 'CL'
};
