import dotenv from 'dotenv';
dotenv.config({ path: new URL('../../.env', import.meta.url).pathname });

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

// --- Diagnostic au démarrage ---
console.log('=== RimTrack API boot ===');
console.log('CWD:', process.cwd());
console.log('DATABASE_URL défini ?', Boolean(process.env.DATABASE_URL));
console.log('DATABASE_URL type:', typeof process.env.DATABASE_URL);

if (!process.env.DATABASE_URL || typeof process.env.DATABASE_URL !== 'string') {
  throw new Error(
    'DATABASE_URL manquante ou invalide. Vérifiez le fichier .env à la racine du projet (~/rimtrack/.env).'
  );
}

const app = express();
const port = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_SECRET ?? 'rimtrack-dev-secret-change-me';

app.use(cors());
app.use(express.json({ limit: '4mb' }));

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.VERCEL === '1' ? { rejectUnauthorized: false } : undefined
});

interface AuthedRequest extends Request {
  user?: { id: string; role: string; agencyId?: string };
}

function authMiddleware(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Token manquant' });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as any;
    req.user = { id: payload.sub, role: payload.role, agencyId: payload.agencyId };
    next();
  } catch {
    return res.status(401).json({ code: 'INVALID_TOKEN', message: 'Token invalide' });
  }
}

function asyncHandler(fn: (req: AuthedRequest, res: Response) => Promise<any>) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

function mapParcel(row: any) {
  return {
    id: row.id,
    trackingNumber: row.tracking_number,
    senderName: row.sender_name,
    recipientName: row.recipient_name,
    recipientPhone: row.recipient_phone,
    originCity: row.origin_city,
    originWilayaCode: row.origin_wilaya_code,
    destinationCity: row.destination_city,
    destinationWilayaCode: row.destination_wilaya_code,
    registeredAt: row.registered_at,
    weightKg: row.weight_kg,
    description: row.description,
    price: row.price,
    agencyId: row.agency_id,
    vehicleId: row.vehicle_id,
    driverId: row.driver_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapEvent(row: any) {
  return {
    id: row.id,
    parcelId: row.parcel_id,
    status: row.status,
    occurredAt: row.occurred_at,
    location: row.location,
    position: row.lng != null && row.lat != null ? [row.lng, row.lat] : undefined,
    positionSource: row.position_source,
    actorId: row.actor_id,
    note: row.note,
    synced: row.synced,
    createdAt: row.created_at
  };
}

function mapVehicle(row: any) {
  return {
    id: row.id,
    plateNumber: row.plate_number,
    brand: row.brand,
    model: row.model,
    type: row.type,
    capacityKg: row.capacity_kg,
    driverId: row.driver_id,
    agencyId: row.agency_id,
    status: row.status,
    position: row.lng != null && row.lat != null ? [row.lng, row.lat] : undefined,
    positionSource: row.position_source,
    lastGpsAt: row.last_gps_at,
    speedKmh: row.speed_kmh,
    destination: row.destination,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/* ---------- AUTH ---------- */

app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const { email, password, fullName, role = 'agency' } = req.body ?? {};
  if (!email || !password || !fullName) {
    return res.status(400).json({ code: 'VALIDATION', message: 'email, password, fullName requis' });
  }
  const exists = await db.query('SELECT 1 FROM users WHERE email=$1', [email]);
  if (exists.rowCount) {
    return res.status(409).json({ code: 'EMAIL_TAKEN', message: 'Email déjà utilisé' });
  }
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await db.query(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1,$2,$3,$4) RETURNING id, email, full_name, role`,
    [email, hash, fullName, role]
  );
  res.status(201).json({ id: rows[0].id, email: rows[0].email, fullName: rows[0].full_name, role: rows[0].role });
}));

app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    return res.status(400).json({ code: 'VALIDATION', message: 'email, password requis' });
  }
  const { rows } = await db.query(
    `SELECT id, email, password_hash, full_name, role, agency_id FROM users WHERE email=$1`,
    [email]
  );
  if (rows.length === 0) {
    return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Identifiants invalides' });
  }
  const user = rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Identifiants invalides' });
  }
  const token = jwt.sign(
    { sub: user.id, role: user.role, agencyId: user.agency_id },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.json({
    token,
    user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role, agencyId: user.agency_id }
  });
}));

/* ---------- COLIS ---------- */

app.get('/api/parcels', authMiddleware, asyncHandler(async (_req, res) => {
  const { rows } = await db.query(
    `SELECT * FROM parcels ORDER BY created_at DESC LIMIT 500`
  );
  res.json(rows.map(mapParcel));
}));

app.get('/api/parcels/track/:trackingNumber', asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT * FROM parcels WHERE tracking_number=$1`,
    [req.params.trackingNumber]
  );
  if (rows.length === 0) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Colis introuvable' });
  }
  const parcel = mapParcel(rows[0]);
  const ev = await db.query(
    `SELECT e.*, ST_X(e.position::geometry) AS lng, ST_Y(e.position::geometry) AS lat
     FROM parcel_events e WHERE e.parcel_id=$1 ORDER BY e.occurred_at DESC`,
    [rows[0].id]
  );
  res.json({ ...parcel, events: ev.rows.map(mapEvent) });
}));

