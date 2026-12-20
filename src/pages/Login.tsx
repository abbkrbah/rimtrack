import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserPlus } from 'lucide-react';
import { api, setToken, setUser } from '@/services/api';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (mode === 'register') {
      const res = await api.auth.register({ email, password, fullName, role: 'agency' });
      if (!res.ok) {
        setError(res.error.message ?? 'Inscription impossible');
        setLoading(false);
        return;
      }
    }

    const res = await api.auth.login(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error.message ?? 'Identifiants invalides');
      return;
    }
    setToken(res.data.token);
    setUser(res.data.user);
    navigate('/agency');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="rim-card p-6">
        <h1 className="text-2xl font-bold text-rim-night mb-1">
          {mode === 'login' ? 'Connexion agence' : 'Créer un compte'}
        </h1>
        <p className="text-sm text-rim-night/60 mb-5">
          Compte démo : <code>agence@rimtrack.mr</code> / <code>rimtrack123</code>
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="rim-label">Nom complet</label>
              <input className="rim-input" value={fullName}
                onChange={(e) => setFullName(e.target.value)} required />
            </div>
          )}
          <div>
            <label className="rim-label">Email</label>
            <input className="rim-input" type="email" value={email}
              onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="rim-label">Mot de passe</label>
            <input className="rim-input" type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}

          <button type="submit" className="rim-btn rim-btn-primary w-full" disabled={loading}>
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            {loading ? 'Patientez…' : mode === 'login' ? 'Se connecter' : "S'inscrire"}
          </button>
        </form>

        <button
          className="mt-4 text-sm text-rim-green font-semibold hover:underline"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? "Pas de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}
        </button>
      </div>
    </div>
  );
}