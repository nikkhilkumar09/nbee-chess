import { createGame, joinGame, getGame, makeMove, endGame } from '../services/gameService.js';
import { saveMessage } from '../services/messageService.js';

const matchQueue = new Map();

const removeFromQueue = (socketId, playerId) => {
  for (const [key, list] of matchQueue.entries()) {
    matchQueue.set(
      key,
      list.filter((entry) => entry.socketId !== socketId && entry.player?.id !== playerId)
    );
  }
};

export const registerGameHandlers = (io, socket) => {
  const emitTimeout = (gameId, payload) => {
    io.to(gameId).emit('game_over', payload);
  };

  socket.on('find_match', ({ player, timeControl }) => {
    if (!player?.id) return;
    const key = timeControl?.initialMs || 600000;

    removeFromQueue(socket.id, player.id);

    const queue = (matchQueue.get(key) || []).filter((e) => io.sockets.sockets.has(e.socketId));
    if (queue.length > 0) {
      const opponent = queue.shift();
      matchQueue.set(key, queue);

      const gameId = Math.random().toString(36).slice(2, 8);
      console.log(`[Matchmaking] Matched ${opponent.player.name} vs ${player.name} -> room ${gameId}`);
      io.to(opponent.socketId).emit('match_found', { gameId, timeControl });
      io.to(socket.id).emit('match_found', { gameId, timeControl });
    } else {
      queue.push({ socketId: socket.id, player, timeControl });
      matchQueue.set(key, queue);
      console.log(`[Matchmaking] Queued ${player.name} (${key}ms) | waiting: ${queue.length}`);
    }
  });

  socket.on('cancel_match', () => {
    removeFromQueue(socket.id);
    console.log(`[Matchmaking] Cancelled (${socket.id})`);
  });

  socket.on('disconnect', () => {
    removeFromQueue(socket.id);
  });

  socket.on('join_game', ({ gameId, player, timeControl }) => {
    let game = getGame(gameId);

    if (!game) {
      game = createGame(gameId, player, timeControl);
    } else if (!game.blackPlayer && game.whitePlayer?.id !== player.id) {
      game = joinGame(gameId, player, emitTimeout);
    }

    socket.join(gameId);

    const now = Date.now();
    const clocks = { ...game.clocks };
    if (game.status === 'in_progress' && game.lastMoveAt) {
      clocks[game.turn] = Math.max(0, clocks[game.turn] - (now - game.lastMoveAt));
    }

    io.to(gameId).emit('game_state', { ...game, clocks, serverNow: now });
  });

  socket.on('make_move', async ({ gameId, playerId, move }) => {
    const result = await makeMove(gameId, playerId, move, emitTimeout);

    if (result.timeout) {
      return io.to(gameId).emit('game_over', result.gameOver);
    }

    if (!result.valid) {
      return socket.emit('move_error', { message: result.message });
    }

    io.to(gameId).emit('move_made', result);
  });

  socket.on('resign', async ({ gameId, playerId }) => {
    const game = getGame(gameId);
    if (!game) return;

    const winner = game.whitePlayer?.id === playerId ? 'black' : 'white';
    await endGame(gameId, 'resigned', winner);
    io.to(gameId).emit('game_over', { status: 'resigned', winner });
  });

  socket.on('offer_draw', ({ gameId, playerId }) => {
    socket.to(gameId).emit('draw_offered', { fromPlayerId: playerId });
  });

  socket.on('respond_draw', async ({ gameId, accepted }) => {
    if (accepted) {
      await endGame(gameId, 'draw', 'draw');
      io.to(gameId).emit('game_over', { status: 'draw', winner: 'draw' });
    } else {
      io.to(gameId).emit('draw_declined');
    }
  });

  socket.on('request_rematch', ({ gameId, playerId }) => {
    socket.to(gameId).emit('rematch_requested', { fromPlayerId: playerId });
  });

  socket.on('accept_rematch', ({ gameId, timeControl }) => {
    const newGameId = Math.random().toString(36).slice(2, 8);
    io.to(gameId).emit('rematch_accepted', { gameId: newGameId, timeControl });
  });

  socket.on('register_user', (userId) => {
    if (userId) socket.join(`user:${userId}`);
  });

  socket.on('send_game_invite', ({ fromUser, toUserId, timeControl }) => {
    if (!fromUser?.id || !toUserId) return;
    const gameId = Math.random().toString(36).slice(2, 8);
    io.to(`user:${toUserId}`).emit('game_invite_received', {
      gameId,
      fromUser,
      timeControl,
    });
  });

  socket.on('respond_game_invite', ({ gameId, fromUserId, toUser, accepted, timeControl }) => {
    if (accepted) {
      io.to(`user:${fromUserId}`).emit('game_invite_accepted', { gameId, timeControl });
      io.to(`user:${toUser.id}`).emit('game_invite_accepted', { gameId, timeControl });
    } else {
      io.to(`user:${fromUserId}`).emit('game_invite_declined', { byName: toUser.name });
    }
  });

  socket.on('send_message', async ({ senderId, receiverId, text }) => {
    if (!senderId || !receiverId) return;
    const message = await saveMessage(senderId, receiverId, text);
    if (!message) return;
    io.to(`user:${receiverId}`).emit('receive_message', message);
    io.to(`user:${senderId}`).emit('receive_message', message);
  });
};
