import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '@/services/api';
import { API_BASE_URL, APP_NAME } from '@/constants';
import type { HealthCheckResponse } from '@/types/api.types';
import { formatDate, formatRuntime, formatScore } from '@/utils/format';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Card from '@/components/common/Card';
import Badge from '@/components/common/Badge';
import Loading from '@/components/common/Loading';

const TECH_STACK = [
  'React 19',
  'TypeScript',
  'Vite 8',
  'Tailwind CSS 4',
  'React Router',
  'Axios',
  'Django REST',
  'PostgreSQL',
  'Redis',
];

export default function AboutPage() {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState('');
  const [isSent, setIsSent] = useState(false);

  const fetchHealth = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get<HealthCheckResponse>('/health/', {
        baseURL: API_BASE_URL,
      });
      setHealth(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не вдалося підключитися до сервера'));
      setHealth(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const handleFeedbackSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!suggestion.trim()) return;
    setIsSent(true);
    setSuggestion('');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">Медіатрекер</Badge>
          <Badge variant="neutral">Фільми • Серіали • Аніме • Книги</Badge>
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-white">
          Про платформу {APP_NAME}
        </h2>
        <p className="max-w-3xl text-base leading-relaxed text-gray-600 dark:text-gray-400">
          {APP_NAME} створено для зручного обліку переглянутого й запланованого контенту.
          Зберігайте власні списки, оцінюйте тайтли, переглядайте аналітику за жанрами та
          стежте за рекомендаціями друзів у реальному часі.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card title="Архітектура та стек" subtitle="Технології клієнта та сервера">
          <div className="flex flex-wrap gap-2">
            {TECH_STACK.map((tech) => (
              <Badge key={tech} variant="primary">
                {tech}
              </Badge>
            ))}
          </div>
        </Card>

        <Card
          title="Статус сервісів"
          subtitle="Моніторинг API, бази даних і кешу"
          footer={
            <Button variant="secondary" size="sm" isLoading={isLoading} onClick={fetchHealth}>
              Перевірити знову
            </Button>
          }
        >
          {isLoading ? (
            <Loading size="sm" text="Опитування сервера..." />
          ) : error ? (
            <div className="space-y-2">
              <Badge variant="danger">Недоступний</Badge>
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          ) : health ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">API Сервер:</span>
                <Badge variant={health.status === 'healthy' ? 'success' : 'danger'}>
                  {health.status === 'healthy' ? 'Працює' : 'Помилка'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">PostgreSQL:</span>
                <Badge variant={health.checks.database === 'ok' ? 'success' : 'danger'}>
                  {health.checks.database}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">Redis:</span>
                <Badge variant={health.checks.redis === 'ok' ? 'success' : 'danger'}>
                  {health.checks.redis}
                </Badge>
              </div>
            </div>
          ) : null}
        </Card>

        <Card title="Облік тайтлів" subtitle="Приклад картки параметрів медіа">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-gray-500 dark:text-gray-400">Середній хронометраж:</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">
                {formatRuntime(148)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-gray-500 dark:text-gray-400">Рейтинг користувача:</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">
                {formatScore(8.8)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-gray-500 dark:text-gray-400">Оновлення каталогу:</dt>
              <dd className="font-medium text-gray-900 dark:text-gray-100">
                {formatDate(new Date().toISOString())}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card
        title="Зворотний зв'язок"
        subtitle="Маєте ідею щодо покращення KINEMIO або знайшли помилку?"
      >
        <form onSubmit={handleFeedbackSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <Input
            label="Ваша пропозиція"
            placeholder="Наприклад: додати експорт списку у CSV..."
            value={suggestion}
            onChange={(e) => {
              setSuggestion(e.target.value);
              if (isSent) setIsSent(false);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" disabled={!suggestion.trim()}>
              Надіслати
            </Button>
            <Link to="/">
              <Button variant="ghost">На головну</Button>
            </Link>
          </div>
        </form>
        {isSent && (
          <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-400">
            Дякуємо! Вашу пропозицію зафіксовано.
          </p>
        )}
      </Card>
    </div>
  );
}