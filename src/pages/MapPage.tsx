import { useEffect, useState } from 'react';
import MauritaniaMap3D from '@/components/map/MauritaniaMap3D';
import type { Vehicle } from '@/types';
import { Truck, MapPin, Signal, Info, RefreshCw } from 'lucide-react';
import { api } from '@/services/api';

export default function MapPage() {
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[] | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const loadVehicles = async () => {
    setLoading(true);
    const res = await api.geo.vehicles();
    if (res.ok) setVehicles(res.data.length > 0 ? res.data : undefined);
    else setVehicles(undefined);
    setLoading(false);
  };

  useEffect(() => { loadVehicles(); }, []);

  return (
    <div className="max-w-[1600px] mx-auto px-4 py-4">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
        <div className="flex items-center gap-2">
          <MapPin className="text-rim-green" size={22} />
          <h1 className="text-xl md:text-2xl font-bold text-rim-night">
            Carte interactive de Mauritanie
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {selected && (
            <div className="rim-card px-4 py-2 flex items-center gap-3 text-sm">
              <Truck size={16} className="text-rim-green" />
              <span className="font-semibold">{selected.plateNumber}</span>
              <span className="text-rim-night/60">{selected.destination ?? '—'}</span>
            </div>
          )}
          <button className="rim-btn rim-btn-outline text-xs" onClick={loadVehicles} disabled={loading}>
            <RefreshCw size={14} /> {loading ? '…' : 'Rafraîchir'}
          </button>
        </div>
      </div>

      <MauritaniaMap3D vehicles={vehicles} onVehicleClick={setSelected} />

      <div className="grid md:grid-cols-2 gap-3 mt-3">
        <div className="rim-card p-3 flex items-start gap-2 text-sm">
          <Signal size={16} className="text-rim-green mt-0.5 shrink-0" />
          <div>
            <strong>Sources :</strong> véhicules <span className="text-rim-green font-semibold">GPS live</span> viennent de PostgreSQL via <code>/api/geo/vehicles</code>. Si aucun véhicule en base, les marqueurs <span className="text-rim-gold font-semibold">démo</span> s'affichent.
          </div>
        </div>
        <div className="rim-card p-3 flex items-start gap-2 text-sm">
          <Info size={16} className="text-rim-green mt-0.5 shrink-0" />
          <div>
            Bâtiments et rues des villes sont chargés au zoom ≥ 13 depuis <code>/data/cities/*.geojson</code>.
          </div>
        </div>
      </div>
    </div>
  );
}