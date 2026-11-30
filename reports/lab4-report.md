# Звіт з лабораторної роботи 4

## Тема роботи: Реалізація React-проєкту

**Здобувач освіти:** Фищук Богдан Сергійович  
**Група:** ІПЗ-41  
**GitHub репозиторій:** https://github.com/Retr0SE/MediaTracker.git  
**Рівень складності:** 3 (Високий)

---

## 1. Мета роботи

Модернізувати клієнтську частину вебсервісу **KINEMIO** шляхом впровадження TypeScript (у гібридному режимі `allowJs: true`), Tailwind CSS 4, автоматичного лінтингу й форматування коду, абсолютних імпортів `@/`, структурованої архітектури папок, повторно використовуваних UI-компонентів, перемикання світлої/темної теми, вкладеної маршрутизації, перехоплення помилок рендерингу (`ErrorBoundary`) та централізованої взаємодії з Django REST API через Axios interceptors без порушення працездатності наявних сторінок.

---

## 2. Технологічний стек та версії середовища

| Компонент | Версія / технологія | Призначення |
| :--- | :--- | :--- |
| Середовище виконання | Node.js `v24.21.0` (Docker) | Збірка та dev-сервер фронтенду |
| UI-бібліотека | React `19.2` + React DOM `19.2` | Компонентний інтерфейс |
| Збірник | Vite `8.4` (`@vitejs/plugin-react`) | HMR, production-збірка, підтримка `tsconfigPaths` |
| Типізація | TypeScript (`tsc -b`, `allowJs: true`) | Статична перевірка типів у гібридному режимі |
| Стилізація | Tailwind CSS `4` (`@tailwindcss/vite`) | Утилітарна верстка, `@theme`, темна/світла тема |
| Маршрутизація | React Router `7.18` | Вкладені маршрути (`Layout` + `Outlet`) |
| HTTP-клієнт | Axios | Запити до API та JWT interceptors |
| Якість коду | ESLint `10` + `typescript-eslint` + Prettier | Статичний аналіз та єдиний стиль коду |

---

## 3. Структура клієнтської частини

Після реорганізації директорія `frontend/` має таку структуру:

```text
frontend/
├── .env.example
├── .env.development
├── .env.production
├── .prettierrc
├── eslint.config.js
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
└── src/
    ├── components/
    │   ├── common/
    │   │   ├── Badge.tsx
    │   │   ├── Button.tsx
    │   │   ├── Card.tsx
    │   │   ├── ErrorBoundary.tsx
    │   │   ├── Input.tsx
    │   │   └── Loading.tsx
    │   ├── layout/
    │   │   ├── Footer.tsx
    │   │   └── Layout.tsx
    │   ├── ConfirmModal.jsx
    │   └── Header.jsx
    ├── constants/
    │   └── index.ts
    ├── contexts/
    │   ├── AuthContext.jsx
    │   └── ToastContext.jsx
    ├── hooks/
    │   └── useTheme.ts
    ├── pages/
    │   ├── auth/
    │   │   ├── LoginPage.jsx
    │   │   └── RegisterPage.jsx
    │   ├── AboutPage.tsx
    │   ├── FriendProfilePage.jsx
    │   ├── FriendsListPage.jsx
    │   ├── LandingPage.jsx
    │   ├── MediaDetailsPage.jsx
    │   ├── MyListPage.jsx
    │   ├── NotFoundPage.tsx
    │   └── ProfilePage.jsx
    ├── services/
    │   └── api.ts
    ├── types/
    │   └── api.types.ts
    ├── utils/
    │   └── format.ts
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    └── vite-env.d.ts
```

---

## 4. Хід виконання роботи

### 4.1. Гібридна конфігурація TypeScript, Vite та змінних середовища

Щоб зберегти стабільність уже реалізованих 17 `.jsx`-файлів KINEMIO й водночас писати весь новий функціонал на строгому TypeScript, застосовано підхід поступової міграції:

* Створено `tsconfig.json`, `tsconfig.app.json` та `tsconfig.node.json` із параметрами `"allowJs": true`, `"checkJs": false`, `"strict": true` та псевдонімом шляхів `"@/*": ["./src/*"]`.
* Конфігурацію `vite.config.js` перенесено у `vite.config.ts` із підключенням `@tailwindcss/vite`, `resolve.tsconfigPaths: true` та збереженням параметрів роботи в Docker (`host: '0.0.0.0'`, `usePolling: true`).
* Додано файл типізації змінних середовища `src/vite-env.d.ts` (`VITE_API_URL`, `VITE_APP_NAME`).
* Налаштовано конфігурації `.env` (додано до `.gitignore`), `.env.example`, `.env.development` та `.env.production` з урахуванням наявної схеми маршрутів бекенду (`VITE_API_URL=http://localhost:8000` без дублювання префікса `/api`).

