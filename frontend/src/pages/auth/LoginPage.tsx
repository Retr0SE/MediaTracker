import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { loginSchema, type LoginFormData } from '@/schemas/auth.schema';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/contexts/ToastContext';
import api from '@/services/api';
import type { AuthTokens } from '@/types/api.types';
import FormField from '@/components/common/FormField';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import ErrorAlert from '@/components/common/ErrorAlert';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((state) => state.login);
  const { showToast } = useToast();

  const from =
    (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/my-list';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (formData: LoginFormData) => {
    try {
      const { data } = await api.post<AuthTokens>('/token/', formData);
      if (!data.refresh) {
        throw new Error('Сервер не повернув refresh-токен');
      }

      login(data.access, data.refresh, { username: formData.username });
      showToast('Ви успішно увійшли!', 'success');
      navigate(from, { replace: true });
    } catch (error) {
      let message = "Сервер недоступний. Перевірте з'єднання";

      if (isAxiosError(error)) {
        const status = error.response?.status;
        const data = error.response?.data as
          | { detail?: string; non_field_errors?: string[] }
          | undefined;

        if (status === 401) {
          message = 'Неправильний логін або пароль';
        } else if (status === 400) {
          message = data?.detail || data?.non_field_errors?.[0] || 'Помилка валідації даних';
        } else if (status === 429) {
          message = 'Забагато спроб входу. Зачекайте хвилину';
        } else if (status && status >= 500) {
          message = 'Проблеми на сервері. Спробуйте пізніше';
        } else if (data?.detail) {
          message = data.detail;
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
          <h2 className="auth-title">Авторизація</h2>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
          <FormField label="Ім'я користувача" error={errors.username?.message}>
            <Input
              type="text"
              placeholder="Введіть логін"
              autoComplete="username"
              className="auth-input"
              {...register('username')}
            />
          </FormField>

          <FormField label="Пароль" error={errors.password?.message}>
            <Input
              type="password"
              placeholder="Введіть пароль"
              autoComplete="current-password"
              className="auth-input"
              {...register('password')}
            />
          </FormField>

          {errors.root?.message && <ErrorAlert message={errors.root.message} />}

          <Button type="submit" className="auth-submit-btn" isLoading={isSubmitting}>
            Увійти в акаунт
          </Button>
        </form>

        <div className="auth-footer">
          Немає акаунту? <Link to="/register">Зареєструватися</Link>
        </div>
      </div>
    </div>
  );
}