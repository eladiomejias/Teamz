import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map, shareReplay, tap } from 'rxjs/operators';
import { environment } from '../environments/environment';
import { FD_CODE, FD_SEASON_MIN } from './config/leagues.config';
import { FootballDataService } from './services/football-data.service';
import { OfflineCacheService } from './services/offline-cache.service';
import {
  Fixture,
  FixtureEvent,
  FixtureStatistics,
  LeagueResponse,
  Lineup,
  StandingTeam,
  TopScorer
} from './models/football.models';

/**
 * Servicio de acceso a datos de fútbol.
 *
 * - Temporadas 2022-2024  -> API-Football v3 (plan Free, cache en memoria).
 * - Temporadas >= 2025     -> football-data.org v4 (fuente gratuita con token).
 *
 * Las respuestas se normalizan a los mismos modelos para que las páginas no
 * tengan que saber de qué proveedor provienen.
 */
@Injectable({
  providedIn: 'root'
})
export class DataService {

  private readonly baseUrl = environment.apiFootball.baseUrl;
  private readonly apiKey = environment.apiFootball.apiKey;

  private dataCache = new Map<string, any>();
  private inFlight = new Map<string, Observable<any>>();

  constructor(
    private http: HttpClient,
    private footballData: FootballDataService,
    private offlineCache: OfflineCacheService
  ) {}

  // ---------------------------------------------------------------------------
  // Núcleo API-Football
  // ---------------------------------------------------------------------------

  private request<T>(endpoint: string, params: { [key: string]: any } = {}): Observable<T> {
    let httpParams = new HttpParams();
    Object.keys(params).forEach(key => {
      const value = params[key];
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });

    const url = `${this.baseUrl}${endpoint}`;
    const cacheKey = `${url}?${httpParams.toString()}`;

    if (this.dataCache.has(cacheKey)) {
      return of(this.dataCache.get(cacheKey) as T);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const cached = this.offlineCache.get<T>(cacheKey, true);
      if (cached !== null) {
        return of(cached);
      }
    }

    if (this.inFlight.has(cacheKey)) {
      return this.inFlight.get(cacheKey) as Observable<T>;
    }

    const headers = new HttpHeaders({ 'x-apisports-key': this.apiKey });

    const request$ = this.http.get<any>(url, { headers, params: httpParams }).pipe(
      map(res => {
        const errors = res.errors;
        if (errors && !Array.isArray(errors) && Object.keys(errors).length > 0) {
          throw new Error(Object.keys(errors).map(k => errors[k]).join(' - '));
        }
        if (Array.isArray(errors) && errors.length > 0) {
          throw new Error(errors.join(' - '));
        }
        return res.response as T;
      }),
      tap(data => {
        this.dataCache.set(cacheKey, data);
        this.offlineCache.set(cacheKey, data);
        this.inFlight.delete(cacheKey);
      }),
      catchError(err => {
        this.inFlight.delete(cacheKey);
        const status = err && err.status;
        if (!status || (typeof navigator !== 'undefined' && !navigator.onLine)) {
          const cached = this.offlineCache.get<T>(cacheKey, true);
          if (cached !== null) {
            return of(cached);
          }
          return throwError(new Error('Sin conexión a internet y no hay datos guardados para esta vista.'));
        }
        return throwError(err);
      }),
      shareReplay(1)
    );

    this.inFlight.set(cacheKey, request$);
    return request$;
  }

  clearCache(): void {
    this.dataCache.clear();
    this.inFlight.clear();
    this.footballData.clearCache();
  }

  private useFd(league: number, season: number): boolean {
    return season >= FD_SEASON_MIN && !!FD_CODE[league];
  }

  private useFdSeason(season: number): boolean {
    return !!season && season >= FD_SEASON_MIN;
  }

  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------

  getStatus(): Observable<any> {
    return this.request<any>('/status');
  }

  // ---------------------------------------------------------------------------
  // Ligas
  // ---------------------------------------------------------------------------

  getLeague(id: number, season?: number): Observable<LeagueResponse[]> {
    return this.request<LeagueResponse[]>('/leagues', { id, season });
  }

  // ---------------------------------------------------------------------------
  // Posiciones (standings)
  // ---------------------------------------------------------------------------

  getStandings(league: number, season: number): Observable<any[]> {
    if (this.useFd(league, season)) {
      return this.footballData
        .get<any>(`/competitions/${FD_CODE[league]}/standings`, { season })
        .pipe(map(res => this.mapFdStandings(res, league, season)));
    }
    return this.request<any[]>('/standings', { league, season });
  }

