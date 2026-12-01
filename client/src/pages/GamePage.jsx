import { useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { socket } from '../services/socket';
import useAuthStore from '../store/useAuthStore';
import useGameStore from '../store/useGameStore';
import useClock from '../hooks/useClock';
import { makeLocalMove, pickAiMove } from '../utils/aiEngine';
import Board from '../components/Board';
import Clock from '../components/Clock';

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export default function GamePage() {
  const { id: gameId } = useParams();
  const { state } = useLocation();
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const isAiMode = gameId === 'ai' || state?.mode === 'ai';
  const difficulty = state?.difficulty || 'medium';
  const timeControl = state?.timeControl || { initialMs: 600000, incrementMs: 0 };

  const {
    game,
    fen,
    turn,
    clocks,
    lastSyncAt,
    error,
    gameOver,
    setGameState,
    applyMove,
    setGameOver,
    setError,
    resetGame,
  } = useGameStore();
  const { w: whiteMs, b: blackMs, activeTurn } = useClock();

  useEffect(() => {
    resetGame();

    if (isAiMode) {
      setGameState({
        gameId: 'ai',
        status: 'in_progress',
        fen: DEFAULT_FEN,
        turn: 'w',
        whitePlayer: { id: user.id, name: user.name },
        blackPlayer: { id: 'ai', name: `Computer (${difficulty})` },
        clocks: { w: timeControl.initialMs, b: timeControl.initialMs },
      });
      return () => resetGame();
    }

    const handleMoveError = (err) => setError(err.message);

    socket.connect();
    socket.emit('join_game', {
      gameId,
      player: { id: user.id, name: user.name },
      timeControl: state?.timeControl,
    });

    socket.on('game_state', setGameState);
    socket.on('move_made', applyMove);
    socket.on('move_error', handleMoveError);
    socket.on('game_over', setGameOver);

    return () => {
      socket.off('game_state', setGameState);
      socket.off('move_made', applyMove);
      socket.off('move_error', handleMoveError);
      socket.off('game_over', setGameOver);
      socket.disconnect();
      resetGame();
    };
  }, [
    gameId,
    isAiMode,
    difficulty,
    timeControl.initialMs,
    user.id,
    user.name,
    state?.timeControl,
    setGameState,
    applyMove,
    setGameOver,
    setError,
    resetGame,
  ]);

  useEffect(() => {
    if (!isAiMode || gameOver || !game || game.status !== 'in_progress') return;
    if (whiteMs <= 0) setGameOver({ status: 'timeout', winner: 'black', clocks: { w: 0, b: blackMs } });
    if (blackMs <= 0) setGameOver({ status: 'timeout', winner: 'white', clocks: { w: whiteMs, b: 0 } });
  }, [isAiMode, gameOver, game, whiteMs, blackMs, setGameOver]);

  useEffect(() => {
    if (!isAiMode || gameOver || turn !== 'b' || game?.status !== 'in_progress') return;

    const timer = setTimeout(() => {
      const aiMove = pickAiMove(fen, difficulty);
      if (!aiMove) return;

      const result = makeLocalMove(fen, { from: aiMove.from, to: aiMove.to, promotion: aiMove.promotion });
      if (!result.valid) return;

      const elapsed = lastSyncAt ? Math.max(0, Date.now() - lastSyncAt) : 0;
      const nextClocks = {
        w: clocks.w,
        b: Math.max(0, clocks.b - elapsed) + timeControl.incrementMs,
      };
      applyMove({ ...result, game: { ...game, fen: result.newFen, turn: result.turn }, clocks: nextClocks });
    }, 350);

    return () => clearTimeout(timer);
  }, [isAiMode, gameOver, turn, fen, difficulty, game, clocks, lastSyncAt, timeControl.incrementMs, applyMove]);

  const playerColor = game?.blackPlayer?.id === user.id ? 'b' : 'w';
  const topPlayer =
    playerColor === 'w'
      ? { name: game?.blackPlayer?.name, ms: blackMs, isActive: activeTurn === 'b' }
      : { name: game?.whitePlayer?.name, ms: whiteMs, isActive: activeTurn === 'w' };
  const bottomPlayer =
    playerColor === 'w'
      ? { name: game?.whitePlayer?.name, ms: whiteMs, isActive: activeTurn === 'w' }
      : { name: game?.blackPlayer?.name, ms: blackMs, isActive: activeTurn === 'b' };

  const handleMove = (move) => {
    if (gameOver) return;

    if (isAiMode) {
      if (turn !== 'w') return;
      const result = makeLocalMove(fen, move);
      if (!result.valid) return setError(result.message);

      const elapsed = lastSyncAt ? Math.max(0, Date.now() - lastSyncAt) : 0;
      const nextClocks = {
        w: Math.max(0, clocks.w - elapsed) + timeControl.incrementMs,
        b: clocks.b,
      };
      applyMove({ ...result, game: { ...game, fen: result.newFen, turn: result.turn }, clocks: nextClocks });
      return;
    }

    socket.emit('make_move', { gameId, playerId: user.id, move });
  };

  const handleResign = () => {
    if (isAiMode) {
      setGameOver({ status: 'resigned', winner: 'black' });
      return;
    }
    socket.emit('resign', { gameId, playerId: user.id });
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 text-white p-4 gap-3">
      <div className="flex items-center justify-end w-80 sm:w-96">
        <span className="text-xs text-gray-400">{isAiMode ? `vs AI (${difficulty})` : `Room: ${gameId}`}</span>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {gameOver && (
        <div className="w-80 sm:w-96 p-3 rounded bg-emerald-900/60 border border-emerald-500 text-center text-sm">
          Game Over — {gameOver.status} (Winner: {gameOver.winner})
        </div>
      )}

      <Clock name={topPlayer.name} ms={topPlayer.ms} isActive={topPlayer.isActive} />

      <Board fen={fen} playerColor={playerColor} onMove={handleMove} />

      <Clock name={bottomPlayer.name} ms={bottomPlayer.ms} isActive={bottomPlayer.isActive} />

      <div className="flex gap-3 w-80 sm:w-96">
        {!gameOver && (
          <button
            onClick={handleResign}
            className="flex-1 py-2 bg-red-600 hover:bg-red-500 rounded font-medium cursor-pointer"
          >
            Resign
          </button>
        )}
        <button
          onClick={() => navigate('/')}
          className="flex-1 py-2 bg-gray-800 hover:bg-gray-700 rounded font-medium cursor-pointer"
        >
          Back to Lobby
        </button>
      </div>
    </div>
  );
}
