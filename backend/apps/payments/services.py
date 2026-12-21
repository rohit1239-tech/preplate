"""Capture prepaid orders only from authenticated provider events."""

import base64
import hashlib
import hmac
import json
from datetime import datetime, timedelta
from urllib.request import Request, urlopen

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError

from apps.accounts.models import User
from apps.delivery_locations.models import DeliveryLocation
from apps.orders.models import Order
from apps.orders.services import OrderStateMachine
from apps.payments.models import Payment


class GatewayUnavailable(APIException):
    status_code = 503
    default_detail = "Online payment is unavailable. Please try again later."


def demo_enabled() -> bool:
    """Never accept simulated payments on the live backend."""
    return settings.DEBUG and settings.DEMO_PAYMENTS and not settings.RAZORPAY_KEY_ID


def ensure_gateway() -> None:
    """Reject online checkout when a capture cannot be verified."""
    if not demo_enabled() and not all(
        (
            settings.RAZORPAY_KEY_ID,
            settings.RAZORPAY_KEY_SECRET,
            settings.RAZORPAY_WEBHOOK_SECRET,
        )
    ):
        raise GatewayUnavailable()


def deadline(order: Order) -> datetime:
    """Release a pending reservation after ten minutes or at the meal cutoff."""
    cutoff = timezone.make_aware(
        datetime.combine(order.delivery_date, order.slot.cutoff_time)
    )
    return min(cutoff, order.created_at + timedelta(minutes=10))


def create_gateway_order(payment: Payment) -> str:
    """Create an INR order with the server-calculated total in paise."""
    credentials = f"{settings.RAZORPAY_KEY_ID}:{settings.RAZORPAY_KEY_SECRET}"
    amount = int(payment.amount * 100)
    request = Request(
        "https://api.razorpay.com/v1/orders",
        data=json.dumps(
            {"amount": amount, "currency": "INR", "receipt": str(payment.pk)}
        ).encode(),
        headers={
            "Content-Type": "application/json",
            "Authorization": "Basic " + base64.b64encode(credentials.encode()).decode(),
        },
    )
    try:
        with urlopen(request, timeout=8) as result:
            payload = json.load(result)
        if (
            payload["amount"] != amount
            or payload["currency"] != "INR"
            or not payload["id"]
        ):
            raise GatewayUnavailable()
        return payload["id"]
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise GatewayUnavailable() from exc


@transaction.atomic
def start_payment(order: Order, user: User, simulate: bool = False) -> dict:
    """Reuse the same gateway order on retries. Only customers can pay their own orders."""
    if user.pk != order.customer_id:
        raise PermissionDenied()
    order = Order.objects.select_for_update().get(pk=order.pk)
    payment = Payment.objects.select_for_update().get(order=order)
    if (
        not order.restaurant.prepaid_only
        or payment.method == Payment.Method.COD
        or order.status != Order.Status.PLACED
        or payment.status != Payment.Status.PENDING
    ):
        raise ValidationError("This order is not awaiting online payment.")
    if timezone.now() >= deadline(order):
        raise ValidationError("The reservation has expired. Place a new order.")
    ensure_gateway()
    if simulate:
        if not demo_enabled() or payment.gateway_order:
            raise PermissionDenied()
        settle(order, payment, f"demo_{payment.pk}")
        return {"paid": True}
    if demo_enabled():
        return {"demo": True}
    if not payment.gateway_order:
        payment.gateway_order = create_gateway_order(payment)
        payment.save(update_fields=["gateway_order", "updated_at"])
    return {
        "key": settings.RAZORPAY_KEY_ID,
        "order_id": payment.gateway_order,
        "amount": int(payment.amount * 100),
        "currency": "INR",
    }


def settle(order: Order, payment: Payment, reference: str) -> None:
    """Settle the locked payment once. Late money must be refunded outside the kitchen queue."""
    if payment.status == Payment.Status.SUCCESS:
        if reference != payment.external_reference:
            raise ValidationError("Conflicting capture.")
        return
    # Serialize settlement with checkout when an unpaid reservation is expiring.
    DeliveryLocation.objects.select_for_update().get(pk=order.delivery_location_id)
    accepted = order.status == Order.Status.PLACED and timezone.now() < deadline(order)
    payment.external_reference = reference
    payment.status = Payment.Status.SUCCESS
    payment.save(update_fields=["external_reference", "status", "updated_at"])
    order.payment_status = Order.PaymentStatus.SUCCESS
    order.save(update_fields=["payment_status", "updated_at"])
    OrderStateMachine.record_capture(order, accepted)


@transaction.atomic
def process_webhook(body: bytes, signature: str) -> None:
    """Validate the raw webhook before mapping a captured payment to a local order."""
    secret = settings.RAZORPAY_WEBHOOK_SECRET
    if not secret or not hmac.compare_digest(
        hmac.new(secret.encode(), body, hashlib.sha256).hexdigest().encode(),
        signature.encode(),
    ):
        raise PermissionDenied("Invalid webhook signature.")
    try:
        event = json.loads(body)
        if event["event"] != "payment.captured":
            return
        entity = event["payload"]["payment"]["entity"]
        reference = entity["id"]
        gateway_order = entity["order_id"]
        if (
            not gateway_order
            or not reference
            or entity["status"] != "captured"
            or entity["currency"] != "INR"
        ):
            raise ValidationError("Invalid capture.")
        pk = Payment.objects.values_list("order_id", flat=True).get(
            gateway_order=gateway_order
        )
        order = Order.objects.select_for_update().get(pk=pk)
        payment = Payment.objects.select_for_update().get(order=order)
        if (
            entity["amount"] != int(payment.amount * 100)
            or payment.amount != order.total
            or payment.method == Payment.Method.COD
        ):
            raise ValidationError("Payment does not match order.")
    except (KeyError, TypeError, ValueError, Payment.DoesNotExist) as exc:
        raise ValidationError("Unknown or malformed payment.") from exc
    settle(order, payment, reference)
