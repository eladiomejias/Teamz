import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError, distinctUntilChanged, map } from 'rxjs/operators';
import { DataService } from '../data.service';
import { SeasonService } from '../services/season.service';
import { PwaService } from '../services/pwa.service';
import { FINISHED_STATUSES, LEAGUE_LOGO, LeagueConfig, TOP_LEAGUES } from '../config/leagues.config';

export interface KpiCard {
  label: string;
  value: string | number;
  tone?: 'primary' | 'success' | 'danger' | 'neutral';
}

export type TeamFixtureFilter = 'all' | 'played' | 'upcoming';

@Component({
  selector: 'app-team',
  templateUrl: './team.page.html',
  styleUrls: ['./team.page.scss'],
})
export class TeamPage implements OnInit, OnDestroy {

  teamId: number;
  leagueId: number;
  season: number;

  team: any;
  venue: any;
  stats: any;
  fixtures: any[] = [];
  filteredFixtures: any[] = [];
  fixtureFilter: TeamFixtureFilter = 'all';

  league: LeagueConfig;
  leagueLogo: string;

  kpis: KpiCard[] = [];
  recentForm: string[] = [];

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
        league: Number(query['league']),
        season: Number(query['season']) || this.seasonService.season
      })),
      distinctUntilChanged((a, b) => a.id === b.id && a.league === b.league && a.season === b.season)
    ).subscribe(({ id, league, season }) => {
      this.teamId = id;
      this.leagueId = league;
      this.season = season;
      this.seasonService.setSeason(season);
      this.league = TOP_LEAGUES.find(l => l.id === this.leagueId) || null;
      this.leagueLogo = this.leagueId ? LEAGUE_LOGO(this.leagueId) : '';
      if (this.teamId) {
        this.load();
      }
    });
  }

  ngOnDestroy() {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }

  load(refresherEvent?: any) {
    if (!refresherEvent) {
      this.loading = true;
    }
    this.error = '';

    this.dataService.getTeamById(this.teamId, this.season).subscribe({
      next: (response: any[]) => {
        if (!response || response.length === 0) {
          this.error = 'No se encontró el equipo.';
          this.loading = false;
          if (refresherEvent) {
            refresherEvent.target.complete();
          }
          return;
        }
        this.team = response[0].team;
        this.venue = response[0].venue;
        this.loadExtras(refresherEvent);
      },
      error: err => {
        this.error = (err && err.message) ? err.message : 'No se pudo cargar el equipo.';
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

  setFixtureFilter(filter: TeamFixtureFilter) {
    this.fixtureFilter = filter;
    this.applyFixtureFilter();
  }

  onSeasonChange(season: number) {
    this.router.navigate([], {
      queryParams: { season },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  isPlayed(fixture: any): boolean {
    const short = fixture && fixture.fixture && fixture.fixture.status ? fixture.fixture.status.short : '';
    return FINISHED_STATUSES.indexOf(short) !== -1;
  }

  matchBadge(fixture: any): string {
    if (!this.isPlayed(fixture) && fixture.goals.home === null) {
      const d = new Date(fixture.fixture.date);
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
    const home = fixture.goals.home === null ? '-' : fixture.goals.home;
    const away = fixture.goals.away === null ? '-' : fixture.goals.away;
    return `${home} - ${away}`;
  }

  teamOutcome(fixture: any): 'W' | 'D' | 'L' | '' {
    if (!this.isPlayed(fixture)) {
      return '';
    }
    const h = fixture.goals.home;
    const a = fixture.goals.away;
    if (h === null || a === null || h === undefined || a === undefined) {
      return '';
    }
    const isHome = fixture.teams.home.id === this.teamId;
    const myGoals = isHome ? h : a;
    const oppGoals = isHome ? a : h;
    if (myGoals > oppGoals) {
      return 'W';
    }
    if (myGoals < oppGoals) {
      return 'L';
    }
    return 'D';
  }

  outcomeLabel(code: string): string {
    if (code === 'W') {
      return 'G';
    }
    if (code === 'D') {
      return 'E';
    }
    if (code === 'L') {
      return 'P';
    }
    return '';
  }

  formatDate(iso: string): string {
    if (!iso) {
      return '';
    }
    const date = new Date(iso);
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }

  goToMatch(fixtureId: number) {
    this.router.navigate(['/match-stats'], {
      queryParams: { id: fixtureId, league: this.leagueId, season: this.season }
    });
  }

  goToLeague() {
    if (!this.leagueId) {
      return;
    }
    this.router.navigate(['/individual-league', this.leagueId], {
      queryParams: { season: this.season }
    });
  }

  shareTeam() {
    if (!this.team) {
      return;
    }
    this.pwaService.share({
      title: `${this.team.name} · Teamz`,
      text: `Estadísticas y calendario de ${this.team.name} en Teamz.`
    });
  }

  private loadExtras(refresherEvent?: any) {
    forkJoin({
      stats: this.dataService.getTeamStatistics(this.leagueId, this.season, this.teamId).pipe(catchError(() => of(null))),
      fixtures: this.dataService.getFixtures({
        league: this.leagueId,
        season: this.season,
        team: this.teamId
      }).pipe(catchError(() => of([])))
    }).subscribe(data => {
      this.stats = data.stats;
      this.fixtures = (data.fixtures || []).slice().sort(
        (a: any, b: any) => (a.fixture.timestamp || 0) - (b.fixture.timestamp || 0)
      );
      this.buildKpis();
      this.applyFixtureFilter();
      this.loading = false;
      if (refresherEvent) {
        refresherEvent.target.complete();
      }
    });
  }

  private applyFixtureFilter() {
    if (this.fixtureFilter === 'played') {
      this.filteredFixtures = this.fixtures.filter(fx => this.isPlayed(fx)).slice().reverse();
      return;
    }
    if (this.fixtureFilter === 'upcoming') {
      this.filteredFixtures = this.fixtures.filter(fx => !this.isPlayed(fx));
      return;
    }
    this.filteredFixtures = this.fixtures.slice().reverse();
  }

  private buildKpis() {
    this.kpis = [];
    this.recentForm = [];

    if (this.stats && this.stats.fixtures) {
      const played = this.stats.fixtures.played ? this.stats.fixtures.played.total : 0;
      const wins = this.stats.fixtures.wins ? this.stats.fixtures.wins.total : 0;
      const draws = this.stats.fixtures.draws ? this.stats.fixtures.draws.total : 0;
      const loses = this.stats.fixtures.loses ? this.stats.fixtures.loses.total : 0;
      const gf = this.stats.goals && this.stats.goals.for ? this.stats.goals.for.total.total : 0;
      const ga = this.stats.goals && this.stats.goals.against ? this.stats.goals.against.total.total : 0;
      const clean = this.stats.clean_sheet ? this.stats.clean_sheet.total : 0;
      const diff = gf - ga;

      this.kpis = [
        { label: 'PJ', value: played, tone: 'primary' },
        { label: 'Victorias', value: wins, tone: 'success' },
        { label: 'Empates', value: draws, tone: 'neutral' },
        { label: 'Derrotas', value: loses, tone: 'danger' },
        { label: 'Goles favor', value: gf, tone: 'neutral' },
        { label: 'Goles contra', value: ga, tone: 'neutral' },
        { label: 'Dif. goles', value: diff > 0 ? `+${diff}` : diff, tone: diff >= 0 ? 'success' : 'danger' },
        { label: 'Portería a 0', value: clean, tone: 'primary' }
      ];

      if (this.stats.form) {
        this.recentForm = String(this.stats.form)
          .replace(/[^WDLwdl]/g, '')
          .toUpperCase()
          .slice(-5)
          .split('');
      }
      return;
    }

    // Cálculo automático desde los partidos de la temporada (ideal para football-data.org)
    const playedFixtures = this.fixtures.filter(fx => this.isPlayed(fx));
    if (playedFixtures.length === 0) {
      return;
    }

    let wins = 0;
    let draws = 0;
    let loses = 0;
    let gf = 0;
    let ga = 0;
    let clean = 0;
    const outcomes: string[] = [];

    playedFixtures.forEach(fx => {
      const isHome = fx.teams.home.id === this.teamId;
      const myGoals = Number(isHome ? fx.goals.home : fx.goals.away) || 0;
      const oppGoals = Number(isHome ? fx.goals.away : fx.goals.home) || 0;

      gf += myGoals;
      ga += oppGoals;
      if (oppGoals === 0) {
        clean++;
      }
      if (myGoals > oppGoals) {
        wins++;
        outcomes.push('W');
      } else if (myGoals < oppGoals) {
        loses++;
        outcomes.push('L');
      } else {
        draws++;
        outcomes.push('D');
      }
    });

    const diff = gf - ga;
    this.kpis = [
      { label: 'PJ', value: playedFixtures.length, tone: 'primary' },
      { label: 'Victorias', value: wins, tone: 'success' },
      { label: 'Empates', value: draws, tone: 'neutral' },
      { label: 'Derrotas', value: loses, tone: 'danger' },
      { label: 'Goles favor', value: gf, tone: 'neutral' },
      { label: 'Goles contra', value: ga, tone: 'neutral' },
      { label: 'Dif. goles', value: diff > 0 ? `+${diff}` : diff, tone: diff >= 0 ? 'success' : 'danger' },
      { label: 'Portería a 0', value: clean, tone: 'primary' }
    ];
    this.recentForm = outcomes.slice(-5);
  }
}
