# Звіт з лабораторної роботи 3

## Тема роботи: Real-time функціональність (WebSockets), фонові задачі, оптимізація БД, кешування та моніторинг

**Здобувач освіти:** Фищук Богдан Сергійович  
**Група:** ІПЗ-41  
**GitHub репозиторій:** https://github.com/Retr0SE/MediaTracker.git  
**Рівень складності:** 3 (Високий)

## Реалізований функціонал

Роботу виконано на базі backend-проєкту **KINEMIO** (Python, Django, Django REST Framework, Daphne, Django Channels, Celery, PostgreSQL, Redis, Docker Compose):

- **ASGI та WebSocket-архітектура:** проєкт переведено на ASGI-сервер **Daphne** із `ProtocolTypeRouter` (паралельна обробка HTTP REST API та `/ws/kinemio/`). Реалізовано `JWTAuthMiddleware` для перевірки JWT-токена при підключенні, систему кімнат (`user_{id}`, `presence`, `media_{id}`, `catalog`), міжпроцесну синхронізацію через `channels-redis` (`RedisPubSubChannelLayer`, Redis БД `/2`), трекінг онлайн-користувачів (`kinemio:online_users`) та WebSocket Rate Limiting (`20 повідомлень / 10 с`).
- **Система сповіщень та відновлення подій:** створено моделі `Notification` (типи `NEW_FOLLOWER`, `MEDIA_UPDATE`, `SYSTEM`, пріоритети `LOW`, `NORMAL`, `HIGH`, REST API перегляду й позначення прочитаними) та `RealtimeEvent` (журнал подій для відновлення після обриву зв'язку через команду `sync_missed` із `last_event_id`). Автоматичні real-time оновлення для `Friendship`, `UserMedia` та `MediaItem` реалізовано через Django Signals (`realtime/signals.py`).
- **Черга фонових задач (Celery):** підключено окремий Docker-воркер `celery` (брокер і result backend — Redis БД `/3`). Ендпоінт групової розсилки `POST /api/notifications/broadcast/` (лише для `ADMIN`) миттєво повертає `202 Accepted` із `task_id`, а задача `send_batch_notifications_task` пакетно записує сповіщення через `bulk_create` (по 100 записів, із `autoretry`) та надсилає події у WebSocket.
- **Оптимізація бази даних:** додано складені B-tree індекси (`media_type_year_title_idx`, `um_user_status_added_idx`, `um_media_added_idx`, `um_user_score_idx`) та проведено заміри `EXPLAIN ANALYZE` на 5 000 записів (перехід із `Seq Scan` на `Index Scan`). Усунуто проблему N+1 у `MediaReviewAPIView` (`.select_related('user')`), скорочено кількість запитів у `UserProfileStatsAPIView` із 13 до 1, налаштовано пул з'єднань (`CONN_MAX_AGE = 600`, `CONN_HEALTH_CHECKS = True`) і створено PostgreSQL View `tracker_media_stats_view` (`GET /api/stats/top/`).
- **Розширене кешування в Redis:** через `django-redis` (БД `/1`) налаштовано кешування пошуку OMDb (`omdb_search:*`), карток медіа (`media_detail_*`), топу каталогу (`media_stats_top`), статистики профілю (`user_profile_stats_*`) та списків друзів із автоматичною інвалідацією через сигнали `post_save` / `post_delete`.
- **Моніторинг, документація та підготовка до деплою:** реалізовано ендпоінти `GET /health/` (перевірка PostgreSQL і Redis) та `GET /metrics/` (метрики Prometheus: `kinemio_http_request_total`, `kinemio_http_request_duration_seconds`, `kinemio_ws_online_users`), налаштовано структуроване логування `LOGGING` і роздачу статики через `WhiteNoiseMiddleware`, задокументовано WebSocket API (`docs/websocket-api.md`), підготовлено конфігурацію деплою (`render.yaml`, `backend/build.sh`) та пройдено 11 автоматизованих тестів (`realtime/tests.py`).

## Ключові фрагменти коду

### 1. Налаштування ASGI, Channels, пулу БД та Celery (`backend/config/settings.py`)

```python
ASGI_APPLICATION = 'config.asgi.application'

CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.pubsub.RedisPubSubChannelLayer',
        'CONFIG': {
            'hosts': [env('CHANNEL_REDIS_URL', default='redis://redis:6379/2')]
        }
    }
}

DATABASES = {
    'default': {
        **env.db(),
        'CONN_MAX_AGE': env.int('DB_CONN_MAX_AGE', default=600),
        'CONN_HEALTH_CHECKS': True,
    }
}

CELERY_BROKER_URL = env('CELERY_BROKER_URL', default='redis://redis:6379/3')
CELERY_RESULT_BACKEND = env('CELERY_RESULT_BACKEND', default='redis://redis:6379/3')
```

### 2. Фонова задача пакетної розсилки сповіщень (`backend/realtime/tasks.py`)

```python
@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={'max_retries': 3},
)
def send_batch_notifications_task(
    self, user_ids, title, message,
    notif_type=Notification.Type.SYSTEM,
    priority=Notification.Priority.NORMAL,
    payload=None, batch_size=100,
):
    total_sent = 0
    for i in range(0, len(user_ids), batch_size):
        chunk = user_ids[i:i + batch_size]
        total_sent += send_batch_notifications(
            user_ids=chunk, title=title, message=message,
            notif_type=notif_type, priority=priority, payload=payload,
        )
    return {'sent': total_sent}
```

### 3. Складені індекси, SQL View та інвалідація кешу (`backend/tracker/models.py`)

```python
class MediaItem(models.Model):
    # ...
    class Meta:
        indexes = [
            models.Index(fields=['media_type', 'release_year', 'title'], name='media_type_year_title_idx'),
            models.Index(fields=['title'], name='media_title_idx'),
        ]


class MediaStatsView(models.Model):
    media_item_id = models.BigIntegerField(primary_key=True)
    title = models.CharField(max_length=255)
    media_type = models.CharField(max_length=20)
    trackers_count = models.IntegerField()
    avg_user_score = models.DecimalField(max_digits=4, decimal_places=2, null=True)
    completed_count = models.IntegerField()

    class Meta:
        managed = False
        db_table = 'tracker_media_stats_view'


@receiver(post_save, sender=UserMedia)
@receiver(post_delete, sender=UserMedia)
def clear_user_media_cache(sender, instance, **kwargs):
    if hasattr(cache, 'delete_pattern'):
        cache.delete_pattern(f'user_media_list_{instance.user_id}_page_*')
    cache.delete(f'user_profile_stats_{instance.user_id}')
    cache.delete('media_stats_top')
```

### 4. Кешування статистики з SQL View (`backend/tracker/views.py`)

```python
class MediaStatsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cache_key = 'media_stats_top'
        cached_data = cache.get(cache_key)
        if cached_data is not None:
            return Response(cached_data)

        stats = list(
            MediaStatsView.objects
            .filter(trackers_count__gt=0)
            .order_by('-trackers_count', '-avg_user_score')
            .values('media_item_id', 'title', 'media_type', 'trackers_count', 'avg_user_score', 'completed_count')[:20]
        )
        cache.set(cache_key, stats, timeout=300)
        return Response(stats)
```

### 5. Моніторинг стану сервісів та метрики Prometheus (`backend/realtime/monitoring.py`)

```python
def health_check_view(request):
    checks = {'database': 'ok', 'redis': 'ok'}
    status_code = 200
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1;')
    except Exception as exc:
        checks['database'] = f'error: {exc}'
        status_code = 503
    try:
        get_redis_connection('default').ping()
    except Exception as exc:
        checks['redis'] = f'error: {exc}'
        status_code = 503
    return JsonResponse(
        {'status': 'healthy' if status_code == 200 else 'unhealthy', 'checks': checks},
        status=status_code,
    )


def metrics_view(request):
    WS_ONLINE_USERS.set(get_redis_connection('default').scard('kinemio:online_users'))
    return HttpResponse(generate_latest(), content_type=CONTENT_TYPE_LATEST)
```

## Скріншоти

### 1. Групова розсилка сповіщень (`202 Accepted`) та виконання фонової задачі в Celery
![Broadcast 202](screenshots/lab3/celery-broadcast-202.png)
![Celery Worker Logs](screenshots/lab3/celery-worker-logs.png)

### 2. Аналіз запиту `EXPLAIN ANALYZE` до (`Seq Scan`) та після індексування (`Index Scan`)
![EXPLAIN Before](screenshots/lab3/explain-before.png)
![EXPLAIN After](screenshots/lab3/explain-after.png)

### 3. Ключі кешування в Redis (`redis-cli -n 1 KEYS "*"`)
![Redis Keys](screenshots/lab3/redis-cache-keys.png)

### 4. Моніторинг стану (`GET /health/`) та метрики Prometheus (`GET /metrics/`)
![Health Check](screenshots/lab3/health-check.png)
![Prometheus Metrics](screenshots/lab3/prometheus-metrics.png)

### 5. Результати виконання автоматичних тестів (`11 tests — OK`)
![Tests Output](screenshots/lab3/tests-passed.png)

## Висновки

У ході виконання лабораторної роботи №3 backend-частину проєкту **KINEMIO** переведено на ASGI-архітектуру з підтримкою WebSocket (JWT-автентифікація, кімнати, presence, rate limiting, відновлення пропущених подій `sync_missed`) та інтегровано асинхронну чергу задач Celery для пакетної розсилки сповіщень. Оптимізовано взаємодію з PostgreSQL за допомогою складених індексів, SQL View, пулу з'єднань та усунення N+1, розширено кешування в Redis із сигнальною інвалідацією, додано моніторинг `/health/` і `/metrics/` (Prometheus), документацію WebSocket API та конфігурацію для розгортання на хостингу.

**Самооцінка:** 5 (Відмінно)

**Обґрунтування:** виконано всі вимоги 3-го рівня складності з адаптацією під стек Django/DRF/Daphne/Channels/Celery — реалізовано real-time комунікацію, фонову обробку сповіщень, оптимізацію БД із замірами `EXPLAIN ANALYZE`, кешування з інвалідацією, моніторинг Prometheus, документацію протоколу, конфігурацію деплою та 11 успішних автотестів.