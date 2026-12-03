import { create } from 'zustand';

interface PresenceState {
  isConnected: boolean;
  onlineUserIds: number[];
  setConnected: (connected: boolean) => void;
  setOnlineUsers: (ids: number[]) => void;
  setUserOnline: (userId: number, online: boolean) => void;
  reset: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  isConnected: false,
  onlineUserIds: [],

  setConnected: (isConnected) => set({ isConnected }),

  setOnlineUsers: (ids) =>
    set({
      onlineUserIds: Array.from(new Set(ids.map(Number).filter((n) => !Number.isNaN(n)))),
    }),

  setUserOnline: (userId, online) =>
    set((state) => {
      const id = Number(userId);
      if (Number.isNaN(id)) return state;
      const exists = state.onlineUserIds.includes(id);
      if (online && !exists) {
        return { onlineUserIds: [...state.onlineUserIds, id] };
      }
      if (!online && exists) {
        return { onlineUserIds: state.onlineUserIds.filter((item) => item !== id) };
      }
      return state;
    }),

  reset: () => set({ isConnected: false, onlineUserIds: [] }),
}));

export const selectIsUserOnline = (userId?: number | string) => (state: PresenceState) => {
  if (userId === undefined || userId === null) return false;
  return state.onlineUserIds.includes(Number(userId));
};