from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from users.permissions import IsAdmin
from .models import Notification
from .serializers import BroadcastNotificationSerializer, NotificationSerializer
from .tasks import send_batch_notifications_task

User = get_user_model()


@extend_schema(tags=['Notifications'], summary='Список сповіщень поточного користувача')
class NotificationListAPIView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['type', 'priority', 'is_read']

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


@extend_schema(
    tags=['Notifications'],
    summary='Позначити сповіщення прочитаним',
    request=None,
    responses={200: NotificationSerializer},
)
class NotificationMarkReadAPIView(APIView):
    permission_classes = [IsAuthenticated]
    def patch(self, request, notification_id):
        notif = get_object_or_404(Notification, id=notification_id, user=request.user)
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response(NotificationSerializer(notif).data)


@extend_schema(
    tags=['Notifications'],
    summary='Позначити всі сповіщення прочитаними',
    request=None,
)
class NotificationMarkAllReadAPIView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        updated = Notification.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'updated': updated})


@extend_schema(tags=['Notifications'], summary='Вмдалити сповізення')
class NotificationDeleteAPIView(generics.DestroyAPIView):
    permission_classes = [IsAuthenticated]
    lookup_url_kwarg = 'notification_id'

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


@extend_schema(
    tags=['Notifications'],
    summary='Групова розсилка сповіщень через чергу Celery',
    request=BroadcastNotificationSerializer,
)
class NotificationBroadcastAPIView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        serializer = BroadcastNotificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user_ids = data.get('user_ids') or list(
            User.objects.filter(is_active=True).values_list('id', flat=True)
        )
        task = send_batch_notifications_task.delay(
            user_ids=user_ids,
            title=data['title'],
            message=['message'],
            priority=data['priority'],
        )
        return Response({'status': 'queued', 'task_id': task.id, 'recipients_count': len(user_ids)}, status=status.HTTP_202_ACCEPTED)
