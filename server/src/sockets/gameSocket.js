import { createGame, joinGame, getGame, makeMove, endGame } from '../services/gameService.js';

export const registerGameHandlers = (io, socket) => {
  const emitTimeout = (gameId, payload) => {
    io.to(gameId).emit('game_over', payload);
  };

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
};
