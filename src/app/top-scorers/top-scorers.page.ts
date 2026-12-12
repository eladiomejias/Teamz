import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';
import { DataService } from '../data.service';
import { SeasonService } from '../services/season.service';
import { PwaService } from '../services/pwa.service';
import { TopScorer } from '../models/football.models';
import { COUNTRY_FLAG, LEAGUE_LOGO, LeagueConfig, TOP_LEAGUES } from '../config/leagues.config';

export interface ScorerRow {
  pos: number;
  player: string;
  initials: string;
  photo: string;
  teamId: number;
  team: string;
  teamLogo: string;
  goals: number;
  assists: number;
  appearances: number;
  ratio: string;
}

@Component({
  selector: 'app-top-scorers',
  templateUrl: './top-scorers.page.html',
  styleUrls: ['./top-scorers.page.scss'],
})
export class TopScorersPage implements OnInit, OnDestroy {

  leagueId: number;
  season: number;
  league: LeagueConfig;
  leagueLogo: string;
  isCup = false;

  segment = 'scorers';
  rows: ScorerRow[] = [];
  podium: ScorerRow[] = [];
  restRows: ScorerRow[] = [];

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
        league: Number(query['league']),
        season: Number(query['season']) || this.seasonService.season
      })),
      distinctUntilChanged((a, b) => a.league === b.league && a.season === b.season)
    ).subscribe(({ league, season }) => {
      this.leagueId = league;
      this.season = season;
      this.seasonService.setSeason(season);
      this.league = TOP_LEAGUES.find(l => l.id === this.leagueId) || null;
      this.leagueLogo = LEAGUE_LOGO(this.leagueId);
      this.isCup = !!(this.league && this.league.type === 'Cup');
      this.load();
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

  load(refresherEvent?: any) {
    if (!refresherEvent) {
      this.loading = true;
    }
    this.error = '';

    const request = this.segment === 'assists'
      ? this.dataService.getTopAssists(this.leagueId, this.season)
      : this.dataService.getTopScorers(this.leagueId, this.season);

    request.subscribe({
      next: (scorers: TopScorer[]) => {
        this.rows = this.buildRows(scorers || []);
        this.podium = this.rows.slice(0, 3);
        this.restRows = this.rows.length >= 3 ? this.rows.slice(3) : this.rows;
        this.loading = false;
        if (refresherEvent) {
          refresherEvent.target.complete();
        }
      },
      error: err => {
        this.error = (err && err.message) ? err.message : 'No se pudieron cargar los jugadores.';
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

  onSegmentChange(value: any) {
    this.segment = value;
    this.load();
  }

  onSeasonChange(season: number) {
    this.router.navigate([], {
      queryParams: { season },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  goToTeam(teamId: number) {
    if (!teamId) {
      return;
    }
    this.router.navigate(['/team'], {
      queryParams: { id: teamId, league: this.leagueId, season: this.season }
    });
  }

  statValue(row: ScorerRow): number {
    return this.segment === 'assists' ? row.assists : row.goals;
  }

  shareLeaders() {
    const label = this.segment === 'assists' ? 'Máximos asistentes' : 'Máximos goleadores';
    this.pwaService.share({
      title: `${label} · ${this.league ? this.league.name : 'Teamz'}`,
      text: `Descubre los ${label.toLowerCase()} de ${this.league ? this.league.name : 'la liga'} en Teamz.`
    });
  }

  private buildRows(scorers: TopScorer[]): ScorerRow[] {
    return scorers.map((scorer, index) => {
      const stats = (scorer.statistics && scorer.statistics.length) ? scorer.statistics[0] : null;
      const goals = stats && stats.goals && stats.goals.total !== null ? stats.goals.total : 0;
      const assists = stats && stats.goals && stats.goals.assists !== null ? stats.goals.assists : 0;
      const appearances = stats && stats.games ? (stats.games.appearences || 0) : 0;
      const metric = this.segment === 'assists' ? assists : goals;
      const ratio = appearances > 0 ? (metric / appearances).toFixed(2) : '-';
      const name = scorer.player.name || '';
      return {
        pos: index + 1,
        player: name,
        initials: this.makeInitials(name),
        photo: scorer.player.photo || '',
        teamId: stats && stats.team ? stats.team.id : 0,
        team: stats && stats.team ? stats.team.name : '',
        teamLogo: stats && stats.team ? stats.team.logo : '',
        goals,
        assists,
        appearances,
        ratio
      };
    });
  }

  private makeInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return '?';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
}
