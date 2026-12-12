import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export type ThemeMode = 'system' | 'light' | 'dark';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {

  private readonly storageKey = 'teamz.theme';
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');

  private modeSubject: BehaviorSubject<ThemeMode>;
  private isDarkSubject: BehaviorSubject<boolean>;

  constructor() {
    this.modeSubject = new BehaviorSubject<ThemeMode>(this.readStoredMode());
    this.isDarkSubject = new BehaviorSubject<boolean>(this.resolveDark(this.modeSubject.value));

    const listener = () => {
      if (this.modeSubject.value === 'system') {
        this.apply();
      }
    };
    if (this.media.addEventListener) {
      this.media.addEventListener('change', listener);
    } else if ((this.media as any).addListener) {
      (this.media as any).addListener(listener);
    }

    this.apply();
  }

  get mode(): ThemeMode {
    return this.modeSubject.value;
  }

  get isDark(): boolean {
    return this.isDarkSubject.value;
  }

  get mode$(): Observable<ThemeMode> {
    return this.modeSubject.asObservable();
  }

  get isDark$(): Observable<boolean> {
    return this.isDarkSubject.asObservable();
  }

  setMode(mode: ThemeMode): void {
    this.modeSubject.next(mode);
    try {
      localStorage.setItem(this.storageKey, mode);
    } catch (e) {
      // localStorage no disponible
    }
    this.apply();
  }

  toggle(): void {
    this.setMode(this.isDark ? 'light' : 'dark');
  }

  private apply(): void {
    const dark = this.resolveDark(this.modeSubject.value);
    this.isDarkSubject.next(dark);
    const body = document.body;
    body.classList.toggle('dark', dark);
    body.classList.toggle('light', !dark);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', dark ? '#0e1116' : '#ffffff');
    }
  }

  private resolveDark(mode: ThemeMode): boolean {
    if (mode === 'dark') {
      return true;
    }
    if (mode === 'light') {
      return false;
    }
    return this.media.matches;
  }

  private readStoredMode(): ThemeMode {
    try {
      const stored = localStorage.getItem(this.storageKey) as ThemeMode;
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        return stored;
      }
    } catch (e) {
      // localStorage no disponible
    }
    return 'system';
  }
}
