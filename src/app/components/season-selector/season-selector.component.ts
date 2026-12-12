import { Component, EventEmitter, Input, Output } from '@angular/core';
import { SeasonService } from '../../services/season.service';

@Component({
  selector: 'app-season-selector',
  template: `
    <ion-select
      class="season-select"
      [value]="season"
      interface="alert"
      [interfaceOptions]="alertOptions"
      (ionChange)="onChange($event.detail.value)"
      cancelText="Cancelar"
      okText="Listo">
      <ion-select-option *ngFor="let option of seasons" [value]="option">
        {{ label(option) }}
      </ion-select-option>
    </ion-select>
  `,
  styleUrls: ['./season-selector.component.scss']
})
export class SeasonSelectorComponent {

  @Input() season: number;
  @Output() seasonChange = new EventEmitter<number>();

  seasons: number[];
  alertOptions = { header: 'Selecciona temporada', subHeader: 'Temporadas disponibles' };

  constructor(private seasonService: SeasonService) {
    this.seasons = this.seasonService.seasons;
  }

  label(option: number): string {
    return `${option}/${String(option + 1).slice(2)}`;
  }

  onChange(value: any) {
    this.seasonChange.emit(Number(value));
  }
}
