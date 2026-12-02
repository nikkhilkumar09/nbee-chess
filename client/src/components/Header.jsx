import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

export default function Header() {
  const { user, logout } = useAuthStore();
  const [imgError, setImgError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const displayName = user ? (user.isGuest ? 'Guest' : user.name || 'Guest') : null;
  const initial = displayName ? displayName.trim().charAt(0).toUpperCase() : '';

  return (
    <header className="w-full bg-gray-900/90 border-b border-gray-800 px-4 sm:px-6 py-3 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white tracking-tight">
        <span className="text-emerald-400 text-xl leading-none">♞</span>
        <span>NBee Chess</span>
      </Link>

      {user && (
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            title={displayName}
            aria-label={displayName}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="p-0.5 rounded-full hover:ring-2 hover:ring-emerald-500/60 transition cursor-pointer"
          >
            {user.avatar && !imgError ? (
              <img
                src={user.avatar}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-8 h-8 rounded-full object-cover border border-gray-700"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-600/30 border border-emerald-500/50 text-emerald-300 flex items-center justify-center text-sm font-bold">
                {initial}
              </div>
            )}
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-gray-900 border border-gray-800 shadow-xl py-2 z-50">
              <div className="px-3.5 py-2 border-b border-gray-800">
                <p className="text-sm font-semibold text-white truncate">{displayName}</p>
                <p className="text-xs text-gray-400 truncate">
                  {user.isGuest ? 'Guest Session' : user.email || 'Signed In'}
                </p>
              </div>

              <div className="px-3.5 py-2 space-y-1 text-xs border-b border-gray-800">
                <div className="flex justify-between text-gray-400">
                  <span>Points</span>
                  <span className="text-emerald-400 font-semibold">{user.points ?? 0}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Account</span>
                  <span className="text-gray-200">{user.isGuest ? 'Guest' : 'Standard'}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full px-3.5 py-2 text-left text-sm text-red-400 hover:bg-gray-800 flex items-center gap-2 cursor-pointer"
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
            </div>
          )}
        </div>
      )}
    </header>
  );
}
