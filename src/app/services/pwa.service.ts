import { Injectable, NgZone } from '@angular/core';
import { SwUpdate, UpdateAvailableEvent } from '@angular/service-worker';
import { ToastController } from '@ionic/angular';
import { BehaviorSubject, Observable } from 'rxjs';

export interface PwaUpdateInfo {
  version: string;
  changelog: string;
}

export interface SharePayload {
  title: string;
  text?: string;
  url?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PwaService {

  private readonly dismissKey = 'teamz.pwa.installDismissedAt';
  private readonly snoozeMs = 1000 * 60 * 60 * 24 * 7; // 7 días

  private deferredPrompt: any = null;
  private reconnectTimer: any = null;

  private onlineSubject = new BehaviorSubject<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  private reconnectedSubject = new BehaviorSubject<boolean>(false);
  private standaloneSubject = new BehaviorSubject<boolean>(false);
  private canInstallSubject = new BehaviorSubject<boolean>(false);
  private showInstallBannerSubject = new BehaviorSubject<boolean>(false);
  private updateSubject = new BehaviorSubject<PwaUpdateInfo | null>(null);

  readonly isIos: boolean;

  constructor(
    private swUpdate: SwUpdate,
    private zone: NgZone,
    private toastController: ToastController
  ) {
    this.isIos = this.detectIos();
    this.initNetworkListeners();
    this.initStandaloneDetection();
    this.initInstallListeners();
    this.initServiceWorkerUpdates();
  }

  get isOnline(): boolean {
    return this.onlineSubject.value;
  }

  get isOnline$(): Observable<boolean> {
    return this.onlineSubject.asObservable();
  }

  get reconnected$(): Observable<boolean> {
    return this.reconnectedSubject.asObservable();
  }

  get isStandalone(): boolean {
    return this.standaloneSubject.value;
  }

  get isStandalone$(): Observable<boolean> {
    return this.standaloneSubject.asObservable();
  }

  get canInstall$(): Observable<boolean> {
    return this.canInstallSubject.asObservable();
  }

  get showInstallBanner$(): Observable<boolean> {
    return this.showInstallBannerSubject.asObservable();
  }

  get updateAvailable$(): Observable<PwaUpdateInfo | null> {
    return this.updateSubject.asObservable();
  }

  get hasNativePrompt(): boolean {
    return !!this.deferredPrompt;
  }

  openInstallBanner(): void {
    if (this.standaloneSubject.value) {
      return;
    }
    this.showInstallBannerSubject.next(true);
  }

  dismissInstallBanner(snooze = true): void {
    this.showInstallBannerSubject.next(false);
    if (snooze) {
      try {
        localStorage.setItem(this.dismissKey, String(Date.now()));
      } catch (e) {}
    }
  }

  async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) {
      if (this.isIos && !this.standaloneSubject.value) {
        this.showInstallBannerSubject.next(true);
      }
      return false;
    }

    this.deferredPrompt.prompt();
    const choice = await this.deferredPrompt.userChoice;
    const accepted = !!(choice && choice.outcome === 'accepted');

