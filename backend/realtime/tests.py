from unittest.mock import MagicMock, patch

from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TransactionTestCase, override_settings
from django.urls import reverse 
from django_redis import get_redis_connection
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from config.asgi import application
from realtime.models import Notification, RealtimeEvent
from realtime.tasks import send_batch_notifications_task
from tracker.models import MediaItem, UserMedia

User = get_user_model()

TEST_CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels.layers.InMemoryChannelLayer'
    }
}


def create_test_user(username, password='StrongPassword123!', is_admin=False):
    kwargs = {
        'username': username,
        'email': f'{username}@example.com',
        'password': password,
    }
    if is_admin:
        kwargs['is_staff']= True
        kwargs['is_superuser'] = True
        if any(field.name == 'role' for field in User._meta.fields):
            kwargs['role'] = 'ADMIN'
    return User.objects.create_user(**kwargs)


@override_settings(CHANNEL_LAYERS=TEST_CHANNEL_LAYERS)
class WebSocketTests(TransactionTestCase):
    def setUp(self):
        self.user = create_test_user('ws_user')
        self.token = str(AccessToken.for_user(self.user))
        self._clear_ws_redis_keys()

    def tearDown(self):
        self._clear_ws_redis_keys()

    def _clear_ws_redis_keys(self):
        redis_conn = get_redis_connection('default')
        redis_conn.delete(f'kinemio:ws_rl:{self.user.id}')
        redis_conn.srem('kinemio:online_users', self.user.id)

    async def _receive_until(self, communicator, expected_event, max_messages=5):
        for _ in range(max_messages):
            message = await communicator.receive_json_from(timeout=3)
            if message.get('event') == expected_event:
                return message
        self.fail(f'Event "{expected_event}" was not received within {max_messages} messages')

    async def test_ws_reject_without_token(self):
        communicator = WebsocketCommunicator(application, '/ws/kinemio/')
        connected, _ = await communicator.connect()
        self.assertFalse(connected)

    async def test_ws_reject_invalid_token(self):
        communicator = WebsocketCommunicator(application, '/ws/kinemio/?token=invalid.jwt.token')
        connected, _ = await communicator.connect()
        self.assertFalse(connected)

    async def test_ws_connected_ping_and_rooms(self):
        communicator = WebsocketCommunicator(application, f'/ws/kinemio/?token={self.token}')
        connected, _ = await communicator.connect()
        self.assertTrue(connected)

        ready = await self._receive_until(communicator, 'connection.ready')
        self.assertEqual(ready['event'], 'connection.ready')

        await communicator.send_json_to({'action': 'ping'})
        pong = await self._receive_until(communicator, 'pong')
        self.assertEqual(pong['event'], 'pong')

        await communicator.send_json_to({'action': 'room.join', 'room': 'catalog'})
        joined = await self._receive_until(communicator, 'room.joined')
        self.assertEqual(joined['data']['room'], 'catalog')

        await communicator.send_json_to({'action': 'room.join', 'rooms': 'user_99999'})
        error = await self._receive_until(communicator, 'error')
        self.assertEqual(error['event'], 'error')

        await communicator.disconnect()

    async def test_ws_sync_missed_events(self):
        await RealtimeEvent.objects.acreate(
            room='catalog',
            event='catalog.created',
            data={'title': 'Dune'}
        )

        communicator = WebsocketCommunicator(application, f'/ws/kinemio/?token={self.token}')
        connected, _ = await communicator.connect()
        self.assertTrue(connected)
        await self._receive_until(communicator, 'connection.ready')

        await communicator.send_json_to({
            'action': 'sync_missed',
            'last_event_id': 0,
            'rooms': ['catalog'],
        })
        synced = await self._receive_until(communicator, 'sync.missed')
        self.assertGreaterEqual(synced['data']['count'], 1)
        self.assertEqual(synced['data']['events'][-1]['event'], 'catalog.created')

        await communicator.disconnect()

    async def test_ws_rate_limit(self):
        communicator = WebsocketCommunicator(application, f'/ws/kinemio/?token={self.token}')
        connected, _ = await communicator.connect()
        self.assertTrue(connected)
        await self._receive_until(communicator, 'connection.ready')

        got_rate_limit = False
        for _ in range(25):
            await communicator.send_json_to({'action': 'ping'})
            msg = await communicator.receive_json_from(timeout=3)
            if msg.get('event') == 'error' and 'RATE_LIMITED' in str(msg):
                got_rate_limit = True
                break

        self.assertTrue(got_rate_limit, 'Rate Limiting did not trigger after the limit was exceeded.')
        await communicator.disconnect()


@override_settings(CHANNEL_LAYERS=TEST_CHANNEL_LAYERS)
class RealtimeApiMonitoringAndCacheTests(TransactionTestCase):
    def setUp(self):
        cache.clear()
        self.user = create_test_user('regular_user')
        self.admin = create_test_user('admin_user', is_admin=True)
        self.client = APIClient()

    def test_health_endpoint(self):
        response = self.client.get(reverse('health-check'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()['status'], 'healthy')
        self.assertEqual(response.json()['checks']['database'], 'ok')
        self.assertEqual(response.json()['checks']['redis'], 'ok')

    def test_metrics_endpoint(self):
        response = self.client.get(reverse('prometheus-metrics'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        content = response.content.decode('utf-8')
        self.assertIn('kinemio_ws_online_users', content)

    def test_broadcast_forbidden_for_regular_user(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            '/api/notifications/broadcast/',
            {'title': 'Test', 'message': 'Denied', 'priority': 'NORMAL'},
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    @patch('realtime.views.send_batch_notifications_task.delay')
    def test_broadcast_queues_celery_task_for_admin(self, mock_delay):
        mock_delay.return_value = MagicMock(id='test-task-uuid-123')
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            '/api/notifications/broadcast/',
            {'title': 'News', 'message': 'Scheduled update', 'priority': 'HIGH'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertEqual(response.json()['status'], 'queued')
        self.assertEqual(response.json()['task_id'], 'test-task-uuid-123')
        mock_delay.assert_called_once()

    def test_celery_batch_task_creates_notification(self):
        result = send_batch_notifications_task.apply(
            kwargs={
                'user_ids': [self.user.id, self.admin.id],
                'title': 'Batch-test',
                'message': 'Created through Celery task',
                'priority': Notification.Priority.HIGH,
            }
        ).get()

        self.assertEqual(result['sent'], 2)
        self.assertEqual(Notification.objects.filter(title='Batch-test').count(), 2)

        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/notifications/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_media_stats_view_and_redis_cache_invalidation(self):
        media = MediaItem.objects.create(title='Interstellar', media_type='movie', release_year='2014')
        user_media = UserMedia.objects.create(
            user=self.user,
            media_item=media,
            status='completed',
            score=10,
        )

        self.client.force_authenticate(user=self.user)
        url = reverse('media-stats-top')

        res1 = self.client.get(url)
        self.assertEqual(res1.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(cache.get('media_stats_top'))
        self.assertEqual(res1.json()[0]['title'], 'Interstellar')

        user_media.score = 9
        user_media.save()
        self.assertIsNone(cache.get('media_stats_top'))