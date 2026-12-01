import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

export default function Header() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const displayName = user ? (user.isGuest ? 'Guest' : user.name || 'Guest') : null;

  return (
    <header className="w-full bg-gray-900/90 border-b border-gray-800 px-4 sm:px-6 py-3 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white tracking-tight">
        <span className="text-emerald-400 text-xl leading-none">♞</span>
        <span>NBee Chess</span>
      </Link>

      {user && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-300 font-medium">{displayName}</span>
          <div className="relative group">
            <button
              onClick={handleLogout}
              aria-label="Logout"
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 px-2 py-1 rounded bg-gray-800 border border-gray-700 text-xs text-white whitespace-nowrap shadow-lg">
              Logout
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
