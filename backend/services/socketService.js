const socketIO = require('socket.io');

let io;

const initSocket = (server) => {
  io = socketIO(server, {
    cors: {
      origin: function (origin, callback) {
        const allowed = process.env.FRONTEND_URL || 'http://localhost:5173';
        if (!origin || origin === allowed || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket client connected: ${socket.id}`);

    // Allow user to join specific doctor's queue tracking room
    socket.on('joinQueueRoom', ({ doctorId }) => {
      if (doctorId) {
        socket.join(doctorId.toString());
        console.log(`Socket ${socket.id} joined doctor room: ${doctorId}`);
      }
    });

    // Allow user to leave doctor's room
    socket.on('leaveQueueRoom', ({ doctorId }) => {
      if (doctorId) {
        socket.leave(doctorId.toString());
        console.log(`Socket ${socket.id} left doctor room: ${doctorId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket client disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io has not been initialized yet!');
  }
  return io;
};

const emitQueueUpdate = (doctorId, data) => {
  if (io) {
    io.to(doctorId.toString()).emit('queueUpdated', data);
  }
};

const emitEmergencyAlert = (doctorId, data) => {
  if (io) {
    io.to(doctorId.toString()).emit('emergencyAlert', data);
  }
};

module.exports = {
  initSocket,
  getIO,
  emitQueueUpdate,
  emitEmergencyAlert
};
