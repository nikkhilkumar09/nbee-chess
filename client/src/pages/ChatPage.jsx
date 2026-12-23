import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { getFriends } from '../services/friendService';
import { getMessages } from '../services/messageService';
import { socket } from '../services/socket';

export default function ChatPage() {
  const { friendId } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [friends, setFriends] = useState([]);
  const [search, setSearch] = useState('');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!user || user.isGuest) return;
    getFriends()
      .then((data) => setFriends(data.friends || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!friendId || !user || user.isGuest) {
      setMessages([]);
      return;
    }
    getMessages(friendId)
      .then((data) => setMessages(data.messages || []))
      .catch(() => setMessages([]));
  }, [friendId, user]);

  useEffect(() => {
    if (!user?.id) return;
    if (!socket.connected) socket.connect();
    socket.emit('register_user', user.id);

    const onReceive = (msg) => {
      const senderId = String(msg.sender);
      const receiverId = String(msg.receiver);
      const activeId = String(friendId || '');
      const myId = String(user.id);

      const belongsHere =
        (senderId === myId && receiverId === activeId) ||
        (senderId === activeId && receiverId === myId);

      if (belongsHere) {
        setMessages((prev) => [...prev, msg]);
      }
    };

    socket.on('receive_message', onReceive);
    return () => socket.off('receive_message', onReceive);
  }, [friendId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !friendId || !user) return;
    socket.emit('send_message', {
      senderId: user.id,
      receiverId: friendId,
      text: trimmed,
    });
    setText('');
  };

  if (user?.isGuest) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-sm text-center text-sm text-gray-400">
          Sign in with an account to chat with friends.
        </div>
      </div>
    );
  }

  const filteredFriends = friends.filter((f) =>
    f.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const activeFriend = friends.find((f) => String(f._id) === String(friendId));

  return (
    <div className="flex-1 flex bg-gray-950 overflow-hidden min-h-0">
      {/* Left friends bar (WhatsApp style) */}
      <aside className="w-64 sm:w-72 bg-gray-900 border-r border-gray-800 flex flex-col shrink-0">
        <div className="p-3 border-b border-gray-800">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends..."
            className="w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-400 outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredFriends.length === 0 ? (
            <p className="p-4 text-xs text-gray-500">No friends found.</p>
          ) : (
            filteredFriends.map((f) => {
              const active = String(f._id) === String(friendId);
              return (
                <button
                  key={f._id}
                  type="button"
                  onClick={() => navigate(`/chat/${f._id}`)}
                  className={`w-full px-4 py-3 text-left text-sm border-b border-gray-800/60 flex items-center gap-3 cursor-pointer ${
                    active ? 'bg-emerald-600/20 text-emerald-300' : 'text-gray-200 hover:bg-gray-800/70'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">
                    {f.name.trim().charAt(0).toUpperCase()}
                  </div>
                  <span className="truncate font-medium">{f.name}</span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right chat pane */}
      <section className="flex-1 flex flex-col min-w-0">
        {!friendId ? (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
            Select a friend to start chatting
          </div>
        ) : (
          <>
            <div className="px-4 py-3 bg-gray-900/80 border-b border-gray-800 flex items-center gap-2">
              <span className="text-sm font-semibold text-white">
                {activeFriend?.name || 'Chat'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {messages.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-6">No messages yet. Say hi!</p>
              ) : (
                messages.map((m) => {
                  const isMine = String(m.sender) === String(user.id);
                  return (
                    <div key={m._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[70%] px-3 py-2 rounded-xl text-sm break-words ${
                          isMine
                            ? 'bg-emerald-600 text-white'
                            : 'bg-gray-800 text-gray-200'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 bg-gray-900 border-t border-gray-800 flex gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-400 outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white cursor-pointer"
              >
                Send
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
