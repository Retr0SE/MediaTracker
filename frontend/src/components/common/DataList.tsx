import type { ReactNode } from 'react';

interface DataListProps<T> {
  data: T[];
  keyExtractor: (item: T) => string | number;
  renderItem: (item: T) => ReactNode;
  emptyMessage?: string;
}

export default function DataList<T>({
  data,
  keyExtractor,
  renderItem,
  emptyMessage = 'Список порожній.',
}: DataListProps<T>) {
  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white/60 p-10 text-center text-sm text-gray-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/70">
      {data.map((item) => (
        <li
          key={keyExtractor(item)}
          className="transition-colors hover:bg-gray-50/80 dark:hover:bg-zinc-800/40"
        >
          {renderItem(item)}
        </li>
      ))}
    </ul>
  );
}