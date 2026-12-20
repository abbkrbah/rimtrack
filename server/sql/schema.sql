-- RimTrack — Schéma PostgreSQL + PostGIS
-- Exécuter : psql -d rimtrack -f server/sql/schema.sql

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;

-- Utilisateurs
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','agency','driver','client')),
  phone TEXT,
  agency_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- Agences
CREATE TABLE IF NOT EXISTS agencies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  wilaya_code TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  geom GEOGRAPHY(POINT, 4326),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

ALTER TABLE users
  ADD CONSTRAINT fk_users_agency FOREIGN KEY (agency_id) REFERENCES agencies(id) ON DELETE SET NULL;

-- Chauffeurs
CREATE TABLE IF NOT EXISTS drivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  license_number TEXT,
  agency_id UUID REFERENCES agencies(id) ON DELETE SET NULL,
  vehicle_id UUID,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- Véhicules
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plate_number TEXT UNIQUE NOT NULL,
  brand TEXT,
  model TEXT,
  type TEXT NOT NULL,
  capacity_kg NUMERIC,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  agency_id UUID REFERENCES agencies(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','idle','maintenance','out_of_service')),
  position GEOGRAPHY(POINT, 4326),
  position_source TEXT CHECK (position_source IN ('gps_live','gps_last_known','demo','manual')),
  last_gps_at TIMESTAMPTZ,
  speed_kmh NUMERIC,
  destination TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

ALTER TABLE drivers
  ADD CONSTRAINT fk_drivers_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL;

-- Colis
CREATE TABLE IF NOT EXISTS parcels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tracking_number TEXT UNIQUE NOT NULL,
  sender_name TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  origin_city TEXT NOT NULL,
  origin_wilaya_code TEXT,
  destination_city TEXT NOT NULL,
  destination_wilaya_code TEXT,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  weight_kg NUMERIC,
  description TEXT,
  price NUMERIC,
  agency_id UUID REFERENCES agencies(id) ON DELETE SET NULL,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'registered'
    CHECK (status IN ('registered','pending_departure','in_transit','arrived','out_for_delivery','delivered','returned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_parcels_tracking ON parcels(tracking_number);
CREATE INDEX IF NOT EXISTS idx_parcels_status ON parcels(status);
CREATE INDEX IF NOT EXISTS idx_parcels_agency ON parcels(agency_id);

-- Événements de suivi
CREATE TABLE IF NOT EXISTS parcel_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  location TEXT,
  position GEOGRAPHY(POINT, 4326),
  position_source TEXT,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  synced BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_parcel_events_parcel ON parcel_events(parcel_id);
CREATE INDEX IF NOT EXISTS idx_parcel_events_occurred ON parcel_events(occurred_at DESC);

-- Trajets
CREATE TABLE IF NOT EXISTS trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  origin_city TEXT NOT NULL,
  destination_city TEXT NOT NULL,
  corridor_id TEXT,
  departure_at TIMESTAMPTZ,
  arrival_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','in_progress','completed','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- Positions GPS
CREATE TABLE IF NOT EXISTS gps_positions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  position GEOGRAPHY(POINT, 4326) NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('gps_live','gps_last_known','demo','manual')),
  speed_kmh NUMERIC,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gps_vehicle_time ON gps_positions(vehicle_id, recorded_at DESC);

-- Wilayas (référentiel métadonnées — les géométries viennent de wilayas.geojson)
CREATE TABLE IF NOT EXISTS wilayas (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_ar TEXT,
  region TEXT,
  color TEXT
);