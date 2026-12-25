import { useRef } from 'react';

const formatMonthLabel = (val, placeholder) => {
  if (!val) return placeholder;
  const [y, m] = val.split('-').map(Number);
  return new Date(y, m - 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

export default function MonthPicker({ label, value, onChange, placeholder = 'Month / Year' }) {
  const inputRef = useRef(null);

  const openPicker = () => {
    if (inputRef.current?.showPicker) {
      inputRef.current.showPicker();
    } else {
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex items-center gap-1.5 relative">
      {label && <span className="text-gray-400">{label}</span>}
      <button
        type="button"
        onClick={openPicker}
        className={`px-2.5 py-1 rounded-lg bg-gray-800 border border-gray-700 hover:border-emerald-500/60 flex items-center gap-2 cursor-pointer ${
          value ? 'text-white' : 'text-gray-400'
        }`}
      >
        <span>{formatMonthLabel(value, placeholder)}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-3.5 h-3.5 text-gray-400"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>
      <input
        ref={inputRef}
        type="month"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        tabIndex={-1}
        className="absolute inset-0 opacity-0 pointer-events-none [color-scheme:dark]"
      />
    </div>
  );
}
