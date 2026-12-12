import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { combineLatest, Subscription } from 'rxjs';
import { SeasonService } from '../services/season.service';
import { PwaService } from '../services/pwa.service';
import {
  COUNTRY_FLAG,
  LEAGUE_LOGO,
  LeagueConfig,
  TOP_LEAGUES
} from '../config/leagues.config';

export type LeagueFilter = 'all' | 'League' | 'Cup' | 'favs';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
})
export class HomePage implements OnInit, OnDestroy {

  private readonly favStorageKey = 'teamz.favLeagues';

  leagues: LeagueConfig[] = TOP_LEAGUES;
  filteredLeagues: LeagueConfig[] = TOP_LEAGUES;
  favoriteIds: number[] = [];
  selectedSeason: number;
  searchTerm = '';
  activeFilter: LeagueFilter = 'all';

  canInstall = false;
  isStandalone = false;
  isOnline = true;

  private pwaSub: Subscription;

  constructor(
    public router: Router,
    private seasonService: SeasonService,
    private pwaService: PwaService
  ) {
    this.selectedSeason = this.seasonService.season;
    this.favoriteIds = this.readFavorites();
    this.applyFilter();
  }

  ngOnInit() {
    this.pwaSub = combineLatest([
      this.pwaService.canInstall$,
      this.pwaService.isStandalone$,
      this.pwaService.isOnline$
    ]).subscribe(([canInstall, standalone, online]) => {
      this.canInstall = canInstall;
      this.isStandalone = standalone;
      this.isOnline = online;
    });
  }

  ngOnDestroy() {
    if (this.pwaSub) {
      this.pwaSub.unsubscribe();
    }
  }

  get seasonLabel(): string {
    return `${this.selectedSeason}/${String(this.selectedSeason + 1).slice(2)}`;
  }

  leagueLogo(id: number): string {
    return LEAGUE_LOGO(id);
  }

  countryFlag(code: string): string {
    return COUNTRY_FLAG(code);
  }

  isFavorite(id: number): boolean {
    return this.favoriteIds.indexOf(id) !== -1;
  }

  toggleFavorite(league: LeagueConfig, event: Event) {
    event.stopPropagation();
    const idx = this.favoriteIds.indexOf(league.id);
    if (idx === -1) {
      this.favoriteIds = [...this.favoriteIds, league.id];
    } else {
      this.favoriteIds = this.favoriteIds.filter(id => id !== league.id);
    }
    try {
      localStorage.setItem(this.favStorageKey, JSON.stringify(this.favoriteIds));
    } catch (e) {}
    this.applyFilter();
  }

  setFilter(filter: LeagueFilter) {
    this.activeFilter = filter;
    this.applyFilter();
  }

  onSearchChange(value: string) {
    this.searchTerm = value || '';
    this.applyFilter();
  }

  clearSearch() {
    this.searchTerm = '';
    this.applyFilter();
  }

  onSeasonChange(value: any) {
    this.selectedSeason = Number(value);
    this.seasonService.setSeason(this.selectedSeason);
  }

  goToLeague(league: LeagueConfig) {
    this.router.navigate(['/individual-league', league.id], {
      queryParams: { season: this.selectedSeason }
    });
  }

  openInstall() {
    this.pwaService.openInstallBanner();
  }

  private applyFilter() {
    const q = this.searchTerm.trim().toLowerCase();
    const filtered = this.leagues.filter(league => {
      if (this.activeFilter === 'League' && league.type !== 'League') {
        return false;
      }
      if (this.activeFilter === 'Cup' && league.type !== 'Cup') {
        return false;
      }
      if (this.activeFilter === 'favs' && !this.isFavorite(league.id)) {
        return false;
      }
      if (q) {
        return league.name.toLowerCase().indexOf(q) !== -1 ||
          league.country.toLowerCase().indexOf(q) !== -1;
      }
      return true;
    });

    this.filteredLeagues = filtered.sort((a, b) => {
      const aFav = this.isFavorite(a.id) ? 1 : 0;
      const bFav = this.isFavorite(b.id) ? 1 : 0;
      return bFav - aFav;
    });
  }

  private readFavorites(): number[] {
    try {
      const raw = localStorage.getItem(this.favStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(n => Number(n)) : [];
    } catch (e) {
      return [];
    }
  }
}
