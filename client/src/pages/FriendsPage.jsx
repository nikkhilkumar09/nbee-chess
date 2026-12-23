import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import useAuthStore from '../store/useAuthStore';
import useGameStore from '../store/useGameStore';
import { searchUsers, getSuggestedUsers } from '../services/userService';
import {
  getFriends,
  sendFriendRequest,
  respondFriendRequest,
  removeFriend,
  withdrawFriendRequest,
} from '../services/friendService';
import { socket } from '../services/socket';

export default function FriendsPage() {
  const user = useAuthStore((s) => s.user);
  const timeControl = useGameStore((s) => s.timeControl);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [sentIds, setSentIds] = useState(new Set());
  const [invitedId, setInvitedId] = useState(null);

  const [suggestions, setSuggestions] = useState([]);
  const [sugPage, setSugPage] = useState(1);
  const [hasMoreSug, setHasMoreSug] = useState(false);
  const [loadingSug, setLoadingSug] = useState(false);

  const loadSuggestions = async (page = 1) => {
    if (!user || user.isGuest) return;
    setLoadingSug(true);
    try {
      const data = await getSuggestedUsers(page);
      setSuggestions((prev) => (page === 1 ? data.users || [] : [...prev, ...(data.users || [])]));
      setSugPage(page);
      setHasMoreSug(Boolean(data.hasMore));
    } catch {
      // ignore
    } finally {
      setLoadingSug(false);
    }
  };

  const loadFriends = () => {
    if (!user || user.isGuest) return;
    getFriends()
      .then((data) => {
        setFriends(data.friends || []);
        setRequests(data.incomingRequests || []);
        setOutgoingRequests(data.outgoingRequests || []);
        setSentIds(new Set(data.outgoingUserIds || []));
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadFriends();
    loadSuggestions(1);
  }, [user]);

  useEffect(() => {
    const onDeclined = ({ byName }) => {
      setInvitedId(null);
      toast.info(`${byName} declined your invite`);
    };
    socket.on('game_invite_declined', onDeclined);
    return () => socket.off('game_invite_declined', onDeclined);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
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
  }, [query]);

  const friendIdSet = new Set(friends.map((f) => String(f._id)));
  const incomingByUserId = new Map(requests.map((r) => [String(r.from?._id), r._id]));

  const handleAddFriend = async (recipientId) => {
    try {
      const data = await sendFriendRequest(recipientId);
      if (data.status === 'accepted') {
        toast.success('Friend added');
      } else {
        toast.success('Friend request sent');
      }
      loadFriends();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send request');
    }
  };

  const handleRespond = async (requestId, action) => {
    try {
      await respondFriendRequest(requestId, action);
      toast.success(action === 'accept' ? 'Friend request accepted' : 'Friend request rejected');
      loadFriends();
    } catch {
      toast.error('Action failed');
    }
  };

  const handleRemove = async (friendId) => {
    try {
      await removeFriend(friendId);
      toast.success('Friend removed');
      loadFriends();
    } catch {
      toast.error('Could not remove friend');
    }
  };

  const handleWithdrawSent = async (requestId) => {
    try {
      await withdrawFriendRequest(requestId);
      toast.info('Friend request withdrawn');
      loadFriends();
    } catch {
      toast.error('Could not withdraw request');
    }
  };

  const handlePlayFriend = (friendId) => {
    if (!user) return;
    setInvitedId(friendId);
    toast.info('Game invite sent');
    socket.emit('send_game_invite', {
      fromUser: { id: user.id, name: user.name },
      toUserId: friendId,
      timeControl,
    });
  };

  if (user?.isGuest) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-sm text-center text-sm text-gray-400">
          Sign in with an account to search players, add friends, and send game invites.
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 max-w-2xl w-full mx-auto space-y-6">
      <h1 className="text-lg font-bold text-white">Friends</h1>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search players by name..."
          className="w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-400 outline-none focus:border-emerald-500"
        />

        {query.trim() && (
          <div className="space-y-1.5 pt-1">
            {searching ? (
              <p className="text-xs text-gray-400">Searching...</p>
            ) : results.length === 0 ? (
              <p className="text-xs text-gray-400">No players found</p>
            ) : (
              results.map((u) => {
                const id = String(u._id);
                const isFriend = friendIdSet.has(id);
                const incomingReqId = incomingByUserId.get(id);
                const isSent = sentIds.has(id);

                return (
                  <div key={id} className="flex items-center justify-between p-2 rounded-lg bg-gray-800/70">
                    <span className="text-sm text-gray-200">{u.name}</span>
                    {isFriend ? (
                      <span className="text-xs text-emerald-400 font-medium">Friend</span>
                    ) : incomingReqId ? (
                      <button
                        type="button"
                        onClick={() => handleRespond(incomingReqId, 'accept')}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer"
                      >
                        Accept
                      </button>
                    ) : isSent ? (
                      <span className="text-xs text-gray-400">Sent</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAddFriend(id)}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer"
                      >
                        Add
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {requests.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-gray-300">Friend Requests</h2>
          {requests.map((req) => (
            <div key={req._id} className="flex items-center justify-between p-2 rounded-lg bg-gray-800/70">
              <span className="text-sm text-gray-200">{req.from?.name}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRespond(req._id, 'accept')}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium cursor-pointer"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => handleRespond(req._id, 'reject')}
                  className="px-2.5 py-1 rounded bg-gray-700 hover:bg-gray-600 text-xs text-gray-300 cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {outgoingRequests.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-gray-300">Sent Requests</h2>
          {outgoingRequests.map((req) => (
            <div key={req._id} className="flex items-center justify-between p-2 rounded-lg bg-gray-800/70">
              <span className="text-sm text-gray-200">{req.to?.name}</span>
              <button
                type="button"
                onClick={() => handleWithdrawSent(req._id)}
                className="px-2.5 py-1 rounded bg-gray-700 hover:bg-red-600/80 text-xs text-gray-300 hover:text-white cursor-pointer"
              >
                Withdraw
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2.5">
        <h2 className="text-sm font-semibold text-gray-300">Your Friends ({friends.length})</h2>

        {friends.length === 0 ? (
          <p className="text-xs text-gray-500">No friends yet. Search above to add players.</p>
        ) : (
          friends.map((f) => (
            <div key={f._id} className="flex items-center justify-between p-2.5 rounded-lg bg-gray-800/70 gap-2">
              <span className="text-sm text-gray-200 truncate">{f.name}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`/chat/${f._id}`)}
                  className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-xs font-medium text-gray-200 cursor-pointer"
                >
                  Chat
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayFriend(f._id)}
                  disabled={invitedId === f._id}
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 text-xs font-medium cursor-pointer"
                >
                  {invitedId === f._id ? 'Invited' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(f._id)}
                  className="px-2 py-1 rounded bg-gray-700 hover:bg-red-600/80 text-xs text-gray-300 hover:text-white cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2.5">
        <h2 className="text-sm font-semibold text-gray-300">Suggested Players</h2>
        {suggestions.length === 0 && !loadingSug ? (
          <p className="text-xs text-gray-500">No new players to suggest right now.</p>
        ) : (
          <div className="space-y-2">
            {suggestions.map((u) => {
              const id = String(u._id);
              const isSent = sentIds.has(id);
              return (
                <div key={id} className="flex items-center justify-between p-2 rounded-lg bg-gray-800/70">
                  <span className="text-sm text-gray-200">{u.name}</span>
                  {isSent ? (
                    <span className="text-xs text-gray-400">Sent</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAddFriend(id)}
                      className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer"
                    >
                      Add
                    </button>
                  )}
                </div>
              );
            })}
            {hasMoreSug && (
              <button
                type="button"
                disabled={loadingSug}
                onClick={() => loadSuggestions(sugPage + 1)}
                className="w-full py-2 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-xs font-medium text-gray-300 cursor-pointer"
              >
                {loadingSug ? 'Loading...' : 'Load More'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
