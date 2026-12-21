const { Server } = require('socket.io');

function positiveId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    path: '/socket.io',
    cors: { origin: '*' },
  });

  io.on('connection', socket => {
    socket.on('join_post', postId => {
      const id = positiveId(postId);
      if (id) {
        socket.join(`post:${id}`);
      }
    });

    socket.on('leave_post', postId => {
      const id = positiveId(postId);
      if (id) {
        socket.leave(`post:${id}`);
      }
    });
  });

  function emitPostEvent(postId, eventName, payload) {
    const id = positiveId(postId);
    if (!id) {
      return;
    }
    io.to(`post:${id}`).emit(eventName, payload);
  }

  return { io, emitPostEvent };
}

module.exports = { attachSocketServer };
