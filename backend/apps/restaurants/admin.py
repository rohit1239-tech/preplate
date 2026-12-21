from django.contrib import admin

from apps.restaurants.models import Restaurant


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "status", "prepaid_only", "is_active")
    search_fields = ("name",)
    list_filter = ("prepaid_only", "status")
