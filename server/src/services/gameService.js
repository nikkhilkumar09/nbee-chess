import Game from '../models/gameModel.js';
import { validateAndMakeMove } from './chessService.js';

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DEFAULT_TIME_CONTROL = { initialMs: 600000, incrementMs: 0 };

const activeGames = new Map();
const gameTimers = new Map();

const clearGameTimer = (gameId) => {
  const timer = gameTimers.get(gameId);
  if (timer) {
    clearTimeout(timer);
    gameTimers.delete(gameId);
  }
};

const scheduleTimeout = (gameId, onTimeout) => {
  clearGameTimer(gameId);
  const game = activeGames.get(gameId);
  if (!game || game.status !== 'in_progress' || !onTimeout) return;

  const remaining = Math.max(0, game.clocks[game.turn]);
  const timer = setTimeout(async () => {
    const current = activeGames.get(gameId);
    if (!current || current.status !== 'in_progress') return;

    current.clocks[current.turn] = 0;
    const winner = current.turn === 'w' ? 'black' : 'white';
    await endGame(gameId, 'timeout', winner);
    onTimeout(gameId, { status: 'timeout', winner, clocks: current.clocks });
  }, remaining);

  gameTimers.set(gameId, timer);
};

export const createGame = (gameId, player, timeControl = DEFAULT_TIME_CONTROL) => {
  const initialMs = Number(timeControl?.initialMs) || DEFAULT_TIME_CONTROL.initialMs;
  const incrementMs = Number(timeControl?.incrementMs) || 0;

  const game = {
    gameId,
    whitePlayer: player,
    blackPlayer: null,
    fen: DEFAULT_FEN,
    turn: 'w',
    status: 'waiting',
    winner: null,
    moveHistory: '',
    timeControl: { initialMs, incrementMs },
    clocks: { w: initialMs, b: initialMs },
    lastMoveAt: null,
  };
  activeGames.set(gameId, game);
  return game;
};

export const joinGame = (gameId, player, onTimeout) => {
  const game = activeGames.get(gameId);
  if (!game || game.blackPlayer) return null;

  game.blackPlayer = player;
  game.status = 'in_progress';
  game.lastMoveAt = Date.now();
  scheduleTimeout(gameId, onTimeout);
  return game;
};

export const getGame = (gameId) => activeGames.get(gameId) || null;

export const makeMove = async (gameId, playerId, move, onTimeout) => {
  const game = activeGames.get(gameId);
  if (!game || game.status !== 'in_progress') {
    return { valid: false, message: 'Game not active' };
  }

  const expectedId = game.turn === 'w' ? game.whitePlayer?.id : game.blackPlayer?.id;
  if (expectedId !== playerId) {
    return { valid: false, message: 'Not your turn' };
  }

  const now = Date.now();
  const mover = game.turn;
  if (game.lastMoveAt) {
    game.clocks[mover] = Math.max(0, game.clocks[mover] - (now - game.lastMoveAt));
  }

  if (game.clocks[mover] <= 0) {
    clearGameTimer(gameId);
    const winner = mover === 'w' ? 'black' : 'white';
    await endGame(gameId, 'timeout', winner);
    return {
      valid: false,
      timeout: true,
      gameOver: { status: 'timeout', winner, clocks: game.clocks },
    };
  }

  const result = validateAndMakeMove(game.fen, move);
  if (!result.valid) return result;

  game.clocks[mover] += game.timeControl.incrementMs;
  game.lastMoveAt = now;
  game.fen = result.newFen;
  game.turn = result.turn;
  game.moveHistory = result.moveHistory;

  if (result.isGameOver) {
    clearGameTimer(gameId);
    const status = result.isCheckmate ? 'checkmate' : 'draw';
    const winner = result.isCheckmate ? (result.turn === 'b' ? 'white' : 'black') : 'draw';
    await endGame(gameId, status, winner);
  } else {
    scheduleTimeout(gameId, onTimeout);
  }

  return {
    ...result,
    lastMove: { from: move.from, to: move.to },
    game,
    clocks: game.clocks,
    serverNow: now,
  };
};

export const endGame = async (gameId, status, winner) => {
  clearGameTimer(gameId);
  const game = activeGames.get(gameId);
  if (!game) return null;

  game.status = status;
  game.winner = winner;

  const isGuest = (id) => !id || String(id).startsWith('guest_');
  const bothGuests = isGuest(game.whitePlayer?.id) && isGuest(game.blackPlayer?.id);

  const saved = await Game.create({
    whitePlayer: game.whitePlayer,
    blackPlayer: game.blackPlayer,
    moveHistory: game.moveHistory,
    status: game.status,
    winner: game.winner,
    timeControl: game.timeControl,
    ...(bothGuests && { expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) }),
  });

  activeGames.delete(gameId);
  return saved;
};

export const getUserGamesByUserId = async (userId) =>
  Game.find({ $or: [{ 'whitePlayer.id': userId }, { 'blackPlayer.id': userId }] })
    .sort({ createdAt: -1 })
    .limit(20);

export const getGameHistoryById = async (id) => {
  const game = await Game.findById(id);
  if (!game) {
    const err = new Error('Game not found');
    err.statusCode = 404;
    throw err;
  }
  return game;
};

export const getUserStats = async (userId) => {
  const games = await Game.find({
    $or: [{ 'whitePlayer.id': userId }, { 'blackPlayer.id': userId }],
  }).sort({ createdAt: -1 });

  let wins = 0;
  let losses = 0;
  let draws = 0;

  for (const g of games) {
    if (g.winner === 'draw' || g.status === 'draw') {
      draws++;
    } else if (g.winner) {
      const isWhite = g.whitePlayer?.id === userId;
      const won = (isWhite && g.winner === 'white') || (!isWhite && g.winner === 'black');
      if (won) wins++;
      else losses++;
    }
  }

  return {
    totalPlayed: games.length,
    wins,
    losses,
    draws,
    recentMatches: games.slice(0, 3),
  };
};
