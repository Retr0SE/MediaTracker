import { Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/layout/Footer';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import { useSocketConnection } from '@/hooks/useSocketConnection';
import { useSocketEvent } from '@/hooks/useSocketEvent';
import { usePresenceStore } from '@/stores/presenceStore';
import { useLocation } from 'react-router-dom';
import PageTransition from '../common/PageTransition';

interface ConnectionReadyPayload {
  online_users?: Array<number | { id?: number; user_id?: number }>;
}

interface PresenceUpdatePayload {
  user_id?: number;
  id?: number;
  online?: boolean;
  is_online?: boolean;
}

export default function Layout() {
  useSocketConnection();

  const queryClient = useQueryClient();
  const setConnected = usePresenceStore((state) => state.setConnected);
  const setOnlineUsers = usePresenceStore((state) => state.setOnlineUsers);
  const setUserOnline = usePresenceStore((state) => state.setUserOnline);
  const location = useLocation()

  useSocketEvent<{ connected: boolean }>('ws:status', ({ connected }) => {
    setConnected(connected);
  });

  useSocketEvent<ConnectionReadyPayload>('connection.ready', (payload) => {
    const raw = payload?.online_users;
    if (!Array.isArray(raw)) return;
    const ids = raw
      .map((entry) => (typeof entry === 'number' ? entry : (entry.user_id ?? entry.id)))
      .filter((id): id is number => typeof id === 'number');
    setOnlineUsers(ids);
  });

  useSocketEvent<PresenceUpdatePayload>('presence.update', (payload) => {
    const userId = payload?.user_id ?? payload?.id;
    const isOnline = payload?.online ?? payload?.is_online;
    if (userId !== undefined && typeof isOnline === 'boolean') {
      setUserOnline(userId, isOnline);
    }
  });

  const invalidateMediaCaches = () => {
    queryClient.invalidateQueries({ queryKey: ['my-list'] });
    queryClient.invalidateQueries({ queryKey: ['profile-stats'] });
    queryClient.invalidateQueries({ queryKey: ['stats-top'] });
  };

  useSocketEvent('user_media.created', invalidateMediaCaches);
  useSocketEvent('user_media.updated', invalidateMediaCaches);
  useSocketEvent('user_media.deleted', invalidateMediaCaches);
  useSocketEvent('catalog.updated', () => {
    queryClient.invalidateQueries({ queryKey: ['stats-top'] });
  });

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900 transition-colors dark:bg-surface-dark dark:text-gray-100">
      <Header />
      <main className="flex-1">
        <ErrorBoundary>
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}