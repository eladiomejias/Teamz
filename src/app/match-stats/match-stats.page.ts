import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError, distinctUntilChanged, map } from 'rxjs/operators';
import { DataService } from '../data.service';
import { SeasonService } from '../services/season.service';
import { PwaService } from '../services/pwa.service';
import { FINISHED_STATUSES, LIVE_STATUSES, TOP_LEAGUES } from '../config/leagues.config';
import {
  Fixture,
  FixtureEvent,
  FixtureStatistics,
  Lineup
} from '../models/football.models';

export interface StatRow {
  type: string;
  home: any;
  away: any;
  homePct: number;
  homeLead: boolean;
  awayLead: boolean;
}

export type MatchTab = 'events' | 'stats' | 'lineups';

@Component({
  selector: 'app-match-stats',
  templateUrl: './match-stats.page.html',
  styleUrls: ['./match-stats.page.scss'],
})
export class MatchStatsPage implements OnInit, OnDestroy {

  fixtureId: number;
  leagueParam: number;
  season: number;
  fixture: Fixture;
  events: FixtureEvent[] = [];
  lineups: Lineup[] = [];
  statistics: FixtureStatistics[] = [];
  statRows: StatRow[] = [];

  activeTab: MatchTab = 'events';
  loading = false;
  error = '';

  private routeSub: Subscription;

  constructor(
    private dataService: DataService,
    private route: ActivatedRoute,
    private router: Router,
    private seasonService: SeasonService,
    private pwaService: PwaService
  ) {}

  ngOnInit() {
    this.routeSub = this.route.queryParams.pipe(
      map(query => ({
        id: Number(query['id']),
        league: Number(query['league']) || 0,
        season: Number(query['season']) || this.seasonService.season
      })),
      distinctUntilChanged((a, b) => a.id === b.id && a.season === b.season)
    ).subscribe(({ id, league, season }) => {
      this.fixtureId = id;
      this.leagueParam = league;
      this.season = season;
      if (id) {
        this.load();
      }
    });
  }

  ngOnDestroy() {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }

  get isLive(): boolean {
    return !!(this.fixture && LIVE_STATUSES.indexOf(this.fixture.fixture.status.short) !== -1);
  }

  get isFinished(): boolean {
    return !!(this.fixture && FINISHED_STATUSES.indexOf(this.fixture.fixture.status.short) !== -1);
  }

  get halftimeLabel(): string {
    if (!this.fixture || !this.fixture.score || !this.fixture.score.halftime) {
      return '';
    }
    const ht = this.fixture.score.halftime;
    if (ht.home === null || ht.home === undefined || ht.away === null || ht.away === undefined) {
      return '';
    }
    return `Descanso ${ht.home} - ${ht.away}`;
  }

  setTab(tab: any) {
    this.activeTab = tab;
  }

  load(refresherEvent?: any) {
    if (!refresherEvent) {
      this.loading = true;
    }
    this.error = '';

    this.dataService.getFixtureById(this.fixtureId, this.season).subscribe({
      next: (response: Fixture[]) => {
        if (!response || response.length === 0) {
          this.error = 'No se encontró el partido solicitado.';
          this.loading = false;
          if (refresherEvent) {
            refresherEvent.target.complete();
          }
          return;
        }
        this.fixture = response[0];
        this.loadDetails(refresherEvent);
      },
      error: err => {
        this.error = (err && err.message) ? err.message : 'No se pudo cargar el partido.';
        this.loading = false;
        if (refresherEvent) {
          refresherEvent.target.complete();
        }
      }
    });
  }

  doRefresh(event: any) {
    this.dataService.clearCache();
    this.load(event);
  }

  statusText(): string {
    if (!this.fixture) {
      return '';
    }
    const st = this.fixture.fixture.status;
    if (st.short === 'HT') {
      return 'DESCANSO';
    }
    if (this.isLive) {
      return `EN VIVO · ${st.elapsed || 0}'`;
    }
    if (this.isFinished) {
      return 'FINALIZADO';
    }
    if (st.short === 'PST') {
      return 'APLAZADO';
    }
    return 'PRÓXIMO';
  }

