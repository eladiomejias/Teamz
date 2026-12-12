import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { MatchStatsPageRoutingModule } from './match-stats-routing.module';

import { MatchStatsPage } from './match-stats.page';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    MatchStatsPageRoutingModule,
    SharedModule
  ],
  declarations: [MatchStatsPage]
})
export class MatchStatsPageModule {}
