import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { mediaService, resolvePosterUrl, type WatchStatus } from '@/services/media.service';
import { getApiErrorMessage } from '@/services/api';
import Badge from '@/components/common/Badge';
import Button from '@/components/common/Button';
import ErrorAlert from '@/components/common/ErrorAlert';
import { TableSkeleton } from '@/components/common/Skeleton';

const STATUS_LABELS: Record<WatchStatus, string> = {
  planned: 'Заплановано',
  in_progress: 'Переглядаю',
  completed: 'Переглянуто',
  dropped: 'Покинуто',
};

export default function InfiniteMediaFeed() {
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['my-list-infinite'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => mediaService.getMyList({ page: pageParam, ordering: '-id' }),
    getNextPageParam: (lastPage, allPages) => (lastPage.next ? allPages.length + 1 : undefined),
  });

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isPending) {
    return <TableSkeleton rows={5} />;
  }

  if (isError) {
    return <ErrorAlert message={getApiErrorMessage(error)} onRetry={() => refetch()} />;
  }

  const allItems = data.pages.flatMap((page) => page.results);

  if (allItems.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-zinc-800 dark:text-zinc-400">
        У медіатеці ще немає жодного тайтла.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500 dark:text-zinc-400">
        Завантажено {allItems.length} із {data.pages[0]?.count ?? allItems.length} записів
        (автопідвантаження при прокручуванні).
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {allItems.map((item) => (
          <Link
            key={item.id}
            to={`/title/${item.media_item.id}`}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 transition-all hover:border-primary-500/60 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            <img
              src={resolvePosterUrl(item.media_item.poster_url)}
              alt={item.media_item.title}
              className="h-16 w-11 shrink-0 rounded-md object-cover"
              loading="lazy"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-gray-900 dark:text-white">
                {item.media_item.title}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-zinc-400">
                <Badge variant="neutral">{STATUS_LABELS[item.status] || item.status}</Badge>
                {item.media_item.release_year && <span>{item.media_item.release_year}</span>}
                {item.score ? (
                  <span className="font-semibold text-amber-500">{item.score}/10 ★</span>
                ) : null}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div ref={sentinelRef} className="flex justify-center py-4">
        {isFetchingNextPage ? (
          <span className="text-sm text-gray-500 dark:text-zinc-400">Завантаження ще...</span>
        ) : hasNextPage ? (
          <Button size="sm" variant="secondary" onClick={() => fetchNextPage()}>
            Завантажити ще
          </Button>
        ) : (
          <span className="text-xs text-gray-400 dark:text-zinc-500">
            Усі тайтли медіатеки завантажено
          </span>
        )}
      </div>
    </div>
  );
}