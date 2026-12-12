import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { IndividualLeaguePageRoutingModule } from './individual-league-routing.module';

import { IndividualLeaguePage } from './individual-league.page';

import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    IndividualLeaguePageRoutingModule,
    NgxDatatableModule,
    SharedModule
  ],
  declarations: [IndividualLeaguePage]
})
export class IndividualLeaguePageModule {}
