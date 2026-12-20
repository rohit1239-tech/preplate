import json
from unittest.mock import patch

from asgiref.testing import ApplicationCommunicator
from channels.layers import get_channel_layer
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from apps.accounts.models import User
from apps.orders.consumers import OrderConsumer


class LoginTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.phone = "9999990100"

    @override_settings(DEBUG=False, OTP_SMS_URL="", OTP_SMS_TOKEN="")
    def test_missing_gateway_does_not_report_success(self):
        result = self.client.post("/api/v1/auth/otp/send/", {"phone": self.phone})
        self.assertEqual(result.status_code, 503)
        self.assertIsNone(cache.get(f"otp:value:{self.phone}"))

    @override_settings(
        DEBUG=False, OTP_SMS_URL="https://sms.example", OTP_SMS_TOKEN="test"
    )
    @patch("apps.accounts.services.urlopen")
    def test_code_sent_once_and_never_returned(self, send):
        result = self.client.post("/api/v1/auth/otp/send/", {"phone": self.phone})
        self.assertEqual(result.status_code, 200)
        self.assertNotIn("debug_otp", result.json())
        send.assert_called_once()
        payload = json.loads(send.call_args.args[0].data)
        self.assertEqual(payload["phone"], self.phone)
        url = "/api/v1/auth/otp/verify/"
        self.assertEqual(self.client.post(url, payload).status_code, 200)
        self.assertEqual(self.client.post(url, payload).status_code, 400)


class OrderSocketTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(phone="9999990101")
        self.token = str(AccessToken.for_user(self.user))

    async def test_order_stream(self):
        socket = ApplicationCommunicator(
            OrderConsumer.as_asgi(),
            {
                "type": "websocket",
                "subprotocols": ["preplate", self.token],
            },
        )
        await socket.send_input({"type": "websocket.connect"})
        self.assertEqual((await socket.receive_output())["type"], "websocket.accept")
        await get_channel_layer().group_send(
            f"user_{self.user.pk}",
            {"type": "order_status_update", "payload": {"status": "REACHED"}},
        )
        message = await socket.receive_output()
        self.assertEqual(json.loads(message["text"]), {"status": "REACHED"})
        await socket.send_input({"type": "websocket.disconnect", "code": 1000})
        await socket.wait()

    async def test_invalid_token_rejected(self):
        socket = ApplicationCommunicator(
            OrderConsumer.as_asgi(),
            {
                "type": "websocket",
                "subprotocols": ["preplate", "invalid"],
            },
        )
        await socket.send_input({"type": "websocket.connect"})
        self.assertEqual((await socket.receive_output())["type"], "websocket.close")
        await socket.send_input({"type": "websocket.disconnect", "code": 1000})
        await socket.wait()
