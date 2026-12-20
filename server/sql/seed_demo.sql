-- RimTrack — Seed démo (compte agence + véhicules + colis)
-- Mot de passe du compte démo : rimtrack123

INSERT INTO users (email, password_hash, full_name, role)
VALUES (
  'agence@rimtrack.mr',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  'Agence Démo RimTrack',
  'agency'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO vehicles (plate_number, brand, model, type, status, destination, position, position_source, last_gps_at)
VALUES
 ('1234 AB 01', 'Toyota', 'Hilux', 'camion', 'active', 'Nouadhibou',
  ST_SetSRID(ST_MakePoint(-15.9785,18.0735),4326)::geography, 'gps_live', now()),
 ('5678 CD 02', 'Mercedes', 'Sprinter', 'minibus', 'active', 'Atar',
  ST_SetSRID(ST_MakePoint(-13.34,20.517),4326)::geography, 'gps_live', now())
ON CONFLICT (plate_number) DO NOTHING;

INSERT INTO parcels (tracking_number, sender_name, recipient_name, recipient_phone,
  origin_city, origin_wilaya_code, destination_city, destination_wilaya_code,
  weight_kg, description, price, status)
VALUES
 ('RT-DEMO-0001', 'Fatimetou Ahmed', 'Mohamed Ould Salem', '+222 36 00 00 01',
  'Nouakchott', 'NKC', 'Nouadhibou', 'DKN', 12.5, 'Marchandises générales', 1500, 'in_transit'),
 ('RT-DEMO-0002', 'Aicha Mint Bilal', 'Sidi Mohamed', '+222 36 00 00 02',
  'Nouakchott', 'NKC', 'Kiffa', 'ASB', 3, 'Documents', 500, 'delivered')
ON CONFLICT (tracking_number) DO NOTHING;

INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
SELECT p.id, 'registered', now() - interval '2 days', p.origin_city, true
FROM parcels p WHERE p.tracking_number='RT-DEMO-0001';

INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
SELECT p.id, 'in_transit', now() - interval '1 day', 'Axe Nouakchott–Nouadhibou', true
FROM parcels p WHERE p.tracking_number='RT-DEMO-0001';

INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
SELECT p.id, 'registered', now() - interval '3 days', p.origin_city, true
FROM parcels p WHERE p.tracking_number='RT-DEMO-0002';

INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
SELECT p.id, 'in_transit', now() - interval '2 days', 'Route de l''Espoir', true
FROM parcels p WHERE p.tracking_number='RT-DEMO-0002';

INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
SELECT p.id, 'delivered', now() - interval '1 day', 'Kiffa', true
FROM parcels p WHERE p.tracking_number='RT-DEMO-0002';