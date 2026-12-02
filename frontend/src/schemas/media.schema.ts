import { z } from 'zod';

const STATUS_VALUES = ['planned', 'in_progress', 'completed', 'dropped'] as const;
const MEDIA_TYPE_VALUES = ['movie', 'series'] as const;

const optionalScoreSchema = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? undefined : v),
  z.coerce
    .number({ error: 'Оцінка має бути числом від 1 до 10' })
    .int({ error: 'Оцінка має бути цілим числом' })
    .min(1, { error: 'Мінімальна оцінка — 1' })
    .max(10, { error: 'Максимальна оцінка — 10' })
    .optional()
);

const optionalImdbSchema = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
  z
    .string()
    .trim()
    .regex(/^tt\d{7,9}$/, { error: 'Формат IMDb ID: tt1234567 (наприклад, tt1160419)' })
    .optional()
);

export const createMediaSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Введіть назву фільму або серіалу' })
    .max(200, { error: 'Назва занадто довга (макс. 200 символів)' }),
  media_type: z.enum(MEDIA_TYPE_VALUES, { error: 'Оберіть тип медіа' }),
  imdb_id: optionalImdbSchema,
  status: z.enum(STATUS_VALUES, { error: 'Оберіть статус перегляду' }),
  score: optionalScoreSchema,
  review: z.string().max(2000, { error: 'Рецензія не може перевищувати 2000 символів' }).optional(),
});

export const editMediaSchema = z.object({
  status: z.enum(STATUS_VALUES, { error: 'Оберіть статус перегляду' }),
  score: optionalScoreSchema,
  review: z.string().max(2000, { error: 'Рецензія не може перевищувати 2000 символів' }).optional(),
});

export type CreateMediaFormInput = z.input<typeof createMediaSchema>;
export type CreateMediaFormData = z.output<typeof createMediaSchema>;

export type EditMediaFormInput = z.input<typeof editMediaSchema>;
export type EditMediaFormData = z.output<typeof editMediaSchema>;