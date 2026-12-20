import { getPendingOperations, removeOperation, updateOperation } from '@/db/offlineDb';
import { api } from '@/services/api';
import type { SyncState, PendingOperation } from '@/types';

type Listener = (state: SyncState, pending: number, message?: string) => void;
const listeners = new Set<Listener>();

export function onSyncUpdate(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(state: SyncState, pending: number, message?: string) {
  listeners.forEach((l) => l(state, pending, message));
}

let syncing = false;

export async function syncNow(): Promise<{ synced: number; failed: number }> {
  if (syncing) return { synced: 0, failed: 0 };
  if (!navigator.onLine) {
    const ops = await getPendingOperations();
    emit('offline', ops.length, 'Hors ligne');
    return { synced: 0, failed: 0 };
  }

  syncing = true;
  const ops = await getPendingOperations();
  emit('syncing', ops.length);
  let synced = 0;
  let failed = 0;

  for (const op of ops) {
    try {
      const ok = await pushOperation(op);
      if (ok) {
        await removeOperation(op.id);
        synced++;
      } else {
        failed++;
        await updateOperation({ ...op, attempts: op.attempts + 1, lastError: 'Rejet serveur' });
      }
    } catch (e: any) {
      failed++;
      await updateOperation({ ...op, attempts: op.attempts + 1, lastError: e?.message ?? 'Erreur réseau' });
    }
  }

  syncing = false;
  const remaining = (await getPendingOperations()).length;
  emit(remaining === 0 ? 'synced' : 'error', remaining,
    remaining === 0 ? 'Synchronisation terminée' : `${remaining} opération(s) en échec`);
  return { synced, failed };
}

async function pushOperation(op: PendingOperation): Promise<boolean> {
  switch (op.kind) {
    case 'parcel_event': {
      const payload = op.payload as any;
      const res = await api.parcels.addEvent(payload.parcelId, {
        status: payload.status,
        occurredAt: payload.occurredAt,
        position: payload.position,
        positionSource: payload.positionSource,
        synced: true
      });
      return res.ok;
    }
    case 'parcel_create': {
      const res = await api.parcels.create(op.payload as any);
      return res.ok;
    }
    case 'parcel_update': {
      const p = op.payload as any;
      const res = await api.parcels.update(p.id, p);
      return res.ok;
    }
    case 'gps_position':
      return false;
    default:
      return false;
  }
}

export function startAutoSync(): () => void {
  const onOnline = () => { syncNow(); };
  window.addEventListener('online', onOnline);
  const interval = window.setInterval(() => {
    if (navigator.onLine) syncNow();
  }, 30000);
  return () => {
    window.removeEventListener('online', onOnline);
    window.clearInterval(interval);
  };
}