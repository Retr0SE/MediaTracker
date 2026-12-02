# Звіт з Лабораторної роботи 5

## Тема роботи: Розроблення основного інтерфейсу та функціоналу вебзастосунку (аутентифікація, керування станом, валідація форм, CRUD-операції)
**Здобувач освіти:** Фищук Богдан Сергійович  
**Група:** ІПЗ-41  
**GitHub репозиторій:** https://github.com/Retr0SE/MediaTracker.git  
**Рівень складності:** 3 (Високий)


---

## 1. Мета роботи

Реалізувати повнофункціональний користувацький інтерфейс клієнтської частини **KINEMIO** з інтеграцією до Django REST API: впровадити розділення клієнтського та серверного стану (**Zustand** + **TanStack Query**), типізовану валідацію форм (**React Hook Form** + **Zod 4**), захищені маршрути (`ProtectedRoute`), головну панель керування (`Dashboard`), повний цикл CRUD-операцій, пагінацію, пошук із debounce, фільтрацію, сортування, перемикання режимів відображення (`Grid` / `Table` / `List`), навігацію «хлібні крихти» (`Breadcrumbs`) та скелетні індикатори завантаження.

---

## 2. Нові залежності та стек

| Бібліотека | Призначення |
| :--- | :--- |
| `zustand` | Клієнтський стан аутентифікації (`useAuthStore`) із middleware `persist` |
| `@tanstack/react-query` | Кешування серверних даних, пагінація (`keepPreviousData`), мутації та інвалідація кешу |
| `react-hook-form` | Неконтрольовані форми без зайвих ре-рендерів |
| `zod` (v4) + `@hookform/resolvers` | Декларативні схеми валідації та автоматичний вивід TypeScript-типів (`z.input`, `z.output`) |

---

## 3. Архітектурні зміни та реалізований функціонал

### 3.1. Розділення стану: Zustand + TanStack Query і повна відмова від `AuthContext`
- Створено `frontend/src/stores/authStore.ts` на базі **Zustand** (`persist` у `localStorage` під ключем `auth-storage`) як єдине джерело істини для `user`, `accessToken`, `refreshToken`, `login`, `setTokens` і серверного `logout` (`POST /api/users/logout/`).
- Оновлено `frontend/src/services/api.ts`: interceptors Axios зчитують токени зі стору Zustand, використовують спільний `refreshPromise` для захисту від race condition при ротації JWT та при невдалому оновленні очищують сесію без примусового перезавантаження сторінки.
- Підключено `QueryClientProvider` у `frontend/src/main.jsx` (`staleTime: 30_000`, `retry: 1`) і видалено застарілий `AuthContext.jsx`.
- Переведено наявні компоненти та сторінки (`Header.jsx`, `LandingPage.jsx`, `ProfilePage.jsx`, `FriendsListPage.jsx`, `FriendProfilePage.jsx`, `MediaDetailsPage.jsx`) на `useAuthStore` та централізований клієнт `api` (Axios). Додатково в `MediaDetailsPage.jsx` уніфіковано тости через `ToastContext`, замінено `window.confirm()` на `ConfirmModal` та виправлено маршрут видалення `/api/delete/<id>/`.

### 3.2. Аутентифікація, валідація (RHF + Zod 4) та захищені маршрути
- Створено схеми валідації `frontend/src/schemas/auth.schema.ts` із синтаксисом Zod 4 (`z.email({ error })`, `.refine()` для підтвердження пароля).
- Реалізовано допоміжні компоненти `FormField.tsx`, `ErrorAlert.tsx` та `ProtectedRoute.tsx` (збереження цільового маршруту у `location.state.from` для повернення після входу).
- Переписано `LoginPage.tsx` та `RegisterPage.tsx` на TypeScript із використанням `useForm`, `zodResolver`, обробкою серверних помилок через `setError` і сповіщеннями `useToast`.

