import { useEffect, useState } from 'react';
import useAuthStore from '../store/useAuthStore';
import { getUserStats } from '../services/gameService';

export default function StatsPage() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState({
    totalPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    recentMatches: [],
  });

  useEffect(() => {
    getUserStats()
      .then((data) =>
        setStats({
          totalPlayed: data.totalPlayed || 0,
          wins: data.wins || 0,
          losses: data.losses || 0,
          draws: data.draws || 0,
          recentMatches: data.recentMatches || [],
        })
      )
      .catch(() => {});
  }, []);

  const cards = [
    { label: 'Played', value: stats.totalPlayed, color: 'text-white' },
    { label: 'Wins', value: stats.wins, color: 'text-emerald-400' },
    { label: 'Losses', value: stats.losses, color: 'text-red-400' },
    { label: 'Draws', value: stats.draws, color: 'text-amber-400' },
  ];

  const getMatchOutcome = (g) => {
    if (g.winner === 'draw' || g.status === 'draw') return { text: 'Draw', cls: 'text-amber-400' };
    const isWhite = g.whitePlayer?.id === user?.id;
    const won = (isWhite && g.winner === 'white') || (!isWhite && g.winner === 'black');
    return won ? { text: 'Win', cls: 'text-emerald-400' } : { text: 'Loss', cls: 'text-red-400' };
  };

  return (
    <div className="flex-1 p-6 max-w-2xl w-full mx-auto space-y-6">
      <h1 className="text-lg font-bold text-white">Stats</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map((card) => (
          <div key={card.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center space-y-1">
            <p className="text-xs text-gray-400">{card.label}</p>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-300">Recent Matches (Last 3)</h2>
        {stats.recentMatches.length === 0 ? (
          <p className="text-xs text-gray-500">No matches played yet.</p>
        ) : (
          <div className="space-y-2">
            {stats.recentMatches.map((g) => {
              const outcome = getMatchOutcome(g);
              return (
                <div key={g._id} className="flex items-center justify-between p-2.5 rounded-lg bg-gray-800/70 text-sm">
                  <div className="min-w-0">
                    <p className="text-gray-200 truncate">
                      {g.whitePlayer?.name || 'Guest'} vs {g.blackPlayer?.name || 'Guest'}
                    </p>
                    <p className="text-xs text-gray-400 capitalize">{g.status}</p>
                  </div>
                  <span className={`text-xs font-semibold ${outcome.cls}`}>{outcome.text}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
