import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createMediaSchema,
  type CreateMediaFormData,
  type CreateMediaFormInput,
} from '@/schemas/media.schema';
import {
  mediaService,
  resolvePosterUrl,
  type CatalogSearchItem,
} from '@/services/media.service';
import { getApiErrorMessage } from '@/services/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/contexts/ToastContext';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Card from '@/components/common/Card';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import ErrorAlert from '@/components/common/ErrorAlert';

const SELECT_CLASS =
  'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100';

export default function MediaCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [lookupQuery, setLookupQuery] = useState('');
  const debouncedLookup = useDebounce(lookupQuery.trim(), 350);

  const lookupResult = useQuery({
    queryKey: ['catalog-search', debouncedLookup],
    queryFn: () => mediaService.searchCatalog(debouncedLookup),
    enabled: debouncedLookup.length >= 3,
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CreateMediaFormInput, unknown, CreateMediaFormData>({
    resolver: zodResolver(createMediaSchema),
    defaultValues: {
      title: '',
      media_type: 'movie',
      imdb_id: '',
      status: 'planned',
      score: '',
      review: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateMediaFormData) =>
      mediaService.addMedia({
        title: data.title,
        media_type: data.media_type,
        imdb_id: data.imdb_id,
        status: data.status,
        score: data.score ?? null,
        review: data.review ?? '',
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-list'] }),
        queryClient.invalidateQueries({ queryKey: ['profile-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['stats-top'] }),
      ]);
      showToast('Тайтл успішно додано до колекції!', 'success');
      navigate('/my-list');
    },
    onError: (error) => {
      showToast(getApiErrorMessage(error, 'Не вдалося додати тайтл'), 'error');
    },
  });

  const handlePickSuggestion = (item: CatalogSearchItem) => {
    setValue('title', item.Title, { shouldValidate: true });
    setValue('media_type', item.Type === 'series' ? 'series' : 'movie', { shouldValidate: true });
    setValue('imdb_id', item.imdbID, { shouldValidate: true });
    setLookupQuery('');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { label: 'Огляд', to: '/dashboard' },
          { label: 'Мій список', to: '/my-list' },
          { label: 'Додати тайтл' },
        ]}
      />

      <Card
        title="Додавання нового тайтла"
        subtitle="Знайдіть фільм або серіал через OMDb чи заповніть форму вручну"
      >
        <div className="mb-6 space-y-2 border-b border-gray-200 pb-6 dark:border-zinc-800">
          <FormField label="Швидкий пошук у каталозі OMDb" hint="мін. 3 символи">
            <Input
              placeholder="Наприклад: Dune, Breaking Bad, Interstellar..."
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
            />
          </FormField>

          {lookupResult.isFetching && (
            <p className="text-xs text-gray-500 dark:text-zinc-400">Пошук у каталозі...</p>
          )}

          {lookupResult.data && lookupResult.data.length > 0 && (
            <ul className="max-h-60 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {lookupResult.data.slice(0, 6).map((item) => (
                <li key={item.imdbID}>
                  <button
                    type="button"
                    onClick={() => handlePickSuggestion(item)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-gray-100 dark:hover:bg-zinc-800"
                  >
                    <img
                      src={resolvePosterUrl(item.Poster)}
                      alt={item.Title}
                      className="h-12 w-8 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                        {item.Title} ({item.Year})
                      </p>
                      <p className="text-xs text-gray-500 dark:text-zinc-400">
                        {item.Type === 'series' ? 'Серіал' : 'Фільм'} • {item.imdbID}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                      Обрати
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          onSubmit={handleSubmit((data) => createMutation.mutate(data))}
          className="space-y-4"
          noValidate
        >
          <FormField label="Назва тайтла" error={errors.title?.message}>
            <Input placeholder="Введіть оригінальну назву (напр. Inception)" {...register('title')} />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Тип медіа" error={errors.media_type?.message}>
              <select className={SELECT_CLASS} {...register('media_type')}>
                <option value="movie">Фільм</option>
                <option value="series">Серіал</option>
              </select>
            </FormField>

            <FormField label="IMDb ID" hint="необов'язково" error={errors.imdb_id?.message}>
              <Input placeholder="tt1375666" {...register('imdb_id')} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Початковий статус" error={errors.status?.message}>
              <select className={SELECT_CLASS} {...register('status')}>
                <option value="planned">Заплановано</option>
                <option value="in_progress">Переглядаю</option>
                <option value="completed">Переглянуто</option>
                <option value="dropped">Покинуто</option>
              </select>
            </FormField>

            <FormField label="Оцінка (1–10)" hint="необов'язково" error={errors.score?.message}>
              <Input type="number" min={1} max={10} placeholder="8" {...register('score')} />
            </FormField>
          </div>

          <FormField label="Рецензія / нотатка" hint="необов'язково" error={errors.review?.message}>
            <textarea
              rows={4}
              placeholder="Ваші перші враження або нотатки..."
              className={SELECT_CLASS}
              {...register('review')}
            />
          </FormField>

          {createMutation.isError && (
            <ErrorAlert message={getApiErrorMessage(createMutation.error)} />
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" isLoading={createMutation.isPending}>
              Додати до списку
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/my-list')}>
              Скасувати
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}