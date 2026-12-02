import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(2, { error: "Ім'я користувача має містити мінімум 2 символи" }),
  password: z.string().min(1, { error: 'Введіть пароль' }),
});

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, { error: "Ім'я користувача має містити мінімум 3 символи" })
      .max(30, { error: "Ім'я користувача занадто довге (макс. 30)" })
      .regex(/^[a-zA-Z0-9_.-]+$/, {
        error: 'Дозволені лише латинські літери, цифри та символи _ . -',
      }),
    email: z.union([z.literal(''), z.email({ error: 'Невірний формат email' })]),
    password: z.string().min(8, { error: 'Пароль має містити мінімум 8 символів' }),
    confirmPassword: z.string().min(1, { error: 'Підтвердіть пароль' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: 'Паролі не збігаються',
    path: ['confirmPassword'],
  });

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;