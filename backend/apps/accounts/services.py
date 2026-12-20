import json
import secrets
from urllib.request import Request, urlopen

from django.conf import settings
from django.core.cache import cache
from rest_framework.exceptions import (
    APIException,
    PermissionDenied,
    Throttled,
    ValidationError,
)
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User


class SMSUnavailable(APIException):
    status_code = 503
    default_detail = "SMS delivery is unavailable. Please try again later."


def deliver_sms(phone: str, otp: str) -> None:
    """Submit a code to the configured HTTPS SMS gateway."""
    if not settings.OTP_SMS_URL.startswith("https://") or not settings.OTP_SMS_TOKEN:
        raise SMSUnavailable()
    request = Request(
        settings.OTP_SMS_URL,
        data=json.dumps({"phone": phone, "otp": otp}).encode(),
        headers={
            "Authorization": f"Bearer {settings.OTP_SMS_TOKEN}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urlopen(request, timeout=5):
            pass
    except OSError as exc:
        raise SMSUnavailable() from exc


class OTPAuthService:
    """Issue single-use codes and resolve privileges from stored accounts."""

    otp_ttl_seconds = 300
    phone_limit = 3
    ip_limit = 10

    @classmethod
    def send_otp(cls, phone: str, ip_address: str | None = None) -> str:
        phone_key = f"otp:send:phone:{phone}"
        ip_key = f"otp:send:ip:{ip_address or 'unknown'}"
        cls._increment_or_throttle(phone_key, cls.phone_limit, 300)
        cls._increment_or_throttle(ip_key, cls.ip_limit, 3600)

        otp = f"{secrets.randbelow(1000000):06d}"
        if getattr(settings, "DEBUG", False):
            otp = "123456"
        else:
            deliver_sms(phone, otp)
        cache.set(f"otp:value:{phone}", otp, cls.otp_ttl_seconds)
        return otp

    @classmethod
    def verify_otp(cls, phone: str, otp: str) -> dict:
        failed_key = f"otp:failed:{phone}"
        if int(cache.get(failed_key, 0)) >= 5:
            raise Throttled(detail="Too many failed OTP attempts. Try again later.")
        expected = cache.get(f"otp:value:{phone}")
        if not expected or expected != otp:
            cls._increment_or_throttle(failed_key, 5, 3600)
            raise ValidationError("Invalid or expired OTP.")

        if not cache.delete(f"otp:value:{phone}"):
            raise ValidationError("Invalid or expired OTP.")
        cache.delete(failed_key)
        user, _ = User.objects.get_or_create(phone=phone)
        if not user.is_active:
            raise PermissionDenied("Account is inactive.")
        refresh = RefreshToken.for_user(user)
        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": user,
        }

    @staticmethod
    def _increment_or_throttle(key: str, limit: int, ttl: int) -> None:
        if cache.add(key, 1, ttl):
            return
        if cache.incr(key) > limit:
            raise Throttled(detail="Rate limit exceeded.")
