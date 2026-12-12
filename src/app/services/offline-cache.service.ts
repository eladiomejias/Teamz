import { Injectable } from '@angular/core';

interface CacheEnvelope<T> {
  ts: number;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class OfflineCacheService {

  private readonly prefix = 'teamz.cache.v1:';
  private readonly indexKey = 'teamz.cache.v1.index';
  private readonly maxEntries = 24;
  private readonly maxAgeMs = 1000 * 60 * 60 * 24 * 3; // 3 días

  set<T>(key: string, data: T): void {
    try {
      const storageKey = this.prefix + key;
      const payload: CacheEnvelope<T> = { ts: Date.now(), data };
      const serialized = JSON.stringify(payload);
      if (serialized.length > 350000) {
        return;
      }
      this.ensureCapacity(key);
      localStorage.setItem(storageKey, serialized);
      this.touchIndex(key);
    } catch (e) {
      this.evictOldest(4);
    }
  }

  get<T>(key: string, allowStale = false): T | null {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      if (!raw) {
        return null;
      }
      const parsed: CacheEnvelope<T> = JSON.parse(raw);
      if (!parsed || parsed.data === undefined) {
        return null;
      }
      if (!allowStale && Date.now() - parsed.ts > this.maxAgeMs) {
        return null;
      }
      return parsed.data;
    } catch (e) {
      return null;
    }
  }

  has(key: string): boolean {
    return this.get(key, true) !== null;
  }

  private readIndex(): string[] {
    try {
      const raw = localStorage.getItem(this.indexKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  private writeIndex(keys: string[]): void {
    try {
      localStorage.setItem(this.indexKey, JSON.stringify(keys));
    } catch (e) {
      // Ignorar si el almacenamiento está lleno
    }
  }

  private touchIndex(key: string): void {
    const keys = this.readIndex().filter(k => k !== key);
    keys.push(key);
    this.writeIndex(keys);
  }

  private ensureCapacity(incomingKey: string): void {
    const keys = this.readIndex().filter(k => k !== incomingKey);
    while (keys.length >= this.maxEntries) {
      const oldest = keys.shift();
      if (oldest) {
        try {
          localStorage.removeItem(this.prefix + oldest);
        } catch (e) {}
      }
    }
    this.writeIndex(keys);
  }

  private evictOldest(count: number): void {
    const keys = this.readIndex();
    for (let i = 0; i < count && keys.length > 0; i++) {
      const oldest = keys.shift();
      if (oldest) {
        try {
          localStorage.removeItem(this.prefix + oldest);
        } catch (e) {}
      }
    }
    this.writeIndex(keys);
  }
}
