import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import useGameStore from '../store/useGameStore';
import { getUserGames } from '../services/gameService';
import { socket } from '../services/socket';

const TIME_CONTROLS = [
  { id: '10m', label: '10 min', initialMs: 600000, incrementMs: 0 },
  { id: '30m', label: '30 min', initialMs: 1800000, incrementMs: 0 },
];

const DIFFICULTIES = ['easy', 'hard'];

export default function HomePage() {
  const [selectedTc, setSelectedTc] = useState(TIME_CONTROLS[0]);
  const [difficulty, setDifficulty] = useState('easy');
  const [games, setGames] = useState([]);
  const [finding, setFinding] = useState(false);

  const user = useAuthStore((s) => s.user);
  const setGlobalTimeControl = useGameStore((s) => s.setTimeControl);
  const navigate = useNavigate();

  useEffect(() => {
    getUserGames()
      .then((data) => setGames(data.games || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onMatchFound = ({ gameId, timeControl }) => {
      console.log('[Matchmaking] Match found -> room:', gameId);
      setFinding(false);
      navigate(`/game/${gameId}`, { state: { timeControl } });
    };

    socket.on('match_found', onMatchFound);
    return () => {
      socket.off('match_found', onMatchFound);
      socket.emit('cancel_match');
    };
  }, [navigate]);

  const handleSelectTimeControl = (tc) => {
    setSelectedTc(tc);
    setGlobalTimeControl({ initialMs: tc.initialMs, incrementMs: tc.incrementMs });
  };

  const handlePlayOnline = () => {
    if (!user) return;
    if (!socket.connected) socket.connect();
    console.log('[Matchmaking] Finding opponent...', { player: user.name, timeControl: selectedTc.label });
    setFinding(true);
    socket.emit('find_match', {
      player: { id: user.id, name: user.name },
      timeControl: { initialMs: selectedTc.initialMs, incrementMs: selectedTc.incrementMs },
    });
  };

  const handleCancelMatch = () => {
    console.log('[Matchmaking] Cancelled');
    setFinding(false);
    socket.emit('cancel_match');
  };

  const handlePlayComputer = () => {
    navigate('/game/ai', {
      state: {
        mode: 'ai',
        difficulty,
        timeControl: { initialMs: selectedTc.initialMs, incrementMs: selectedTc.incrementMs },
      },
    });
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-950 text-white p-4">
      <div className="w-full max-w-sm bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-5">
        <div className="grid grid-cols-2 gap-2">
          {TIME_CONTROLS.map((tc) => (
            <button
              key={tc.id}
              type="button"
              disabled={finding}
              onClick={() => handleSelectTimeControl(tc)}
              className={`py-2.5 px-2 rounded text-xs font-medium border cursor-pointer disabled:opacity-50 ${
                selectedTc.id === tc.id
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                  : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-750'
              }`}
            >
              {tc.label}
            </button>
          ))}
        </div>

        {finding ? (
          <button
            type="button"
            onClick={handleCancelMatch}
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 rounded font-semibold cursor-pointer"
          >
            Finding Opponent... (Cancel)
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePlayOnline}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded font-semibold cursor-pointer"
          >
            Play Online
          </button>
        )}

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
            type="button"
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
    </div>
  );
}
