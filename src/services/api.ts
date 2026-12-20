import type {
  Parcel, ParcelEvent, Vehicle, Driver, ApiResult
} from '@/types';

const API_BASE = '/api';
const TOKEN_KEY = 'rimtrack_token';
const USER_KEY = 'rimtrack_user';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t: string | null) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}
export function getUser(): { id: string; email: string; fullName: string; role: string } | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}
export function setUser(u: any | null) {
  if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
  else localStorage.removeItem(USER_KEY);
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const token = getToken();
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {})
      },
      ...init
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ code: 'HTTP_ERROR', message: res.statusText }));
      return { ok: false, error: err };
    }
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch (e: any) {
    return { ok: false, error: { code: 'NETWORK', message: e?.message ?? 'Erreur réseau' } };
  }
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: any }>('/auth/login', {
        method: 'POST', body: JSON.stringify({ email, password })
      }),
    register: (payload: { email: string; password: string; fullName: string; role: string }) =>
      request<{ id: string }>('/auth/register', { method: 'POST', body: JSON.stringify(payload) })
  },
  parcels: {
    list: () => request<Parcel[]>('/parcels'),
    get: (id: string) => request<Parcel>(`/parcels/${id}`),
    create: (payload: Partial<Parcel>) =>
      request<Parcel>('/parcels', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id: string, payload: Partial<Parcel>) =>
      request<Parcel>(`/parcels/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    track: (trackingNumber: string) =>
      request<Parcel & { events: ParcelEvent[] }>(`/parcels/track/${trackingNumber}`),
    events: (id: string) => request<ParcelEvent[]>(`/parcels/${id}/events`),
    addEvent: (id: string, payload: Partial<ParcelEvent>) =>
      request<ParcelEvent>(`/parcels/${id}/events`, { method: 'POST', body: JSON.stringify(payload) })
  },
  vehicles: {
    list: () => request<Vehicle[]>('/vehicles'),
    create: (payload: Partial<Vehicle>) =>
      request<Vehicle>('/vehicles', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id: string, payload: Partial<Vehicle>) =>
      request<Vehicle>(`/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
  },
  drivers: {
    list: () => request<Driver[]>('/drivers'),
    create: (payload: Partial<Driver>) =>
      request<Driver>('/drivers', { method: 'POST', body: JSON.stringify(payload) })
  },
  geo: {
    wilayas: () => request<unknown>('/geo/wilayas'),
    routes: () => request<unknown>('/geo/routes'),
    vehicles: () => request<Vehicle[]>('/geo/vehicles')
  }
};

/* ---------- Données de démonstration (fallback si API coupée) ---------- */

export const DEMO_PARCELS: Parcel[] = [
  {
    id: 'demo-p1', trackingNumber: 'RT-DEMO-0001',
    senderName: 'Fatimetou Ahmed', recipientName: 'Mohamed Ould Salem',
    recipientPhone: '+222 36 00 00 01',
    originCity: 'Nouakchott', originWilayaCode: 'NKC',
    destinationCity: 'Nouadhibou', destinationWilayaCode: 'DKN',
    registeredAt: '2025-11-10T09:00:00.000Z',
    weightKg: 12.5, description: 'Colis de démonstration — marchandises générales',
    price: 1500, status: 'in_transit',
    createdAt: '2025-11-10T09:00:00.000Z'
  },
  {
    id: 'demo-p2', trackingNumber: 'RT-DEMO-0002',
    senderName: 'Aicha Mint Bilal', recipientName: 'Sidi Mohamed',
    recipientPhone: '+222 36 00 00 02',
    originCity: 'Nouakchott', originWilayaCode: 'NKC',
    destinationCity: 'Kiffa', destinationWilayaCode: 'ASB',
    registeredAt: '2025-11-11T14:20:00.000Z',
    weightKg: 3, description: 'Documents — démonstration',
    price: 500, status: 'delivered',
    createdAt: '2025-11-11T14:20:00.000Z'
  }
];

export const DEMO_EVENTS: ParcelEvent[] = [
  { id: 'e1', parcelId: 'demo-p1', status: 'registered', occurredAt: '2025-11-10T09:00:00.000Z', location: 'Nouakchott', synced: true, createdAt: '2025-11-10T09:00:00.000Z' },
  { id: 'e2', parcelId: 'demo-p1', status: 'pending_departure', occurredAt: '2025-11-10T11:30:00.000Z', location: 'Agence Nouakchott', synced: true, createdAt: '2025-11-10T11:30:00.000Z' },
  { id: 'e3', parcelId: 'demo-p1', status: 'in_transit', occurredAt: '2025-11-10T15:00:00.000Z', location: 'Axe Nouakchott–Nouadhibou', synced: true, createdAt: '2025-11-10T15:00:00.000Z' },
  { id: 'e4', parcelId: 'demo-p2', status: 'registered', occurredAt: '2025-11-11T14:20:00.000Z', location: 'Nouakchott', synced: true, createdAt: '2025-11-11T14:20:00.000Z' },
  { id: 'e5', parcelId: 'demo-p2', status: 'in_transit', occurredAt: '2025-11-11T17:00:00.000Z', location: 'Route de l’Espoir', synced: true, createdAt: '2025-11-11T17:00:00.000Z' },
  { id: 'e6', parcelId: 'demo-p2', status: 'delivered', occurredAt: '2025-11-12T10:15:00.000Z', location: 'Kiffa', synced: true, createdAt: '2025-11-12T10:15:00.000Z' }
];

export function generateTrackingNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(Math.random() * 900000 + 100000);
  return `RT-${year}-${rand}`;
}