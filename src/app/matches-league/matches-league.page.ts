import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';
import { DataService } from '../data.service';
import { SeasonService } from '../services/season.service';
import { PwaService } from '../services/pwa.service';
import { Fixture } from '../models/football.models';
import {
  COUNTRY_FLAG,
  FINISHED_STATUSES,
  LEAGUE_LOGO,
  LeagueConfig,
  LIVE_STATUSES,
  TOP_LEAGUES,
  UPCOMING_STATUSES
} from '../config/leagues.config';

export interface MatchItem {
  id: number;
  roundLabel: string;
  home: string;
  homeLogo: string;
  homeWinner: boolean;
  away: string;
  awayLogo: string;
  awayWinner: boolean;
  centerBadge: string;
  dateShort: string;
  venue: string;
}

export interface MatchGroup {
  round: string;
  items: MatchItem[];
}

@Component({
  selector: 'app-matches-league',
  templateUrl: './matches-league.page.html',
  styleUrls: ['./matches-league.page.scss'],
})
export class MatchesLeaguePage implements OnInit, OnDestroy {

  leagueId: number;
  season: number;
  league: LeagueConfig;
  leagueLogo: string;
  isCup = false;

  segment = 'results';
  teamQuery = '';

  live: Fixture[] = [];
  allGroups: MatchGroup[] = [];
  visibleGroups: MatchGroup[] = [];
  visibleCount = 5;

  loading = false;
  error = '';

