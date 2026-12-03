import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { mediaService, resolvePosterUrl, type WatchStatus } from '@/services/media.service';
import { getApiErrorMessage } from '@/services/api';
import { formatScore } from '@/utils/format';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Card from '@/components/common/Card';
import Badge from '@/components/common/Badge';
import Button from '@/components/common/Button';
import ErrorAlert from '@/components/common/ErrorAlert';
import Tabs from '@/components/common/Tabs';
import { StatsSkeleton, TableSkeleton } from '@/components/common/Skeleton';
import StatsChart from '@/components/StatsChart';
import WatchQueueBoard from '@/components/WatchQueueBoard';
import InfiniteMediaFeed from '@/components/InfiniteMediaFeed';
import WatchCalendar from '@/components/WatchCalendar';

const STATUS_LABELS: Record<WatchStatus, string> = {
  planned: 'Заплановано',
  in_progress: 'Переглядаю',
  completed: 'Переглянуто',
  dropped: 'Покинуто',
};

export default function DashboardPage() {
  const storedUser = useAuthStore((state) => state.user);

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: mediaService.getProfile,
  });

  const statsQuery = useQuery({
    queryKey: ['profile-stats'],
    queryFn: mediaService.getProfileStats,
  });

  const recentQuery = useQuery({
    queryKey: ['my-list', { page: 1, ordering: '-id' }],
    queryFn: () => mediaService.getMyList({ page: 1, ordering: '-id' }),
  });

  const topStatsQuery = useQuery({
    queryKey: ['stats-top'],
    queryFn: mediaService.getTopStats,
  });

  const username = profileQuery.data?.username || storedUser?.username || 'користувачу';
  const totalCount = recentQuery.data?.count ?? statsQuery.data?.stats?.total ?? 0;
  const avgScore = statsQuery.data?.stats?.avg_score;
  const writtenReviews = statsQuery.data?.achievements_data?.written_reviews ?? 0;
  const plannedCount = statsQuery.data?.achievements_data?.planned_count ?? 0;
  const topGenre = statsQuery.data?.chart_data?.[0]?.label ?? '—';

  const recentItems = recentQuery.data?.results ?? [];
  const topCatalog = topStatsQuery.data?.slice(0, 6) ?? [];

  const genreChartData = useMemo(
    () =>
      (statsQuery.data?.chart_data ?? []).slice(0, 7).map((item) => ({
        name: item.label,
        value: item.value,
      })),
    [statsQuery.data]
  );

  const topChartData = useMemo(
    () =>
      topCatalog.map((item) => {
        const rawScore = item.avg_score ?? item.average_score;
        const score = rawScore != null ? Number(rawScore) : 0;
        return {
          name: item.title.length > 14 ? `${item.title.slice(0, 14)}…` : item.title,
          value: Number.isNaN(score) ? 0 : Number(score.toFixed(1)),
        };
      }),
    [topCatalog]
  );

  const overviewTab = (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <StatsChart
          data={genreChartData}
          title="Розподіл за жанрами"
          valueLabel="Тайтлів"
          defaultType="bar"
        />
        <StatsChart
          data={topChartData}
          title="Рейтинг популярних тайтлів (/api/stats/top/)"
          valueLabel="Середня оцінка"
          defaultType="line"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card
          title="Останні додані тайтли"
          subtitle="Свіжі записи вашої бібліотеки"
          footer={
            <Link
              to="/my-list"
              className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-500"
            >
              Переглянути весь список →
            </Link>
          }
        >
          {recentQuery.isPending ? (
            <TableSkeleton rows={3} />
          ) : recentQuery.isError ? (
            <ErrorAlert
              message={getApiErrorMessage(recentQuery.error)}
              onRetry={() => recentQuery.refetch()}
            />
          ) : recentItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-zinc-400">
              У вашому списку ще немає тайтлів. Скористайтеся пошуком у верхньому меню.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-zinc-800">
              {recentItems.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={`/title/${item.media_item.id}`}
                  className="flex items-center gap-3 py-3 transition-colors hover:bg-gray-50 dark:hover:bg-zinc-800/40"
                >
                  <img
                    src={resolvePosterUrl(item.media_item.poster_url)}
                    alt={item.media_item.title}
                    className="h-14 w-10 rounded-md object-cover"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-gray-900 dark:text-white">
                      {item.media_item.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant="neutral">{STATUS_LABELS[item.status] || item.status}</Badge>
                      {item.media_item.release_year && (
                        <span className="text-xs text-gray-500 dark:text-zinc-400">
                          {item.media_item.release_year}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-amber-500">
                    {item.score ? `${item.score} ★` : '—'}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title="Популярне в KINEMIO" subtitle="Агрегована статистика спільноти">
          {topStatsQuery.isPending ? (
            <TableSkeleton rows={3} />
          ) : topStatsQuery.isError ? (
            <ErrorAlert
              message={getApiErrorMessage(topStatsQuery.error)}
              onRetry={() => topStatsQuery.refetch()}
            />
          ) : topCatalog.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-zinc-400">
              Поки що недостатньо оцінок у спільноті.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-zinc-800">
              {topCatalog.slice(0, 5).map((stat, idx) => {
                const rawScore = stat.avg_score ?? stat.average_score;
                const numericScore = rawScore != null ? Number(rawScore) : null;
                const usersCount =
                  stat.users_count ?? stat.total_users ?? stat.entries_count ?? stat.count;
                const targetId = stat.media_id ?? stat.id;

                const row = (
                  <div className="flex items-center gap-3 py-3 transition-colors hover:bg-gray-50 dark:hover:bg-zinc-800/40">
                    <span className="w-6 text-center text-sm font-bold text-primary-600 dark:text-primary-500">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-gray-900 dark:text-white">
                        {stat.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-zinc-400">
                        {stat.media_type === 'series' ? 'Серіал' : 'Фільм'}
                        {usersCount !== undefined ? ` • у списках: ${usersCount}` : ''}
                      </p>
                    </div>
                    <Badge variant="warning">
                      {numericScore && !Number.isNaN(numericScore)
                        ? `${numericScore.toFixed(1)} ★`
                        : 'Без оцінок'}
                    </Badge>
                  </div>
                );

                return targetId ? (
                  <Link key={`${targetId}-${idx}`} to={`/title/${targetId}`}>
                    {row}
                  </Link>
                ) : (
                  <div key={`${stat.title}-${idx}`}>{row}</div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Головна', to: '/my-list' }, { label: 'Панель керування' }]} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Вітаємо, {username}!
          </h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-zinc-400">
            Аналітика, черга перегляду, нескінченна стрічка та календар кіновечорів.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/my-list/create">
            <Button variant="primary">+ Додати тайтл</Button>
          </Link>
          <Link to="/my-list">
            <Button variant="secondary">Уся колекція</Button>
          </Link>
        </div>
      </div>

      {statsQuery.isPending ? (
        <StatsSkeleton count={4} />
      ) : statsQuery.isError ? (
        <ErrorAlert
          title="Не вдалося завантажити зведення"
          message={getApiErrorMessage(statsQuery.error)}
          onRetry={() => statsQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card title="Усього в списку">
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{totalCount}</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">Топ жанр: {topGenre}</p>
          </Card>
          <Card title="Середня оцінка">
            <p className="text-3xl font-bold text-amber-500">
              {avgScore && avgScore > 0 ? formatScore(avgScore) : '—'}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">За оціненими тайтлами</p>
          </Card>
          <Card title="У планах">
            <p className="text-3xl font-bold text-primary-600 dark:text-primary-500">
              {plannedCount}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">Очікують на перегляд</p>
          </Card>
          <Card title="Рецензії">
            <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              {writtenReviews}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">Збережених відгуків</p>
          </Card>
        </div>
      )}

      <Tabs
        items={[
          { id: 'overview', label: 'Огляд і графіки', content: overviewTab },
          {
            id: 'queue',
            label: 'Черга перегляду (DnD)',
            badge: recentItems.filter((i) => i.status === 'planned' || i.status === 'in_progress')
              .length,
            content: <WatchQueueBoard items={recentItems} />,
          },
          {
            id: 'feed',
            label: 'Нескінченна стрічка',
            badge: totalCount,
            content: <InfiniteMediaFeed />,
          },
          {
            id: 'calendar',
            label: 'Календар переглядів',
            content: <WatchCalendar items={recentItems} />,
          },
        ]}
      />
    </div>
  );
}