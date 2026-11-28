# WebSocket API — KINEMIO

## Підключення та автентифікація

* **URL (локально):** `ws://localhost:8000/ws/kinemio/?token=<JWT_ACCESS_TOKEN>`
* **URL (production):** `wss://<host>/ws/kinemio/?token=<JWT_ACCESS_TOKEN>`
* **Альтернативна передача токена:** HTTP-заголовок `Authorization: Bearer <JWT_ACCESS_TOKEN>`
* **Відхилення без токена / невалідний токен:** HTTP `403 Access denied` на етапі handshake (код закриття `4001` на сервері).
* **Оновлення простроченого токена:** після спливання `access`-токена (30 хв) клієнт отримує новий токен через `POST /api/token/refresh/` і перепідключається.

## Система кімнат (Rooms)

| Кімната | Призначення | Доступ |
| :--- | :--- | :--- |
| `user_{id}` | Персональні сповіщення та оновлення списку поточного користувача | Автоматично при підключенні (захищено від підключення інших користувачів) |
| `presence` | Події зміни онлайн-статусу користувачів | Автоматично при підключенні |
| `media_{id}` | Оновлення оцінок, статусів і відгуків конкретного медіа | За командою `room.join` |
| `catalog` | Додавання та оновлення тайтлів у каталозі | За командою `room.join` |

## Обмеження частоти (Rate Limiting)

* Ліміт: **20 повідомлень за 10 секунд** на одного користувача (лічильник у Redis `kinemio:ws_rl:{user_id}`).
* При перевищенні сервер надсилає подію `error` із кодом `RATE_LIMITED`.

## Події від клієнта до сервера

| Дія (`action`) | Приклад JSON | Відповідь сервера |
| :--- | :--- | :--- |
| `ping` | `{"action": "ping"}` | `{"event": "pong", "data": {"ok": true}}` |
| `room.join` | `{"action": "room.join", "room": "media_1"}` | `{"event": "room.joined", "data": {"room": "media_1"}}` |
| `room.leave` | `{"action": "room.leave", "room": "media_1"}` | `{"event": "room.left", "data": {"room": "media_1"}}` |
| `sync_missed` | `{"action": "sync_missed", "last_event_id": 12, "rooms": ["catalog"]}` | `{"event": "sync.missed", "data": {"count": ..., "events": [...]}}` |

## Події від сервера до клієнта

| Подія (`event`) | Кімната | Опис |
| :--- | :--- | :--- |
| `connection.ready` | `user_{id}` | Підтвердження підключення + список `online_users` |
| `presence.update` | `presence` | Користувач зайшов (`online: true`) або вийшов (`online: false`) |
| `notification.created` | `user_{id}` | Нове сповіщення (`NEW_FOLLOWER`, `MEDIA_UPDATE`, `SYSTEM`, пріоритети `LOW`/`NORMAL`/`HIGH`) |
| `user_media.created` / `updated` / `deleted` | `user_{id}`, `media_{id}` | Зміни в списку медіа користувача |
| `catalog.created` / `updated` | `catalog` | Додавання або оновлення тайтлу в каталозі |
| `sync.missed` | `user_{id}` | Пакет пропущених подій із журналу `RealtimeEvent` після reconnect |
| `error` | `user_{id}` | Помилка валідації (`INVALID_ROOM`, `INVALID_EVENT_ID`, `UNKNOWN_ACTION`, `RATE_LIMITED`) |

## Горизонтальне масштабування

Міжкімнатна маршрутизація реалізована через **`channels-redis` (`RedisPubSubChannelLayer`)**, що дозволяє запускати кілька екземплярів Daphne за балансувальником навантаження без втрати доставки подій між воркерами.