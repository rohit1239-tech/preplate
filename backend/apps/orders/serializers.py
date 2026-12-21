from rest_framework import serializers

from apps.orders.models import Order, OrderItem, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ("id", "menu_item", "name", "quantity", "unit_price", "line_total")


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStatusHistory
        fields = ("id", "from_status", "to_status", "changed_by", "note", "created_at")


class OrderSerializer(serializers.ModelSerializer):
    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if (
            not request
            or request.user.id != instance.customer_id
            or instance.status == Order.Status.CANCELLED
            or (
                data.get("payment_method") != "COD"
                and instance.payment_status != Order.PaymentStatus.SUCCESS
            )
        ):
            data.pop("delivery_pin", None)
        return data

    payment_method = serializers.CharField(source="payment.method", read_only=True)
    restaurant_name = serializers.CharField(source="restaurant.name", read_only=True)
    pickup = serializers.CharField(source="delivery_location.name", read_only=True)
    meal = serializers.CharField(source="slot.name", read_only=True)
    cutoff = serializers.TimeField(source="slot.cutoff_time", read_only=True)
    pickup_start = serializers.TimeField(
        source="slot.delivery_start_time", read_only=True
    )
    pickup_end = serializers.TimeField(source="slot.delivery_end_time", read_only=True)
    pay_until = serializers.SerializerMethodField()

    def get_pay_until(self, instance: Order) -> str:
        from apps.payments.services import deadline

        return deadline(instance).isoformat()

    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "order_number",
            "customer",
            "restaurant",
            "delivery_location",
            "slot",
            "delivery_date",
            "status",
            "delivery_pin",
            "delivery_pin_attempts",
            "subtotal",
            "discount_amount",
            "delivery_fee",
            "total",
            "payment_status",
            "payment_method",
            "restaurant_name",
            "pickup",
            "meal",
            "cutoff",
            "pickup_start",
            "pickup_end",
            "pay_until",
            "items",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    note = serializers.CharField(required=False, allow_blank=True)


class VerifyPINSerializer(serializers.Serializer):
    pin = serializers.CharField(min_length=4, max_length=4)
