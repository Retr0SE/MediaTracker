from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model= Notification
        fields = ('id', 'type', 'priority', 'title', 'message', 'payload', 'is_read', 'created_at')
        read_only_fields = ('id', 'type', 'priority', 'title', 'message', 'payload', 'created_at')


class BroadcastNotificationSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    message = serializers.CharField()
    priority = serializers.ChoiceField(
        choices=Notification.Priority.choices,
        default=Notification.Priority.NORMAL
    )
    user_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        help_text='List of user IDs. If not provided, the message is sent to all active users.'
    )