  getStandingsFlat(league: number, season: number): Observable<StandingTeam[]> {
    return this.getStandings(league, season).pipe(
      map(response => {
        if (!response || response.length === 0) {
          return [];
        }
        const groups: StandingTeam[][] = response[0].league.standings || [];
        const flat: StandingTeam[] = [];
        groups.forEach(group => group.forEach(team => flat.push(team)));
        return flat;
      })
    );
  }

  // ---------------------------------------------------------------------------
  // Partidos (fixtures)
  // ---------------------------------------------------------------------------

  getFixtures(params: { [key: string]: any }): Observable<Fixture[]> {
    if (params.team && this.useFdSeason(params.season)) {
      return this.footballData
        .get<any>(`/teams/${params.team}/matches`, { season: params.season })
        .pipe(map(res => (res.matches || []).map(m => this.mapFdMatch(m, params.league, params.season))));
    }
    return this.request<Fixture[]>('/fixtures', params);
  }

  getFixturesBySeason(league: number, season: number): Observable<Fixture[]> {
    if (this.useFd(league, season)) {
      return this.footballData
        .get<any>(`/competitions/${FD_CODE[league]}/matches`, { season })
        .pipe(map(res => (res.matches || []).map(m => this.mapFdMatch(m, league, season))));
    }
    return this.getFixtures({ league, season });
  }

  getFixturesByDate(date: string): Observable<Fixture[]> {
    return this.getFixtures({ date });
  }

  getFixtureById(id: number, season?: number): Observable<Fixture[]> {
    if (this.useFdSeason(season)) {
      return this.footballData
        .get<any>(`/matches/${id}`)
        .pipe(map(res => [this.mapFdMatch(res, res.competition ? res.competition.id : 0, season)]));
    }
    return this.getFixtures({ id });
  }

  // ---------------------------------------------------------------------------
  // Detalle de partido
  // ---------------------------------------------------------------------------

  getFixtureEvents(fixture: number, season?: number): Observable<FixtureEvent[]> {
    if (this.useFdSeason(season)) {
      return this.footballData.get<any>(`/matches/${fixture}`).pipe(map(res => this.mapFdEvents(res)));
    }
    return this.request<FixtureEvent[]>('/fixtures/events', { fixture });
  }

  getFixtureLineups(fixture: number, season?: number): Observable<Lineup[]> {
    if (this.useFdSeason(season)) {
      return this.footballData.get<any>(`/matches/${fixture}`).pipe(map(res => this.mapFdLineups(res)));
    }
    return this.request<Lineup[]>('/fixtures/lineups', { fixture });
  }

  getFixtureStatistics(fixture: number, season?: number): Observable<FixtureStatistics[]> {
    if (this.useFdSeason(season)) {
      return this.footballData.get<any>(`/matches/${fixture}`).pipe(map(res => this.mapFdStatistics(res)));
    }
    return this.request<FixtureStatistics[]>('/fixtures/statistics', { fixture });
  }

  // ---------------------------------------------------------------------------
  // Equipos
  // ---------------------------------------------------------------------------

  getTeams(league: number, season: number): Observable<any[]> {
    if (this.useFd(league, season)) {
      return this.footballData
        .get<any>(`/competitions/${FD_CODE[league]}/teams`, { season })
        .pipe(map(res => (res.teams || []).map(t => ({ team: { id: t.id, name: t.name, logo: t.crest } }))));
    }
    return this.request<any[]>('/teams', { league, season });
  }

  getTeamById(id: number, season?: number): Observable<any[]> {
    if (this.useFdSeason(season)) {
      return this.footballData.get<any>(`/teams/${id}`).pipe(map(res => [{
        team: {
          id: res.id,
          name: res.name,
          logo: res.crest,
          country: res.area ? res.area.name : '',
          founded: res.founded
        },
        venue: { name: res.venue || '', city: '' }
      }]));
    }
    return this.request<any[]>('/teams', { id });
  }

  getTeamStatistics(league: number, season: number, team: number): Observable<any> {
    if (this.useFd(league, season)) {
      return of(null);
    }
    return this.request<any>('/teams/statistics', { league, season, team });
  }

  // ---------------------------------------------------------------------------
  // Goleadores / jugadores
  // ---------------------------------------------------------------------------

  getTopScorers(league: number, season: number): Observable<TopScorer[]> {
    if (this.useFd(league, season)) {
      return this.footballData
        .get<any>(`/competitions/${FD_CODE[league]}/scorers`, { season, limit: 25 })
        .pipe(map(res => this.mapFdScorers(res, false)));
    }
    return this.request<TopScorer[]>('/players/topscorers', { league, season });
  }

