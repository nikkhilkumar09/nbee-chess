import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserGames } from '../services/gameService';

const TIME_CONTROLS = [
  { id: 'bullet', label: 'Bullet 1+0', initialMs: 60000, incrementMs: 0 },
  { id: 'blitz', label: 'Blitz 3+2', initialMs: 180000, incrementMs: 2000 },
  { id: 'rapid', label: 'Rapid 10+0', initialMs: 600000, incrementMs: 0 },
  { id: 'classical', label: 'Classical 30+0', initialMs: 1800000, incrementMs: 0 },
];

const DIFFICULTIES = ['noob', 'easy', 'medium', 'hard'];

export default function HomePage() {
  const [roomId, setRoomId] = useState('');
  const [timeControl, setTimeControl] = useState(TIME_CONTROLS[2]);
  const [difficulty, setDifficulty] = useState('medium');
  const [games, setGames] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    getUserGames()
      .then((data) => setGames(data.games || []))
      .catch(() => { });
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

  const handleJoinGame = (e) => {
    e.preventDefault();
    if (roomId.trim()) navigate(`/game/${roomId.trim()}`);
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-950 text-white p-4">
      <div className="w-full max-w-sm bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-5">

        <div className="grid grid-cols-2 gap-2">
          {TIME_CONTROLS.map((tc) => (
            <button
              key={tc.id}
              type="button"
              onClick={() => setTimeControl(tc)}
              className={`py-2 px-2 rounded text-xs font-medium border cursor-pointer ${timeControl.id === tc.id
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
          Create New Game
        </button>

        <div className="pt-2 border-t border-gray-800 space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {DIFFICULTIES.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`py-1.5 rounded text-xs font-medium capitalize border cursor-pointer ${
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

        <form onSubmit={handleJoinGame} className="flex gap-2">
          <input
            type="text"
            placeholder="Enter Room ID"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="flex-1 p-2.5 rounded bg-gray-800 border border-gray-700 outline-none"
          />
          <button className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 rounded font-medium cursor-pointer">
            Join
          </button>
        </form>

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
