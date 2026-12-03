import { selectIsUserOnline, usePresenceStore } from '@/stores/presenceStore';

interface OnlineStatusBadgeProps {
  userId?: number | string;
  showLabel?: boolean;
}

export default function OnlineStatusBadge({
  userId,
  showLabel = true,
}: OnlineStatusBadgeProps) {
  const isOnline = usePresenceStore(selectIsUserOnline(userId));

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
        isOnline
          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-zinc-400'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-gray-400 dark:bg-zinc-500'}`}
        aria-hidden="true"
      />
      {showLabel && (isOnline ? 'Онлайн' : 'Офлайн')}
    </span>
  );
}