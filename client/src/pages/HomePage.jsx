import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { getUserGames } from '../services/gameService';
import { getFriends, respondFriendRequest } from '../services/friendService';
import { socket } from '../services/socket';

const TIME_CONTROLS = [
  { id: '10m', label: '10 min', initialMs: 600000, incrementMs: 0 },
  { id: '30m', label: '30 min', initialMs: 1800000, incrementMs: 0 },
];

const DIFFICULTIES = ['easy', 'hard'];

export default function HomePage() {
  const [timeControl, setTimeControl] = useState(TIME_CONTROLS[0]);
  const [difficulty, setDifficulty] = useState('easy');
  const [games, setGames] = useState([]);
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [invitedId, setInvitedId] = useState(null);
  const [inviteStatus, setInviteStatus] = useState('');

  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const loadFriends = () => {
    if (!user || user.isGuest) return;
    getFriends()
      .then((data) => {
        setFriends(data.friends || []);
        setRequests(data.incomingRequests || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    getUserGames()
      .then((data) => setGames(data.games || []))
      .catch(() => {});
    loadFriends();
  }, [user]);

  useEffect(() => {
    const onDeclined = ({ byName }) => {
      setInvitedId(null);
      setInviteStatus(`${byName} declined your invite`);
    };
    socket.on('game_invite_declined', onDeclined);
    return () => socket.off('game_invite_declined', onDeclined);
  }, []);

  const handleCreateGame = () => {
    const id = Math.random().toString(36).slice(2, 8);
    navigate(`/game/${id}`, {
      state: { timeControl: { initialMs: timeControl.initialMs, incrementMs: timeControl.incrementMs } },
    });
  };

  const handlePlayComputer = () => {
    navigate('/game/ai', {
      state: {
        mode: 'ai',
        difficulty,
        timeControl: { initialMs: timeControl.initialMs, incrementMs: timeControl.incrementMs },
      },
    });
  };

  const handleRespondFriend = async (requestId, action) => {
    await respondFriendRequest(requestId, action);
    loadFriends();
  };

  const handlePlayFriend = (friendId) => {
    if (!user) return;
    setInvitedId(friendId);
    setInviteStatus('');
    socket.emit('send_game_invite', {
      fromUser: { id: user.id, name: user.name },
      toUserId: friendId,
      timeControl: { initialMs: timeControl.initialMs, incrementMs: timeControl.incrementMs },
    });
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-950 text-white p-4">
      <div className="flex flex-col md:flex-row items-stretch justify-center gap-5 w-full max-w-2xl">
        <div className="w-full md:w-1/2 bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-5">
          <div className="grid grid-cols-2 gap-2">
            {TIME_CONTROLS.map((tc) => (
              <button
                key={tc.id}
                type="button"
                onClick={() => setTimeControl(tc)}
                className={`py-2.5 px-2 rounded text-xs font-medium border cursor-pointer ${
                  timeControl.id === tc.id
                    ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                    : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-750'
                }`}
              >
                {tc.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleCreateGame}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded font-semibold cursor-pointer"
          >
            Play Online
          </button>

          <div className="pt-2 border-t border-gray-800 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  className={`py-2.5 rounded text-xs font-medium capitalize border cursor-pointer ${
                    difficulty === level
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                      : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-750'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
            <button
              onClick={handlePlayComputer}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded font-semibold cursor-pointer"
            >
              Play vs Computer
            </button>
          </div>

          {games.length > 0 && (
            <div className="pt-2 border-t border-gray-800 space-y-2">
              <h2 className="text-sm font-semibold text-gray-400">Recent Matches</h2>
              <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs">
                {games.map((g) => (
                  <div key={g._id} className="flex justify-between p-2 rounded bg-gray-800/60">
                    <span>{g.whitePlayer?.name} vs {g.blackPlayer?.name}</span>
                    <span className="text-emerald-400 capitalize">{g.winner || g.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="w-full md:w-1/2 bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-4">
          <h2 className="text-sm font-semibold text-gray-300">Friends</h2>

          {user?.isGuest ? (
            <p className="text-xs text-gray-400">Sign in with an account to add friends and send game invites.</p>
          ) : (
            <>
              {inviteStatus && <p className="text-xs text-amber-400">{inviteStatus}</p>}

              {requests.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-gray-400 font-medium">Requests</p>
                  {requests.map((req) => (
                    <div key={req._id} className="flex items-center justify-between p-2 rounded bg-gray-800/70 gap-2">
                      <span className="text-sm text-gray-200 truncate">{req.from?.name}</span>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRespondFriend(req._id, 'accept')}
                          className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondFriend(req._id, 'reject')}
                          className="px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 text-xs text-gray-300 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                {friends.length === 0 ? (
                  <p className="text-xs text-gray-500">No friends yet. Search above to add players.</p>
                ) : (
                  friends.map((f) => (
                    <div key={f._id} className="flex items-center justify-between p-2 rounded bg-gray-800/70 gap-2">
                      <span className="text-sm text-gray-200 truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => handlePlayFriend(f._id)}
                        disabled={invitedId === f._id}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 text-xs font-medium cursor-pointer"
                      >
                        {invitedId === f._id ? 'Invited' : 'Play'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
