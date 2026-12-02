import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { registerSchema, type RegisterFormData } from '@/schemas/auth.schema';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/contexts/ToastContext';
import api from '@/services/api';
import type { AuthTokens } from '@/types/api.types';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import ErrorAlert from '@/components/common/ErrorAlert';

export default function RegisterPage() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ username, email, password }: RegisterFormData) => {
    try {
      await api.post('/users/register/', { username, email, password });

      try {
        const { data: tokens } = await api.post<AuthTokens>('/token/', { username, password });
        if (tokens.refresh) {
          login(tokens.access, tokens.refresh, { username, email: email || undefined });
          showToast('Акаунт створено! Ви успішно увійшли.', 'success');
          navigate('/my-list', { replace: true });
          return;
        }
      } catch {
        // Якщо автоматичний вхід не спрацював — перенаправляємо на сторінку входу
      }

      showToast('Акаунт створено! Будь ласка, увійдіть.', 'success');
      navigate('/login');
    } catch (error) {
      let message = "Сервер недоступний. Перевірте з'єднання";

      if (isAxiosError(error)) {
        const status = error.response?.status;
        const data = error.response?.data as
          | {
              username?: string[];
              email?: string[];
              password?: string[];
              error?: string;
              detail?: string;
            }
          | undefined;

        if (status === 400 && data) {
          if (data.username?.[0]) {
            const msg = data.username[0].includes('exists')
              ? 'Користувач з таким логіном вже існує'
              : data.username[0];
            setError('username', { message: msg });
            message = msg;
          } else if (data.email?.[0]) {
            const msg = data.email[0].includes('exists')
              ? 'Цей email вже зареєстровано'
              : 'Некоректний формат email';
            setError('email', { message: msg });
            message = msg;
          } else if (data.password?.[0]) {
            const msg = 'Пароль надто короткий або поширений';
            setError('password', { message: msg });
            message = msg;
          } else {
            message = data.error || data.detail || 'Помилка перевірки даних';
          }
        } else if (status === 429) {
          message = 'Забагато спроб. Зачекайте хвилину';
        } else if (status && status >= 500) {
          message = 'Помилка сервера. Спробуйте пізніше';
        }
      }

      setError('root', { message });
      showToast(message, 'error');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h2 className="auth-title">Реєстрація</h2>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
          <FormField label="Ім'я користувача" error={errors.username?.message}>
            <Input
              type="text"
              placeholder="Придумайте нікнейм"
              autoComplete="username"
              className="auth-input"
              {...register('username')}
            />
          </FormField>

          <FormField label="Email" hint="необов'язково" error={errors.email?.message}>
            <Input
              type="email"
              placeholder="your@email.com"
              autoComplete="email"
              className="auth-input"
              {...register('email')}
            />
          </FormField>

          <FormField label="Пароль" error={errors.password?.message}>
            <Input
              type="password"
              placeholder="Мінімум 8 символів"
              autoComplete="new-password"
              className="auth-input"
              {...register('password')}
            />
          </FormField>

          <FormField label="Підтвердження пароля" error={errors.confirmPassword?.message}>
            <Input
              type="password"
              placeholder="Повторіть пароль"
              autoComplete="new-password"
              className="auth-input"
              {...register('confirmPassword')}
            />
          </FormField>

          {errors.root?.message && <ErrorAlert message={errors.root.message} />}

          <Button type="submit" className="auth-submit-btn" isLoading={isSubmitting}>
            Створити акаунт
          </Button>
        </form>

        <div className="auth-footer">
          Вже маєте акаунт? <Link to="/login">Увійти</Link>
        </div>
      </div>
    </div>
  );
}