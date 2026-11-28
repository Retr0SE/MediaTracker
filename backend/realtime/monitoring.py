import time
from django.db import connection
from django.http import HttpResponse, JsonResponse
from django_redis import get_redis_connection
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Gauge, Histogram, generate_latest

HTTP_REQUEST_TOTAL = Counter(
    'kinemio_http_requests_total',
    'Загальна кількість HTTP-запитів',
    ['method', 'endpoint', 'status']
)

HTTP_REQUEST_DURATION = Histogram(
    'kinemio_http_request_duration_seconds',
    'Тривалість обробки HTTP-запитів у секундах',
    ['method', 'endpoint'],
    buckets=(0.01, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0),
)

WS_ONLINE_USERS = Gauge(
    'kinemio_ws_online_users',
    'Поточна кількість онлайн користувачів у WebSocket',
)

class MetricsMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path in ('/metrics/', '/health/'):
            return self.get_response(request)

        start = time.perf_counter()
        response = self.get_response(request)
        duration = time.perf_counter() - start

        endpoint = (
            request.resolver_match.route
            if getattr(request, 'resolver_match', None)
            else request.path
        )
        HTTP_REQUEST_TOTAL.labels(
            method=request.method,
            endpoint=endpoint,
            status=str(response.status_code)
        ).inc()
        HTTP_REQUEST_DURATION.labels(
            method=request.method,
            endpoint=endpoint,
        ).observe(duration)

        return response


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
        redis_conn = get_redis_connection('default')
        redis_conn.ping()
    except Exception as exc:
        checks['redis'] = f'error: {exc}'
        status_code = 503

    return JsonResponse(
        {
            'status': 'healthy' if status_code == 200 else 'unhealthy',
            'checks': checks,
        },
        status=status_code,
    )


def metrics_view(request):
    try:
        redis_conn = get_redis_connection('default')
        WS_ONLINE_USERS.set(redis_conn.scard('kinemio:online_users'))
    except Exception:
        pass

    return HttpResponse(generate_latest(), content_type=CONTENT_TYPE_LATEST)