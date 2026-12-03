import { useEffect, useRef, useState } from 'react';
import {
  selectUnreadCount,
  useNotificationsStore,
  type NotificationPriority,
} from '@/stores/notificationsStore';
import { usePresenceStore } from '@/stores/presenceStore';
import { useSocketEvent } from '@/hooks/useSocketEvent';

interface NotificationCreatedPayload {
  id?: string | number;
  notification_type?: string;
  type?: string;
  priority?: NotificationPriority;
  title?: string;
  message?: string;
  created_at?: string;
}

const TYPE_TITLES: Record<string, string> = {
  NEW_FOLLOWER: 'Новий підписник',
  MEDIA_UPDATE: 'Оновлення медіатеки',
  SYSTEM: 'Системне сповіщення',
};

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const notifications = useNotificationsStore((state) => state.notifications);
  const unreadCount = useNotificationsStore(selectUnreadCount);
  const add = useNotificationsStore((state) => state.add);
  const markAsRead = useNotificationsStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationsStore((state) => state.markAllAsRead);
  const isConnected = usePresenceStore((state) => state.isConnected);

  useSocketEvent<NotificationCreatedPayload>('notification.created', (data) => {
    const type = data.notification_type ?? data.type ?? 'SYSTEM';
    add({
      id: data.id !== undefined ? String(data.id) : undefined,
      type,
      priority: data.priority ?? 'NORMAL',
      title: data.title ?? TYPE_TITLES[type] ?? 'Сповіщення',
      message: data.message ?? 'Отримано нове сповіщення',
      timestamp: data.created_at ? Date.parse(data.created_at) : Date.now(),
    });
  });

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`Сповіщення: непрочитаних ${unreadCount}`}
        aria-expanded={isOpen}
        title={isConnected ? 'Сповіщення (онлайн)' : 'Сповіщення (підключення...)'}
        className="btn-nav relative flex items-center justify-center"
      >
        <span aria-hidden="true">🔔</span>
        <span
          className={`absolute bottom-1 left-1 h-2 w-2 rounded-full ${
            isConnected ? 'bg-emerald-500' : 'bg-gray-400'
          }`}
          aria-hidden="true"
        />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white text-gray-900 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">Сповіщення</h3>
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                title={isConnected ? 'WebSocket підключено' : 'Немає зʼєднання'}
              />
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              >
                Прочитати всі
              </button>
            )}
          </div>

          <ul className="max-h-96 divide-y divide-gray-100 overflow-y-auto dark:divide-zinc-800">
            {notifications.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-gray-500 dark:text-zinc-400">
                Поки що немає сповіщень
              </li>
            ) : (
              notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => markAsRead(n.id)}
                    className={`block w-full px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-zinc-800/60 ${
                      n.read ? '' : 'bg-primary-50/70 dark:bg-primary-950/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{n.title}</span>
                      {n.priority === 'HIGH' && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-900/50 dark:text-red-300">
                          Важливо
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-600 dark:text-zinc-400">{n.message}</p>
                    <span className="mt-1 block text-[11px] text-gray-400 dark:text-zinc-500">
                      {new Date(n.timestamp).toLocaleString('uk-UA')}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}