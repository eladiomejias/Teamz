import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { TopScorersPageRoutingModule } from './top-scorers-routing.module';

import { TopScorersPage } from './top-scorers.page';

import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    TopScorersPageRoutingModule,
    NgxDatatableModule,
    SharedModule
  ],
  declarations: [TopScorersPage]
})
export class TopScorersPageModule {}
