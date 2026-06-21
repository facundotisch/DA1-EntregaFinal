const db = require('../config/db');

let ioInstance = null;

function initAuctionSocket(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    socket.on('join_auction', async (data) => {
      const payload = typeof data === 'object' ? data : { auctionId: data };
      const { auctionId, userId } = payload;

      if (!auctionId) return;

      // 1. Control de concurrencia: salir de otras salas de subastas
      for (const room of socket.rooms) {
        if (room.startsWith('auction:') && room !== `auction:${auctionId}`) {
          socket.leave(room);
        }
      }

      // 2. Control multisala en DB: desactivar otras sesiones
      if (userId) {
        try {
          await db.execute(
            'UPDATE sesiones_subasta SET activa = 0 WHERE usuario_id = ? AND subasta_id != ?',
            [userId, auctionId]
          );
          const [exists] = await db.execute(
            'SELECT id FROM sesiones_subasta WHERE usuario_id = ? AND subasta_id = ? AND activa = 1',
            [userId, auctionId]
          );
          if (exists.length === 0) {
            await db.execute(
              'INSERT INTO sesiones_subasta (usuario_id, subasta_id, activa) VALUES (?, ?, 1)',
              [userId, auctionId]
            );
          }
        } catch (err) {
          console.error('[socket.join_auction] DB sessions error:', err);
        }
      }

      socket.join(`auction:${auctionId}`);
    });

    socket.on('leave_auction', (data) => {
      const payload = typeof data === 'object' ? data : { auctionId: data };
      const { auctionId } = payload;
      if (auctionId) socket.leave(`auction:${auctionId}`);
    });
  });
}

function emitAuctionUpdate(auctionId, payload) {
  if (!ioInstance) return;
  ioInstance.to(`auction:${auctionId}`).emit('auction_update', payload);
}

function getIO() {
  return ioInstance;
}

module.exports = { initAuctionSocket, emitAuctionUpdate, getIO };
