// src/db/offlineDb.ts — Stockage local IndexedDB (colis, événements, file de synchro)
import type { PendingOperation } from '@/types';

const DB_NAME = 'rimtrack-offline';
const DB_VERSION = 1;

const STORES = {
  parcels: 'parcels',
  events: 'parcel_events',
  pending: 'pending_operations'
} as const;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.parcels)) {
        db.createObjectStore(STORES.parcels, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.events)) {
        const ev = db.createObjectStore(STORES.events, { keyPath: 'id' });
        ev.createIndex('parcelId', 'parcelId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.pending)) {
        const p = db.createObjectStore(STORES.pending, { keyPath: 'id' });
        p.createIndex('kind', 'kind', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = fn(transaction.objectStore(store));
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () => reject(request.error);
  });
}

/* ---------- File d'opérations en attente ---------- */

export async function enqueueOperation(op: PendingOperation): Promise<void> {
  await tx(STORES.pending, 'readwrite', (s) => s.put(op));
}

export async function getPendingOperations(): Promise<PendingOperation[]> {
  return tx<PendingOperation[]>(STORES.pending, 'readonly', (s) => s.getAll());
}

export async function removeOperation(id: string): Promise<void> {
  await tx(STORES.pending, 'readwrite', (s) => s.delete(id));
}

export async function updateOperation(op: PendingOperation): Promise<void> {
  await tx(STORES.pending, 'readwrite', (s) => s.put(op));
}

/* ---------- Cache colis & événements ---------- */

export async function cacheParcels(parcels: unknown[]): Promise<void> {
  const db = await openDb();
  const transaction = db.transaction(STORES.parcels, 'readwrite');
  const store = transaction.objectStore(STORES.parcels);
  parcels.forEach((p: any) => store.put(p));
}

export async function getCachedParcels<T = unknown>(): Promise<T[]> {
  return tx<T[]>(STORES.parcels, 'readonly', (s) => s.getAll());
}

export async function cacheEvent(event: unknown): Promise<void> {
  await tx(STORES.events, 'readwrite', (s) => s.put(event));
}

export async function getEventsForParcel<T = unknown>(parcelId: string): Promise<T[]> {
  return new Promise(async (resolve, reject) => {
    const db = await openDb();
    const transaction = db.transaction(STORES.events, 'readonly');
    const index = transaction.objectStore(STORES.events).index('parcelId');
    const req = index.getAll(parcelId);
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}