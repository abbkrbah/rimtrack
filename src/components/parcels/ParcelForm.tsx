import { useState } from 'react';
import type { Parcel, ParcelStatus } from '@/types';
import { PARCEL_STATUS_LABELS } from '@/types';
import { WILAYAS } from '@/data/geoCatalog';
import { generateTrackingNumber } from '@/services/api';
import { PackagePlus, CheckCircle2 } from 'lucide-react';

interface Props {
  initial?: Partial<Parcel>;
  onSubmit: (parcel: Partial<Parcel>) => void | Promise<void>;
  onCancel?: () => void;
}

const STATUSES = Object.keys(PARCEL_STATUS_LABELS) as ParcelStatus[];

export default function ParcelForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState({
    trackingNumber: initial?.trackingNumber ?? generateTrackingNumber(),
    senderName: initial?.senderName ?? '',
    recipientName: initial?.recipientName ?? '',
    recipientPhone: initial?.recipientPhone ?? '',
    originCity: initial?.originCity ?? 'Nouakchott',
    destinationCity: initial?.destinationCity ?? '',
    weightKg: initial?.weightKg?.toString() ?? '',
    description: initial?.description ?? '',
    price: initial?.price?.toString() ?? '',
    status: (initial?.status ?? 'registered') as ParcelStatus
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.senderName.trim()) e.senderName = 'Expéditeur requis';
    if (!form.recipientName.trim()) e.recipientName = 'Destinataire requis';
    if (!/^[+\d\s()-]{6,}$/.test(form.recipientPhone)) e.recipientPhone = 'Téléphone invalide';
    if (!form.destinationCity.trim()) e.destinationCity = 'Ville d’arrivée requise';
    if (form.weightKg && isNaN(Number(form.weightKg))) e.weightKg = 'Poids invalide';
    if (form.price && isNaN(Number(form.price))) e.price = 'Prix invalide';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const originW = WILAYAS.find((w) => w.name === form.originCity);
    const destW = WILAYAS.find((w) => w.name === form.destinationCity);
    await onSubmit({
      trackingNumber: form.trackingNumber,
      senderName: form.senderName.trim(),
      recipientName: form.recipientName.trim(),
      recipientPhone: form.recipientPhone.trim(),
      originCity: form.originCity,
      originWilayaCode: originW?.code,
      destinationCity: form.destinationCity,
      destinationWilayaCode: destW?.code,
      weightKg: form.weightKg ? Number(form.weightKg) : undefined,
      description: form.description.trim() || undefined,
      price: form.price ? Number(form.price) : undefined,
      status: form.status
    });
    setSubmitting(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 2500);
  };

  return (
    <form onSubmit={handleSubmit} className="rim-card p-5 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <PackagePlus className="text-rim-green" size={20} />
        <h3 className="font-bold text-rim-night">Nouveau colis</h3>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="rim-label">N° de suivi</label>
          <input className="rim-input" value={form.trackingNumber} readOnly />
        </div>
        <div>
          <label className="rim-label">Statut</label>
          <select
            className="rim-input"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as ParcelStatus })}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{PARCEL_STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="rim-label">Expéditeur *</label>
          <input
            className="rim-input" value={form.senderName}
            onChange={(e) => setForm({ ...form, senderName: e.target.value })}
            placeholder="Nom complet"
          />
          {errors.senderName && <p className="text-xs text-red-600 mt-1">{errors.senderName}</p>}
        </div>
        <div>
          <label className="rim-label">Destinataire *</label>
          <input
            className="rim-input" value={form.recipientName}
            onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
            placeholder="Nom complet"
          />
          {errors.recipientName && <p className="text-xs text-red-600 mt-1">{errors.recipientName}</p>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="rim-label">Téléphone destinataire *</label>
          <input
            className="rim-input" value={form.recipientPhone}
            onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })}
            placeholder="+222 XX XX XX XX"
          />
          {errors.recipientPhone && <p className="text-xs text-red-600 mt-1">{errors.recipientPhone}</p>}
        </div>
        <div>
          <label className="rim-label">Poids (kg)</label>
          <input
            className="rim-input" type="number" step="0.1" min="0"
            value={form.weightKg}
            onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
            placeholder="0.0"
          />
          {errors.weightKg && <p className="text-xs text-red-600 mt-1">{errors.weightKg}</p>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="rim-label">Ville de départ</label>
          <select
            className="rim-input"
            value={form.originCity}
            onChange={(e) => setForm({ ...form, originCity: e.target.value })}
          >
            {WILAYAS.map((w) => (
              <option key={w.code} value={w.name}>{w.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="rim-label">Ville d’arrivée *</label>
          <select
            className="rim-input"
            value={form.destinationCity}
            onChange={(e) => setForm({ ...form, destinationCity: e.target.value })}
          >
            <option value="">— Sélectionner —</option>
            {WILAYAS.map((w) => (
              <option key={w.code} value={w.name}>{w.name}</option>
            ))}
          </select>
          {errors.destinationCity && <p className="text-xs text-red-600 mt-1">{errors.destinationCity}</p>}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="rim-label">Prix du transport (MRU)</label>
          <input
            className="rim-input" type="number" min="0"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            placeholder="0"
          />
          {errors.price && <p className="text-xs text-red-600 mt-1">{errors.price}</p>}
        </div>
        <div>
          <label className="rim-label">Description</label>
          <input
            className="rim-input" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Contenu du colis"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        <button type="submit" className="rim-btn rim-btn-primary" disabled={submitting}>
          {submitting ? 'Enregistrement…' : 'Enregistrer le colis'}
        </button>
        {onCancel && (
          <button type="button" className="rim-btn rim-btn-outline" onClick={onCancel}>
            Annuler
          </button>
        )}
        {success && (
          <span className="flex items-center gap-1.5 text-sm text-rim-green font-semibold">
            <CheckCircle2 size={16} /> Colis enregistré (démo)
          </span>
        )}
      </div>
    </form>
  );
}