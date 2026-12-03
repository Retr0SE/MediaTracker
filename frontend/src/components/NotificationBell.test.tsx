import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotificationBell from '@/components/NotificationBell';
import { useNotificationsStore } from '@/stores/notificationsStore';
import { usePresenceStore } from '@/stores/presenceStore';
import { socket } from '@/services/socket';

vi.mock('@/services/socket', () => {
  type Handler = (payload: unknown) => void;
  const handlers = new Map<string, Set<Handler>>();

  return {
    socket: {
      on: (event: string, handler: Handler) => {
        const set = handlers.get(event) ?? new Set<Handler>();
        set.add(handler);
        handlers.set(event, set);
      },
      off: (event: string, handler: Handler) => {
        handlers.get(event)?.delete(handler);
      },
      emit: (event: string, payload: unknown) => {
        handlers.get(event)?.forEach((handler) => handler(payload));
      },
      count: (event: string) => handlers.get(event)?.size ?? 0,
    },
  };
});

const fakeSocket = socket as unknown as {
  emit: (event: string, payload: unknown) => void;
  count: (event: string) => number;
};

beforeEach(() => {
  useNotificationsStore.getState().clearAll();
  usePresenceStore.getState().reset();
});

test('подія notification.created збільшує лічильник, клік позначає сповіщення прочитаним', async () => {
  const user = userEvent.setup();
  render(<NotificationBell />);

  expect(screen.getByRole('button', { name: /непрочитаних 0/i })).toBeInTheDocument();

  act(() => {
    fakeSocket.emit('notification.created', {
      id: 101,
      notification_type: 'NEW_FOLLOWER',
      title: 'Новий підписник',
      message: 'Користувач alex підписався на вас',
    });
  });

  expect(screen.getByRole('button', { name: /непрочитаних 1/i })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: /Сповіщення/i }));
  await user.click(screen.getByText('Новий підписник'));

  expect(screen.getByRole('button', { name: /непрочитаних 0/i })).toBeInTheDocument();
});

test('при розмонтуванні компонент знімає власний обробник WebSocket', () => {
  const { unmount } = render(<NotificationBell />);
  expect(fakeSocket.count('notification.created')).toBe(1);

  unmount();
  expect(fakeSocket.count('notification.created')).toBe(0);
});