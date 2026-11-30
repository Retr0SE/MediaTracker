# KINEMIO Frontend

Клієнтська частина вебсервісу **KINEMIO** для обліку фільмів, серіалів, аніме та книг.

## Технологічний стек

- **React 19** + **Vite 8**
- **TypeScript** (гібридна конфігурація з `allowJs: true` та абсолютними імпортами `@/`)
- **Tailwind CSS 4** (`@theme`, перемикання світлої/темної теми через `@custom-variant dark`)
- **React Router v7** (вкладені маршрути через `Layout` + `Outlet`)
- **Axios** (interceptors для JWT-авторизації та автоматичного оновлення токенів)
- **ESLint 10** (`typescript-eslint`) + **Prettier**

## Змінні середовища

Скопіюйте `.env.example` у `.env` та за потреби оновіть значення:

```env
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=KINEMIO