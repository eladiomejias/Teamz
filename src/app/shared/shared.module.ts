import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ThemeToggleComponent } from '../components/theme-toggle/theme-toggle.component';
import { SeasonSelectorComponent } from '../components/season-selector/season-selector.component';
import { PwaOfflineBannerComponent } from '../components/pwa-offline-banner/pwa-offline-banner.component';
import { PwaInstallBannerComponent } from '../components/pwa-install-banner/pwa-install-banner.component';
import { PwaUpdatePromptComponent } from '../components/pwa-update-prompt/pwa-update-prompt.component';
import { PwaInstallButtonComponent } from '../components/pwa-install-button/pwa-install-button.component';
import { LeagueNavComponent } from '../components/league-nav/league-nav.component';

const COMPONENTS = [
  ThemeToggleComponent,
  SeasonSelectorComponent,
  PwaOfflineBannerComponent,
  PwaInstallBannerComponent,
  PwaUpdatePromptComponent,
  PwaInstallButtonComponent,
  LeagueNavComponent
];

@NgModule({
  imports: [CommonModule, IonicModule],
  declarations: [...COMPONENTS],
  exports: [...COMPONENTS]
})
export class SharedModule {}
