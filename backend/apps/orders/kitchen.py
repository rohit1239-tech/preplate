from collections import Counter
from datetime import date
from django.utils import timezone
from apps.accounts.models import User
from apps.orders.models import Order
from apps.payments.models import Payment
from apps.payments.services import deadline
from apps.slots.models import DeliverySlot


def kitchen_board(owner: User, day: date) -> list[dict]:
    """Count each paid order once and sum dish quantities separately for each service."""
    now = timezone.localtime()
    slots = (
        DeliverySlot.objects.filter(restaurant__owner=owner)
        .select_related("restaurant")
        .order_by(
            "-restaurant__prepaid_only", "restaurant__name", "delivery_start_time"
        )
    )
    groups = {}
    for slot in slots:
        groups[slot.pk] = {
            "id": slot.pk,
            "restaurant": slot.restaurant.name,
            "name": slot.name,
            "cutoff": slot.cutoff_time,
            "start": slot.delivery_start_time,
            "end": slot.delivery_end_time,
            "closed": not slot.restaurant.is_active
            or not slot.is_active
            or day < now.date()
            or (day == now.date() and now.time() >= slot.cutoff_time),
            "confirmed": 0,
            "pending": 0,
            "cash": 0,
            "dishes": Counter(),
            "orders": [],
        }
    orders = (
        Order.objects.filter(
            restaurant__owner=owner, delivery_date=day, slot_id__in=groups
        )
        .select_related("payment", "slot", "delivery_location")
        .prefetch_related("items")
    )
    for order in orders:
        group = groups[order.slot_id]
        online = order.payment.method != Payment.Method.COD
        paid = order.payment.status == Payment.Status.SUCCESS
        if order.status == Order.Status.CANCELLED:
            if not paid:
                continue
            state = "refund"
        elif not online:
            state = "cash"
            group["cash"] += 1
        elif not paid or order.status == Order.Status.PLACED:
            if now < deadline(order):
                group["pending"] += 1
            continue
        else:
            state = "confirmed"
            group["confirmed"] += 1
            for item in order.items.all():
                group["dishes"][item.name] += item.quantity
        group["orders"].append(
            {
                "id": order.id,
                "number": order.order_number,
                "pickup": order.delivery_location.name,
                "status": order.status,
                "state": state,
                "total": str(order.total),
                "reference": (
                    order.payment.external_reference if state == "refund" else ""
                ),
                "items": [
                    {"name": item.name, "quantity": item.quantity}
                    for item in order.items.all()
                ],
            }
        )
    return list(groups.values())
