import logging
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.contrib.auth import get_user_model
from .models import Notification, RealtimeEvent

logger = logging.getLogger(__name__)
User = get_user_model()

def publish_event(room: str, event: str, data: dict) -> RealtimeEvent:
    rt_event = RealtimeEvent.objects.create(room=room, event=event, data=data)
    channel_layer = get_channel_layer()
    if channel_layer:
        try:
            async_to_sync(channel_layer.group_send)(
                room,
                {
                    'type': 'broadcast.event',
                    'event': event,
                    'data': {**data, 'event_id': rt_event.id},
                },
            )
        except Exception as exc:
            logger.warning('Failed to send WS event %s to %s: %s', event, room, exc)

    return rt_event

def send_notification(
        user_id: int,
        title: str,
        message: str,
        notif_type: str = Notification.Type.SYSTEM,
        priority: str = Notification.Priority.NORMAL,
        payload: dict | None = None,
) -> Notification:
    notification = Notification.objects.create(
        user_id=user_id,
        type=notif_type,
        priority=priority,
        title=title, 
        message=message,
        payload=payload or {},
    )
    publish_event(
        room=f'user_{user_id}',
        event='notification.created',
        data={
            'id':notification.id,
            'type': notification.type,
            'priority': notification.priority,
            'title': notification.title,
            'message': notification.message, 
            'payload': notification.payload,
            'is_read': notification.is_read,
            'created_at': notification.created_at.isoformat(),
        },
    )
    return notification

def send_batch_notifications(
        user_ids: list[int],
        title: str,
        message: str,
        notif_type: str = Notification.Type.SYSTEM,
        priority: str = Notification.Priority.NORMAL,
        payload: dict | None = None,
) -> int:
    payload = payload or {}
    notifications = Notification.objects.bulk_create([
        Notification(
            user_id=uid,
            type=notif_type,
            priority=priority,
            title=title,
            message=message,
            payload=payload,
        )
        for uid in user_ids
    ])

    for n in notifications:
        publish_event(
            room=f'user_{n.user_id}',
            event='notification.created',
            data={
                'id': n.id, 
                'type': n.type,
                'priority': n.priority,
                'title': n.title,
                'message': n.message,
                'payload': n.payload,
                'is_read': n.is_read,
                'created_at': n.created_at.isoformat(),
            }
        )

    return len(notifications)