import { useState } from 'react';
// Après (import final propre)
import { Search, Package, MapPin, Clock, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, DEMO_PARCELS, DEMO_EVENTS } from '@/services/api';
import type { Parcel, ParcelEvent } from '@/types';
import { PARCEL_STATUS_LABELS } from '@/types';
import TrackingTimeline from '@/components/parcels/TrackingTimeline';

export default function TrackParcel() {
  const [tn, setTn] = useState('');
  const [loading, setLoading] = useState(false);
  const [parcel, setParcel] = useState<(Parcel & { events: ParcelEvent[] }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const query = tn.trim();
    if (!query) return;
    setLoading(true);
    setError(null);
    setParcel(null);
    setDemoMode(false);

    const res = await api.parcels.track(query);
    if (res.ok) {
      setParcel(res.data);
      setLoading(false);
      return;
    }
    // Fallback démo
    const demo = DEMO_PARCELS.find(p => p.trackingNumber.toLowerCase() === query.toLowerCase());
    if (demo) {
      setParcel({ ...demo, events: DEMO_EVENTS.filter(ev => ev.parcelId === demo.id) });
      setDemoMode(true);
    } else {
      setError(`Aucun colis trouvé pour « ${query} ».`);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-rim-green font-semibold mb-4 hover:underline">
        <ArrowLeft size={16} /> Retour à l'accueil
      </Link>

      <div className="flex items-center gap-2 mb-2">
        <Package className="text-rim-green" size={26} />
        <h1 className="text-2xl font-bold text-rim-night">Suivre un colis</h1>
      </div>
      <p className="text-rim-night/60 mb-6">
        Entrez le numéro de suivi (ex. <code className="bg-rim-sand/50 px-1 rounded">RT-DEMO-0001</code>).
      </p>

      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <input
          className="rim-input flex-1 font-mono"
          placeholder="RT-2025-123456"
          value={tn}
          onChange={(e) => setTn(e.target.value)}
        />
        <button type="submit" className="rim-btn rim-btn-primary" disabled={loading}>
          <Search size={16} /> {loading ? 'Recherche…' : 'Suivre'}
        </button>
      </form>

      {error && (
        <div className="rim-card p-4 text-red-700 border-l-4 border-red-500">{error}</div>
      )}

      {demoMode && parcel && (
        <div className="mb-4 px-3 py-2 rounded-lg bg-rim-gold/20 border border-rim-gold text-rim-night text-xs font-semibold">
          ⚠️ Résultat issu des données de démonstration (API indisponible)
        </div>
      )}

      {parcel && (
        <div className="space-y-4 animate-fadeInUp">
          <div className="rim-card p-5">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <div className="text-xs text-rim-night/60 uppercase">N° de suivi</div>
                <div className="font-mono font-bold text-lg text-rim-night">{parcel.trackingNumber}</div>
              </div>
              <span className={`rim-badge rim-badge-${parcel.status}`}>
                {PARCEL_STATUS_LABELS[parcel.status]}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
              <div className="flex items-start gap-2">
                <MapPin size={16} className="text-rim-green mt-0.5" />
                <div>
                  <div className="text-xs text-rim-night/60">Trajet</div>
                  <div className="font-semibold">{parcel.originCity} → {parcel.destinationCity}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Package size={16} className="text-rim-green mt-0.5" />
                <div>
                  <div className="text-xs text-rim-night/60">Destinataire</div>
                  <div className="font-semibold">{parcel.recipientName}</div>
                  <div className="text-xs text-rim-night/60">{parcel.recipientPhone}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock size={16} className="text-rim-green mt-0.5" />
                <div>
                  <div className="text-xs text-rim-night/60">Enregistré le</div>
                  <div className="font-semibold">
                    {new Date(parcel.registeredAt).toLocaleString('fr-FR', {
                      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </div>
                </div>
              </div>
              {parcel.weightKg != null && (
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-rim-green mt-0.5" />
                  <div>
                    <div className="text-xs text-rim-night/60">Poids</div>
                    <div className="font-semibold">{parcel.weightKg} kg</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 className="font-bold text-rim-night mb-3">Historique du colis</h2>
            <TrackingTimeline events={parcel.events ?? []} />
          </div>
        </div>
      )}
    </div>
  );
}