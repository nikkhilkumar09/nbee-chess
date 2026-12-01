import { Chess } from 'chess.js';

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

const evaluateBoard = (chess) => {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -99999 : 99999;
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const centerBonus = r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 10 : 0;
      const val = (PIECE_VALUES[piece.type] || 0) + centerBonus;
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
};

const minimax = (chess, depth, alpha, beta, maximizing) => {
  if (depth === 0 || chess.isGameOver()) return evaluateBoard(chess);

  const moves = chess.moves({ verbose: true });
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      best = Math.max(best, minimax(chess, depth - 1, alpha, beta, false));
      chess.undo();
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const m of moves) {
    chess.move(m);
    best = Math.min(best, minimax(chess, depth - 1, alpha, beta, true));
    chess.undo();
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
};

export const makeLocalMove = (fen, move) => {
  const chess = new Chess(fen);
  try {
    const result = chess.move(move);
    if (!result) return { valid: false, message: 'Illegal move' };
    return {
      valid: true,
      newFen: chess.fen(),
      turn: chess.turn(),
      isGameOver: chess.isGameOver(),
      isCheckmate: chess.isCheckmate(),
    };
  } catch {
    return { valid: false, message: 'Illegal move' };
  }
};

export const pickAiMove = (fen, difficulty = 'medium') => {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;

  if (difficulty === 'noob') {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  if (difficulty === 'easy') {
    const captures = moves.filter((m) => m.captured || m.san.includes('+'));
    const pool = captures.length && Math.random() < 0.7 ? captures : moves;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const depth = difficulty === 'hard' ? 3 : 2;
  const maximizing = chess.turn() === 'w';
  let bestMove = moves[0];
  let bestScore = maximizing ? -Infinity : Infinity;

  for (const m of moves) {
    chess.move(m);
    const score = minimax(chess, depth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();

    if ((maximizing && score > bestScore) || (!maximizing && score < bestScore)) {
      bestScore = score;
      bestMove = m;
    }
  }

  return bestMove;
};
