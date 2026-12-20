import { Link } from 'react-router-dom';
import {
  Truck, Package, Map, Building2, Bell, QrCode, ArrowRight, MapPin, TrendingUp
} from 'lucide-react';
import { CORRIDORS } from '@/data/corridors';
import { WILAYAS } from '@/data/geoCatalog';

const STATS = [
  { label: 'Véhicules actifs', value: '128', icon: Truck, hint: 'démo' },
  { label: 'Colis transportés', value: '4 320', icon: Package, hint: 'démo' },
  { label: 'Agences partenaires', value: '37', icon: Building2, hint: 'démo' },
  { label: 'Destinations couvertes', value: '13', icon: MapPin, hint: 'démo' }
];

const FEATURES = [
  { icon: Map, title: 'Suivi GPS', desc: 'Localisez vos véhicules en temps réel sur la carte de Mauritanie.' },
  { icon: Package, title: 'Gestion des colis', desc: 'Enregistrez, suivez et tracez chaque colis de bout en bout.' },
  { icon: Truck, title: 'Cartographie interactive', desc: 'Wilayas, corridors routiers et agences sur une carte 3D.' },
  { icon: Building2, title: 'Gestion des agences', desc: 'Tableaux de bord dédiés aux agences de transport.' },
  { icon: Bell, title: 'Notifications', desc: 'Alertes de statut, de retard et de livraison.' },
  { icon: QrCode, title: 'Traçabilité QR', desc: 'Chaque colis dispose d’un QR code scannable à chaque étape.' }
];

export default function Home() {
  return (
    <div className="animate-fadeInUp">
     {/* HERO */}
      <section className="relative overflow-hidden bg-[#172B3D]">
        {/* Image panoramique cadrée en haut pour montrer le mot "RimTrack" */}
        <div className="relative w-full">
          <img
            src="/images/banner-rimtrack.jpg?v=2"
            alt="RimTrack — Logistique & Transport Mauritanie"
            className="w-full h-[280px] md:h-[380px] lg:h-[440px] object-cover object-[center_20%]"
          />
        </div>

        {/* Voile dégradé uniquement à gauche pour la lisibilité du panneau */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#172B3D]/80 via-[#172B3D]/30 to-transparent pointer-events-none" />

        {/* Panneau texte compact en haut à gauche */}
        <div className="absolute inset-0 flex items-start">
          <div className="max-w-7xl w-full mx-auto px-4 pt-6 md:pt-10">
            <div className="max-w-sm rounded-xl bg-[#FAF8F2]/95 backdrop-blur-md p-4 md:p-5 shadow-xl border border-[#D9B77E]">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F5B400] text-[#172B3D] text-[10px] font-bold uppercase tracking-wider mb-2">
                Transport interurbain · Mauritanie
              </span>

              <h1 className="text-xl md:text-2xl font-extrabold leading-tight text-[#087A4B]">
                Le transport mauritanien entre dans une nouvelle ère
              </h1>

              <p className="mt-2 text-xs md:text-sm font-medium text-[#172B3D]">
                Suivez vos trajets, vos véhicules et vos colis en temps réel.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/track" className="rim-btn rim-btn-primary !text-[#FAF8F2] shadow text-xs py-2 px-3">
                  <QrCode size={14} /> Suivre un colis
                </Link>
                <Link
                  to="/map"
                  className="rim-btn bg-white !text-[#087A4B] border border-[#087A4B] hover:bg-[#E8D1A0]/40 shadow text-xs py-2 px-3"
                >
                  <Map size={14} /> Explorer la carte
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="max-w-7xl mx-auto px-4 -mt-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map(({ label, value, icon: Icon, hint }) => (
            <div key={label} className="rim-card p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-rim-green/10 text-rim-green flex items-center justify-center">
                <Icon size={22} />
              </div>
              <div>
                <div className="text-xl font-extrabold text-rim-night">{value}</div>
                <div className="text-xs text-rim-night/60">{label}</div>
                <div className="text-[10px] text-rim-sandDeep uppercase">données {hint}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-rim-night mb-2">Fonctionnalités clés</h2>
        <p className="text-rim-night/60 mb-8 max-w-2xl">
          Une plateforme pensée pour les réalités du réseau de transport mauritanien.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rim-card p-5 hover:shadow-card transition">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rim-green to-rim-greenLight text-white flex items-center justify-center mb-3">
                <Icon size={22} />
              </div>
              <h3 className="font-bold text-rim-night">{title}</h3>
              <p className="text-sm text-rim-night/70 mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CORRIDORS */}
      <section className="bg-sand-gradient py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={22} className="text-rim-green" />
            <h2 className="text-2xl md:text-3xl font-bold text-rim-night">Principaux corridors</h2>
          </div>
          <p className="text-rim-night/70 mb-8 max-w-2xl">
            Les axes majeurs qui structurent le transport interurbain en Mauritanie.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CORRIDORS.map((c) => (
              <div key={c.id} className="rim-card-glass p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: c.color }} />
                  <h3 className="font-semibold text-rim-night text-sm">{c.name}</h3>
                </div>
                <p className="text-xs text-rim-night/70 mb-3">{c.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {c.wilayas.map((w) => (
                    <span key={w} className="text-[10px] px-2 py-0.5 rounded-full bg-rim-night/10 text-rim-night font-medium">
                      {w}
                    </span>
                  ))}
                </div>
                <div className="mt-3 text-xs text-rim-night/60">
                  {c.distanceKm} km · ~{c.durationHours} h
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-rim-night">
          Prêt à moderniser votre logistique ?
        </h2>
        <p className="text-rim-night/60 mt-2 mb-6">
          {WILAYAS.length} wilayas couvertes · Fonctionne hors ligne · Synchronisation automatique
        </p>
        <Link to="/agency" className="rim-btn rim-btn-primary">
          Accéder au tableau de bord <ArrowRight size={18} />
        </Link>
      </section>

      {/* FOOTER */}
      <footer className="bg-rim-night text-rim-sand/80">
        <div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <img src="/icons/logo-rimtrack.png" alt="RimTrack" className="h-10 w-10 object-contain" />
              <div>
                <div className="font-bold text-rim-offWhite">RimTrack</div>
                <div className="text-[10px] uppercase tracking-widest text-rim-sand">Transport · Mauritanie</div>
              </div>
            </div>
            <p className="text-sm">
              Plateforme intelligente de suivi du transport interurbain et des colis en Mauritanie.
            </p>
          </div>
          <div>
            <h4 className="text-rim-offWhite font-semibold mb-3">Navigation</h4>
            <ul className="space-y-1.5 text-sm">
              <li><Link to="/" className="hover:text-rim-gold">Accueil</Link></li>
              <li><Link to="/map" className="hover:text-rim-gold">Carte interactive</Link></li>
              <li><Link to="/agency" className="hover:text-rim-gold">Tableau de bord</Link></li>
              <li><Link to="/driver" className="hover:text-rim-gold">Espace chauffeur</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-rim-offWhite font-semibold mb-3">Contact</h4>
            <p className="text-sm">Nouakchott, Mauritanie</p>
            <p className="text-sm">contact@rimtrack.mr</p>
            <p className="text-xs mt-4 text-rim-sand/60">
              © {new Date().getFullYear()} RimTrack. Tous droits réservés.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}