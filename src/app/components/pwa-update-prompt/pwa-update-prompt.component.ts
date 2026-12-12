import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { PwaService, PwaUpdateInfo } from '../../services/pwa.service';

@Component({
  selector: 'app-pwa-update-prompt',
  template: `
    <div class="pwa-update-toast" *ngIf="update" role="alertdialog" aria-label="Actualización disponible">
      <div class="update-icon">
        <span class="material-icons">system_update</span>
      </div>
      <div class="update-body">
        <div class="update-title-row">
          <strong>Actualización lista</strong>
          <span class="ver-badge">{{ update.version }}</span>
        </div>
        <p>{{ update.changelog }}</p>
        <div class="update-actions">
          <button type="button" class="btn-later" (click)="dismiss()" [disabled]="updating">Después</button>
          <button type="button" class="btn-reload" (click)="reload()" [disabled]="updating">
            <ion-spinner name="crescent" *ngIf="updating"></ion-spinner>
            <span>{{ updating ? 'Actualizando...' : 'Actualizar ahora' }}</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./pwa-update-prompt.component.scss']
})
export class PwaUpdatePromptComponent implements OnInit, OnDestroy {

  update: PwaUpdateInfo | null = null;
  updating = false;
  private sub: Subscription;

  constructor(private pwaService: PwaService) {}

  ngOnInit() {
    this.sub = this.pwaService.updateAvailable$.subscribe(info => {
      this.update = info;
      if (!info) {
        this.updating = false;
      }
    });
  }

  ngOnDestroy() {
    if (this.sub) {
      this.sub.unsubscribe();
    }
  }

  reload() {
    this.updating = true;
    this.pwaService.applyUpdate();
  }

  dismiss() {
    this.pwaService.dismissUpdate();
  }
}
