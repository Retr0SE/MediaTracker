import { API_BASE_URL } from '@/constants';
import { refreshAccessToken } from '@/services/api';

type EventHandler = (payload: unknown) => void;

interface WsIncomingMessage {
  event?: string;
  data?: unknown;
  event_id?: number;
  id?: number;
}

function resolveWsBaseUrl(): string {
  const envUrl = import.meta.env.VITE_WS_URL as string | undefined;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim();
  }
  const normalized = API_BASE_URL.replace(/\/+$/, '');
  const wsOrigin = normalized.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  return `${wsOrigin}/ws/kinemio/`;
}

class KinemioSocketClient {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<EventHandler>>();
  private activeRooms = new Set<string>();
  private currentToken: string | null = null;
  private shouldReconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private lastEventId: number | null = null;

  on(event: string, handler: EventHandler) {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler);
  }

  off(event: string, handler: EventHandler) {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  private emitLocal(event: string, payload: unknown) {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((handler) => handler(payload));
  }

  connect(token: string) {
    if (this.ws && this.currentToken === token && this.ws.readyState <= WebSocket.OPEN) {
      return;
    }

    this.currentToken = token;
    this.shouldReconnect = true;
    this.clearTimers();

    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }

    const baseUrl = resolveWsBaseUrl();
    const separator = baseUrl.includes('?') ? '&' : '?';
    const url = `${baseUrl}${separator}token=${encodeURIComponent(token)}`;

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      const wasReconnect = this.reconnectAttempts > 0;
      this.reconnectAttempts = 0;
      this.emitLocal('ws:status', { connected: true });

      this.activeRooms.forEach((room) => {
        this.send({ action: 'room.join', room });
      });

      if (wasReconnect && this.lastEventId !== null) {
        this.send({
          action: 'sync_missed',
          last_event_id: this.lastEventId,
          rooms: Array.from(this.activeRooms),
        });
      }

      this.pingTimer = setInterval(() => {
        this.send({ action: 'ping' });
      }, 25_000);
    };

    ws.onmessage = (messageEvent) => {
      try {
        const parsed = JSON.parse(String(messageEvent.data)) as WsIncomingMessage;
        const eventId =
          typeof parsed.event_id === 'number'
            ? parsed.event_id
            : typeof parsed.id === 'number'
              ? parsed.id
              : null;

        if (eventId !== null && (this.lastEventId === null || eventId > this.lastEventId)) {
          this.lastEventId = eventId;
        }

        if (parsed.event === 'sync.missed' && parsed.data && typeof parsed.data === 'object') {
          const missed = (parsed.data as { events?: WsIncomingMessage[] }).events;
          if (Array.isArray(missed)) {
            missed.forEach((ev) => {
              if (ev.event) this.emitLocal(ev.event, ev.data ?? ev);
            });
          }
        }

        if (parsed.event) {
          this.emitLocal(parsed.event, parsed.data ?? parsed);
        }
      } catch {
        
      }
    };

    ws.onerror = () => {
      this.emitLocal('ws:error', { message: 'WebSocket connection error' });
    };

    ws.onclose = async (closeEvent) => {
      this.clearTimers();
      this.ws = null;
      this.emitLocal('ws:status', { connected: false, code: closeEvent.code });

      if (!this.shouldReconnect) return;

      if (closeEvent.code === 4001) {
        try {
          const freshToken = await refreshAccessToken();
          this.currentToken = freshToken;
        } catch {
          this.shouldReconnect = false;
          return;
        }
      }

      const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 15_000);
      this.reconnectAttempts += 1;

      this.reconnectTimer = setTimeout(() => {
        if (this.shouldReconnect && this.currentToken) {
          this.connect(this.currentToken);
        }
      }, delay);
    };
  }

  disconnect() {
    this.shouldReconnect = false;
    this.currentToken = null;
    this.reconnectAttempts = 0;
    this.lastEventId = null;
    this.clearTimers();

    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }

    this.emitLocal('ws:status', { connected: false });
  }

  send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  joinRoom(room: string) {
    this.activeRooms.add(room);
    this.send({ action: 'room.join', room });
  }

  leaveRoom(room: string) {
    this.activeRooms.delete(room);
    this.send({ action: 'room.leave', room });
  }

  private clearTimers() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }
}

export const socket = new KinemioSocketClient();

export function connectSocket(token: string) {
  socket.connect(token);
}

export function disconnectSocket() {
  socket.disconnect();
}