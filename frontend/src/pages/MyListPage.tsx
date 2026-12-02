import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  mediaService,
  resolvePosterUrl,
  type MyListQueryParams,
  type UserMediaRecord,
  type WatchStatus,
} from '@/services/media.service';
import { getApiErrorMessage } from '@/services/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/contexts/ToastContext';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Button from '@/components/common/Button';
import Badge from '@/components/common/Badge';
import ErrorAlert from '@/components/common/ErrorAlert';
import DataGrid from '@/components/common/DataGrid';
import DataTable, { type TableColumn } from '@/components/common/DataTable';
import DataList from '@/components/common/DataList';
import { CardGridSkeleton, TableSkeleton } from '@/components/common/Skeleton';
import ConfirmModal from '@/components/ConfirmModal';

type ViewMode = 'grid' | 'table' | 'list';

const FILTERS = [
  { id: 'all', label: 'Усі' },
  { id: 'movie', label: 'Фільми' },
  { id: 'series', label: 'Серіали' },
  { id: 'completed', label: 'Переглянуто' },
  { id: 'in_progress', label: 'Переглядаю' },
  { id: 'planned', label: 'Заплановано' },
  { id: 'dropped', label: 'Покинуто' },
] as const;

const SORT_MAP: Record<string, string> = {
  default: '-id',
  title_asc: 'media_item__title',
  title_desc: '-media_item__title',
  year_desc: '-media_item__release_year',
  year_asc: 'media_item__release_year',
  score_desc: '-score',
  score_asc: 'score',
};

const STATUS_LABELS: Record<WatchStatus, string> = {
  planned: 'Заплановано',
  in_progress: 'Переглядаю',
  completed: 'Переглянуто',
  dropped: 'Покинуто',
};

const STATUS_VARIANTS: Record<WatchStatus, 'neutral' | 'primary' | 'success' | 'danger'> = {
  planned: 'neutral',
  in_progress: 'primary',
  completed: 'success',
  dropped: 'danger',
};

