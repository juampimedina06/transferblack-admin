import { io, type Socket } from 'socket.io-client';
import { authStorage } from '../../presentation/auth/store/authStorage';

let socketInstance: Socket | null = null;

function resolveSocketOrigin(): string {
  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (!apiUrl) {
    return window.location.origin;
  }
  try {
    return new URL(apiUrl).origin;
  } catch {
    return apiUrl.replace(/\/api(\/v\d+)?\/?$/, '');
  }
}

export function getAdminSocket(): Socket | null {
  const token = authStorage.getAccessToken();
  if (!token) return null;

  if (socketInstance) {
    socketInstance.auth = { token };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io(resolveSocketOrigin(), {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 15000,
  });

  return socketInstance;
}

export function disconnectAdminSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
