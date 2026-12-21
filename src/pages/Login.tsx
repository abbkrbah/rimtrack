import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, AlertCircle, ShieldCheck } from 'lucide-react';
import { api, setToken, setUser } from '@/services/api';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) { setError('Adresse email invalide.'); return; }
    if (password.length < 6) { setError('Le mot de passe doit contenir au moins 6 caractères.'); return; }
    if (mode === 'register' && fullName.trim().length < 2) {
      setError('Le nom complet est requis.'); return;
    }

    setLoading(true);

    if (mode === 'register') {
      const reg = await api.auth.register({
        email: email.trim(), password, fullName: fullName.trim(), role: 'agency'
      });
      if (!reg.ok) {
        setLoading(false);
        setError(reg.error.code === 'EMAIL_TAKEN'
          ? 'Cet email est déjà utilisé. Connectez-vous plutôt.'
          : (reg.error.message ?? 'Inscription impossible.'));
        return;
      }
    }

    const res = await api.auth.login(email.trim(), password);
    setLoading(false);

    if (!res.ok) {
      if (res.error.code === 'INVALID_CREDENTIALS') {
        setError('Email ou mot de passe incorrect. Vérifiez que le compte existe.');
      } else if (res.error.code === 'NETWORK') {
        setError('Serveur injoignable. Vérifiez votre connexion.');
      } else {
        setError(res.error.message ?? 'Connexion impossible.');
      }
      return;
    }

    setToken(res.data.token);
    setUser(res.data.user);
    navigate('/agency');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-rim-offWhite">
      <div className="grid md:grid-cols-2 min-h-[calc(100vh-4rem)]">

        {/* COLONNE GAUCHE : image entière en haut + texte dessous */}
        <div className="relative hidden md:flex flex-col bg-rim-night overflow-hidden">

          {/* Image affichée en entier (object-contain) sur fond sombre */}
          <div className="relative w-full bg-rim-night pt-6">
            <img
              src="/images/banner-rimtrack.jpg"
              alt="RimTrack — Transport Mauritanie"
              className="w-full h-auto object-contain"
            />
            {/* Léger fondu vers le bas pour enchaîner avec le fond */}
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-rim-night to-transparent" />
          </div>

          {/* Texte marketing sur fond désert uni */}
          <div className="flex-1 flex flex-col justify-center px-8 py-8 text-rim-offWhite bg-gradient-to-b from-rim-night to-[#1c2f45]">
            <div className="flex items-center gap-3 mb-6">
              <img
                src="/icons/logo-rimtrack.png"
                alt="Logo RimTrack"
                className="h-11 w-11 object-contain"
              />
              <div className="leading-tight">
                <div className="font-extrabold text-xl tracking-tight">RimTrack</div>
                <div className="text-[10px] uppercase tracking-widest text-rim-sand">
                  Transport · Mauritanie
                </div>
              </div>
            </div>

            <h2 className="text-2xl lg:text-3xl font-extrabold leading-tight">
              Le transport mauritanien
              <br />
              <span className="text-rim-gold">entre dans une nouvelle ère.</span>
            </h2>
            <p className="mt-3 text-sm text-rim-sand max-w-md">
              Suivez vos trajets, vos véhicules et vos colis en temps réel, même hors connexion.
            </p>

            <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/20">
                📦 Colis tracés par QR
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/20">
                🛰 Carte satellite
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/20">
                📡 Hors ligne (PWA)
              </span>
            </div>
          </div>
        </div>

        {/* COLONNE DROITE : FORMULAIRE */}
        <div className="flex items-center justify-center p-6 sm:p-10 bg-rim-offWhite">
          <div className="w-full max-w-md">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="text-rim-green" size={22} />
              <h1 className="text-2xl font-bold text-rim-night">
                {mode === 'login' ? 'Connexion agence' : 'Créer un compte'}
              </h1>
            </div>
            <p className="text-sm text-rim-night/60 mb-6">
              {mode === 'login'
                ? 'Seuls les comptes existants peuvent se connecter.'
                : 'Créez un compte pour accéder au tableau de bord.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              {mode === 'register' && (
                <div>
                  <label className="rim-label">Nom complet</label>
                  <input className="rim-input" value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Agence Nouakchott" required />
                </div>
              )}

              <div>
                <label className="rim-label">Email</label>
                <input className="rim-input" type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="agence@rimtrack.mr" autoComplete="username" required />
              </div>

              <div>
                <label className="rim-label">Mot de passe</label>
                <input className="rim-input" type="password" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="rim-btn rim-btn-primary w-full !py-2.5" disabled={loading}>
                {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
                {loading ? 'Patientez…' : mode === 'login' ? 'Se connecter' : "S'inscrire"}
              </button>
            </form>

            <button type="button"
              className="mt-4 text-sm text-rim-green font-semibold hover:underline self-start"
              onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); }}>
              {mode === 'login' ? "Pas de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}
            </button>

            {mode === 'login' && (
              <div className="mt-6 text-xs text-rim-night/50 border-t border-rim-sand/40 pt-4">
                Compte démo : <code className="bg-rim-sand/40 px-1 rounded">agence@rimtrack.mr</code> /{' '}
                <code className="bg-rim-sand/40 px-1 rounded">rimtrack123</code>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}