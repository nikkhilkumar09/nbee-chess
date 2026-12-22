import { create } from 'zustand';

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DEFAULT_CLOCKS = { w: 600000, b: 600000 };

const useGameStore = create((set) => ({
  game: null,
  fen: DEFAULT_FEN,
  turn: 'w',
  clocks: DEFAULT_CLOCKS,
  timeControl: { initialMs: 600000, incrementMs: 0 },
  lastMove: null,
  moves: [],
  lastSyncAt: null,
  gameOver: null,
  error: '',

  setTimeControl: (timeControl) => set({ timeControl }),

  setGameState: (data) =>
    set({
      game: data,
      fen: data.fen || DEFAULT_FEN,
      turn: data.turn || 'w',
      clocks: data.clocks || DEFAULT_CLOCKS,
      lastMove: data.lastMove || null,
      moves: [],
      lastSyncAt: Date.now(),
      error: '',
    }),

  applyMove: (data) =>
    set((state) => ({
      fen: data.newFen,
      turn: data.turn,
      game: data.game,
      clocks: data.clocks || data.game?.clocks || DEFAULT_CLOCKS,
      lastMove: data.lastMove || state.lastMove,
      moves: data.san ? [...state.moves, data.san] : state.moves,
      lastSyncAt: Date.now(),
      error: '',
      gameOver: data.isGameOver
        ? {
            status: data.isCheckmate ? 'checkmate' : 'draw',
            winner: data.isCheckmate ? (data.turn === 'b' ? 'white' : 'black') : 'draw',
          }
        : null,
    })),

  setGameOver: (gameOver) =>
    set((state) => ({
      gameOver,
      clocks: gameOver?.clocks || state.clocks,
    })),

  setError: (error) => set({ error }),

  resetGame: () =>
    set({
      game: null,
      fen: DEFAULT_FEN,
      turn: 'w',
      clocks: DEFAULT_CLOCKS,
      lastMove: null,
      moves: [],
      lastSyncAt: null,
      gameOver: null,
      error: '',
    }),
}));

export default useGameStore;