### 4.2. Налаштування Tailwind CSS 4, теми та усунення конфліктів стилів

* Підключено Tailwind CSS 4 у `src/index.css` через `@import "tailwindcss";` із коректним розміщенням `@import` шрифту `Inter` на початку файлу для усунення попереджень оптимізатора CSS.
* Задано кастомну палітру та шрифт у блоці `@theme` і перемикання темної теми за класом `.dark` на `<html>` через `@custom-variant dark (&:where(.dark, .dark *));`.
* Глобальні стилі базових HTML-елементів (`*`, `body`, `h1`, `input`) перенесено у `@layer base`, щоб вони не перекривали утилітарні класи Tailwind v4.
* Усунено візуальний дефект білої смуги під хедером (прибрано `margin-bottom: 30px` у `.app-header` та задано явний фон темної теми в `Layout.tsx`), виправлено невалідний селектор скролбару та додано підтримку світлої теми для legacy-класів.
* Реалізовано хук `src/hooks/useTheme.ts` із визначенням системної теми (`prefers-color-scheme`), перемиканням класу `dark` на `document.documentElement` і збереженням вибору у `localStorage`.

### 4.3. ESLint 10 та Prettier

* Налаштовано плоский конфіг `eslint.config.js` із розділенням правил: для `.ts`/`.tsx` увімкнено строгий набір `tseslint.configs.recommended` + `react-hooks` + `react-refresh` + `eslint-config-prettier`, для наявних `.js`/`.jsx` залишено м'якший режим сумісності без блокування збірки.
* Створено `.prettierrc` та додано скрипти `typecheck` (`tsc -b`) і `format` (`prettier --write src`) у `package.json`.

### 4.4. Типізація API, Axios interceptors, утиліти та ErrorBoundary

* У `src/constants/index.ts` винесено `API_BASE_URL`, `APP_NAME`, ключі `STORAGE_KEYS` (`access`, `refresh`, `theme`) та словники локалізації типів і статусів медіа.
* У `src/types/api.types.ts` описано інтерфейси сутностей Django REST API: `User`, `UserRole`, `AuthTokens`, `MediaItem`, `UserMedia`, `MediaStatsItem`, `NotificationItem`, `PaginatedResponse<T>`, `HealthCheckResponse` та `ApiError`.
* У `src/services/api.ts` налаштовано екземпляр Axios:
  * **Request interceptor** автоматично додає заголовок `Authorization: Bearer <access>` з `localStorage`.
  * **Response interceptor** при отриманні `401 Unauthorized` виконує запит до `POST /api/token/refresh/`, зберігає оновлену пару токенів (з урахуванням ротації `refresh`), повторює початковий запит або очищує сесію й перенаправляє на `/login`.
  * Додано утиліту `getApiErrorMessage` для уніфікованого витягування повідомлень про помилки.
* У `src/utils/format.ts` реалізовано функції форматування для предметної області KINEMIO: `formatDate`, `formatDateTime`, `formatRuntime`, `formatScore`, `truncateText`.
* Створено класовий компонент `src/components/common/ErrorBoundary.tsx` для перехоплення помилок рендерингу React із запасним інтерфейсом та кнопкою відновлення.

### 4.5. Синхронізація `AuthContext.jsx` із JWT-ротацією та серверним логаутом

Під час перевірки інтеграції з бекендом виявлено, що паралельні запити при простроченому `access`-токені (зокрема в React 19 `StrictMode`) спричиняли два одночасні `POST /api/token/refresh/` із заблокованим токеном через увімкнені `ROTATE_REFRESH_TOKENS` та `BLACKLIST_AFTER_ROTATION`.

У `src/contexts/AuthContext.jsx` виконано такі доопрацювання:

* Реалізовано спільний проміс `refreshPromise`, що гарантує виконання лише одного запиту оновлення при паралельних `401`-відповідях.
* Додано збереження нового ротованого `data.refresh` у `localStorage` та стан контексту.
* Підключено серверне відкликання токена при виході користувача через `POST /api/users/logout/` (з прапорцем `revokeOnServer`, щоб уникнути зайвого запиту при примусовому розлогіненні після невалідного `refresh`).