export default function MyListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<string>('default');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [deleteTarget, setDeleteTarget] = useState<UserMediaRecord | null>(null);

  const debouncedSearch = useDebounce(search.trim(), 350);

  const queryParams: MyListQueryParams = {
    page,
    ordering: SORT_MAP[sortOrder] ?? '-id',
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(activeFilter === 'movie' || activeFilter === 'series'
      ? { media_item__media_type: activeFilter }
      : activeFilter !== 'all'
        ? { status: activeFilter as WatchStatus }
        : {}),
  };

  const { data, isPending, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['my-list', queryParams],
    queryFn: () => mediaService.getMyList(queryParams),
    placeholderData: keepPreviousData,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      status,
      score,
    }: {
      id: number;
      status: WatchStatus;
      score: number | null;
    }) => mediaService.updateMedia(id, { status, score }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-list'] });
      queryClient.invalidateQueries({ queryKey: ['profile-stats'] });
      queryClient.invalidateQueries({ queryKey: ['stats-top'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Помилка оновлення запису'), 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => mediaService.deleteMedia(id),
    onSuccess: () => {
      showToast('Тайтл видалено зі списку', 'info');
      if (data && data.results.length === 1 && page > 1) {
        setPage((p) => p - 1);
      }
      queryClient.invalidateQueries({ queryKey: ['my-list'] });
      queryClient.invalidateQueries({ queryKey: ['profile-stats'] });
      queryClient.invalidateQueries({ queryKey: ['stats-top'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Помилка видалення'), 'error');
    },
  });

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    deleteMutation.mutate(id);
  };

  const items = data?.results ?? [];
  const totalCount = data?.count ?? 0;

  const tableColumns: TableColumn<UserMediaRecord>[] = [
    {
      key: 'title',
      header: 'Тайтл',
      render: (item) => (
        <div className="flex items-center gap-3">
          <img
            src={resolvePosterUrl(item.media_item.poster_url)}
            alt={item.media_item.title}
            className="h-12 w-8 shrink-0 rounded object-cover"
            loading="lazy"
          />
          <div className="min-w-0">
            <Link
              to={`/title/${item.media_item.id}`}
              className="font-semibold text-gray-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
            >
              {item.media_item.title}
            </Link>
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              {item.media_item.media_type === 'series' ? 'Серіал' : 'Фільм'}
              {item.media_item.release_year ? ` • ${item.media_item.release_year}` : ''}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Статус',
      render: (item) => (
        <Badge variant={STATUS_VARIANTS[item.status] || 'neutral'}>
          {STATUS_LABELS[item.status] || item.status}
        </Badge>
      ),
    },
    {
      key: 'score',
      header: 'Оцінка',
      render: (item) => (
        <span className="font-semibold text-amber-500">
          {item.score ? `${item.score} / 10 ★` : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Дії',
      className: 'text-right',
      render: (item) => (
        <div className="flex justify-end gap-2">
          <Link to={`/my-list/${item.id}/edit`}>
            <Button size="sm" variant="secondary">
              Редагувати
            </Button>
          </Link>
          <Button
            size="sm"
            variant="danger"
            disabled={deleteMutation.isPending}
            onClick={() => setDeleteTarget(item)}
          >
            Видалити
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="home-wrapper">
      <div className="app-container" style={{ position: 'relative', zIndex: 1 }}>
        <Breadcrumbs items={[{ label: 'Огляд', to: '/dashboard' }, { label: 'Мій список' }]} />

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
              Моя медіатека
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
              Знайдено записів: {totalCount}
              {isFetching && !isPending ? ' • оновлення...' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
              {(
                [
                  { id: 'grid', label: 'Сітка' },
                  { id: 'table', label: 'Таблиця' },
                  { id: 'list', label: 'Список' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === mode.id
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <Link to="/my-list/create">
              <Button variant="primary">+ Додати тайтл</Button>
            </Link>
          </div>
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <input
              type="text"
              aria-label="Пошук у моєму списку"
              className="search-input-glass"
              style={{ padding: '10px 40px 10px 16px', fontSize: '0.95rem' }}
              placeholder="Пошук за назвою, жанром або рецензією..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="search-clear-btn"
                title="Очистити пошук"
              >
                ✖
              </button>
            )}
          </div>
        </div>

        <div className="filters-sort-row">
          {FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => {
                setActiveFilter(filter.id);
                setPage(1);
              }}
              className={`filter-chip ${activeFilter === filter.id ? 'active' : ''}`}
            >
              {filter.label}
            </button>
          ))}

          <select
            aria-label="Сортування списку"
            className="status-select top-sort-select"
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
          >
            <option value="default">За датою додавання</option>
            <option value="title_asc">За алфавітом (А-Я)</option>
            <option value="title_desc">За алфавітом (Я-А)</option>
            <option value="year_desc">Спочатку нові (за роком)</option>
            <option value="year_asc">Спочатку старі (за роком)</option>
            <option value="score_desc">Найвища оцінка</option>
            <option value="score_asc">Найнижча оцінка</option>
          </select>
        </div>

        {isError && (
          <div className="mb-6">
            <ErrorAlert
              title="Не вдалося завантажити список"
              message={getApiErrorMessage(error)}
              onRetry={() => refetch()}
            />
          </div>
        )}

        {isPending ? (
          viewMode === 'grid' ? (
            <CardGridSkeleton count={8} />
          ) : (
            <TableSkeleton rows={6} />
          )
        ) : viewMode === 'grid' ? (
          <DataGrid
            data={items}
            keyExtractor={(item) => item.id}
            emptyMessage="Ваш список порожній або нічого не знайдено за фільтрами."
            renderItem={(item) => {
              const displayType =
                item.media_item.media_type === 'series' ? '📺 Серіал' : '🎬 Фільм';

              return (
                <div className="media-card-premium glass-card h-full">
                  <div
                    className="card-poster-wrapper"
                    onClick={() => navigate(`/title/${item.media_item.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <img
                      className="media-poster"
                      src={resolvePosterUrl(item.media_item.poster_url)}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = 'https://placehold.co/400x600?text=No+Poster';
                      }}
                      alt={item.media_item.title}
                    />
                    <div className="card-badge-overlay">{displayType}</div>
                    <button
                      type="button"
                      className="btn-delete-elegant"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(item);
                      }}
                      title="Видалити зі списку"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>

                  <div className="media-content">
                    <h3
                      className="media-title"
                      title={item.media_item.title}
                      onClick={() => navigate(`/title/${item.media_item.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      {item.media_item.title}
                    </h3>

                    {item.media_item.genre && (
                      <div className="genres-container">
                        {item.media_item.genre
                          .split(',')
                          .slice(0, 3)
                          .map((g, idx) => (
                            <span key={idx} className="genre-badge">
                              {g.trim()}
                            </span>
                          ))}
                      </div>
                    )}

                    <div className="card-controls">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateMutation.mutate({
                            id: item.id,
                            status: e.target.value as WatchStatus,
                            score: item.score,
                          })
                        }
                        className="status-select"
                      >
                        <option value="planned">Заплановано</option>
                        <option value="in_progress">Переглядаю</option>
                        <option value="completed">Переглянуто</option>
                        <option value="dropped">Покинуто</option>
                      </select>

                      <div className="stars-container">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                          <span
                            key={num}
                            onClick={() =>
                              updateMutation.mutate({
                                id: item.id,
                                status: item.status,
                                score: item.score === num ? null : num,
                              })
                            }
                            className={`star ${(item.score ?? 0) >= num ? 'active' : ''}`}
                            title={`Оцінка: ${num}/10`}
                          >
                            ★
                          </span>
                        ))}
                      </div>

                      <Link
                        to={`/my-list/${item.id}/edit`}
                        className="mt-1 text-center text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
                      >
                        Редагувати запис і рецензію
                      </Link>
                    </div>
                  </div>
                </div>
              );
            }}
          />
        ) : viewMode === 'table' ? (
          <DataTable
            data={items}
            columns={tableColumns}
            keyExtractor={(item) => item.id}
            emptyMessage="Ваш список порожній або нічого не знайдено за фільтрами."
          />
        ) : (
          <DataList
            data={items}
            keyExtractor={(item) => item.id}
            emptyMessage="Ваш список порожній або нічого не знайдено за фільтрами."
            renderItem={(item) => (
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <img
                    src={resolvePosterUrl(item.media_item.poster_url)}
                    alt={item.media_item.title}
                    className="h-16 w-11 shrink-0 rounded-md object-cover"
                    loading="lazy"
                  />
                  <div>
                    <Link
                      to={`/title/${item.media_item.id}`}
                      className="text-base font-semibold text-gray-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
                    >
                      {item.media_item.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-zinc-400">
                      <Badge variant={STATUS_VARIANTS[item.status] || 'neutral'}>
                        {STATUS_LABELS[item.status] || item.status}
                      </Badge>
                      <span>{item.media_item.media_type === 'series' ? 'Серіал' : 'Фільм'}</span>
                      {item.media_item.release_year && <span>• {item.media_item.release_year}</span>}
                      {item.score ? (
                        <span className="font-semibold text-amber-500">• {item.score}/10 ★</span>
                      ) : null}
                    </div>
                    {item.review && (
                      <p className="mt-1 line-clamp-1 text-xs text-gray-600 italic dark:text-zinc-400">
                        &quot;{item.review}&quot;
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link to={`/my-list/${item.id}/edit`}>
                    <Button size="sm" variant="secondary">
                      Редагувати
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={deleteMutation.isPending}
                    onClick={() => setDeleteTarget(item)}
                  >
                    Видалити
                  </Button>
                </div>
              </div>
            )}
          />
        )}

        {(data?.previous || data?.next) && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <Button
              variant="secondary"
              disabled={!data.previous || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Назад
            </Button>
            <span className="text-sm font-medium text-gray-600 dark:text-zinc-300">
              Сторінка {page}
            </span>
            <Button
              variant="secondary"
              disabled={!data.next || isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Далі →
            </Button>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Видалити тайтл?"
        confirmText="Так, видалити"
        confirmType="danger"
      >
        Ви впевнені, що хочете видалити{' '}
        <strong style={{ color: 'var(--text-main)' }}>
          &quot;{deleteTarget?.media_item.title}&quot;
        </strong>{' '}
        зі свого списку?
      </ConfirmModal>
    </div>
  );
}