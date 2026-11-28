from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver
from tracker.models import MediaItem, UserMedia
from users.models import Friendship
from .models import Notification
from .services import publish_event, send_notification


@receiver(post_save, sender=Friendship)
def on_friendship_created(sender, instance, created, **kwargs):
    if not created:
        return
    send_notification(
        user_id=instance.following_id,
        title='New subscriber',
        message=f'User {instance.follower.username} has followed you.',
        notif_type=Notification.Type.NEW_FOLLOWER,
        priority=Notification.Priority.NORMAL,
        payload={
            'follower_id': instance.follower_id,
            'follower_username': instance.follower.username,
        },
    )

@receiver(post_save, sender=UserMedia)
def on_user_media_saved(sender, instance, created, **kwargs):
    media_id = getattr(instance, 'media_item_id', None) or getattr(instance, 'media_id', None)
    event_name = 'user_media.created' if created else 'user_media.updated'
    data = {
        'id': instance.id,
        'user_id': instance.user_id,
        'media_id': media_id,
        'status': getattr(instance, 'status', None),
        'rating': getattr(instance, 'rating', None), 
    }
    publish_event(f'user_{instance.user_id}', event_name, data)
    if media_id:
        publish_event(f'media_{media_id}', event_name, data)


@receiver(post_delete, sender=UserMedia)
def on_user_media_deleted(sender, instance, **kwargs):
    media_id = getattr(instance, 'media_item_id', None) or getattr(instance, media_id, None)
    data = {'id': instance.id, 'user_id': instance.user_id, 'media_id': media_id}
    publish_event(f'user_{instance.user_id}', 'user_media_deleted', data)
    if media_id:
        publish_event(f'media_{media_id}', 'user_media.deleted', data)


@receiver(post_save, sender=MediaItem)
def on_media_item_saved(sender, instance, created, **kwargs):
    event_name = 'catalog.created' if created else 'catalog.updated'
    publish_event(
        'catalog',
        event_name,
        {'id': instance.id, 'title': getattr(instance, 'title', str(instance))},
    )