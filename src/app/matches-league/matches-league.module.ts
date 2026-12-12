import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { MatchesLeaguePageRoutingModule } from './matches-league-routing.module';

import { MatchesLeaguePage } from './matches-league.page';

import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    MatchesLeaguePageRoutingModule,
    NgxDatatableModule,
    SharedModule
  ],
  declarations: [MatchesLeaguePage]
})
export class MatchesLeaguePageModule {}
