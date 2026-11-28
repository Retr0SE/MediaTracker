import logging
from celery import shared_task
from .models import Notification
from .services import send_batch_notifications

logger = logging.getLogger(__name__)

@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={'max_retries': 3}
)
def send_batch_notifications_task(
    self,
    user_ids: list[int],
    title: str,
    message:str,
    notif_type: str = Notification.Type.SYSTEM,
    priority: str = Notification.Priority.NORMAL,
    payload: dict | None = None,
    batch_size: int = 100,
) -> dict:
    total_sent = 0
    for i in range(0, len(user_ids), batch_size):
        chunk = user_ids[i:i + batch_size]
        total_sent += send_batch_notifications(
            user_ids = chunk,
            title=title,
            message=message,
            notif_type=notif_type,
            priority=priority,
            payload=payload,
        )

    logger.info("Batch mailing complete: %s notifications sent", total_sent)
    return {'sent': total_sent} 