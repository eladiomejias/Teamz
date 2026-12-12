import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { DEFAULT_SEASON, SEASONS } from '../config/leagues.config';

@Injectable({
  providedIn: 'root'
})
export class SeasonService {

  private readonly storageKey = 'teamz.season';
  readonly seasons = SEASONS;

  private seasonSubject: BehaviorSubject<number>;

  constructor() {
    this.seasonSubject = new BehaviorSubject<number>(this.readStoredSeason());
  }

  get season(): number {
    return this.seasonSubject.value;
  }

  get season$(): Observable<number> {
    return this.seasonSubject.asObservable();
  }

  setSeason(season: number): void {
    const value = Number(season) || DEFAULT_SEASON;
    this.seasonSubject.next(value);
    try {
      localStorage.setItem(this.storageKey, String(value));
    } catch (e) {
      // localStorage no disponible
    }
  }

  private readStoredSeason(): number {
    try {
      const stored = Number(localStorage.getItem(this.storageKey));
      if (SEASONS.indexOf(stored) !== -1) {
        return stored;
      }
    } catch (e) {
      // localStorage no disponible
    }
    return DEFAULT_SEASON;
  }
}