    if (accepted) {
      this.deferredPrompt = null;
      this.canInstallSubject.next(false);
      this.showInstallBannerSubject.next(false);
    } else {
      this.dismissInstallBanner(true);
    }
    return accepted;
  }

  async applyUpdate(): Promise<void> {
    if (!this.swUpdate.isEnabled) {
      this.updateSubject.next(null);
      return;
    }
    try {
      await this.swUpdate.activateUpdate();
    } catch (e) {}
    document.location.reload();
  }

  dismissUpdate(): void {
    this.updateSubject.next(null);
  }

  checkForUpdate(): void {
    if (this.swUpdate.isEnabled && this.onlineSubject.value) {
      this.swUpdate.checkForUpdate().catch(() => {});
    }
  }

  async share(payload: SharePayload): Promise<void> {
    const shareUrl = payload.url || (typeof window !== 'undefined' ? window.location.href : '');
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;

    if (nav && typeof nav.share === 'function') {
      try {
        await nav.share({
          title: payload.title,
          text: payload.text || payload.title,
          url: shareUrl
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return;
        }
      }
    }

    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      try {
        await nav.clipboard.writeText(shareUrl);
        const toast = await this.toastController.create({
          message: 'Enlace copiado al portapapeles',
          duration: 2200,
          position: 'bottom',
          color: 'dark'
        });
        await toast.present();
      } catch (e) {}
    }
  }

  private initNetworkListeners(): void {
    if (typeof window === 'undefined') {
      return;
    }

    window.addEventListener('online', () => {
      this.zone.run(() => {
        const wasOffline = !this.onlineSubject.value;
        this.onlineSubject.next(true);
        if (wasOffline) {
          this.reconnectedSubject.next(true);
          if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
          }
          this.reconnectTimer = setTimeout(() => {
            this.zone.run(() => this.reconnectedSubject.next(false));
          }, 3200);
          this.checkForUpdate();
        }
      });
    });

    window.addEventListener('offline', () => {
      this.zone.run(() => {
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
        }
        this.reconnectedSubject.next(false);
        this.onlineSubject.next(false);
      });
    });
  }

  private initStandaloneDetection(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const checkStandalone = (): boolean => {
      const mediaMatch = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      const iosStandalone = !!(window.navigator && (window.navigator as any).standalone);
      return !!(mediaMatch || iosStandalone);
    };

    this.standaloneSubject.next(checkStandalone());

    if (window.matchMedia) {
      const mql = window.matchMedia('(display-mode: standalone)');
      const onChange = () => this.zone.run(() => {
        const standalone = checkStandalone();
        this.standaloneSubject.next(standalone);
        if (standalone) {
          this.canInstallSubject.next(false);
          this.showInstallBannerSubject.next(false);
        }
      });
      if (mql.addEventListener) {
        mql.addEventListener('change', onChange);
      } else if ((mql as any).addListener) {
        (mql as any).addListener(onChange);
      }
    }
  }

  private initInstallListeners(): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (this.isIos && !this.standaloneSubject.value) {
      this.canInstallSubject.next(true);
      if (!this.isRecentlyDismissed()) {
        setTimeout(() => {
          this.zone.run(() => {
            if (!this.standaloneSubject.value) {
              this.showInstallBannerSubject.next(true);
            }
          });
        }, 2500);
      }
    }

    window.addEventListener('beforeinstallprompt', (event: any) => {
      event.preventDefault();
      this.zone.run(() => {
        this.deferredPrompt = event;
        if (!this.standaloneSubject.value) {
          this.canInstallSubject.next(true);
          if (!this.isRecentlyDismissed()) {
            this.showInstallBannerSubject.next(true);
          }
        }
      });
    });

    window.addEventListener('appinstalled', () => {
      this.zone.run(() => {
        this.deferredPrompt = null;
        this.standaloneSubject.next(true);
        this.canInstallSubject.next(false);
        this.showInstallBannerSubject.next(false);
      });
    });
  }

  private initServiceWorkerUpdates(): void {
    if (!this.swUpdate.isEnabled) {
      return;
    }

    this.swUpdate.available.subscribe((event: UpdateAvailableEvent) => {
      this.zone.run(() => {
        const appData: any = (event.available && event.available.appData) || {};
        this.updateSubject.next({
          version: appData.version || 'Nueva versión',
          changelog: appData.changelog || 'Actualiza para disfrutar de las últimas mejoras de rendimiento y diseño.'
        });
      });
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.checkForUpdate();
        }
      });
    }
  }

  private isRecentlyDismissed(): boolean {
    try {
      const raw = Number(localStorage.getItem(this.dismissKey));
      if (!raw) {
        return false;
      }
      return Date.now() - raw < this.snoozeMs;
    } catch (e) {
      return false;
    }
  }

  private detectIos(): boolean {
    if (typeof navigator === 'undefined') {
      return false;
    }
    const ua = navigator.userAgent || '';
    const iOSDevice = /iPad|iPhone|iPod/.test(ua);
    const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return iOSDevice || iPadOS;
  }
}
