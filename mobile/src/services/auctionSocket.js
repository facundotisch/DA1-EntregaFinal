import { io } from 'socket.io-client';
import { getApiBaseUrl } from '../config/api';

let socket = null;

export function getAuctionSocket() {
  if (!socket) {
    socket = io(getApiBaseUrl(), {
      transports: ['websocket'],
      autoConnect: true,
    });
  }
  return socket;
}

export function joinAuctionRoom(params, onUpdate) {
  const s = getAuctionSocket();
  const roomHandler = (payload) => onUpdate?.(payload);

  const payload = typeof params === 'object' ? params : { auctionId: params };
  s.emit('join_auction', payload);
  s.on('auction_update', roomHandler);

  return () => {
    s.emit('leave_auction', payload);
    s.off('auction_update', roomHandler);
  };
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
