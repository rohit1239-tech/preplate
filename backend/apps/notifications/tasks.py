from celery import shared_task

from apps.notifications.models import Notification
from apps.orders.models import Order


@shared_task
def order_status_notification_task(order_id: str, status: str | None = None) -> None:
    order = Order.objects.select_related("customer").get(id=order_id)
    status = status or order.status
    Notification.objects.create(
        user=order.customer,
        title=f"Order {status.replace('_', ' ').title()}",
        message=f"Your order {order.order_number} is now {status}.",
        type="ORDER_STATUS",
    )


@shared_task
def send_push_notification_task(notification_id: str) -> None:
    return None
