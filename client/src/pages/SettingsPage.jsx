import useAuthStore from '../store/useAuthStore';
import useGameStore from '../store/useGameStore';

const TIME_OPTIONS = [
  { label: '10 min', initialMs: 600000, incrementMs: 0 },
  { label: '30 min', initialMs: 1800000, incrementMs: 0 },
];

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const { timeControl, setTimeControl } = useGameStore();

  return (
    <div className="flex-1 p-6 max-w-xl w-full mx-auto space-y-6">
      <h1 className="text-lg font-bold text-white">Settings</h1>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2 text-sm">
        <h2 className="text-sm font-semibold text-gray-300">Profile</h2>
        <div className="flex justify-between text-gray-400">
          <span>Name</span>
          <span className="text-white">{user?.isGuest ? 'Guest' : user?.name}</span>
        </div>
        {!user?.isGuest && (
          <div className="flex justify-between text-gray-400">
            <span>Email</span>
            <span className="text-white">{user?.email}</span>
          </div>
        )}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-semibold text-gray-300">Default Match Timer</h2>
        <div className="grid grid-cols-2 gap-2">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setTimeControl({ initialMs: opt.initialMs, incrementMs: opt.incrementMs })}
              className={`py-2.5 rounded text-xs font-medium border cursor-pointer ${
                timeControl.initialMs === opt.initialMs
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                  : 'bg-gray-800 border-gray-700 text-gray-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
