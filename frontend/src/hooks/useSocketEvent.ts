import { useEffect, useEffectEvent } from 'react';
import { socket } from '@/services/socket';

export function useSocketEvent<T = unknown>(event: string, handler: (payload: T) => void) {
  const onEvent = useEffectEvent(handler);

  useEffect(() => {
    const listener = (payload: unknown) => onEvent(payload as T);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [event]);
}