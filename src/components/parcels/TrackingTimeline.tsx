import type { ParcelEvent } from '@/types';
import { PARCEL_STATUS_LABELS } from '@/types';
import { CheckCircle2, Clock, MapPin, CloudOff, Cloud } from 'lucide-react';

interface Props {
  events: ParcelEvent[];
}

export default function TrackingTimeline({ events }: Props) {
  const sorted = [...events].sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
  );

  if (sorted.length === 0) {
    return (
      <div className="rim-card p-6 text-center text-rim-night/60">
        <Clock className="mx-auto mb-2 text-rim-sandDeep" size={28} />
        Aucun événement de suivi pour ce colis.
      </div>
    );
  }

  return (
    <ol className="relative border-l-2 border-rim-sand/70 ml-3 space-y-5">
      {sorted.map((e, i) => (
        <li key={e.id} className="ml-6">
          <span className={`absolute -left-[11px] flex items-center justify-center w-5 h-5 rounded-full ring-4 ring-rim-offWhite ${
            i === 0 ? 'bg-rim-green text-white' : 'bg-rim-sand text-rim-night'
          }`}>
            <CheckCircle2 size={12} />
          </span>
          <div className="rim-card p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-rim-night text-sm">
                {PARCEL_STATUS_LABELS[e.status]}
              </span>
              <span className="text-[11px] text-rim-night/50">
                {new Date(e.occurredAt).toLocaleString('fr-FR', {
                  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                })}
              </span>
            </div>
            {e.location && (
              <div className="flex items-center gap-1.5 text-xs text-rim-night/70 mt-1.5">
                <MapPin size={12} /> {e.location}
              </div>
            )}
            {e.note && <p className="text-xs text-rim-night/60 mt-1">{e.note}</p>}
            <div className="flex items-center gap-1.5 mt-2">
              {e.synced ? (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold flex items-center gap-1">
                  <Cloud size={10} /> Synchronisé
   abbkrbah64             </span>
              ) : (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-semibold flex items-center gap-1">
                  <CloudOff size={10} /> En attente de synchro
                </span>
              )}
              {e.positionSource === 'demo' && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-rim-gold text-rim-night font-semibold">
                  DÉMO
                </span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}