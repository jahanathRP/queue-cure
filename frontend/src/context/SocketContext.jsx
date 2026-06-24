import React, { createContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      autoConnect: true,
      transports: ['websocket']
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Websocket channel connection established');
    });

    newSocket.on('disconnect', () => {
      console.log('Websocket channel connection closed');
    });

    return () => newSocket.close();
  }, []);

  const joinQueue = (doctorId) => {
    if (socket) {
      socket.emit('joinQueueRoom', { doctorId });
    }
  };

  const leaveQueue = (doctorId) => {
    if (socket) {
      socket.emit('leaveQueueRoom', { doctorId });
    }
  };

  return (
    <SocketContext.Provider value={{ socket, joinQueue, leaveQueue }}>
      {children}
    </SocketContext.Provider>
  );
};
