import { useEffect, useMemo, useState } from 'react';
import { Package, Truck, CheckCircle2, Clock, Search, Filter, Plus, QrCode, LayoutDashboard, RefreshCw } from 'lucide-react';
import { api, DEMO_PARCELS, DEMO_EVENTS, getUser } from '@/services/api';
import { PARCEL_STATUS_LABELS } from '@/types';
import type { Parcel, ParcelStatus } from '@/types';
import ParcelForm from '@/components/parcels/ParcelForm';
import ParcelQRModal from '@/components/parcels/ParcelQRModal';
import TrackingTimeline from '@/components/parcels/TrackingTimeline';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Link } from 'react-router-dom';

export default function AgencyDashboard() {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ParcelStatus | 'all'>('all');
  const [destFilter, setDestFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [qrParcel, setQrParcel] = useState<Parcel | null>(null);
  const [selectedParcel, setSelectedParcel] = useState<Parcel | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const user = getUser();

  const fetchParcels = async () => {
    setLoading(true);
    const res = await api.parcels.list();
    if (res.ok) {
      setParcels(res.data);
      setDemoMode(false);
    } else {
      setParcels(DEMO_PARCELS);
      setDemoMode(true);
    }
    setLoading(false);
  };

  useEffect(() => { fetchParcels(); }, []);

  const destinations = useMemo(
    () => Array.from(new Set(parcels.map((p) => p.destinationCity))).sort(),
    [parcels]
  );

  const filtered = useMemo(() => {
    return parcels.filter((p) => {
      const matchSearch = !search ||
        p.trackingNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.senderName.toLowerCase().includes(search.toLowerCase()) ||
        p.recipientName.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchDest = destFilter === 'all' || p.destinationCity === destFilter;
      return matchSearch && matchStatus && matchDest;
    });
  }, [parcels, search, statusFilter, destFilter]);

  const stats = useMemo(() => {
    const total = parcels.length;
    const inTransit = parcels.filter((p) => p.status === 'in_transit').length;
    const delivered = parcels.filter((p) => p.status === 'delivered').length;
    const pending = parcels.filter((p) => p.status === 'registered' || p.status === 'pending_departure').length;
    return { total, inTransit, delivered, pending };
  }, [parcels]);

  const chartData = useMemo(
    () => (Object.keys(PARCEL_STATUS_LABELS) as ParcelStatus[]).map((s) => ({
      status: PARCEL_STATUS_LABELS[s].split(' ')[0],
      count: parcels.filter((p) => p.status === s).length
    })),
    [parcels]
  );

  const handleCreate = async (payload: Partial<Parcel>) => {
    const res = await api.parcels.create(payload);
    if (res.ok) {
      setParcels((prev) => [res.data, ...prev]);
      setShowForm(false);
      setToast('Colis enregistré sur le serveur ✓');
      setTimeout(() => setToast(null), 3000);
      return;
    }
    // Fallback démo local
    const newParcel: Parcel = {
      id: `local-${Date.now()}`,
      trackingNumber: payload.trackingNumber!,
      senderName: payload.senderName!,
      recipientName: payload.recipientName!,
      recipientPhone: payload.recipientPhone!,
      originCity: payload.originCity!,
      destinationCity: payload.destinationCity!,
      registeredAt: new Date().toISOString(),
      weightKg: payload.weightKg,
      description: payload.description,
      price: payload.price,
      status: (payload.status ?? 'registered') as ParcelStatus,
      createdAt: new Date().toISOString()
    };
    setParcels((prev) => [newParcel, ...prev]);
    setShowForm(false);
    setToast('API indisponible — colis ajouté localement (démo)');
    setTimeout(() => setToast(null), 3000);
  };

  const eventsFor = (parcelId: string) => DEMO_EVENTS.filter((e) => e.parcelId === parcelId);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <LayoutDashboard className="text-rim-green" size={24} />
          <h1 className="text-2xl font-bold text-rim-night">Tableau de bord Agence</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="rim-btn rim-btn-outline text-xs" onClick={fetchParcels}>
            <RefreshCw size={14} /> Rafraîchir
          </button>
          <button className="rim-btn rim-btn-primary" onClick={() => setShowForm((v) => !v)}>
            <Plus size={18} /> Nouveau colis
          </button>
        </div>
      </div>

      {!user && (
        <div className="rim-card p-3 flex items-center justify-between text-sm">
          <span className="text-rim-night/70">Vous n'êtes pas connecté — données publiques / démo.</span>
          <Link to="/login" className="rim-btn rim-btn-gold text-xs">Se connecter</Link>
        </div>
      )}

      {demoMode && (
        <div className="bg-rim-gold/20 border border-rim-gold text-rim-night text-sm px-4 py-2 rounded-lg">
          ⚠️ API indisponible — affichage des données de démonstration.
        </div>
      )}

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-2 rounded-lg">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total colis', value: stats.total, icon: Package, color: 'text-rim-green' },
          { label: 'En transit', value: stats.inTransit, icon: Truck, color: 'text-blue-600' },
          { label: 'Livrés', value: stats.delivered, icon: CheckCircle2, color: 'text-emerald-600' },
          { label: 'En attente', value: stats.pending, icon: Clock, color: 'text-amber-600' }
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rim-card p-4">
            <div className="flex items-center justify-between">
              <Icon className={color} size={22} />
              <span className="text-2xl font-extrabold text-rim-night">{value}</span>
            </div>
            <div className="text-xs text-rim-night/60 mt-1">{label}</div>
          </div>
        ))}
      </div>

      {showForm && (
        <ParcelForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
      )}

      <div className="rim-card p-4 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[220px]">
          <label className="rim-label">Recherche</label>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-rim-night/40" />
            <input
              className="rim-input pl-9"
              placeholder="N° suivi, expéditeur, destinataire…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="rim-label">Statut</label>
          <select
            className="rim-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ParcelStatus | 'all')}
          >
            <option value="all">Tous</option>
            {(Object.keys(PARCEL_STATUS_LABELS) as ParcelStatus[]).map((s) => (
              <option key={s} value={s}>{PARCEL_STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="rim-label">Destination</label>
          <select
            className="rim-input"
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
          >
            <option value="all">Toutes</option>
            {destinations.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      <div className="rim-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-rim-sand/40 text-rim-night/70 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">N° suivi</th>
              <th className="text-left px-4 py-3">Expéditeur</th>
              <th className="text-left px-4 py-3">Destinataire</th>
              <th className="text-left px-4 py-3">Trajet</th>
              <th className="text-left px-4 py-3">Statut</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-rim-night/50">Chargement…</td></tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-rim-night/50">
                  <Filter className="mx-auto mb-2" size={24} />
                  Aucun colis ne correspond aux filtres.
                </td>
              </tr>
            )}
            {!loading && filtered.map((p) => (
              <tr key={p.id} className="border-t border-rim-sand/30 hover:bg-rim-sand/10">
                <td className="px-4 py-3 font-mono text-xs font-semibold">{p.trackingNumber}</td>
                <td className="px-4 py-3">{p.senderName}</td>
                <td className="px-4 py-3">{p.recipientName}</td>
                <td className="px-4 py-3 text-xs">{p.originCity} → {p.destinationCity}</td>
                <td className="px-4 py-3">
                  <span className={`rim-badge rim-badge-${p.status}`}>
                    {PARCEL_STATUS_LABELS[p.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      className="p-1.5 rounded-lg hover:bg-rim-sand/50"
                      title="Voir QR"
                      onClick={() => setQrParcel(p)}
                    >
                      <QrCode size={16} className="text-rim-green" />
                    </button>
                    <button
                      className="p-1.5 rounded-lg hover:bg-rim-sand/50"
                      title="Voir historique"
                      onClick={() => setSelectedParcel(p)}
                    >
                      <Clock size={16} className="text-rim-night/70" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rim-card p-4">
        <h3 className="font-bold text-rim-night mb-3">Répartition par statut</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8D1A0" />
            <XAxis dataKey="status" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="count" fill="#087A4B" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {qrParcel && (
        <ParcelQRModal parcel={qrParcel} open={true} onClose={() => setQrParcel(null)} />
      )}

      {selectedParcel && (
        <div className="fixed inset-0 z-[1000] bg-rim-night/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="rim-card p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-rim-night">
                Historique — {selectedParcel.trackingNumber}
              </h3>
              <button onClick={() => setSelectedParcel(null)} className="rim-btn rim-btn-outline text-xs">
                Fermer
              </button>
            </div>
            <TrackingTimeline events={eventsFor(selectedParcel.id)} />
          </div>
        </div>
      )}
    </div>
  );
}