### 4.6. UI-компоненти, макет та маршрутизація

* Створено типізований набір базових компонентів у `src/components/common/` на Tailwind CSS 4 із підтримкою темної теми: `Button` (`variant`, `size`, `isLoading`), `Input` (`label`, `error`, `useId`), `Card` (`title`, `subtitle`, `footer`), `Badge` (5 варіантів) та `Loading` (`size`, `text`, `fullScreen`).
* Реалізовано `src/components/layout/Footer.tsx` із SPA-посиланнями `<Link>`, контактами й підтримкою перемикання теми (застарілий `Footer.jsx` видалено, імпорт у `LandingPage.jsx` оновлено).
* Реалізовано `src/components/layout/Layout.tsx`, що об'єднує `Header`, `<main>` з `ErrorBoundary` + `<Outlet />` та `Footer`.
* У `Header.jsx` додано кнопку перемикання теми (`☀️ / 🌙`), посилання на `/about`, навігацію для неавторизованих відвідувачів та індикатор активного пошуку.
* Створено адаптивну сторінку `src/pages/AboutPage.tsx`, яка демонструє UI-компоненти, функції форматування та виконує типізований запит через Axios до `GET /health/` (відображаючи реальний стан API, PostgreSQL і Redis), а також оновлено `src/pages/NotFoundPage.tsx` (замість `NotFoundPage.jsx`).
* Оновлено `src/App.jsx` із вкладеними маршрутами в `<Layout />`, маршрутами `/about` і `*`, обгорткою `ErrorBoundary` та абсолютними імпортами `@/`.

---

## 5. Результати перевірки та тестування

| Перевірка | Команда / Ендпоінт | Результат |
| :--- | :--- | :--- |
| Перевірка типів TypeScript | `docker compose exec frontend npm run typecheck` | Пройдено успішно (**0 помилок**) |
| Статичний аналіз ESLint | `docker compose exec frontend npm run lint` | **0 помилок** (5 попереджень у legacy `.jsx`) |
| Production-збірка Vite | `docker compose exec frontend npm run build` | Зібрано без помилок і CSS-попереджень |
| Перевірка стану бекенду з `/about` | `GET /health/` (через Axios) | `200 OK` (`status: healthy`, `database: ok`, `redis: ok`) |
| Авторизація та завантаження списку | `POST /api/token/`, `GET /api/my-list/?ordering=-id` | `200 OK` без повторних `401` |
| Серверний вихід із чорним списком JWT | `POST /api/users/logout/` | `204 No Content` |

Фрагмент логів Daphne, що підтверджує коректну роботу авторизації та серверного відкликання `refresh`-токена:

```text
HTTP POST /api/token/ 200 [0.41, 172.18.0.1:59836]
HTTP GET /api/my-list/?ordering=-id 200 [0.25, 172.18.0.1:59848]
HTTP OPTIONS /api/users/logout/ 200 [0.02, 172.18.0.1:59848]
HTTP POST /api/users/logout/ 204 [0.32, 172.18.0.1:59836]
```

---

## 6. Візуальна верифікація

1. Сторінка «Про платформу» (`/about`) у темній темі з відображенням живого статусу API, PostgreSQL і Redis:  
   ![About Dark](screenshots/lab4/about-dark.png)

2. Перемикання інтерфейсу на світлу тему:  
   ![About Light](screenshots/lab4/about-light.png)

3. Адаптивне відображення на мобільному екрані:  
   ![Mobile View](screenshots/lab4/mobile.png)

4. Сторінка обробки неіснуючого маршруту (`404`):  
   ![Not Found](screenshots/lab4/not-found.png)


---

## 7. Висновки

У ході лабораторної роботи клієнтську частину проєкту **KINEMIO** переведено на гібридну архітектуру **React 19 + TypeScript + Tailwind CSS 4 + Vite 8** без порушення працездатності наявних сторінок. Налаштовано абсолютні імпорти `@/`, типізовані моделі API, Axios із JWT interceptors, утиліти форматування, `ErrorBoundary`, набір повторно використовуваних UI-компонентів, перемикання теми та вкладену маршрутизацію. Додатково усунуто race condition при ротації JWT-токенів у `AuthContext.jsx` та підключено серверний ендпоінт виходу `POST /api/users/logout/`. Усі перевірки типізації, лінтингу, збірки та взаємодії з бекендом пройдено успішно.