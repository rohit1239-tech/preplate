from django.conf import settings
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.serializers import (
    SendOTPSerializer,
    UserSerializer,
    VerifyOTPSerializer,
)
from apps.accounts.services import OTPAuthService


class SendOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=SendOTPSerializer,
        responses=inline_serializer(
            "OTPSent", fields={"detail": serializers.CharField()}
        ),
    )
    def post(self, request):
        serializer = SendOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        otp = OTPAuthService.send_otp(
            serializer.validated_data["phone"],
            request.META.get("REMOTE_ADDR"),
        )
        payload = {"detail": "OTP sent."}
        if settings.DEBUG:
            payload["debug_otp"] = otp
        return Response(payload, status=status.HTTP_200_OK)


class VerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=VerifyOTPSerializer,
        responses=inline_serializer(
            "Session",
            fields={
                "access": serializers.CharField(),
                "refresh": serializers.CharField(),
                "user": UserSerializer(),
            },
        ),
    )
    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = OTPAuthService.verify_otp(**serializer.validated_data)
        return Response(
            {
                "access": result["access"],
                "refresh": result["refresh"],
                "user": UserSerializer(result["user"]).data,
            }
        )


class MeView(APIView):
    serializer_class = UserSerializer

    def get(self, request):
        return Response(UserSerializer(request.user).data)
