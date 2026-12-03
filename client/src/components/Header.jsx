import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { searchUsers } from '../services/userService';
import { getFriends, sendFriendRequest } from '../services/friendService';
import { socket } from '../services/socket';

function Avatar({ src, name, size = 'w-8 h-8 text-sm' }) {
  const [failed, setFailed] = useState(false);
  const initial = (name || 'U').trim().charAt(0).toUpperCase();

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${size} rounded-full object-cover border border-gray-700 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${size} rounded-full bg-emerald-600/30 border border-emerald-500/50 text-emerald-300 flex items-center justify-center font-bold shrink-0`}
    >
      {initial}
    </div>
  );
}

export default function Header() {
  const { user, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [friendIds, setFriendIds] = useState(new Set());
  const [sentIds, setSentIds] = useState(new Set());
  const [gameInvite, setGameInvite] = useState(null);

  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    if (!socket.connected) socket.connect();
    socket.emit('register_user', user.id);

    const onConnect = () => socket.emit('register_user', user.id);
    const onInviteReceived = (invite) => setGameInvite(invite);
    const onInviteAccepted = ({ gameId, timeControl }) => {
      setGameInvite(null);
      navigate(`/game/${gameId}`, { state: { timeControl } });
    };

    socket.on('connect', onConnect);
    socket.on('game_invite_received', onInviteReceived);
    socket.on('game_invite_accepted', onInviteAccepted);

    return () => {
      socket.off('connect', onConnect);
      socket.off('game_invite_received', onInviteReceived);
      socket.off('game_invite_accepted', onInviteAccepted);
    };
  }, [user?.id, navigate]);

  useEffect(() => {
    if (!user || user.isGuest) return;
    getFriends()
      .then((data) => {
        setFriendIds(new Set((data.friends || []).map((f) => String(f._id))));
        setSentIds(new Set(data.outgoingUserIds || []));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!user || !trimmed) {
      setResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await searchUsers(trimmed);
        setResults(data.users || []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, user]);

  const handleAddFriend = async (recipientId) => {
    try {
      const data = await sendFriendRequest(recipientId);
      if (data.status === 'accepted') {
        setFriendIds((prev) => new Set(prev).add(String(recipientId)));
      } else {
        setSentIds((prev) => new Set(prev).add(String(recipientId)));
      }
    } catch {
      setSentIds((prev) => new Set(prev).add(String(recipientId)));
    }
  };

  const handleRespondInvite = (accepted) => {
    if (!gameInvite || !user) return;
    socket.emit('respond_game_invite', {
      gameId: gameInvite.gameId,
      fromUserId: gameInvite.fromUser.id,
      toUser: { id: user.id, name: user.name },
      accepted,
      timeControl: gameInvite.timeControl,
    });
    if (!accepted) setGameInvite(null);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    socket.disconnect();
    logout();
    navigate('/login');
  };

  const displayName = user ? (user.isGuest ? 'Guest' : user.name || 'Guest') : null;

  return (
    <>
      <header className="w-full bg-gray-900/90 border-b border-gray-800 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white tracking-tight shrink-0">
          <span className="text-emerald-400 text-xl leading-none">♞</span>
          <span>NBee Chess</span>
        </Link>

        {user && (
          <div className="relative flex-1 max-w-xs mx-auto" ref={searchRef}>
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search friends..."
              className="w-full px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-400 outline-none focus:border-emerald-500"
            />

            {searchOpen && query.trim() && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-gray-900 border border-gray-800 shadow-xl py-1.5 z-50 max-h-60 overflow-y-auto">
                {searching ? (
                  <p className="px-3 py-2 text-xs text-gray-400">Searching...</p>
                ) : results.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-gray-400">No players found</p>
                ) : (
                  results.map((u) => {
                    const id = String(u._id);
                    const isFriend = friendIds.has(id);
                    const isSent = sentIds.has(id);

                    return (
                      <div
                        key={u._id}
                        className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-gray-800/80"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar src={u.avatar} name={u.name} size="w-7 h-7 text-xs" />
                          <span className="text-sm text-gray-200 truncate">{u.name}</span>
                        </div>
                        {!user.isGuest && (
                          isFriend ? (
                            <span className="text-xs text-emerald-400 font-medium">Friend</span>
                          ) : isSent ? (
                            <span className="text-xs text-gray-400">Sent</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddFriend(u._id)}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer"
                            >
                              Add
                            </button>
                          )
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {user && (
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              title={displayName}
              aria-label={displayName}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="p-0.5 rounded-full hover:ring-2 hover:ring-emerald-500/60 transition cursor-pointer"
            >
              <Avatar src={user.avatar} name={displayName} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-gray-900 border border-gray-800 shadow-xl py-2 z-50">
                <div className="px-3.5 py-2 border-b border-gray-800">
                  <p className="text-sm font-semibold text-white truncate">{displayName}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {user.isGuest ? 'Guest Session' : user.email || 'Signed In'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-red-400 hover:bg-gray-800 flex items-center gap-2 cursor-pointer"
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

      {gameInvite && (
        <div className="fixed bottom-4 right-4 z-50 w-72 rounded-xl bg-gray-900 border border-emerald-500/60 shadow-2xl p-3.5 space-y-2.5">
          <p className="text-sm text-white font-medium">
            <span className="text-emerald-400 font-semibold">{gameInvite.fromUser.name}</span> challenged you to a match
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleRespondInvite(true)}
              className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => handleRespondInvite(false)}
              className="flex-1 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-gray-300 cursor-pointer"
            >
              Decline
            </button>
          </div>
        </div>
      )}
    </>
  );
}