  getTopAssists(league: number, season: number): Observable<TopScorer[]> {
    if (this.useFd(league, season)) {
      return this.footballData
        .get<any>(`/competitions/${FD_CODE[league]}/scorers`, { season, limit: 25 })
        .pipe(map(res => this.mapFdScorers(res, true)));
    }
    return this.request<TopScorer[]>('/players/topassists', { league, season });
  }

  // ---------------------------------------------------------------------------
  // Adaptadores football-data.org -> modelos internos
  // ---------------------------------------------------------------------------

  private mapFdStatus(status: string): string {
    switch (status) {
      case 'SCHEDULED':
      case 'TIMED':
        return 'NS';
      case 'IN_PLAY':
        return '1H';
      case 'PAUSED':
        return 'HT';
      case 'FINISHED':
      case 'AWARDED':
        return 'FT';
      case 'SUSPENDED':
        return 'SUSP';
      case 'POSTPONED':
        return 'PST';
      case 'CANCELLED':
        return 'CANC';
      default:
        return status || 'NS';
    }
  }

  private mapFdMatch(m: any, leagueId: number, season: number): Fixture {
    const home = m.homeTeam || {};
    const away = m.awayTeam || {};
    const full = (m.score && m.score.fullTime) ? m.score.fullTime : { home: null, away: null };
    const half = (m.score && m.score.halfTime) ? m.score.halfTime : { home: null, away: null };

    return {
      fixture: {
        id: m.id,
        referee: (m.referees && m.referees.length) ? m.referees[0].name : '',
        timezone: 'UTC',
        date: m.utcDate,
        timestamp: m.utcDate ? Math.floor(Date.parse(m.utcDate) / 1000) : 0,
        periods: { first: 0, second: 0 },
        venue: { id: 0, name: m.venue || '', city: '' },
        status: {
          long: m.status || '',
          short: this.mapFdStatus(m.status),
          elapsed: m.minute || 0,
          extra: m.injuryTime || 0
        }
      },
      league: {
        id: leagueId,
        name: (m.competition && m.competition.name) || '',
        country: (m.area && m.area.name) || '',
        logo: (m.competition && m.competition.emblem) || '',
        flag: (m.area && m.area.flag) || '',
        season,
        round: m.matchday ? `${m.matchday}` : this.prettyStage(m.stage)
      },
      teams: {
        home: { id: home.id, name: home.name, logo: home.crest, winner: !!(m.score && m.score.winner === 'HOME_TEAM') },
        away: { id: away.id, name: away.name, logo: away.crest, winner: !!(m.score && m.score.winner === 'AWAY_TEAM') }
      },
      goals: { home: full.home, away: full.away },
      score: {
        halftime: half,
        fulltime: full,
        extratime: { home: null, away: null },
        penalty: { home: null, away: null }
      }
    } as Fixture;
  }

  private mapFdStandings(res: any, leagueId: number, season: number): any[] {
    const groups = (res.standings || []).filter((s: any) => s.type === 'TOTAL');
    const standings = groups.map((g: any) => (g.table || []).map((row: any) => ({
      rank: row.position,
      team: { id: row.team.id, name: row.team.name, logo: row.team.crest },
      points: row.points,
      goalsDiff: row.goalDifference,
      group: g.group ? this.prettyGroup(g.group) : ((res.competition && res.competition.name) || ''),
      form: row.form,
      status: '',
      description: '',
      all: {
        played: row.playedGames,
        win: row.won,
        draw: row.draw,
        lose: row.lost,
        goals: { for: row.goalsFor, against: row.goalsAgainst }
      }
    })));

    return [{
      league: {
        id: leagueId,
        name: (res.competition && res.competition.name) || '',
        country: (res.area && res.area.name) || '',
        logo: (res.competition && res.competition.emblem) || '',
        flag: (res.area && res.area.flag) || '',
        season,
        standings
      }
    }];
  }

  private mapFdScorers(res: any, byAssists: boolean): TopScorer[] {
    const scorers = (res.scorers || []).map((s: any) => ({
      player: {
        id: s.player.id,
        name: s.player.name,
        firstname: s.player.firstName || '',
        lastname: s.player.lastName || '',
        age: 0,
        nationality: s.player.nationality || '',
        photo: ''
      },
      statistics: [{
        team: { id: s.team.id, name: s.team.name, logo: s.team.crest },
        league: { id: 0, name: '', type: '', logo: '', country: '', flag: '', season: 0 },
        games: { appearences: s.playedMatches || 0, lineups: 0, minutes: 0, position: '', rating: '', captain: false },
        goals: { total: s.goals || 0, conceded: 0, assists: s.assists || 0, saves: 0 },
        cards: { yellow: 0, yellowred: 0, red: 0 }
      }]
    })) as TopScorer[];

    if (byAssists) {
      scorers.sort((a, b) => b.statistics[0].goals.assists - a.statistics[0].goals.assists);
    }
    return scorers;
  }

