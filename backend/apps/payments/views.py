from drf_spectacular.utils import extend_schema
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.services import process_webhook


class CaptureWebhook(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    @extend_schema(request=dict, responses={204: None})
    def post(self, request):
        process_webhook(request.body, request.headers.get("X-Razorpay-Signature", ""))
        return Response(status=204)
