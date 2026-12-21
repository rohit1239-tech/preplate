from django.contrib import admin
from django.shortcuts import redirect
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from apps.payments.views import CaptureWebhook
from apps.cart.views import CartViewSet
from apps.delivery_locations.views import DeliveryLocationViewSet
from apps.menus.views import MenuCategoryViewSet, MenuItemViewSet
from apps.notifications.views import NotificationViewSet
from apps.orders.views import OrderViewSet
from apps.restaurants.views import RestaurantViewSet
from apps.slots.views import DeliverySlotViewSet

router = DefaultRouter()
router.register("restaurants", RestaurantViewSet, basename="restaurant")
router.register(
    "delivery-locations", DeliveryLocationViewSet, basename="delivery-location"
)
router.register("slots", DeliverySlotViewSet, basename="slot")
router.register("menu-categories", MenuCategoryViewSet, basename="menu-category")
router.register("menu-items", MenuItemViewSet, basename="menu-item")
router.register("cart", CartViewSet, basename="cart")
router.register("orders", OrderViewSet, basename="order")
router.register("notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("api/v1/payments/webhook/", CaptureWebhook.as_view()),
    path("", lambda request: redirect("/api/docs/")),
    path("admin/", admin.site.urls),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/analytics/", include("apps.analytics.urls")),
    path("api/v1/", include(router.urls)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
]
