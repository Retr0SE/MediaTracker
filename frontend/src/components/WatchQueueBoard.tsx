import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { resolvePosterUrl, type UserMediaRecord } from '@/services/media.service';
import Badge from '@/components/common/Badge';

const STORAGE_KEY = 'kinemio-watch-queue-order';

function loadSavedOrder(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : [];
  } catch {
    return [];
  }
}

function SortableMediaRow({ item, index }: { item: UserMediaRecord; index: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-3 shadow-xs transition-shadow dark:border-zinc-800 dark:bg-zinc-900/80 ${
        isDragging ? 'z-20 scale-[1.01] shadow-lg ring-2 ring-primary-500' : ''
      }`}
    >
      <button
        type="button"
        aria-label={`Перетягнути ${item.media_item.title}`}
        title="Перетягніть мишею або натисніть Пробіл і стрілки"
        className="cursor-grab rounded-lg px-2 py-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 active:cursor-grabbing dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>

      <span className="w-6 text-center text-sm font-bold text-primary-600 dark:text-primary-400">
        #{index + 1}
      </span>

      <img
        src={resolvePosterUrl(item.media_item.poster_url)}
        alt={item.media_item.title}
        className="h-14 w-10 shrink-0 rounded-md object-cover"
        loading="lazy"
      />

      <div className="min-w-0 flex-1">
        <Link
          to={`/title/${item.media_item.id}`}
          className="block truncate font-semibold text-gray-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
        >
          {item.media_item.title}
        </Link>
        <p className="text-xs text-gray-500 dark:text-zinc-400">
          {item.media_item.media_type === 'series' ? 'Серіал' : 'Фільм'}
          {item.media_item.release_year ? ` • ${item.media_item.release_year}` : ''}
        </p>
      </div>

      <Badge variant={item.status === 'in_progress' ? 'primary' : 'neutral'}>
        {item.status === 'in_progress' ? 'Переглядаю' : 'У планах'}
      </Badge>
    </div>
  );
}

interface WatchQueueBoardProps {
  items: UserMediaRecord[];
}

export default function WatchQueueBoard({ items }: WatchQueueBoardProps) {
  const [savedOrder, setSavedOrder] = useState<number[]>(loadSavedOrder);

  const orderedItems = useMemo(() => {
    const queueCandidates = items.filter(
      (item) => item.status === 'planned' || item.status === 'in_progress'
    );
    const source = queueCandidates.length > 0 ? queueCandidates : items.slice(0, 8);
    const indexMap = new Map(savedOrder.map((id, idx) => [id, idx]));

    return [...source].sort((a, b) => {
      const idxA = indexMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const idxB = indexMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      return idxA - idxB;
    });
  }, [items, savedOrder]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;

    const currentIds = orderedItems.map((item) => item.id);
    const oldIndex = currentIds.indexOf(Number(active.id));
    const newIndex = currentIds.indexOf(Number(over.id));

    if (oldIndex === -1 || newIndex === -1) return;

    const nextOrder = arrayMove(currentIds, oldIndex, newIndex);
    setSavedOrder(nextOrder);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextOrder));
  };

  if (orderedItems.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white/60 p-8 text-center text-sm text-gray-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
        Додайте тайтли зі статусом «Заплановано» або «Переглядаю», щоб формувати чергу перегляду.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600 dark:text-zinc-400">
        Перетягуйте тайтли за іконку <strong>⋮⋮</strong> (або з клавіатури: Пробіл + стрілки), щоб
        розставити пріоритет перегляду. Порядок зберігається автоматично.
      </p>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={orderedItems.map((item) => item.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2.5">
            {orderedItems.map((item, idx) => (
              <SortableMediaRow key={item.id} item={item} index={idx} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}