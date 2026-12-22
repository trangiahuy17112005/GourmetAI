import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import Message from './models/Message.js';

export const configureSocket = (httpServer, allowedOrigins) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST']
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
      || socket.handshake.headers.authorization?.replace('Bearer ', '');
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);

    socket.on('typing:start', async (payload) => {
      const conversationId = payload?.conversationId;
      if (await Message.canAccessConversation(userId, conversationId)) {
        socket.to(`conversation:${conversationId}`).emit('typing:start', { conversationId, userId });
      }
    });

    socket.on('typing:stop', async (payload) => {
      const conversationId = payload?.conversationId;
      if (await Message.canAccessConversation(userId, conversationId)) {
        socket.to(`conversation:${conversationId}`).emit('typing:stop', { conversationId, userId });
      }
    });

    socket.on('conversation:join', async (payload) => {
      const conversationId = payload?.conversationId;
      if (await Message.canAccessConversation(userId, conversationId)) {
        socket.join(`conversation:${conversationId}`);
      }
    });

    socket.on('disconnecting', () => {
      for (const room of socket.rooms) {
        if (room.startsWith('conversation:')) {
          socket.to(room).emit('typing:stop', {
            conversationId: room.slice('conversation:'.length),
            userId
          });
        }
      }
    });
  });

  return io;
};
