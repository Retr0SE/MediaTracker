import { Link } from 'react-router-dom';
import Badge from '@/components/common/Badge';
import Button from '@/components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <Badge variant="danger" className="mb-4">
        Помилка 404
      </Badge>
      <p className="text-7xl font-extrabold tracking-tight text-primary-600 sm:text-8xl dark:text-primary-500">
        404
      </p>
      <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
        Сторінку не знайдено
      </h2>
      <p className="mt-2 mb-6 text-sm text-gray-600 dark:text-gray-400">
        Можливо, посилання застаріло або такої сторінки в KINEMIO не існує.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/">
          <Button variant="primary">Повернутися на головну</Button>
        </Link>
        <Link to="/about">
          <Button variant="secondary">Про проєкт</Button>
        </Link>
      </div>
    </div>
  );
}