import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Wifi, WifiOff, Menu, X, MapPin, Package, LayoutDashboard, Truck, Search, LogOut, User } from 'lucide-react';
import { getUser, setToken, setUser } from '@/services/api';

const NAV = [
  { to: '/', label: 'Accueil', icon: MapPin },
  { to: '/map', label: 'Carte', icon: Truck },
  { to: '/track', label: 'Suivre', icon: Search },
  { to: '/agency', label: 'Agence', icon: LayoutDashboard },
  { to: '/driver', label: 'Chauffeur', icon: Package }
];

export default function Header() {
  const navigate = useNavigate();
  const [online, setOnline] = useState(navigator.onLine);
  const [menuOpen, setMenuOpen] = useState(false);
  const user = getUser();

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const logout = () => {
    setToken(null);
    setUser(null);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-rim-night/95 backdrop-blur-md text-rim-offWhite shadow-lg">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img src="/icons/logo-rimtrack.png" alt="RimTrack" className="h-10 w-10 object-contain" />
          <div className="leading-tight">
            <div className="font-bold text-lg tracking-tight">RimTrack</div>
            <div className="text-[10px] text-rim-sand uppercase tracking-widest">Transport Mauritanie</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                  isActive ? 'bg-rim-green text-white' : 'text-rim-sand hover:bg-white/10'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
              online ? 'bg-rim-green/30 text-emerald-200' : 'bg-red-500/30 text-red-200'
            }`}
          >
            {online ? <Wifi size={14} /> : <WifiOff size={14} />}
            {online ? 'En ligne' : 'Hors ligne'}
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:flex items-center gap-1.5 text-xs text-rim-sand">
                <User size={14} /> {user.fullName}
              </span>
              <button className="rim-btn rim-btn-outline !text-rim-offWhite !border-rim-sand text-xs" onClick={logout}>
                <LogOut size={14} /> Déconnexion
              </button>
            </div>
          ) : (
            <Link to="/login" className="rim-btn rim-btn-gold hidden sm:inline-flex text-sm">
              Connexion
            </Link>
          )}

          <button
            className="md:hidden p-2 rounded-lg hover:bg-white/10"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="md:hidden border-t border-white/10 px-4 py-3 space-y-1 animate-fadeInUp">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-rim-green text-white' : 'text-rim-sand hover:bg-white/10'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
          {user ? (
            <button className="rim-btn rim-btn-outline w-full mt-2" onClick={() => { setMenuOpen(false); logout(); }}>
              Déconnexion
            </button>
          ) : (
            <Link to="/login" onClick={() => setMenuOpen(false)} className="rim-btn rim-btn-gold w-full mt-2">
              Connexion
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}