import { Suspense, lazy, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  editMediaSchema,
  type EditMediaFormData,
  type EditMediaFormInput,
} from '@/schemas/media.schema';
import { mediaService, resolvePosterUrl } from '@/services/media.service';
import { getApiErrorMessage } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Card from '@/components/common/Card';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import ErrorAlert from '@/components/common/ErrorAlert';
import Skeleton, { TableSkeleton } from '@/components/common/Skeleton';

const RichTextEditor = lazy(() => import('@/components/RichTextEditor'));

const FIELD_CLASS =
  'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100';

export default function MediaEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const itemQuery = useQuery({
    queryKey: ['my-list-item', id],
    queryFn: () => mediaService.getMyListItem(id!),
    enabled: Boolean(id),
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditMediaFormInput, unknown, EditMediaFormData>({
    resolver: zodResolver(editMediaSchema),
    defaultValues: {
      status: 'planned',
      score: '',
      review: '',
    },
  });

  useEffect(() => {
    if (itemQuery.data) {
      reset({
        status: itemQuery.data.status,
        score: itemQuery.data.score ?? '',
        review: itemQuery.data.review ?? '',
      });
    }
  }, [itemQuery.data, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: EditMediaFormData) =>
      mediaService.updateMedia(id!, {
        status: data.status,
        score: data.score ?? null,
        review: data.review ?? '',
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-list'] }),
        queryClient.invalidateQueries({ queryKey: ['my-list-item', id] }),
        queryClient.invalidateQueries({ queryKey: ['profile-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['stats-top'] }),
      ]);
      showToast('Зміни успішно збережено!', 'success');
      navigate('/my-list');
    },
    onError: (error) => {
      showToast(getApiErrorMessage(error, 'Не вдалося зберегти зміни'), 'error');
    },
  });

  const media = itemQuery.data?.media_item;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { label: 'Огляд', to: '/dashboard' },
          { label: 'Мій список', to: '/my-list' },
          { label: media ? `Редагування: ${media.title}` : 'Редагування запису' },
        ]}
      />

      {itemQuery.isPending ? (
        <TableSkeleton rows={4} />
      ) : itemQuery.isError || !itemQuery.data ? (
        <ErrorAlert
          title="Не вдалося завантажити запис"
          message={getApiErrorMessage(itemQuery.error, 'Запис не знайдено')}
          onRetry={() => itemQuery.refetch()}
        />
      ) : (
        <Card title="Редагування запису" subtitle="Оновіть статус, оцінку або власну рецензію">
          {media && (
            <div className="mb-6 flex items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <img
                src={resolvePosterUrl(media.poster_url)}
                alt={media.title}
                className="h-20 w-14 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold text-gray-900 dark:text-white">
                  {media.title}
                </h3>
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  {media.media_type === 'series' ? 'Серіал' : 'Фільм'}
                  {media.release_year ? ` • ${media.release_year}` : ''}
                  {media.genre ? ` • ${media.genre}` : ''}
                </p>
                <Link
                  to={`/title/${media.id}`}
                  className="mt-1 inline-block text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  Відкрити повну сторінку тайтла →
                </Link>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit((data) => updateMutation.mutate(data))}
            className="space-y-4"
            noValidate
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Статус перегляду" error={errors.status?.message}>
                <select className={FIELD_CLASS} {...register('status')}>
                  <option value="planned">Заплановано</option>
                  <option value="in_progress">Переглядаю</option>
                  <option value="completed">Переглянуто</option>
                  <option value="dropped">Покинуто</option>
                </select>
              </FormField>

              <FormField
                label="Оцінка (1–10)"
                hint="залиште порожнім, щоб прибрати"
                error={errors.score?.message}
              >
                <Input type="number" min={1} max={10} placeholder="1–10" {...register('score')} />
              </FormField>
            </div>

            <FormField label="Моя рецензія" error={errors.review?.message}>
              <Controller
                name="review"
                control={control}
                render={({ field }) => (
                  <Suspense fallback={<Skeleton className="h-40 w-full" />}>
                    <RichTextEditor value={field.value ?? ''} onChange={field.onChange} />
                  </Suspense>
                )}
              />
            </FormField>

            {updateMutation.isError && (
              <ErrorAlert message={getApiErrorMessage(updateMutation.error)} />
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>
                Зберегти зміни
              </Button>
              <Button type="button" variant="secondary" onClick={() => navigate('/my-list')}>
                Скасувати
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}