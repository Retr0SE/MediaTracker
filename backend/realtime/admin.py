from django.contrib import admin
from .models import Notification, RealtimeEvent

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'priority', 'title', 'is_read', 'created_at')
    list_filter = ('type', 'priority', 'is_read')


@admin.register(RealtimeEvent)
class RealtimeEventAdmin(admin.ModelAdmin):
    list_display = ('id', 'room', 'event', 'created_at')
    list_filter = ('event',)