app.get('/api/parcels/:id', authMiddleware, asyncHandler(async (req, res) => {
  const { rows } = await db.query(`SELECT * FROM parcels WHERE id=$1`, [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ code: 'NOT_FOUND' });
  res.json(mapParcel(rows[0]));
}));

app.post('/api/parcels', authMiddleware, asyncHandler(async (req, res) => {
  const {
    trackingNumber, senderName, recipientName, recipientPhone,
    originCity, originWilayaCode, destinationCity, destinationWilayaCode,
    weightKg, description, price, agencyId, vehicleId, driverId, status
  } = req.body ?? {};

  if (!senderName || !recipientName || !recipientPhone || !originCity || !destinationCity) {
    return res.status(400).json({ code: 'VALIDATION', message: 'Champs obligatoires manquants' });
  }
  const tn = trackingNumber ?? `RT-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO parcels
       (tracking_number, sender_name, recipient_name, recipient_phone,
        origin_city, origin_wilaya_code, destination_city, destination_wilaya_code,
        weight_kg, description, price, agency_id, vehicle_id, driver_id, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [tn, senderName, recipientName, recipientPhone,
       originCity, originWilayaCode ?? null, destinationCity, destinationWilayaCode ?? null,
       weightKg ?? null, description ?? null, price ?? null,
       agencyId ?? req.user?.agencyId ?? null, vehicleId ?? null, driverId ?? null,
       status ?? 'registered']
    );
    const parcel = rows[0];
    await client.query(
      `INSERT INTO parcel_events (parcel_id, status, occurred_at, location, synced)
       VALUES ($1, $2, now(), $3, true)`,
      [parcel.id, parcel.status, originCity]
    );
    await client.query('COMMIT');
    res.status(201).json(mapParcel(parcel));
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

app.put('/api/parcels/:id', authMiddleware, asyncHandler(async (req, res) => {
  const fields: Record<string, unknown> = req.body ?? {};
  const allowed = [
    'sender_name','recipient_name','recipient_phone','origin_city','destination_city',
    'weight_kg','description','price','vehicle_id','driver_id','status'
  ];
  const keys = Object.keys(fields).filter((k) => allowed.includes(k));
  if (keys.length === 0) return res.status(400).json({ code: 'VALIDATION', message: 'Aucun champ modifiable' });
  const set = keys.map((k, i) => `${k}=$${i + 1}`).join(', ');
  const values = keys.map((k) => (fields as any)[k]);
  values.push(req.params.id);
  const { rows } = await db.query(
    `UPDATE parcels SET ${set}, updated_at=now() WHERE id=$${values.length} RETURNING *`,
    values
  );
  if (rows.length === 0) return res.status(404).json({ code: 'NOT_FOUND' });
  res.json(mapParcel(rows[0]));
}));

/* ---------- ÉVÉNEMENTS ---------- */

app.get('/api/parcels/:id/events', authMiddleware, asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT e.*, ST_X(e.position::geometry) AS lng, ST_Y(e.position::geometry) AS lat
     FROM parcel_events e WHERE e.parcel_id=$1 ORDER BY e.occurred_at DESC`,
    [req.params.id]
  );
  res.json(rows.map(mapEvent));
}));

