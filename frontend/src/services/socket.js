import { io } from 'socket.io-client';

const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL;
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
const socketUrl = configuredSocketUrl || apiUrl.replace(/\/api\/?$/, '');

let socket;

export const getSocket = () => {
    if (!socket) {
        const token = localStorage.getItem('token');
        socket = io(socketUrl, {
            transports: ['websocket', 'polling'],
            auth: (callback) => callback({ token: localStorage.getItem('token') }),
            autoConnect: Boolean(token)
        });
    }
    return socket;
};

export const disconnectSocket = () => {
    socket?.disconnect();
    socket = undefined;
};
