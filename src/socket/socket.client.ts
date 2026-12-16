import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from '../api/config';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from './socket.models';

export type CommentSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let sharedSocket: CommentSocket | null = null;
let consumers = 0;

function createCommentSocket(): CommentSocket {
  return io(SOCKET_URL, {
    path: '/socket.io',
    transports: ['websocket'],
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15000,
    timeout: 10000,
  });
}

/** Acquires the shared Socket.IO client for active comment screens without auto-connecting on import. */
export function acquireCommentSocket(): CommentSocket {
  consumers += 1;
  if (!sharedSocket) {
    sharedSocket = createCommentSocket();
  }
  if (!sharedSocket.connected) {
    sharedSocket.connect();
  }
  return sharedSocket;
}

/** Releases one consumer and disconnects the shared socket when no consumer remains. */
export function releaseCommentSocket() {
  consumers = Math.max(0, consumers - 1);
  if (consumers === 0 && sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }
}

export function resetCommentSocketForTest() {
  consumers = 0;
  if (sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }
}
