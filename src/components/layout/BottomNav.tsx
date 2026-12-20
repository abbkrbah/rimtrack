import { NavLink } from 'react-router-dom';
import { Home, Map, Search, LayoutDashboard, ScanLine } from 'lucide-react';

const ITEMS = [
  { to: '/', label: 'Accueil', icon: Home },
  { to: '/map', label: 'Carte', icon: Map },
  { to: '/track', label: 'Suivre', icon: Search },
  { to: '/agency', label: 'Agence', icon: LayoutDashboard },
  { to: '/driver', label: 'Scan', icon: ScanLine }
];

export default function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-rim-night text-rim-sand border-t border-white/10 shadow-2xl">
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2.5 text-[10px] font-medium transition ${
                  isActive ? 'text-rim-gold' : 'text-rim-sand/70'
                }`
              }
            >
              <Icon size={19} />
              <span className="mt-0.5">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}