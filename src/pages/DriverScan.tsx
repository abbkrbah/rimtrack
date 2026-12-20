import { useEffect, useRef, useState } from 'react';
import { ScanLine, MapPin, Package, CheckCircle2, CloudOff, Wifi, RefreshCw } from 'lucide-react';
import type { Parcel, ParcelStatus, PendingOperation } from '@/types';
import { PARCEL_STATUS_LABELS } from '@/types';
import { api, DEMO_PARCELS } from '@/services/api';
import { enqueueOperation, getPendingOperations } from '@/db/offlineDb';
import { syncNow } from '@/services/syncService';

const NEXT_STATUS: Record<ParcelStatus, ParcelStatus> = {
  registered: 'pending_departure',
  pending_departure: 'in_transit',
  in_transit: 'arrived',
  arrived: 'out_for_delivery',
  out_for_delivery: 'delivered',
  delivered: 'delivered',
  returned: 'returned'
};

export default function DriverScan() {
  const [manualCode, setManualCode] = useState('');
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [scanResult, setScanResult] = useState<{ tracking: string; next: ParcelStatus } | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const scannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const on = () => { setOnline(true); syncNow().then(refresh); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    loadParcels();
    refresh();
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const loadParcels = async () => {
    setLoading(true);
    const res = await api.parcels.list();
    if (res.ok) setParcels(res.data);
    else setParcels(DEMO_PARCELS);
    setLoading(false);
  };

  const refresh = async () => {
    const ops = await getPendingOperations();
    setPendingCount(ops.length);
  };

  const captureGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition([pos.coords.longitude, pos.coords.latitude]),
      () => setPosition(null),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleScan = async () => {
    const raw = manualCode.trim();
    if (!raw) return;
    let tracking = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed.tracking) tracking = parsed.tracking;
    } catch { /* chaîne brute */ }

    const parcel = parcels.find((p) => p.trackingNumber === tracking);
    if (!parcel) {
      setMsg(`Colis introuvable : ${tracking}`);
      setTimeout(() => setMsg(null), 3000);
      return;
    }
    const next = NEXT_STATUS[parcel.status];
    setScanResult({ tracking, next });

    // Si en ligne → API directe
    if (online) {
      const res = await api.parcels.addEvent(parcel.id, {
        status: next,
        occurredAt: new Date().toISOString(),
        position: position ?? undefined,
        positionSource: position ? 'gps_live' : 'manual',
        synced: true
      });
      if (res.ok) {
        setMsg('Statut mis à jour sur le serveur ✓');
        setParcels((prev) => prev.map((p) => p.id === parcel.id ? { ...p, status: next } : p));
        setManualCode('');
        setTimeout(() => setMsg(null), 3000);
        return;
      }
    }

    // Hors ligne ou API KO → IndexedDB
    const op: PendingOperation = {
      id: crypto.randomUUID(),
      kind: 'parcel_event',
      payload: {
        parcelId: parcel.id,
        trackingNumber: tracking,
        status: next,
        occurredAt: new Date().toISOString(),
        position,
        positionSource: position ? 'gps_live' : 'manual'
      },
      createdAt: new Date().toISOString(),
      attempts: 0
    };
    await enqueueOperation(op);
    await refresh();
    setParcels((prev) => prev.map((p) => p.id === parcel.id ? { ...p, status: next } : p));
    setMsg('Hors ligne — enregistré localement, synchronisation différée');
    setManualCode('');
    setTimeout(() => setMsg(null), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ScanLine className="text-rim-green" size={24} />
          <h1 className="text-2xl font-bold text-rim-night">Espace Chauffeur</h1>
        </div>
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
          online ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
        }`}>
          {online ? <Wifi size={14} /> : <CloudOff size={14} />}
          {online ? 'En ligne' : 'Hors ligne'}
        </div>
      </div>

      <div className="rim-card p-5">
        <h2 className="font-bold text-rim-night mb-3">Scanner un QR code</h2>
        <p className="text-xs text-rim-night/60 mb-3">
          Collez le contenu du QR (JSON ou numéro de suivi).
        </p>
        <div className="flex gap-2">
          <input
            ref={scannerRef}
            className="rim-input"
            placeholder='{"tracking":"RT-DEMO-0001",...}'
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleScan()}
          />
          <button className="rim-btn rim-btn-primary" onClick={handleScan}>Valider</button>
        </div>
        <button className="rim-btn rim-btn-outline mt-3 text-xs" onClick={captureGps}>
          <MapPin size={14} /> Capturer position GPS
        </button>
        {position && (
          <div className="text-xs text-rim-night/60 mt-2">
            Position : {position[1].toFixed(4)}, {position[0].toFixed(4)}
          </div>
        )}
      </div>

      {scanResult && (
        <div className="rim-card p-4 border-l-4 border-rim-green">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="text-rim-green" size={18} />
            <span className="font-bold text-rim-night">Scan enregistré</span>
          </div>
          <div className="text-sm text-rim-night/70">
            Colis <span className="font-mono font-semibold">{scanResult.tracking}</span> →
            <span className={`rim-badge rim-badge-${scanResult.next} ml-1`}>
              {PARCEL_STATUS_LABELS[scanResult.next]}
            </span>
          </div>
        </div>
      )}

      {msg && (
        <div className="bg-rim-sand/50 border border-rim-sandDark text-rim-night text-sm px-4 py-2 rounded-lg">
          {msg}
        </div>
      )}

      <div className="rim-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-rim-night flex items-center gap-2">
            <Package size={18} /> Colis affectés
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-rim-night/60">{pendingCount} en attente</span>
            <button className="p-1.5 rounded hover:bg-rim-sand/40" onClick={() => { loadParcels(); syncNow().then(refresh); }}>
              <RefreshCw size={14} />
            </button>
          </div>
        </div>
        {loading ? (
          <div className="text-sm text-rim-night/50">Chargement…</div>
        ) : (
          <ul className="space-y-2">
            {parcels.map((p) => (
              <li key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-rim-offWhite border border-rim-sand/40">
                <div>
                  <div className="font-mono text-xs font-bold text-rim-night">{p.trackingNumber}</div>
                  <div className="text-xs text-rim-night/60">
                    {p.originCity} → {p.destinationCity} · {p.recipientName}
                  </div>
                </div>
                <span className={`rim-badge rim-badge-${p.status}`}>
                  {PARCEL_STATUS_LABELS[p.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}