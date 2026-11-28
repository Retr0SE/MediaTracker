from django.conf import settings
from django.db import models


class Notification(models.Model):
    class Type(models.TextChoices):
        NEW_FOLLOWER = 'NEW_FOLLOWER', 'Новий підписник'
        MEDIA_UPDATE = 'MEDIA_UPDATE', 'Оновлення медіа'
        SYSTEM = 'SYSTEM', 'Системне сповіщення'


    class Priority(models.TextChoices):
        LOW = 'LOW', 'Низький'
        NORMAL = 'NORMAL', 'Звичайний'
        HIGH = 'HIGH', 'Високий'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    type = models.CharField(max_length=30, choices=Type.choices, default=Type.SYSTEM)
    priority= models.CharField(max_length=10, choices=Priority.choices, default=Priority.NORMAL)
    title = models.CharField(max_length=200)
    message = models.TextField()
    payload = models.JSONField(default=dict, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read', '-created_at'], name='notif_user_read_inx')

        ]

    def __str__(self):
        return f'[{self.priority}] {self.user.username}: {self.title}'

class RealtimeEvent(models.Model):
    room = models.CharField(max_length=100, db_index=True)
    event = models.CharField(max_length=100)
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']
        indexes = [
            models.Index(fields=['room', 'id'], name='rt_event_room_id_idx')
        ]