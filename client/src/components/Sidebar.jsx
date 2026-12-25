import { NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { socket } from '../services/socket';

const NAV_ITEMS = [
  { to: '/', label: 'Play', end: true },
  { to: '/friends', label: 'Friends' },
  { to: '/chat', label: 'Chat' },
  { to: '/stats', label: 'Stats' },
  { to: '/settings', label: 'Settings' },
];

const ADMIN_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', end: true },
  { to: '/users', label: 'Users' },
];

const linkClass = ({ isActive }) =>
  `block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
  }`;

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    socket.disconnect();
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-48 sm:w-52 bg-gray-900/90 border-r border-gray-800 p-3 flex flex-col justify-between shrink-0">
      <div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {user.role === 'admin' && (
          <div className="mt-3 pt-3 border-t border-gray-800 space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Admin
            </p>
            {ADMIN_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-red-400 hover:bg-gray-800 flex items-center gap-2 cursor-pointer"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        <span>Logout</span>
      </button>
    </aside>
  );
}