  private finished: Fixture[] = [];
  private upcoming: Fixture[] = [];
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
        league: Number(query['league']),
        season: Number(query['season']) || this.seasonService.season
      })),
      distinctUntilChanged((a, b) => a.league === b.league && a.season === b.season)
    ).subscribe(({ league, season }) => {
      this.leagueId = league;
      this.season = season;
      this.seasonService.setSeason(season);
      this.setupLeague();
      this.loadFixtures();
    });
  }

  ngOnDestroy() {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }

  get countryFlag(): string {
    return this.league ? COUNTRY_FLAG(this.league.flag) : '';
  }

  get hasMoreGroups(): boolean {
    return this.visibleGroups.length < this.allGroups.length;
  }

  loadFixtures(refresherEvent?: any) {
    if (!refresherEvent) {
      this.loading = true;
    }
    this.error = '';

    this.dataService.getFixturesBySeason(this.leagueId, this.season).subscribe({
      next: (fixtures: Fixture[]) => {
        this.classify(fixtures || []);
        this.loading = false;
        if (refresherEvent) {
          refresherEvent.target.complete();
        }
      },
      error: err => {
        this.error = (err && err.message) ? err.message : 'No se pudieron cargar los partidos.';
        this.loading = false;
        if (refresherEvent) {
          refresherEvent.target.complete();
        }
      }
    });
  }

  doRefresh(event: any) {
    this.dataService.clearCache();
    this.loadFixtures(event);
  }

  onSegmentChange(value: any) {
    this.segment = value;
    this.visibleCount = 5;
    if (value !== 'live') {
      this.rebuildGroups();
    }
  }

  onSearch(value: string) {
    this.teamQuery = value || '';
    this.visibleCount = 8;
    this.rebuildGroups();
  }

  clearSearch() {
    this.teamQuery = '';
    this.visibleCount = 5;
    this.rebuildGroups();
  }

  showMore() {
    this.visibleCount += 5;
    this.visibleGroups = this.allGroups.slice(0, this.visibleCount);
  }

  onSeasonChange(season: number) {
    this.router.navigate([], {
      queryParams: { season },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  liveScore(fixture: Fixture): string {
    const home = fixture.goals.home === null ? '0' : fixture.goals.home;
    const away = fixture.goals.away === null ? '0' : fixture.goals.away;
    return `${home} - ${away}`;
  }

  goToMatch(fixtureId: number) {
    this.router.navigate(['/match-stats'], {
      queryParams: { id: fixtureId, league: this.leagueId, season: this.season }
    });
  }

  shareMatches() {
    this.pwaService.share({
      title: `Partidos · ${this.league ? this.league.name : 'Teamz'}`,
      text: `Resultados y calendario de ${this.league ? this.league.name : 'la liga'} en Teamz.`
    });
  }

  private setupLeague() {
    this.league = TOP_LEAGUES.find(l => l.id === this.leagueId) || null;
    this.leagueLogo = LEAGUE_LOGO(this.leagueId);
    this.isCup = !!(this.league && this.league.type === 'Cup');
  }

  private classify(fixtures: Fixture[]) {
    this.live = [];
    this.finished = [];
    this.upcoming = [];

    fixtures.forEach(fixture => {
      const status = fixture.fixture.status.short;
      if (LIVE_STATUSES.indexOf(status) !== -1) {
        this.live.push(fixture);
      } else if (FINISHED_STATUSES.indexOf(status) !== -1) {
        this.finished.push(fixture);
      } else if (UPCOMING_STATUSES.indexOf(status) !== -1) {
        this.upcoming.push(fixture);
      }
    });

    this.finished.sort((a, b) => b.fixture.timestamp - a.fixture.timestamp);
    this.upcoming.sort((a, b) => a.fixture.timestamp - b.fixture.timestamp);

    if (this.finished.length === 0 && this.upcoming.length > 0 && this.segment === 'results') {
      this.segment = 'upcoming';
    }

    this.rebuildGroups();
  }

  private rebuildGroups() {
    const source = this.segment === 'upcoming' ? this.upcoming : this.finished;
    const q = this.teamQuery.trim().toLowerCase();

    const filtered = q
      ? source.filter(fx =>
          fx.teams.home.name.toLowerCase().indexOf(q) !== -1 ||
          fx.teams.away.name.toLowerCase().indexOf(q) !== -1)
      : source;

    const groupMap = new Map<string, MatchItem[]>();
    const order: string[] = [];

    filtered.forEach(fx => {
      const roundKey = this.formatRoundTitle(fx.league.round);
      if (!groupMap.has(roundKey)) {
        groupMap.set(roundKey, []);
        order.push(roundKey);
      }
      groupMap.get(roundKey).push(this.toMatchItem(fx));
    });

    this.allGroups = order.map(round => ({
      round,
      items: groupMap.get(round) || []
    }));

    this.visibleGroups = this.allGroups.slice(0, this.visibleCount);
  }

  private toMatchItem(fx: Fixture): MatchItem {
    const hGoals = fx.goals.home;
    const aGoals = fx.goals.away;
    const hasScore = hGoals !== null && hGoals !== undefined && aGoals !== null && aGoals !== undefined;

    return {
      id: fx.fixture.id,
      roundLabel: this.formatRoundTitle(fx.league.round),
      home: fx.teams.home.name,
      homeLogo: fx.teams.home.logo,
      homeWinner: !!(fx.teams.home.winner || (hasScore && hGoals > aGoals)),
      away: fx.teams.away.name,
      awayLogo: fx.teams.away.logo,
      awayWinner: !!(fx.teams.away.winner || (hasScore && aGoals > hGoals)),
      centerBadge: this.segment === 'upcoming'
        ? this.formatTime(fx.fixture.date)
        : `${hGoals === null ? '-' : hGoals} - ${aGoals === null ? '-' : aGoals}`,
      dateShort: this.formatDay(fx.fixture.date),
      venue: (fx.fixture.venue && fx.fixture.venue.name) ? fx.fixture.venue.name : ''
    };
  }

  private formatRoundTitle(round: string): string {
    if (!round) {
      return 'Partidos';
    }
    if (/^\d+$/.test(round.trim())) {
      return `Jornada ${round.trim()}`;
    }
    const parts = round.split(' - ');
    if (parts.length > 1 && /^\d+$/.test(parts[1].trim())) {
      return `Jornada ${parts[1].trim()}`;
    }
    return round;
  }

  private formatDay(iso: string): string {
    if (!iso) {
      return '';
    }
    const date = new Date(iso);
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }

  private formatTime(iso: string): string {
    if (!iso) {
      return 'vs';
    }
    const date = new Date(iso);
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }
}
