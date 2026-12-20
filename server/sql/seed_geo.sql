-- RimTrack — Seed des métadonnées wilayas (pas de géométrie inventée)
-- Les polygones officiels sont chargés depuis public/data/wilayas.geojson
-- via un script d'import (ogrinfo / ogr2ogr) ou une requête ST_GeomFromGeoJSON.

INSERT INTO wilayas (code, name, name_ar, region, color) VALUES
  ('NKC', 'Nouakchott', 'نواكشوط', 'Littoral', '#087A4B'),
  ('DKN', 'Dakhlet Nouadhibou', 'داخلت نواذيبو', 'Nord', '#11965B'),
  ('INN', 'Inchiri', 'إينشيري', 'Nord', '#11965B'),
  ('TRZ', 'Trarza', 'ترارزة', 'Sud-Ouest', '#F5B400'),
  ('BRK', 'Brakna', 'براكنة', 'Sud', '#F5B400'),
  ('GOR', 'Gorgol', 'غورغول', 'Sud', '#F5B400'),
  ('GDL', 'Guidimaka', 'غيديماغا', 'Sud', '#F5B400'),
  ('ADR', 'Adrar', 'أدرار', 'Nord', '#D9B77E'),
  ('TGN', 'Tagant', 'تكانت', 'Centre', '#D9B77E'),
  ('ASB', 'Assaba', 'العصابة', 'Sud', '#B88A50'),
  ('HCH', 'Hodh El Gharbi', 'الحوض الغربي', 'Est', '#B88A50'),
  ('HCS', 'Hodh Ech Chargui', 'الحوض الشرقي', 'Est', '#B88A50'),
  ('TIR', 'Tiris Zemmour', 'تيرس زمور', 'Nord', '#172B3D')
ON CONFLICT (code) DO NOTHING;

-- NOTE IMPORTANTE :
-- Ce fichier ne contient AUCUNE géométrie. Pour charger les polygones réels :
--   1. Convertir public/data/wilayas.geojson en table spatiale (ogr2ogr) :
--      ogr2ogr -f PostgreSQL PG:"dbname=rimtrack" public/data/wilayas.geojson \
--        -nln wilayas_geo -nlt MULTIPOLYGON -t_srs EPSG:4326
--   2. Joindre par code avec la table wilayas.
--   3. Idem pour public/data/routes.geojson -> table routes_geo (LINESTRING).

-- Compte agence démo : agence@rimtrack.mr / rimtrack123
INSERT INTO users (email, password_hash, full_name, role)
VALUES (
  'agence@rimtrack.mr',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  'Agence Démo RimTrack',
  'agency'
)
ON CONFLICT (email) DO NOTHING;

-- Véhicules démo avec positions GPS réelles (Nouakchott, Atar)
INSERT INTO vehicles (plate_number, brand, model, type, status, destination, position, position_source, last_gps_at)
VALUES
 ('1234 AB 01', 'Toyota', 'Hilux', 'camion', 'active', 'Nouadhibou',
  ST_SetSRID(ST_MakePoint(-15.9785,18.0735),4326)::geography, 'gps_live', now()),
 ('5678 CD 02', 'Mercedes', 'Sprinter', 'minibus', 'active', 'Atar',
  ST_SetSRID(ST_MakePoint(-13.34,20.517),4326)::geography, 'gps_live', now())
ON CONFLICT (plate_number) DO NOTHING;

-- Colis démo
INSERT INTO parcels (tracking_number, sender_name, recipient_name, recipient_phone,
  origin_city, origin_wilaya_code, destination_city, destination_wilaya_code,
  weight_kg, description, price, status)
VALUES
 ('RT-DEMO-0001', 'Fatimetou Ahmed', 'Mohamed Ould Salem', '+222 36 00 00 01',
  'Nouakchott', 'NKC', 'Nouadhibou', 'DKN', 12.5, 'Marchandises générales', 1500, 'in_transit'),
 ('RT-DEMO-0002', 'Aicha Mint Bilal', 'Sidi Mohamed', '+222 36 00 00 02',
  'Nouakchott', 'NKC', 'Kiffa', 'ASB', 3, 'Documents', 500, 'delivered')
ON CONFLICT (tracking_number) DO NOTHING;

-- Événements démo
INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
SELECT p.id, 'registered', now() - interval '2 days', p.origin_city, true
FROM parcels p WHERE p.tracking_number='RT-DEMO-0001'
ON CONFLICT DO NOTHING;

INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
SELECT p.id, 'in_transit', now() - interval '1 day', 'Axe Nouakchott–Nouadhibou', true
FROM parcels p WHERE p.tracking_number='RT-DEMO-0001'
ON CONFLICT DO NOTHING;