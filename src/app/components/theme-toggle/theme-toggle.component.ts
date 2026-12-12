import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  template: `
    <ion-button fill="clear" class="theme-toggle" (click)="toggle()" aria-label="Cambiar tema claro/oscuro">
      <span class="material-icons">{{ isDark ? 'light_mode' : 'dark_mode' }}</span>
    </ion-button>
  `,
  styleUrls: ['./theme-toggle.component.scss']
})
export class ThemeToggleComponent implements OnInit, OnDestroy {

  isDark = false;
  private sub: Subscription;

  constructor(private themeService: ThemeService) {}

  ngOnInit() {
    this.sub = this.themeService.isDark$.subscribe(dark => this.isDark = dark);
  }

  ngOnDestroy() {
    if (this.sub) {
      this.sub.unsubscribe();
    }
  }

  toggle() {
    this.themeService.toggle();
  }
}
