import { Component, OnDestroy, OnInit } from '@angular/core';
import { combineLatest, Subscription } from 'rxjs';
import { PwaService } from '../../services/pwa.service';

@Component({
  selector: 'app-pwa-install-button',
  template: `
    <div class="pwa-toolbar-controls">
      <span class="offline-chip" *ngIf="!isOnline" title="Sin conexión">
        <span class="material-icons">cloud_off</span>
      </span>

      <button
        type="button"
        class="install-pill"
        *ngIf="canInstall && !isStandalone"
        (click)="openInstall()"
        aria-label="Instalar aplicación Teamz">
        <span class="material-icons">download</span>
        <span class="pill-text">Instalar</span>
      </button>
    </div>
  `,
  styleUrls: ['./pwa-install-button.component.scss']
})
export class PwaInstallButtonComponent implements OnInit, OnDestroy {

  canInstall = false;
  isStandalone = false;
  isOnline = true;
  private sub: Subscription;

  constructor(private pwaService: PwaService) {}

  ngOnInit() {
    this.sub = combineLatest([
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
    if (this.sub) {
      this.sub.unsubscribe();
    }
  }

  openInstall() {
    this.pwaService.openInstallBanner();
  }
}
