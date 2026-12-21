import hashlib
import hmac
import json
from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.test import APIClient

from apps.cart.services import CartService
from apps.cart.tests import test_services as fixtures
from apps.orders.models import Order
from apps.orders.services import OrderStateMachine
from apps.payments.services import start_payment
from apps.payments.models import Payment


@override_settings(
    DEBUG=False,
    RAZORPAY_KEY_ID="key",
    RAZORPAY_KEY_SECRET="secret",
    RAZORPAY_WEBHOOK_SECRET="hook",
)
class PreorderTests(TestCase):
    setUp = fixtures.CartServiceTests.setUp

    def reserve(self):
        self.restaurant.prepaid_only = True
        self.restaurant.save()
        self.day = timezone.localdate() + timedelta(days=1)
        cart = CartService.initialize_cart(
            self.customer, self.restaurant, self.location, self.slot, self.day
        )
        CartService.add_item(cart, self.item, 3)
        with self.assertRaises(ValidationError):
            CartService.checkout(cart, Payment.Method.COD, self.customer)
        self.order = CartService.checkout(cart, Payment.Method.ONLINE, self.customer)
        self.api = APIClient()
        self.api.force_authenticate(self.customer)
        self.url = f"/api/v1/orders/{self.order.pk}/"
        self.board = f"/api/v1/orders/kitchen/?date={self.day}"
        self.assertNotIn("delivery_pin", self.api.get(self.url).json())

    def capture(self, amount=36000, secret=b"hook"):
        body = json.dumps(
            {
                "event": "payment.captured",
                "payload": {
                    "payment": {
                        "entity": {
                            "id": "pay_1",
                            "order_id": "order_1",
                            "status": "captured",
                            "amount": amount,
                            "currency": "INR",
                        }
                    }
                },
            }
        ).encode()
        signature = hmac.new(secret, body, hashlib.sha256).hexdigest()
        return APIClient().post(
            "/api/v1/payments/webhook/",
            body,
            content_type="application/json",
            HTTP_X_RAZORPAY_SIGNATURE=signature,
        )

    @patch("apps.payments.services.create_gateway_order", return_value="order_1")
    def test_verified_capture_drives_kitchen_and_pin(self, create):
        self.reserve()
        for _ in range(2):
            self.assertEqual(
                self.api.post(self.url + "payment/").json()["amount"], 36000
            )
        create.assert_called_once()
        self.assertEqual(self.api.get(self.board).status_code, 403)
        with self.assertRaises(PermissionDenied):
            start_payment(self.order, self.customer, True)
        with self.assertRaises(ValidationError):
            OrderStateMachine.transition(self.order, Order.Status.CONFIRMED, self.owner)
        self.api.force_authenticate(self.owner)
        self.assertEqual(self.api.get(self.board).json()[0]["pending"], 1)
        self.assertEqual(self.capture(secret=b"wrong").status_code, 403)
        self.assertEqual(self.capture(1).status_code, 400)
        self.assertEqual(self.api.get(self.board).json()[0]["confirmed"], 0)
        for _ in range(2):
            self.assertEqual(self.capture().status_code, 204)
        group = self.api.get(self.board).json()[0]
        self.assertEqual(group["dishes"], {"Thali": 3})
        self.assertEqual(group["confirmed"], 1)
        self.assertNotIn("delivery_pin", group["orders"][0])
        self.assertEqual(self.order.history.filter(to_status="CONFIRMED").count(), 1)
        self.api.force_authenticate(self.customer)
        self.assertEqual(
            self.api.get(self.url).json()["delivery_pin"], self.order.delivery_pin
        )
        for status in ["PREPARING", "OUT_FOR_DELIVERY", "REACHED"]:
            OrderStateMachine.transition(self.order, status, self.owner)
        OrderStateMachine.verify_pin(self.order, self.order.delivery_pin, self.owner)
        self.assertEqual(
            Payment.objects.get(order=self.order).external_reference, "pay_1"
        )

    @patch("apps.payments.services.create_gateway_order", return_value="order_1")
    def test_late_payment_requires_refund(self, create):
        self.reserve()
        start_payment(self.order, self.customer)
        Order.objects.filter(pk=self.order.pk).update(
            created_at=timezone.now() - timedelta(minutes=11)
        )
        self.assertEqual(self.capture().status_code, 204)
        self.api.force_authenticate(self.owner)
        group = self.api.get(self.board).json()[0]
        self.assertEqual(group["confirmed"], 0)
        self.assertEqual(group["orders"][0]["state"], "refund")

    @override_settings(DEBUG=True, DEMO_PAYMENTS=True, RAZORPAY_KEY_ID="")
    def test_whole_service_is_counted_and_other_owners_are_excluded(self):
        self.location.capacity_per_slot = 40
        self.location.save()
        self.reserve()
        start_payment(self.order, self.customer, True)
        for _ in range(21):
            cart = CartService.initialize_cart(
                self.customer, self.restaurant, self.location, self.slot, self.day
            )
            CartService.add_item(cart, self.item, 2)
            order = CartService.checkout(cart, Payment.Method.ONLINE, self.customer)
            start_payment(order, self.customer, True)
        self.api.force_authenticate(self.owner)
        group = self.api.get(self.board).json()[0]
        self.assertEqual(group["confirmed"], 22)
        self.assertEqual(group["dishes"], {"Thali": 45})
        other = type(self.owner).objects.create_user(
            phone="9000000099", role="RESTAURANT_ADMIN"
        )
        self.api.force_authenticate(other)
        self.assertEqual(self.api.get(self.board).json(), [])

    @override_settings(DEBUG=True, DEMO_PAYMENTS=True, RAZORPAY_KEY_ID="")
    def test_expiry_releases_capacity(self):
        self.reserve()
        Order.objects.filter(pk=self.order.pk).update(
            created_at=timezone.now() - timedelta(minutes=11)
        )
        self.reserve()
        self.assertEqual(Order.objects.count(), 2)

    @override_settings(DEBUG=True, DEMO_PAYMENTS=True, RAZORPAY_KEY_ID="")
    def test_local_demo(self):
        self.reserve()
        self.assertEqual(start_payment(self.order, self.customer), {"demo": True})
        start_payment(self.order, self.customer, True)
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, "CONFIRMED")
