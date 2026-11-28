from django.apps import AppConfig

class RealTimeConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'realtime'

    def ready(self):
        import realtime.signals