  private mapFdEvents(res: any): FixtureEvent[] {
    const events: FixtureEvent[] = [];

    (res.goals || []).forEach((g: any) => events.push({
      time: { elapsed: g.minute, extra: g.injuryTime || 0 },
      team: { id: g.team ? g.team.id : 0, name: g.team ? g.team.name : '', logo: '' },
      player: { id: g.scorer ? g.scorer.id : 0, name: g.scorer ? g.scorer.name : '' },
      assist: { id: g.assist ? g.assist.id : 0, name: g.assist ? g.assist.name : '' },
      type: 'Goal',
      detail: g.type === 'PENALTY' ? 'Penalty' : (g.type === 'OWN' ? 'Own Goal' : 'Normal Goal'),
      comments: ''
    }));

    (res.bookings || []).forEach((b: any) => events.push({
      time: { elapsed: b.minute, extra: 0 },
      team: { id: b.team ? b.team.id : 0, name: b.team ? b.team.name : '', logo: '' },
      player: { id: b.player ? b.player.id : 0, name: b.player ? b.player.name : '' },
      assist: { id: 0, name: '' },
      type: 'Card',
      detail: b.card,
      comments: ''
    }));

    (res.substitutions || []).forEach((s: any) => events.push({
      time: { elapsed: s.minute, extra: 0 },
      team: { id: s.team ? s.team.id : 0, name: s.team ? s.team.name : '', logo: '' },
      player: { id: s.playerIn ? s.playerIn.id : 0, name: s.playerIn ? s.playerIn.name : '' },
      assist: { id: s.playerOut ? s.playerOut.id : 0, name: s.playerOut ? s.playerOut.name : '' },
      type: 'subst',
      detail: 'Substitution',
      comments: ''
    }));

    return events.sort((a, b) => a.time.elapsed - b.time.elapsed);
  }

  private mapFdLineups(res: any): Lineup[] {
    const lineups: Lineup[] = [];

    [res.homeTeam, res.awayTeam].forEach((t: any) => {
      if (!t) {
        return;
      }
      lineups.push({
        team: { id: t.id, name: t.name, logo: t.crest, colors: {} },
        coach: t.coach ? { id: t.coach.id, name: t.coach.name, photo: '' } : { id: 0, name: '', photo: '' },
        formation: t.formation || '',
        startXI: (t.lineup || []).map((p: any) => ({
          player: { id: p.id, name: p.name, number: p.shirtNumber, pos: p.position || '', grid: '' }
        })),
        substitutes: (t.bench || []).map((p: any) => ({
          player: { id: p.id, name: p.name, number: p.shirtNumber, pos: p.position || '', grid: '' }
        }))
      } as Lineup);
    });

    return lineups;
  }

  private mapFdStatistics(res: any): FixtureStatistics[] {
    const result: FixtureStatistics[] = [];

    [res.homeTeam, res.awayTeam].forEach((t: any) => {
      if (!t || !t.statistics) {
        return;
      }
      const statistics = Object.keys(t.statistics).map(key => ({
        type: this.prettyStat(key),
        value: t.statistics[key]
      }));
      result.push({ team: { id: t.id, name: t.name, logo: t.crest }, statistics } as FixtureStatistics);
    });

    return result;
  }

  private prettyGroup(group: string): string {
    if (!group) {
      return '';
    }
    return group.replace('GROUP_', 'Grupo ').replace('_', '');
  }

  private prettyStage(stage: string): string {
    if (!stage) {
      return '';
    }
    const map: { [key: string]: string } = {
      REGULAR_SEASON: 'Temporada regular',
      GROUP_STAGE: 'Fase de grupos',
      LAST_16: 'Octavos',
      QUARTER_FINALS: 'Cuartos',
      SEMI_FINALS: 'Semifinal',
      FINAL: 'Final',
      PLAYOFFS: 'Playoffs'
    };
    return map[stage] || stage;
  }

  private prettyStat(key: string): string {
    const map: { [key: string]: string } = {
      ball_possession: 'Posesión (%)',
      shots: 'Remates',
      shots_on_goal: 'Remates a puerta',
      shots_off_goal: 'Remates fuera',
      corner_kicks: 'Córners',
      offsides: 'Fueras de juego',
      fouls: 'Faltas',
      saves: 'Paradas',
      free_kicks: 'Tiros libres',
      goal_kicks: 'Saques de puerta',
      throw_ins: 'Saques de banda',
      yellow_cards: 'Amarillas',
      yellow_red_cards: 'Amarillas-rojas',
      red_cards: 'Rojas'
    };
    return map[key] || key;
  }
}
