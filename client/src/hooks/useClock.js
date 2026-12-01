import { useEffect, useState } from 'react';
import useGameStore from '../store/useGameStore';

export default function useClock() {
  const { game, turn, clocks, lastSyncAt, gameOver } = useGameStore();
  const [now, setNow] = useState(Date.now());

  const isRunning = game?.status === 'in_progress' && !gameOver && Boolean(lastSyncAt);

  useEffect(() => {
    if (!isRunning) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [isRunning, turn, lastSyncAt]);

  const elapsed = isRunning ? Math.max(0, now - lastSyncAt) : 0;

  return {
    w: turn === 'w' ? Math.max(0, clocks.w - elapsed) : clocks.w,
    b: turn === 'b' ? Math.max(0, clocks.b - elapsed) : clocks.b,
    activeTurn: isRunning ? turn : null,
  };
}
