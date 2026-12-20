// src/types/index.ts — RimTrack — Types métier partagés

export type UUID = string;
export type ISODateString = string;

/** Source d'une position GPS : distingue démo et réel (règle §6). */
export type PositionSource = 'gps_live' | 'gps_last_known' | 'demo' | 'manual';

/* ---------- Wilayas & géographie ---------- */

export interface Wilaya {
  code: string;
  name: string;
  nameAr?: string;
  region?: string;
  center?: [number, number];
  color?: string;
}

export interface Corridor {
  id: string;
  name: string;
  wilayas: string[];
  distanceKm?: number;
  durationHours?: number;
  color?: string;
  description?: string;
}

/* ---------- Utilisateurs / agences / chauffeurs / véhicules ---------- */

export type UserRole = 'admin' | 'agency' | 'driver' | 'client';

export interface User {
  id: UUID;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  agencyId?: UUID;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

export interface Agency {
  id: UUID;
  name: string;
  city: string;
  wilayaCode: string;
  address?: string;
  phone?: string;
  email?: string;
  position?: [number, number];
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

export type VehicleStatus = 'active' | 'idle' | 'maintenance' | 'out_of_service';

export interface Vehicle {
  id: UUID;
  plateNumber: string;
  brand?: string;
  model?: string;
  type: string;
  capacityKg?: number;
  driverId?: UUID;
  agencyId?: UUID;
  status: VehicleStatus;
  position?: [number, number];
  positionSource?: PositionSource;
  lastGpsAt?: ISODateString;
  speedKmh?: number;
  destination?: string;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

export interface Driver {
  id: UUID;
  fullName: string;
  phone: string;
  licenseNumber?: string;
  agencyId?: UUID;
  vehicleId?: UUID;
  active: boolean;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

/* ---------- Colis & événements ---------- */

export type ParcelStatus =
  | 'registered'
  | 'pending_departure'
  | 'in_transit'
  | 'arrived'
  | 'out_for_delivery'
  | 'delivered'
  | 'returned';

export const PARCEL_STATUS_LABELS: Record<ParcelStatus, string> = {
  registered: 'Enregistré',
  pending_departure: 'En attente de départ',
  in_transit: 'En transit',
  arrived: 'Arrivé à destination',
  out_for_delivery: 'En cours de livraison',
  delivered: 'Livré',
  returned: 'Retourné'
};

export interface Parcel {
  id: UUID;
  trackingNumber: string;
  senderName: string;
  recipientName: string;
  recipientPhone: string;
  originCity: string;
  originWilayaCode?: string;
  destinationCity: string;
  destinationWilayaCode?: string;
  registeredAt: ISODateString;
  weightKg?: number;
  description?: string;
  price?: number;
  agencyId?: UUID;
  vehicleId?: UUID;
  driverId?: UUID;
  status: ParcelStatus;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

export interface ParcelEvent {
  id: UUID;
  parcelId: UUID;
  status: ParcelStatus;
  occurredAt: ISODateString;
  location?: string;
  position?: [number, number];
  positionSource?: PositionSource;
  actorId?: UUID;
  note?: string;
  synced: boolean;
  createdAt: ISODateString;
}

/* ---------- Trajets & GPS ---------- */

export type TripStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled';

export interface Trip {
  id: UUID;
  vehicleId: UUID;
  driverId?: UUID;
  originCity: string;
  destinationCity: string;
  corridorId?: string;
  departureAt?: ISODateString;
  arrivalAt?: ISODateString;
  status: TripStatus;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

export interface GpsPosition {
  id: UUID;
  vehicleId: UUID;
  position: [number, number];
  source: PositionSource;
  speedKmh?: number;
  recordedAt: ISODateString;
}

/* ---------- Synchronisation offline ---------- */

export type SyncState = 'online' | 'offline' | 'syncing' | 'synced' | 'error';

export interface PendingOperation<T = unknown> {
  id: UUID;
  kind: 'parcel_event' | 'parcel_create' | 'parcel_update' | 'gps_position';
  payload: T;
  createdAt: ISODateString;
  attempts: number;
  lastError?: string;
}

/* ---------- Réponses API ---------- */

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/* ---------- GeoJSON ---------- */

export interface GeoJsonFeature<P = Record<string, unknown>> {
  type: 'Feature';
  properties: P;
  geometry: {
    type: 'Polygon' | 'MultiPolygon' | 'LineString' | 'MultiLineString' | 'Point';
    coordinates: unknown;
  };
}

export interface GeoJsonFeatureCollection<P = Record<string, unknown>> {
  type: 'FeatureCollection';
  features: GeoJsonFeature<P>[];
}