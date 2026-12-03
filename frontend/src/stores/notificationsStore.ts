import { create } from 'zustand';

export type NotificationKind = 'NEW_FOLLOWER' | 'MEDIA_UPDATE' | 'SYSTEM' | string;
export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH';

export interface AppNotification {
  id: string;
  type: NotificationKind;
  priority: NotificationPriority;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

interface NotificationsState {
  notifications: AppNotification[];
  add: (
    n: Omit<AppNotification, 'id' | 'timestamp' | 'read'> & { id?: string; timestamp?: number }
  ) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
}

export const useNotificationsStore = create<NotificationsState>((set) => ({
  notifications: [],

  add: (n) =>
    set((state) => {
      const id = n.id ?? crypto.randomUUID();
      if (state.notifications.some((existing) => existing.id === id)) {
        return state;
      }
      return {
        notifications: [
          {
            id,
            type: n.type,
            priority: n.priority,
            title: n.title,
            message: n.message,
            timestamp: n.timestamp ?? Date.now(),
            read: false,
          },
          ...state.notifications,
        ].slice(0, 50),
      };
    }),

  markAsRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    })),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  clearAll: () => set({ notifications: [] }),
}));

export const selectUnreadCount = (state: NotificationsState) =>
  state.notifications.filter((n) => !n.read).length;