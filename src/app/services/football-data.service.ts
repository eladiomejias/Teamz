import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, shareReplay, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { OfflineCacheService } from './offline-cache.service';

/**
 * Cliente de football-data.org v4 (https://www.football-data.org/documentation/quickstart).
 * Fuente gratuita para la temporada actual y la anterior de las principales ligas.
 * Requiere un token gratuito (X-Auth-Token).
 */
@Injectable({
  providedIn: 'root'
})
export class FootballDataService {

  private readonly baseUrl = environment.footballData.baseUrl;
  private readonly token = environment.footballData.token;

  private dataCache = new Map<string, any>();
  private inFlight = new Map<string, Observable<any>>();

  constructor(
    private http: HttpClient,
    private offlineCache: OfflineCacheService
  ) {}

  get tokenConfigured(): boolean {
    return !!this.token && this.token.trim().length > 0;
  }

  clearCache(): void {
    this.dataCache.clear();
    this.inFlight.clear();
  }

  get<T>(path: string, params: { [key: string]: any } = {}): Observable<T> {
    if (!this.tokenConfigured) {
      return throwError(new Error(
        'Falta el token de football-data.org. Regístrate gratis en football-data.org/client/register y configúralo en environment.footballData.token.'
      ));
    }

    let httpParams = new HttpParams();
    Object.keys(params).forEach(key => {
      const value = params[key];
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });

    const url = `${this.baseUrl}${path}`;
    const cacheKey = `${url}?${httpParams.toString()}`;

    if (this.dataCache.has(cacheKey)) {
      return of(this.dataCache.get(cacheKey) as T);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const cached = this.offlineCache.get<T>(cacheKey, true);
      if (cached !== null) {
        return of(cached);
      }
    }

    if (this.inFlight.has(cacheKey)) {
      return this.inFlight.get(cacheKey) as Observable<T>;
    }

    const headers = new HttpHeaders({ 'X-Auth-Token': this.token });

    const request$ = this.http.get<any>(url, { headers, params: httpParams }).pipe(
      tap(data => {
        this.dataCache.set(cacheKey, data);
        this.offlineCache.set(cacheKey, data);
        this.inFlight.delete(cacheKey);
      }),
      catchError(err => {
        this.inFlight.delete(cacheKey);
        const status = err && err.status;
        if (!status || (typeof navigator !== 'undefined' && !navigator.onLine)) {
          const cached = this.offlineCache.get<T>(cacheKey, true);
          if (cached !== null) {
            return of(cached);
          }
          return throwError(new Error(
            'Sin conexión a internet y no hay datos guardados para esta vista.'
          ));
        }
        if (status === 429) {
          const cached = this.offlineCache.get<T>(cacheKey, true);
          if (cached !== null) {
            return of(cached);
          }
          return throwError(new Error(
            'Límite de peticiones alcanzado (máx. 10/min en el plan Free). Espera unos segundos y desliza para actualizar.'
          ));
        }
        if (status === 403 || status === 401) {
          return throwError(new Error(
            'Token de football-data.org inválido o sin acceso a esta competición.'
          ));
        }
        return throwError(err);
      }),
      shareReplay(1)
    );

    this.inFlight.set(cacheKey, request$);
    return request$;
  }
}