### 3.3. Панель керування (`Dashboard`), навігація та UX
- Створено сервісний шар `frontend/src/services/media.service.ts` із типізованими методами для медіатеки, профілю, статистики та пошуку OMDb.
- Реалізовано сторінку `frontend/src/pages/DashboardPage.tsx` на базі `useQuery`: зведена статистика користувача, швидка навігація, останні додані тайтли та рейтинг популярного контенту з SQL View `/api/stats/top/`.
- Реалізовано `Breadcrumbs.tsx` («хлібні крихти»), хук `useDebounce.ts` та набір доступних скелетних індикаторів `Skeleton.tsx` (`TableSkeleton`, `CardGridSkeleton`, `StatsSkeleton`).
- Адаптивна мобільна навігація зі згортанням реалізована у `Header.jsx` (висувне меню для мобільних екранів без дублювання десктопним сайдбаром).

### 3.4. Повний CRUD на TanStack Query та компоненти відображення
- На бекенді (`backend/tracker/views.py`) у `UserMediaListAPIView` додано `SearchFilter` (`media_item__title`, `media_item__genre`, `review`), у `AddMediaAPIView` — підтримку початкових `status`, `score`, `review` і повернення `id`, а в `UpdateMediaAPIView` — коректне очищення оцінки до `null`.
- Створено generic-компоненти відображення `DataGrid.tsx`, `DataTable.tsx` та `DataList.tsx`.
- Переписано `frontend/src/pages/MyListPage.tsx` на TanStack Query (`useQuery` із `keepPreviousData`, `useMutation` + `invalidateQueries`): реалізовано пошук із `useDebounce`, фільтрацію за типом і статусом, сортування, пагінацію, перемикач режимів **Сітка / Таблиця / Список** та підтвердження видалення через `ConfirmModal`.
- Створено схеми `frontend/src/schemas/media.schema.ts` (`z.preprocess` для необов'язкових полів `score` та `imdb_id`, розділені типи `z.input` і `z.output`).
- Реалізовано сторінки створення (`MediaCreatePage.tsx` із живими підказками OMDb) та редагування (`MediaEditPage.tsx` із завантаженням запису через `useQuery` і `reset()` форми).

---

## 4. Результати перевірки

| Перевірка | Команда / Сценарій | Результат |
| :--- | :--- | :--- |
| Типізація TypeScript | `docker compose exec frontend npm run typecheck` | **0 помилок** |
| Статичний аналіз ESLint | `docker compose exec frontend npm run lint` | **0 помилок** |
| Production-збірка Vite | `docker compose exec frontend npm run build` | Успішно зібрано |
| Захищені маршрути | Перехід на `/dashboard` або `/my-list` без токена | Редирект на `/login`, після входу — повернення на початковий URL |
| Валідація форм (Zod 4) | Некоректні поля у `/register`, `/my-list/create`, `/my-list/:id/edit` | Миттєві повідомлення під полями без надсилання запиту |
| Повний CRUD-цикл | Створення, пошук, фільтр, сортування, пагінація, редагування, видалення | Дані синхронізуються з PostgreSQL, кеш TanStack Query оновлюється через `invalidateQueries` |

---

## 5. Візуальна верифікація

1. Валідація форм аутентифікації (React Hook Form + Zod 4):  
   ![Auth Validation](screenshots/lab5/auth-validation.png)

2. Панель керування (`Dashboard`):  
   ![Dashboard](screenshots/lab5/dashboard.png)

3. Бібліотека (`/my-list`) із пошуком, перемикачем вигляду та пагінацією:  
   ![My List Views](screenshots/lab5/my-list-views.png)

4. Форма додавання нового тайтла (`/my-list/create`):  
   ![Create Media](screenshots/lab5/media-create.png)

5. Форма редагування запису (`/my-list/:id/edit`):  
   ![Edit Media](screenshots/lab5/media-edit.png)


---

## 6. Висновки

У межах Лабораторної роботи №5 клієнтську частину **KINEMIO** переведено на сучасну архітектуру керування станом (**Zustand** для сесії користувача, **TanStack Query** для серверних даних) та декларативну валідацію форм (**React Hook Form + Zod 4**). Реалізовано захищені маршрути, головну панель керування, повторно використовувані компоненти відображення (`DataGrid`, `DataTable`, `DataList`), повний CRUD-інтерфейс із пошуком (debounce), фільтрацією, сортуванням, пагінацією, `Breadcrumbs` і скелетними завантажувачами. Усі перевірки типізації, лінтингу та збірки пройдено без помилок.