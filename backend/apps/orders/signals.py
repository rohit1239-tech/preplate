from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.notifications.tasks import order_status_notification_task
from apps.orders.models import Order


@receiver(post_save, sender=Order)
def publish_order_status(sender, instance: Order, created: bool, **kwargs):
    fields = kwargs.get("update_fields")
    if created:
        transaction.on_commit(
            lambda: broadcast(instance, Order.Status.PLACED), robust=True
        )
        return
    if fields is not None and "status" not in fields:
        return
    status = instance.status
    transaction.on_commit(lambda: broadcast(instance, status), robust=True)
    transaction.on_commit(
        lambda: order_status_notification_task.delay(str(instance.id), status),
        robust=True,
    )


def broadcast(instance: Order, status: str) -> None:
    """Refresh customer and owner views after commit."""
    channel_layer = get_channel_layer()
    if channel_layer:
        for recipient in {instance.customer_id, instance.restaurant.owner_id}:
            async_to_sync(channel_layer.group_send)(
                f"user_{recipient}",
                {
                    "type": "order_status_update",
                    "payload": {
                        "type": "order_status_update",
                        "order_id": str(instance.id),
                        "order_number": instance.order_number,
                        "status": status,
                    },
                },
            )
