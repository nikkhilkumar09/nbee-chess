import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { socket } from '../services/socket';

export default function GameInvitePopup() {
  const user = useAuthStore((s) => s.user);
  const [gameInvites, setGameInvites] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.id) return;

    if (!socket.connected) socket.connect();
    socket.emit('register_user', user.id);

    const onConnect = () => socket.emit('register_user', user.id);
    const onInviteReceived = (invite) => {
      setGameInvites((prev) => [
        ...prev.filter((item) => item.fromUser.id !== invite.fromUser.id),
        invite,
      ].slice(-3));
    };
    const onInviteAccepted = ({ gameId, timeControl }) => {
      setGameInvites([]);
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

  const handleRespondInvite = (invite, accepted) => {
    if (!invite || !user) return;
    socket.emit('respond_game_invite', {
      gameId: invite.gameId,
      fromUserId: invite.fromUser.id,
      toUser: { id: user.id, name: user.name },
      accepted,
      timeControl: invite.timeControl,
    });
    if (accepted) {
      setGameInvites([]);
    } else {
      setGameInvites((prev) => prev.filter((item) => item.gameId !== invite.gameId));
    }
  };

  if (!user || gameInvites.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-72">
      {gameInvites.map((invite) => (
        <div
          key={invite.gameId}
          className="rounded-xl bg-gray-900 border border-emerald-500/60 shadow-2xl p-3.5 space-y-2.5"
        >
          <p className="text-sm text-white font-medium">
            <span className="text-emerald-400 font-semibold">{invite.fromUser.name}</span> challenged you to a match
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleRespondInvite(invite, true)}
              className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => handleRespondInvite(invite, false)}
              className="flex-1 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-gray-300 cursor-pointer"
            >
              Decline
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
