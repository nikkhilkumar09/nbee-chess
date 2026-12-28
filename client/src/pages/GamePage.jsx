import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Chess } from 'chess.js';
import { toast } from 'sonner';
import { socket } from '../services/socket';
import useAuthStore from '../store/useAuthStore';
import useGameStore from '../store/useGameStore';
import useClock from '../hooks/useClock';
import { makeLocalMove, pickAiMove } from '../utils/aiEngine';
import {
  playMoveSound,
  playCaptureSound,
  playCheckSound,
  playGameOverSound,
} from '../services/soundService';
import Board from '../components/Board';
import Clock from '../components/Clock';

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const triggerMoveSound = (data) => {
  if (data.isGameOver) return playGameOverSound();
  if (data.isCheck) return playCheckSound();
  if (data.san?.includes('x')) return playCaptureSound();
  return playMoveSound();
};

export default function GamePage() {
  const { id: gameId } = useParams();
  const { state } = useLocation();
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const isAiMode = gameId === 'computer' || state?.mode === 'computer';
  const difficulty = state?.difficulty || 'easy';
  const timeControl = state?.timeControl || { initialMs: 600000, incrementMs: 0 };

  const [drawOfferedByMe, setDrawOfferedByMe] = useState(false);
  const [incomingDraw, setIncomingDraw] = useState(false);
  const [rematchSent, setRematchSent] = useState(false);
  const [incomingRematch, setIncomingRematch] = useState(false);

  const {
    game,
    fen,
    turn,
    clocks,
    lastMove,
    moves,
    lastSyncAt,
    gameOver,
    setGameState,
    applyMove,
    setGameOver,
    resetGame,
  } = useGameStore();
  const { w: whiteMs, b: blackMs, activeTurn } = useClock();

  const startAiGame = () => {
    resetGame();
    setGameState({
      gameId: 'ai',
      status: 'in_progress',
      fen: DEFAULT_FEN,
      turn: 'w',
      whitePlayer: { id: user.id, name: user.name },
      blackPlayer: { id: 'ai', name: `Computer (${difficulty})` },
      clocks: { w: timeControl.initialMs, b: timeControl.initialMs },
    });
  };

  useEffect(() => {
    setDrawOfferedByMe(false);
    setIncomingDraw(false);
    setRematchSent(false);
    setIncomingRematch(false);
    resetGame();

    if (isAiMode) {
      startAiGame();
      return () => resetGame();
    }

    const handleMoveError = (err) => toast.error(err.message);
    const onMoveMade = (data) => {
      applyMove(data);
      triggerMoveSound(data);
    };
    const onGameOver = (data) => {
      setGameOver(data);
      playGameOverSound();
    };
    const onDrawOffered = () => setIncomingDraw(true);
    const onDrawDeclined = () => {
      setDrawOfferedByMe(false);
      toast.info('Draw offer declined');
    };
    const onRematchRequested = () => setIncomingRematch(true);
    const onRematchAccepted = ({ gameId: nextId, timeControl: nextTc }) => {
      navigate(`/game/${nextId}`, { state: { timeControl: nextTc } });
    };

    if (!socket.connected) socket.connect();
    socket.emit('join_game', {
      gameId,
      player: { id: user.id, name: user.name },
      timeControl: state?.timeControl,
    });

    socket.on('game_state', setGameState);
    socket.on('move_made', onMoveMade);
    socket.on('move_error', handleMoveError);
    socket.on('game_over', onGameOver);
    socket.on('draw_offered', onDrawOffered);
    socket.on('draw_declined', onDrawDeclined);
    socket.on('rematch_requested', onRematchRequested);
    socket.on('rematch_accepted', onRematchAccepted);

    return () => {
      socket.off('game_state', setGameState);
      socket.off('move_made', onMoveMade);
      socket.off('move_error', handleMoveError);
      socket.off('game_over', onGameOver);
      socket.off('draw_offered', onDrawOffered);
      socket.off('draw_declined', onDrawDeclined);
      socket.off('rematch_requested', onRematchRequested);
      socket.off('rematch_accepted', onRematchAccepted);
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
    navigate,
    setGameState,
    applyMove,
    setGameOver,
    resetGame,
  ]);

  useEffect(() => {
    if (!isAiMode || gameOver || !game || game.status !== 'in_progress') return;
    if (whiteMs <= 0) {
      setGameOver({ status: 'timeout', winner: 'black', clocks: { w: 0, b: blackMs } });
      playGameOverSound();
    }
    if (blackMs <= 0) {
      setGameOver({ status: 'timeout', winner: 'white', clocks: { w: whiteMs, b: 0 } });
      playGameOverSound();
    }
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
      triggerMoveSound(result);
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
      if (!result.valid) return toast.error(result.message);

      const elapsed = lastSyncAt ? Math.max(0, Date.now() - lastSyncAt) : 0;
      const nextClocks = {
        w: Math.max(0, clocks.w - elapsed) + timeControl.incrementMs,
        b: clocks.b,
      };
      applyMove({ ...result, game: { ...game, fen: result.newFen, turn: result.turn }, clocks: nextClocks });
      triggerMoveSound(result);
      return;
    }

    socket.emit('make_move', { gameId, playerId: user.id, move });
  };

  const handleResign = () => {
    if (isAiMode) {
      setGameOver({ status: 'resigned', winner: 'black' });
      playGameOverSound();
      return;
    }
    socket.emit('resign', { gameId, playerId: user.id });
  };

  const handleOfferDraw = () => {
    setDrawOfferedByMe(true);
    socket.emit('offer_draw', { gameId, playerId: user.id });
  };

  const handleRespondDraw = (accepted) => {
    setIncomingDraw(false);
    socket.emit('respond_draw', { gameId, accepted });
  };

  const handleRematch = () => {
    if (isAiMode) {
      startAiGame();
      return;
    }
    setRematchSent(true);
    socket.emit('request_rematch', { gameId, playerId: user.id });
  };

  const handleAcceptRematch = () => {
    setIncomingRematch(false);
    socket.emit('accept_rematch', { gameId, timeControl });
  };

  const isInCheck = !gameOver && new Chess(fen).inCheck();

  const movePairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push({ num: i / 2 + 1, w: moves[i], b: moves[i + 1] || '' });
  }

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-950 text-white p-3 sm:p-5">
      <div className="flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-5 w-full max-w-4xl">
        <div className="w-[min(92vw,calc(100vh-12.5rem))] max-w-[560px] flex flex-col gap-2">
          <Clock name={topPlayer.name} ms={topPlayer.ms} isActive={topPlayer.isActive} />
          <Board fen={fen} playerColor={playerColor} lastMove={lastMove} onMove={handleMove} />
          <Clock name={bottomPlayer.name} ms={bottomPlayer.ms} isActive={bottomPlayer.isActive} />
        </div>

        <div className="w-[min(92vw,calc(100vh-12.5rem))] max-w-[560px] lg:w-72 bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
              <span className="text-sm font-semibold text-gray-200">
                {isAiMode ? `vs Computer (${difficulty})` : 'Online Match'}
              </span>
              {!gameOver && game?.status === 'in_progress' && (
                <div className="flex items-center gap-1.5">
                  {isInCheck && (
                    <span className="text-xs px-2 py-0.5 rounded bg-red-600/30 text-red-300 border border-red-500/60 font-bold animate-pulse">
                      CHECK!
                    </span>
                  )}
                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-600/20 text-emerald-300 border border-emerald-500/40">
                    {turn === 'w' ? 'White to move' : 'Black to move'}
                  </span>
                </div>
              )}
            </div>

            {incomingDraw && !gameOver && (
              <div className="p-3 rounded-lg bg-amber-900/30 border border-amber-500/50 space-y-2 text-xs">
                <p className="text-amber-200 font-medium">Opponent offered a draw</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleRespondDraw(true)}
                    className="flex-1 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 font-medium cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespondDraw(false)}
                    className="flex-1 py-1.5 rounded bg-gray-700 hover:bg-gray-600 cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {gameOver && (
              <div className="p-3 rounded-lg bg-emerald-900/50 border border-emerald-500/70 text-center text-sm font-medium">
                Game Over — {gameOver.status} (Winner: {gameOver.winner})
              </div>
            )}

            {incomingRematch && gameOver && (
              <button
                type="button"
                onClick={handleAcceptRematch}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold cursor-pointer"
              >
                Accept Rematch
              </button>
            )}

            <div className="flex-1 min-h-[100px] max-h-64 overflow-y-auto bg-gray-950/50 border border-gray-800 rounded-lg p-2.5 text-xs space-y-1">
              {movePairs.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No moves yet</p>
              ) : (
                movePairs.map((m) => (
                  <div key={m.num} className="grid grid-cols-[2rem_1fr_1fr] gap-2 px-1 py-0.5 rounded hover:bg-gray-800/50 font-mono">
                    <span className="text-gray-500">{m.num}.</span>
                    <span className="text-gray-200">{m.w}</span>
                    <span className="text-gray-300">{m.b}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex lg:flex-col gap-2.5">
            {!gameOver ? (
              <>
                {!isAiMode && game?.status === 'in_progress' && (
                  <button
                    type="button"
                    onClick={handleOfferDraw}
                    disabled={drawOfferedByMe}
                    className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 rounded-lg font-medium cursor-pointer"
                  >
                    {drawOfferedByMe ? 'Draw Offered' : 'Offer Draw'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResign}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 rounded-lg font-medium cursor-pointer"
                >
                  Resign
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleRematch}
                disabled={rematchSent}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-lg font-medium cursor-pointer"
              >
                {rematchSent ? 'Rematch Sent...' : 'Rematch'}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 rounded-lg font-medium cursor-pointer"
            >
              Back to Lobby
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
