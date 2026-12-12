import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest, Subscription } from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';
import { DataService } from '../data.service';
import { SeasonService } from '../services/season.service';
import { PwaService } from '../services/pwa.service';
import { StandingTeam } from '../models/football.models';
import {
  COUNTRY_FLAG,
  LEAGUE_LOGO,
  LeagueConfig,
  TOP_LEAGUES
} from '../config/leagues.config';

interface StandingGroup {
  name: string;
  rows: StandingTeam[];
}

export type TableMode = 'compact' | 'full' | 'form';

@Component({
  selector: 'app-individual-league',
  templateUrl: './individual-league.page.html',
  styleUrls: ['./individual-league.page.scss'],
})
export class IndividualLeaguePage implements OnInit, OnDestroy {

  leagueId: number;
  season: number;
  league: LeagueConfig;
  leagueLogo: string;
  groups: StandingGroup[] = [];
  tableMode: TableMode = 'compact';
  loading = false;
  error = '';
  isCup = false;

  private routeSub: Subscription;

  constructor(
    private dataService: DataService,
    private route: ActivatedRoute,
    private router: Router,
    private seasonService: SeasonService,
    private pwaService: PwaService
  ) {}

  ngOnInit() {
    this.routeSub = combineLatest([this.route.paramMap, this.route.queryParams]).pipe(
      map(([params, query]) => ({
        id: Number(params.get('id')),
        season: Number(query['season']) || this.seasonService.season
      })),
      distinctUntilChanged((a, b) => a.id === b.id && a.season === b.season)
    ).subscribe(({ id, season }) => {
      this.leagueId = id;
      this.season = season;
      this.seasonService.setSeason(season);
      this.setupLeague();
      this.loadStandings();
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

  setTableMode(mode: TableMode) {
    this.tableMode = mode;
  }

  loadStandings(refresherEvent?: any) {
    if (!refresherEvent) {
      this.loading = true;
    }
    this.error = '';

    this.dataService.getStandings(this.leagueId, this.season).subscribe({
      next: (response: any[]) => {
        if (!response || response.length === 0 || !response[0].league.standings) {
          this.groups = [];
        } else {
          const rawGroups: StandingTeam[][] = response[0].league.standings;
          this.groups = rawGroups.map((rows, index) => ({
            name: (this.isCup && rawGroups.length > 1)
              ? (rows[0] && rows[0].group ? rows[0].group : `Grupo ${index + 1}`)
              : '',
            rows: rows || []
          }));
        }
        this.loading = false;
        if (refresherEvent) {
          refresherEvent.target.complete();
        }
      },
      error: err => {
        this.error = (err && err.message) ? err.message : 'No se pudieron cargar los datos de la liga.';
        this.loading = false;
        if (refresherEvent) {
          refresherEvent.target.complete();
        }
      }
    });
  }

  doRefresh(event: any) {
    this.dataService.clearCache();
    this.loadStandings(event);
  }

  onSeasonChange(season: number) {
    this.router.navigate([], {
      queryParams: { season },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  goToTeam(teamId: number) {
    this.router.navigate(['/team'], {
      queryParams: {
        id: teamId,
        league: this.leagueId,
        season: this.season
      }
    });
  }

  shareLeague() {
    const title = this.league ? `${this.league.name} · Clasificación` : 'Clasificación en Teamz';
    this.pwaService.share({
      title,
      text: `Consulta la clasificación de ${this.league ? this.league.name : 'la liga'} (${this.season}) en Teamz.`
    });
  }

  getRowStatusClass(team: StandingTeam, totalTeams: number): string {
    const rank = team.rank;
    if (this.isCup) {
      if (totalTeams > 8) {
        return rank <= 8 ? 'is-promoted' : (rank <= 24 ? 'is-warning' : 'is-relegated');
      }
      return rank <= 2 ? 'is-promoted' : '';
    }
    if (rank <= 4) {
      return 'is-promoted';
    }
    if (rank === 5 || rank === 6) {
      return 'is-warning';
    }
    if (totalTeams >= 16 && rank > totalTeams - 3) {
      return 'is-relegated';
    }
    return '';
  }

  parseForm(formStr: string): string[] {
    if (!formStr) {
      return [];
    }
    return formStr
      .replace(/[^WDLwdl]/g, '')
      .toUpperCase()
      .slice(-5)
      .split('');
  }

  formLabel(letter: string): string {
    if (letter === 'W') {
      return 'G';
    }
    if (letter === 'D') {
      return 'E';
    }
    if (letter === 'L') {
      return 'P';
    }
    return letter;
  }

  private setupLeague() {
    this.league = TOP_LEAGUES.find(l => l.id === this.leagueId) || null;
    this.leagueLogo = LEAGUE_LOGO(this.leagueId);
    this.isCup = !!(this.league && this.league.type === 'Cup');
  }
}