  scoreLabel(): string {
    if (!this.fixture) {
      return '';
    }
    if (!this.isLive && !this.isFinished && this.fixture.goals.home === null) {
      const d = new Date(this.fixture.fixture.date);
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
    const home = this.fixture.goals.home === null ? '-' : this.fixture.goals.home;
    const away = this.fixture.goals.away === null ? '-' : this.fixture.goals.away;
    return `${home} - ${away}`;
  }

  minuteLabel(event: FixtureEvent): string {
    if (!event || !event.time) {
      return '';
    }
    if (event.time.extra) {
      return `${event.time.elapsed}+${event.time.extra}'`;
    }
    return `${event.time.elapsed}'`;
  }

  isHomeEvent(event: FixtureEvent): boolean {
    if (!this.fixture || !event || !event.team) {
      return true;
    }
    return event.team.id === this.fixture.teams.home.id;
  }

  eventIcon(event: FixtureEvent): string {
    const normalized = (event && event.type ? event.type : '').toLowerCase();
    if (normalized === 'goal') {
      return 'sports_soccer';
    }
    if (normalized === 'card') {
      return 'style';
    }
    if (normalized === 'subst') {
      return 'swap_horiz';
    }
    if (normalized === 'var') {
      return 'tv';
    }
    return 'fiber_manual_record';
  }

  eventClass(event: FixtureEvent): string {
    const normalized = (event && event.type ? event.type : '').toLowerCase();
    const detail = (event && event.detail ? event.detail : '').toLowerCase();
    if (normalized === 'goal') {
      return detail.indexOf('own') !== -1 ? 'ev-own-goal' : 'ev-goal';
    }
    if (normalized === 'card') {
      return detail.indexOf('red') !== -1 ? 'ev-red' : 'ev-yellow';
    }
    if (normalized === 'subst') {
      return 'ev-subst';
    }
    return 'ev-other';
  }

  posTag(pos: string): string {
    if (!pos) {
      return 'JUG';
    }
    const p = pos.toUpperCase();
    if (p === 'G' || p.indexOf('GOAL') !== -1) {
      return 'POR';
    }
    if (p === 'D' || p.indexOf('DEF') !== -1 || p.indexOf('BACK') !== -1) {
      return 'DEF';
    }
    if (p === 'M' || p.indexOf('MID') !== -1) {
      return 'MED';
    }
    if (p === 'F' || p.indexOf('ATT') !== -1 || p.indexOf('OFF') !== -1 || p.indexOf('FORW') !== -1 || p.indexOf('WING') !== -1) {
      return 'DEL';
    }
    return pos.slice(0, 3).toUpperCase();
  }

  formatDate(iso: string): string {
    if (!iso) {
      return '';
    }
    const date = new Date(iso);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  goToTeam(teamId: number) {
    if (!teamId) {
      return;
    }
    const resolvedLeague = this.resolveKnownLeagueId();
    this.router.navigate(['/team'], {
      queryParams: { id: teamId, league: resolvedLeague, season: this.season }
    });
  }

  goToLeague() {
    const resolvedLeague = this.resolveKnownLeagueId();
    if (resolvedLeague) {
      this.router.navigate(['/individual-league', resolvedLeague], {
        queryParams: { season: this.season }
      });
    }
  }

  shareMatch() {
    if (!this.fixture) {
      return;
    }
    const summary = `${this.fixture.teams.home.name} ${this.scoreLabel()} ${this.fixture.teams.away.name}`;
    this.pwaService.share({
      title: `${summary} · Teamz`,
      text: `Sigue el detalle del partido ${summary} en Teamz.`
    });
  }

  private resolveKnownLeagueId(): number {
    if (this.leagueParam && TOP_LEAGUES.some(l => l.id === this.leagueParam)) {
      return this.leagueParam;
    }
    if (this.fixture && this.fixture.league && TOP_LEAGUES.some(l => l.id === this.fixture.league.id)) {
      return this.fixture.league.id;
    }
    return this.leagueParam || 0;
  }

  private loadDetails(refresherEvent?: any) {
    forkJoin({
      events: this.dataService.getFixtureEvents(this.fixtureId, this.season).pipe(catchError(() => of([]))),
      lineups: this.dataService.getFixtureLineups(this.fixtureId, this.season).pipe(catchError(() => of([]))),
      statistics: this.dataService.getFixtureStatistics(this.fixtureId, this.season).pipe(catchError(() => of([])))
    }).subscribe(data => {
      this.events = (data.events || []).sort(
        (a: FixtureEvent, b: FixtureEvent) => a.time.elapsed - b.time.elapsed
      );
      this.lineups = data.lineups || [];
      this.statistics = data.statistics || [];
      this.buildStats();

      if (this.events.length === 0 && this.lineups.length > 0) {
        this.activeTab = 'lineups';
      } else if (this.events.length === 0 && this.statRows.length > 0) {
        this.activeTab = 'stats';
      }

      this.loading = false;
      if (refresherEvent) {
        refresherEvent.target.complete();
      }
    });
  }

  private buildStats() {
    this.statRows = [];
    if (!this.fixture || !this.statistics || this.statistics.length < 2) {
      return;
    }

    const homeStats = this.statistics.find(s => s.team.id === this.fixture.teams.home.id) || this.statistics[0];
    const awayStats = this.statistics.find(s => s.team.id === this.fixture.teams.away.id) || this.statistics[1];
    if (!homeStats || !awayStats) {
      return;
    }

    homeStats.statistics.forEach(homeStat => {
      const awayStat = awayStats.statistics.find(s => s.type === homeStat.type);
      const homeValue = this.parseStat(homeStat.value);
      const awayValue = awayStat ? this.parseStat(awayStat.value) : 0;
      const total = homeValue + awayValue;
      const homePct = total > 0 ? Math.round((homeValue / total) * 100) : 50;
      this.statRows.push({
        type: homeStat.type,
        home: homeStat.value === null || homeStat.value === undefined ? 0 : homeStat.value,
        away: awayStat && awayStat.value !== null && awayStat.value !== undefined ? awayStat.value : 0,
        homePct,
        homeLead: homeValue > awayValue,
        awayLead: awayValue > homeValue
      });
    });
  }

  private parseStat(value: any): number {
    if (value === null || value === undefined) {
      return 0;
    }
    if (typeof value === 'number') {
      return value;
    }
    const parsed = parseFloat(String(value).replace('%', ''));
    return isNaN(parsed) ? 0 : parsed;
  }
}
