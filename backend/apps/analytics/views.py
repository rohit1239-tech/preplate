from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order
from apps.restaurants.models import Restaurant


class AnalyticsSerializer(serializers.Serializer):
    orders_today = serializers.IntegerField()
    revenue_today = serializers.FloatField()
    orders_by_status = serializers.ListField(child=serializers.DictField())
    approved_restaurants = serializers.IntegerField(required=False)
    pending_orders = serializers.IntegerField(required=False)


class PlatformAnalyticsView(APIView):
    serializer_class = AnalyticsSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != "PLATFORM_ADMIN":
            self.permission_denied(request)
        today = timezone.localdate()
        today_orders = Order.objects.filter(delivery_date=today)
        return Response(
            {
                "approved_restaurants": Restaurant.objects.filter(
                    status=Restaurant.Status.APPROVED
                ).count(),
                "orders_today": today_orders.count(),
                "revenue_today": today_orders.filter(
                    payment_status=Order.PaymentStatus.SUCCESS
                )
                .exclude(status=Order.Status.CANCELLED)
                .aggregate(total=Sum("total"))["total"]
                or 0,
                "orders_by_status": list(
                    today_orders.values("status").annotate(count=Count("id"))
                ),
            }
        )


class RestaurantAnalyticsView(APIView):
    serializer_class = AnalyticsSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != "RESTAURANT_ADMIN":
            self.permission_denied(request)
        today = timezone.localdate()
        today_orders = Order.objects.filter(
            restaurant__owner=request.user, delivery_date=today
        )
        return Response(
            {
                "orders_today": today_orders.count(),
                "revenue_today": today_orders.filter(
                    payment_status=Order.PaymentStatus.SUCCESS
                )
                .exclude(status=Order.Status.CANCELLED)
                .aggregate(total=Sum("total"))["total"]
                or 0,
                "orders_by_status": list(
                    today_orders.values("status").annotate(count=Count("id"))
                ),
                "pending_orders": today_orders.filter(
                    status=Order.Status.PLACED
                ).count(),
            }
        )