app.post('/api/parcels/:id/events', authMiddleware, asyncHandler(async (req, res) => {
  const { status, occurredAt, location, position, positionSource, note } = req.body ?? {};
  if (!status) return res.status(400).json({ code: 'VALIDATION', message: 'status requis' });

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO parcel_events
       (parcel_id, status, occurred_at, location, position, position_source, actor_id, note, synced)
       VALUES (
         $1,$2,$3,$4,
         CASE WHEN $5::float8 IS NULL OR $6::float8 IS NULL THEN NULL
              ELSE ST_SetSRID(ST_MakePoint($5::float8,$6::float8),4326)::geography END,
         $7,$8,$9,true
       )
       RETURNING *, ST_X(position::geometry) AS lng, ST_Y(position::geometry) AS lat`,
      [req.params.id, status, occurredAt ?? new Date().toISOString(),
       location ?? null,
       position ? position[0] : null, position ? position[1] : null,
       positionSource ?? null, req.user?.id ?? null, note ?? null]
    );
    await client.query(`UPDATE parcels SET status=$1, updated_at=now() WHERE id=$2`, [status, req.params.id]);
    await client.query('COMMIT');
    res.status(201).json(mapEvent(rows[0]));
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

/* ---------- VÉHICULES ---------- */

app.get('/api/vehicles', authMiddleware, asyncHandler(async (_req, res) => {
  const { rows } = await db.query(
    `SELECT v.*, ST_X(v.position::geometry) AS lng, ST_Y(v.position::geometry) AS lat
     FROM vehicles v ORDER BY v.created_at DESC`
  );
  res.json(rows.map(mapVehicle));
}));

app.post('/api/vehicles', authMiddleware, asyncHandler(async (req, res) => {
  const { plateNumber, brand, model, type, capacityKg, driverId, agencyId, status, destination, position, positionSource } = req.body ?? {};
  if (!plateNumber || !type) {
    return res.status(400).json({ code: 'VALIDATION', message: 'plateNumber et type requis' });
  }
  const { rows } = await db.query(
    `INSERT INTO vehicles
     (plate_number, brand, model, type, capacity_kg, driver_id, agency_id, status, destination,
      position, position_source, last_gps_at)
     VALUES (
       $1,$2,$3,$4,$5,$6,$7,$8,$9,
       CASE WHEN $10::float8 IS NULL OR $11::float8 IS NULL THEN NULL
            ELSE ST_SetSRID(ST_MakePoint($10::float8,$11::float8),4326)::geography END,
       $12,
       CASE WHEN $10::float8 IS NULL THEN NULL ELSE now() END
     )
     RETURNING *, ST_X(position::geometry) AS lng, ST_Y(position::geometry) AS lat`,
    [plateNumber, brand ?? null, model ?? null, type, capacityKg ?? null,
     driverId ?? null, agencyId ?? req.user?.agencyId ?? null, status ?? 'active',
     destination ?? null,
     position ? position[0] : null, position ? position[1] : null,
     positionSource ?? null]
  );
  res.status(201).json(mapVehicle(rows[0]));
}));

app.put('/api/vehicles/:id', authMiddleware, asyncHandler(async (req, res) => {
  const allowed = ['brand','model','type','capacity_kg','driver_id','status','destination'];
  const body = req.body ?? {};
  const keys = Object.keys(body).filter((k) => allowed.includes(k));
  if (keys.length === 0) return res.status(400).json({ code: 'VALIDATION', message: 'Aucun champ modifiable' });
  const set = keys.map((k, i) => `${k}=$${i + 1}`).join(', ');
  const values = keys.map((k) => body[k]);
  values.push(req.params.id);
  const { rows } = await db.query(
    `UPDATE vehicles SET ${set}, updated_at=now() WHERE id=$${values.length}
     RETURNING *, ST_X(position::geometry) AS lng, ST_Y(position::geometry) AS lat`,
    values
  );
  if (rows.length === 0) return res.status(404).json({ code: 'NOT_FOUND' });
  res.json(mapVehicle(rows[0]));
}));

/* ---------- CHAUFFEURS ---------- */

app.get('/api/drivers', authMiddleware, asyncHandler(async (_req, res) => {
  const { rows } = await db.query(`SELECT * FROM drivers ORDER BY created_at DESC`);
  res.json(rows);
}));

app.post('/api/drivers', authMiddleware, asyncHandler(async (req, res) => {
  const { fullName, phone, licenseNumber, agencyId } = req.body ?? {};
  if (!fullName || !phone) {
    return res.status(400).json({ code: 'VALIDATION', message: 'fullName et phone requis' });
  }
  const { rows } = await db.query(
    `INSERT INTO drivers (full_name, phone, license_number, agency_id)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [fullName, phone, licenseNumber ?? null, agencyId ?? req.user?.agencyId ?? null]
  );
  res.status(201).json(rows[0]);
}));

/* ---------- CARTOGRAPHIE ---------- */

app.get('/api/geo/wilayas', asyncHandler(async (_req, res) => {
  const { rows } = await db.query(`SELECT code, name, name_ar, region, color FROM wilayas`);
  res.json(rows);
}));

app.get('/api/geo/routes', asyncHandler(async (_req, res) => {
  res.json([]);
}));

app.get('/api/geo/vehicles', asyncHandler(async (_req, res) => {
  const { rows } = await db.query(
    `SELECT id, plate_number, type, status, destination,
            ST_X(position::geometry) AS lng,
            ST_Y(position::geometry) AS lat,
            position_source, last_gps_at
     FROM vehicles WHERE position IS NOT NULL`
  );
  res.json(rows.map((r) => ({
    id: r.id,
    plateNumber: r.plate_number,
    type: r.type,
    status: r.status,
    destination: r.destination,
    position: r.lng != null && r.lat != null ? [r.lng, r.lat] : undefined,
    positionSource: r.position_source,
    lastGpsAt: r.last_gps_at
  })));
}));

/* ---------- Gestion erreurs ---------- */

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API ERROR]', err);
  res.status(500).json({
    code: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'production' ? 'Erreur serveur' : (err?.message ?? 'Erreur')
  });
});

// Sur Vercel (serverless), on exporte l'app
if (process.env.VERCEL !== '1') {
  app.listen(port, () => {
    console.log(`RimTrack API → http://localhost:${port} (db: rimtrack)`);
  });
}

export default app;