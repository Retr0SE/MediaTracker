from asgiref.sync import sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django_redis import get_redis_connection
from channels.db import database_sync_to_async

ONLINE_USERS_KEY = 'kinemio:online_users'
WS_RATE_LIMIT = 20
WS_RATE_WINDOW = 10

@sync_to_async
def mark_user_online(user_id: int) -> bool:
    redis = get_redis_connection('default')
    count = redis.incr(f'kinemio:ws_conn:{user_id}')
    redis.expire(f'kinemio:ws_conn:{user_id}', 3600)
    redis.sadd(ONLINE_USERS_KEY, user_id)
    return count == 1

@sync_to_async
def mark_user_offline(user_id: int):
    redis = get_redis_connection('default')
    count = redis.decr(f'kinemio:ws_conn:{user_id}')
    if count <= 0:
        redis.delete(f'kinemio:ws_conn:{user_id}')
        redis.srem(ONLINE_USERS_KEY, user_id)
        return True
    return False

@sync_to_async
def get_online_user_ids() -> list[int]:
    redis = get_redis_connection('default')
    return [int(uid) for uid in redis.smembers(ONLINE_USERS_KEY)]

@sync_to_async
def is_ws_rate_limited(user_id: int) -> bool:
    redis = get_redis_connection('default')
    key = f'kinemio:ws_rl:{user_id}'
    current = redis.incr(key)
    if current == 1:
        redis.expire(key, WS_RATE_WINDOW)
    return current > WS_RATE_LIMIT

@database_sync_to_async
def get_missed_events(last_event_id: int, rooms: list[str]) -> list[dict]:
    from .models import RealtimeEvent
    events = RealtimeEvent.objects.filter(
        id__gt=last_event_id,
        room__in=rooms,
    ).order_by('id')[:100]
    return [
        {
            'event_id': e.id,
            'room': e.room,
            'event': e.event,
            'data': e.data,
            'created_at': e.created_at.isoformat(),
        }
        for e in events
    ]

class KinemioConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return

        self.user = user 
        self.user_group = f'user_{user.id}'
        self.joined_rooms = {self.user_group, 'presence'}

        await self.channel_layer.group_add(self.user_group, self.channel_name)
        await self.channel_layer.group_add('presence', self.channel_name)
        await self.accept()

        became_online = await mark_user_online(user.id)
        if became_online:
            await self.channel_layer.group_send(
                'presence',
                {
                    'type': 'broadcast.event',
                    'event': 'presence.update',
                    'data': {'user_id': user.id, 'username': user.username, 'online': True},
                })

        await self.send_json({
            'event': 'connection.ready', 
            'data': {
                'user_id': user.id,
                'username': user.username,
                'online_users': await get_online_user_ids(),
            }
        })

    async def disconnect(self, close_code):
        if not hasattr(self, 'user'):
            return
        for room in list(self.joined_rooms):
            await self.channel_layer.group_discard(room, self.channel_name)

        became_offline = await mark_user_offline(self.user.id)
        if became_offline:
            await self.channel_layer.group_send(
                'presence',
                {
                    'type': 'broadcast.event',
                    'event': 'presence.update',
                    'data': {'user_id': self.user.id, 'username': self.user.username, 'online': False},

                }
            )

    async def receive_json(self, content, **kwargs):
        if await is_ws_rate_limited(self.user.id):
            await self.send_json({
                'event': 'error',
                'data': {'code': 'RATE_LIMITED', 'detail': 'Too many events. Try again later.'}

            })
            return
        
        action = content.get('action')
        room = content.get('room')

        if action == 'room.join':
            if not room or not isinstance(room, str) or room.startswith('user_'):
                await self.send_json({'event': 'error', 'data': {'code': 'INVALID_ROOM', 'detail': 'Incorrect room name.'}})
                return
            await self.channel_layer.group_add(room, self.channel_name)
            self.joined_rooms.add(room)
            await self.send_json({'event': 'room.joined', 'data': {'room': room}})

        elif action == 'room.leave':
            if room in self.joined_rooms and room not in (self.user_group, 'presence'):
                await self.channel_layer.group_discard(room, self.channel_name)
                self.joined_rooms.discard(room)
            await self.send_json({'event': 'room.left', 'data': {'room': room}})

        elif action == 'ping':
            await self.send_json({'event': 'pong', 'data': {'ok': True}})

        elif action == 'sync_missed':
            last_event_id = content.get('last_event_id', 0)
            requested_rooms = content.get('rooms', [])

            if not isinstance(last_event_id, int) or last_event_id < 0:
                await self.send_json({
                    'event': 'error',
                    'data': {'code': 'INVALID_EVENT_ID', 'detail': 'last_event_id must be an integer >= 0.'}
                })
                return

            allowed_rooms = [self.user_group]
            if isinstance(requested_rooms, list):
                allowed_rooms+=[
                    r for r in requested_rooms 
                    if isinstance(r, str) and not r.startswith('user_')
                ]

            events = await get_missed_events(last_event_id, list(set(allowed_rooms)))
            await self.send_json({
                'event': 'sync.missed',
                'data': {'count' : len(events), 'events': events},
            })
        else: 
            await self.send_json({
                'event': 'error',
                'data': {'code': 'UNKNOWN_ACTION', 'detail': f'Unknown action: {action}'},

            })

    async def broadcast_event(self, message):
        await self.send_json({
            'event': message['event'],
            'data': message['data'],
        })

