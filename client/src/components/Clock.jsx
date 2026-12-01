const formatTime = (ms) => {
  const safeMs = Math.max(0, ms);
  if (safeMs < 10000) {
    return (safeMs / 1000).toFixed(1);
  }
  const totalSeconds = Math.ceil(safeMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function Clock({ name, ms, isActive }) {
  const isLow = ms < 20000;

  return (
    <div className="flex items-center justify-between w-80 sm:w-96 px-3 py-2 rounded-lg bg-gray-900 border border-gray-800">
      <span className="text-sm font-medium text-gray-200 truncate">{name || 'Waiting...'}</span>
      <span
        className={`font-mono text-base font-bold px-2.5 py-0.5 rounded ${
          isActive
            ? isLow
              ? 'bg-red-600/30 text-red-300 border border-red-500/60'
              : 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/60'
            : 'bg-gray-800 text-gray-400'
        }`}
      >
        {formatTime(ms)}
      </span>
    </div>
  );
}
