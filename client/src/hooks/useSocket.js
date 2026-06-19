import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') ?? 'http://localhost:4000';

let sharedSocket = null;

export function getSocket() {
  if (!sharedSocket) {
    sharedSocket = io(SOCKET_URL, { withCredentials: true, autoConnect: true });
  }
  return sharedSocket;
}

// Join a store room to receive real-time stock updates
export function useStoreSocket(storeId, onStockUpdate) {
  const handlerRef = useRef(onStockUpdate);
  handlerRef.current = onStockUpdate;

  useEffect(() => {
    if (!storeId) return;
    const socket = getSocket();

    socket.emit('join:store', storeId);
    const handler = (data) => handlerRef.current?.(data);
    socket.on('stock:update', handler);

    return () => {
      socket.off('stock:update', handler);
      socket.emit('leave:store', storeId);
    };
  }, [storeId]);
}

// Listen for order status updates for the current user
export function useOrderSocket(onOrderUpdate) {
  const handlerRef = useRef(onOrderUpdate);
  handlerRef.current = onOrderUpdate;

  useEffect(() => {
    const socket = getSocket();
    const handler = (data) => handlerRef.current?.(data);
    socket.on('order:update', handler);
    return () => socket.off('order:update', handler);
  }, []);
}
