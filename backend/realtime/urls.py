from django.urls import path
from .views import (
    NotificationBroadcastAPIView,
    NotificationDeleteAPIView,
    NotificationListAPIView,
    NotificationMarkAllReadAPIView,
    NotificationMarkReadAPIView,
)

urlpatterns = [
    path('', NotificationListAPIView.as_view(), name='notification-list'),
    path('read-all/', NotificationMarkAllReadAPIView.as_view(), name='notification-read-all'),
    path('broadcast/', NotificationBroadcastAPIView.as_view(), name='notification-broadcast'),
    path('<int:notification_id>/read/', NotificationMarkReadAPIView.as_view(), name='notification-mark-read'),
    path('<int:notification_id>/', NotificationDeleteAPIView.as_view(), name='notification-delete'),
]
