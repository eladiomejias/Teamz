import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';

export type LeagueNavTab = 'standings' | 'matches' | 'scorers';

@Component({
  selector: 'app-league-nav',
  template: `
    <nav class="league-subnav" aria-label="Secciones de la competición">
      <button
        type="button"
        class="subnav-item"
        [class.active]="active === 'standings'"
        (click)="go('standings')">
        <span class="material-icons">leaderboard</span>
        <span>Tabla</span>
      </button>
      <button
        type="button"
        class="subnav-item"
        [class.active]="active === 'matches'"
        (click)="go('matches')">
        <span class="material-icons">sports_soccer</span>
        <span>Partidos</span>
      </button>
      <button
        type="button"
        class="subnav-item"
        [class.active]="active === 'scorers'"
        (click)="go('scorers')">
        <span class="material-icons">emoji_events</span>
        <span>Líderes</span>
      </button>
    </nav>
  `,
  styleUrls: ['./league-nav.component.scss']
})
export class LeagueNavComponent {

  @Input() leagueId: number;
  @Input() season: number;
  @Input() active: LeagueNavTab = 'standings';

  constructor(private router: Router) {}

  go(tab: LeagueNavTab) {
    if (tab === this.active || !this.leagueId) {
      return;
    }
    if (tab === 'standings') {
      this.router.navigate(['/individual-league', this.leagueId], {
        queryParams: { season: this.season }
      });
      return;
    }
    if (tab === 'matches') {
      this.router.navigate(['/matches-league'], {
        queryParams: { league: this.leagueId, season: this.season }
      });
      return;
    }
    this.router.navigate(['/top-scorers'], {
      queryParams: { league: this.leagueId, season: this.season }
    });
  }
}
