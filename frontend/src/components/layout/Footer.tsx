import { Link } from 'react-router-dom';
import { APP_NAME } from '@/constants';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-gray-200 bg-white text-gray-600 transition-colors dark:border-[#30363d] dark:bg-[#14151b] dark:text-gray-400">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-12 md:grid-cols-3">
        <div>
          <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">{APP_NAME}</h3>
          <p className="text-sm leading-relaxed">
            Твій особистий простір для відстеження фільмів, серіалів та аніме. Зберігай прогрес,
            став оцінки та ніколи не забувай, на якій серії зупинився.
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Навігація</h3>
          <ul className="space-y-3 text-sm">
            <li>
              <Link
                to="/"
                className="transition-colors hover:text-primary-600 dark:hover:text-[#58a6ff]"
              >
                Головна
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className="transition-colors hover:text-primary-600 dark:hover:text-[#58a6ff]"
              >
                Про проєкт
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/Retr0SE/MediaTracker"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-primary-600 dark:hover:text-[#58a6ff]"
              >
                GitHub репозиторій
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
            Розробка та контакти
          </h3>
          <div className="space-y-2 text-sm">
            <p>Дипломний проєкт зі спеціальності &laquo;Інженерія програмного забезпечення&raquo;</p>
            <p>
              Email:{' '}
              <a
                href="mailto:support@kinemio.app"
                className="transition-colors hover:text-primary-600 dark:hover:text-[#58a6ff]"
              >
                support@kinemio.app
              </a>
            </p>
            <p>Створено у 2026 році</p>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 py-5 text-center text-sm text-gray-500 dark:border-[#30363d] dark:text-gray-400">
        <p>
          &copy; {new Date().getFullYear()} {APP_NAME}. Всі права захищено.
        </p>
      </div>
    </footer>
  );
}