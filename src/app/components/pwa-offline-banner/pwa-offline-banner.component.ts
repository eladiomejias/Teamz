import { Component, OnDestroy, OnInit } from '@angular/core';
import { combineLatest, Subscription } from 'rxjs';
import { PwaService } from '../../services/pwa.service';

@Component({
  selector: 'app-pwa-offline-banner',
  template: `
    <div
      class="pwa-net-banner"
      *ngIf="!isOnline || reconnected"
      [class.is-offline]="!isOnline"
      [class.is-online]="isOnline && reconnected"
      role="status"
      aria-live="polite">
      <div class="banner-inner">
        <span class="net-icon">
          <span class="material-icons">{{ isOnline ? 'wifi' : 'wifi_off' }}</span>
        </span>
        <div class="net-copy">
          <strong>{{ isOnline ? 'Conexión restablecida' : 'Modo sin conexión' }}</strong>
          <span>{{ isOnline ? 'Datos en tiempo real activos' : 'Mostrando estadísticas guardadas en tu dispositivo' }}</span>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./pwa-offline-banner.component.scss']
})
export class PwaOfflineBannerComponent implements OnInit, OnDestroy {

  isOnline = true;
  reconnected = false;
  private sub: Subscription;

  constructor(private pwaService: PwaService) {}

  ngOnInit() {
    this.sub = combineLatest([
      this.pwaService.isOnline$,
      this.pwaService.reconnected$
    ]).subscribe(([online, reconnected]) => {
      this.isOnline = online;
      this.reconnected = reconnected;
    });
  }

  ngOnDestroy() {
    if (this.sub) {
      this.sub.unsubscribe();
    }
  }
}
