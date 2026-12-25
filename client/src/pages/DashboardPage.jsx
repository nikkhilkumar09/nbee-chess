import { useEffect, useState } from 'react';
import { getDashboardStats } from '../services/dashboardService';
import MonthPicker from '../components/MonthPicker';

export default function DashboardPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState({ totalUsers: 0, totalGames: 0, chart: [] });

  useEffect(() => {
    getDashboardStats(from, to)
      .then((res) =>
        setData({
          totalUsers: res.totalUsers || 0,
          totalGames: res.totalGames || 0,
          chart: res.chart || [],
        })
      )
      .catch(() => { });
  }, [from, to]);

  const maxVal = Math.max(1, ...data.chart.flatMap((c) => [c.users, c.games]));

  return (
    <div className="flex-1 p-6 max-w-4xl w-full mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-white">Dashboard</h1>

        <div className="flex flex-wrap items-center gap-2.5 bg-gray-900 border border-gray-800 rounded-xl px-3 py-1.5 text-xs">
          <MonthPicker label="From" value={from} onChange={setFrom} />
          <span className="text-gray-600">→</span>
          <MonthPicker label="To" value={to} onChange={setTo} />
          {(from || to) && (
            <button
              type="button"
              onClick={() => {
                setFrom('');
                setTo('');
              }}
              className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-gray-400">Total Users</p>
          <p className="text-3xl font-bold text-emerald-400">{data.totalUsers}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-gray-400">Total Games Played</p>
          <p className="text-3xl font-bold text-indigo-400">{data.totalGames}</p>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-200">Monthly Activity</h2>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-gray-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Users
            </span>
            <span className="flex items-center gap-1.5 text-gray-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" /> Games
            </span>
          </div>
        </div>

        {data.chart.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">No data for the selected range.</p>
        ) : (
          <div className="h-56 flex items-end gap-4 pt-4 overflow-x-auto">
            {data.chart.map((item) => (
              <div key={item.month} className="flex-1 min-w-[56px] flex flex-col items-center gap-2 h-full justify-end">
                <div className="flex items-end gap-1.5 h-40 w-full justify-center">
                  <div
                    title={`Users: ${item.users}`}
                    style={{ height: `${Math.max(4, (item.users / maxVal) * 100)}%` }}
                    className="w-4 bg-emerald-500 rounded-t transition-all"
                  />
                  <div
                    title={`Games: ${item.games}`}
                    style={{ height: `${Math.max(4, (item.games / maxVal) * 100)}%` }}
                    className="w-4 bg-indigo-500 rounded-t transition-all"
                  />
                </div>
                <span className="text-[11px] text-gray-400">{item.month}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
