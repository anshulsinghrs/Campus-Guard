import { io } from 'socket.io-client';

// Campus Guard real-time channel. Emits 'post:new' and 'post:update' from
// the server; the PostContext listens and refreshes the map live.
const runtimeApiUrl =
  typeof window !== 'undefined' &&
  window.__CAMPUS_GUARD_CONFIG__ &&
  window.__CAMPUS_GUARD_CONFIG__.apiUrl;
const serverUrl = runtimeApiUrl || import.meta.env.VITE_API_URL || '';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(serverUrl, {
      autoConnect: false,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
  }
  return socket;
}

export function connectSocket() {
  getSocket().connect();
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
