import { Component, OnDestroy, OnInit } from '@angular/core';
import { combineLatest, Subscription } from 'rxjs';
import { PwaService } from '../../services/pwa.service';

@Component({
  selector: 'app-pwa-install-banner',
  template: `
    <div class="pwa-install-backdrop" *ngIf="visible && !isStandalone" (click)="dismiss()">
      <section
        class="pwa-install-sheet"
        role="dialog"
        aria-label="Instalar aplicación Teamz"
        (click)="$event.stopPropagation()">
        <button type="button" class="close-btn" (click)="dismiss()" aria-label="Cerrar aviso de instalación">
          <span class="material-icons">close</span>
        </button>

        <div class="sheet-head">
          <div class="app-icon-wrap">
            <img src="assets/icons/icon-192x192.png" alt="Teamz">
            <span class="pwa-pill">PWA</span>
          </div>
          <div class="head-text">
            <h3>Instala Teamz<span class="dot">.</span></h3>
            <p>Lleva las ligas, marcadores y tablas directo en tu pantalla de inicio.</p>
          </div>
        </div>

        <div class="perks-row">
          <div class="perk">
            <span class="material-icons">bolt</span>
            <span>Acceso rápido</span>
          </div>
          <div class="perk">
            <span class="material-icons">cloud_done</span>
            <span>Modo offline</span>
          </div>
          <div class="perk">
            <span class="material-icons">fullscreen</span>
            <span>Pantalla completa</span>
          </div>
        </div>

        <ng-container *ngIf="hasNativePrompt; else iosGuide">
          <div class="sheet-actions">
            <button type="button" class="btn-secondary" (click)="dismiss()">Ahora no</button>
            <button type="button" class="btn-primary" (click)="install()">
              <span class="material-icons">download</span>
              <span>Instalar app</span>
            </button>
          </div>
        </ng-container>

        <ng-template #iosGuide>
          <div class="ios-steps" *ngIf="isIos">
            <div class="ios-step">
              <span class="step-num">1</span>
              <span>Toca <span class="inline-chip"><span class="material-icons">ios_share</span> Compartir</span> en Safari</span>
            </div>
            <div class="ios-step">
              <span class="step-num">2</span>
              <span>Elige <span class="inline-chip"><span class="material-icons">add_box</span> Añadir a pantalla de inicio</span></span>
            </div>
          </div>
          <div class="sheet-actions single" *ngIf="isIos">
            <button type="button" class="btn-primary" (click)="dismiss()">Entendido</button>
          </div>
        </ng-template>
      </section>
    </div>
  `,
  styleUrls: ['./pwa-install-banner.component.scss']
})
export class PwaInstallBannerComponent implements OnInit, OnDestroy {

  visible = false;
  isStandalone = false;
  isIos = false;
  private sub: Subscription;

  constructor(private pwaService: PwaService) {
    this.isIos = this.pwaService.isIos;
  }

  get hasNativePrompt(): boolean {
    return this.pwaService.hasNativePrompt;
  }

  ngOnInit() {
    this.sub = combineLatest([
      this.pwaService.showInstallBanner$,
      this.pwaService.isStandalone$
    ]).subscribe(([show, standalone]) => {
      this.visible = show;
      this.isStandalone = standalone;
    });
  }

  ngOnDestroy() {
    if (this.sub) {
      this.sub.unsubscribe();
    }
  }

  install() {
    this.pwaService.promptInstall();
  }

  dismiss() {
    this.pwaService.dismissInstallBanner(true);
  }
}
