from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, decorators, permissions, response, viewsets

from apps.payments.services import start_payment
from apps.orders.kitchen import kitchen_board
from core.permissions.classes import IsRestaurantAdmin
from apps.orders.models import Order
from apps.orders.serializers import (
    OrderSerializer,
    OrderStatusUpdateSerializer,
    VerifyPINSerializer,
)
from apps.orders.services import OrderStateMachine


class ServiceDay(serializers.Serializer):
    date = serializers.DateField()


class PaymentRequest(serializers.Serializer):
    simulate = serializers.BooleanField(default=False)


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Order.objects.none()
        qs = Order.objects.select_related(
            "customer", "payment", "restaurant", "delivery_location", "slot"
        ).prefetch_related("items")
        user = self.request.user
        if user.role == "PLATFORM_ADMIN":
            return qs
        if user.role == "RESTAURANT_ADMIN":
            return qs.filter(restaurant__owner=user)
        return qs.filter(customer=user)

    @extend_schema(
        parameters=[ServiceDay],
        responses={200: {"type": "array", "items": {"type": "object"}}},
    )
    @decorators.action(
        detail=False,
        methods=["get"],
        permission_classes=[IsRestaurantAdmin],
        pagination_class=None,
    )
    def kitchen(self, request):
        params = ServiceDay(data=request.query_params)
        params.is_valid(raise_exception=True)
        return response.Response(
            kitchen_board(request.user, params.validated_data["date"])
        )

    @extend_schema(request=PaymentRequest, responses=dict)
    @decorators.action(detail=True, methods=["post"])
    def payment(self, request, pk=None):
        data = PaymentRequest(data=request.data)
        data.is_valid(raise_exception=True)
        return response.Response(
            start_payment(self.get_object(), request.user, **data.validated_data)
        )

    @extend_schema(request=OrderStatusUpdateSerializer, responses=OrderSerializer)
    @decorators.action(detail=True, methods=["patch"], url_path="status")
    def update_status(self, request, pk=None):
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = OrderStateMachine.transition(
            order,
            serializer.validated_data["status"],
            request.user,
            serializer.validated_data.get("note", ""),
        )
        return response.Response(self.get_serializer(order).data)

    @extend_schema(
        request=VerifyPINSerializer,
        responses=inline_serializer(
            "VerifiedOrder",
            fields={
                "verified": serializers.BooleanField(),
                "order": OrderSerializer(),
            },
        ),
    )
    @decorators.action(detail=True, methods=["post"], url_path="verify-pin")
    def verify_pin(self, request, pk=None):
        order = self.get_object()
        serializer = VerifyPINSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = OrderStateMachine.verify_pin(
            order, serializer.validated_data["pin"], request.user
        )
        return response.Response(
            {"verified": True, "order": self.get_serializer(order).data}
        )
