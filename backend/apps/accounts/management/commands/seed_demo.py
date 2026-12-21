from datetime import time
from django.conf import settings
from django.core.management.base import CommandError
from decimal import Decimal

from django.core.management.base import BaseCommand

from apps.accounts.models import User
from apps.delivery_locations.models import DeliveryLocation
from apps.menus.models import MenuCategory, MenuItem
from apps.restaurants.models import Restaurant
from apps.slots.models import DeliverySlot


class Command(BaseCommand):
    help = "Seed deterministic demo data for local MVP testing."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Demo accounts are restricted to local development.")
        self._user("9999990000", User.Role.PLATFORM_ADMIN)
        owner = self._user("9999990001", User.Role.RESTAURANT_ADMIN)
        self._user("9999990002", User.Role.CUSTOMER)
        kitchen = self._restaurant(
            owner,
            "Charminar Biryani Point",
            "8888800004",
            "Lunch and dinner preorders in Jabalpur. Pay before the cutoff and collect with your PIN.",
            Restaurant.Status.APPROVED,
        )
        kitchen.prepaid_only = True
        kitchen.save(update_fields=["prepaid_only"])
        self._location(kitchen, "IIITDM Jabalpur", "Main gate pickup, Jabalpur", 80)
        self._location(
            kitchen, "Charminar Biryani Point", "Restaurant counter, Jabalpur", 60
        )
        self._slot(kitchen, "Lunch", time(10, 30), time(12, 15), time(13, 15))
        self._slot(kitchen, "Dinner", time(17, 30), time(19, 15), time(20, 15))
        biryani = self._category(kitchen, "Biryani", 1)
        sides = self._category(kitchen, "Sides", 2)
        self._item(
            kitchen,
            biryani,
            "Chicken Dum Biryani",
            "Slow-cooked chicken, basmati rice and raita.",
            Decimal("180"),
        )
        self._item(
            kitchen,
            biryani,
            "Veg Biryani",
            "Seasonal vegetables, basmati rice and raita.",
            Decimal("130"),
        )
        self._item(
            kitchen, sides, "Extra Raita", "Cucumber and cumin yogurt.", Decimal("30")
        )
        self.stdout.write(
            "Sample Charminar menu and slots ready. Restaurant 9999990001, customer 9999990002, local OTP 123456."
        )

    def _user(self, phone, role):
        user, _ = User.objects.get_or_create(phone=phone, defaults={"role": role})
        if user.role != role:
            user.role = role
            user.save(update_fields=["role"])
        return user

    def _restaurant(self, owner, name, phone, description, status):
        restaurant, _ = Restaurant.objects.get_or_create(
            name=name,
            defaults={
                "owner": owner,
                "phone": phone,
                "description": description,
                "status": status,
            },
        )
        changed = False
        for field, value in {
            "owner": owner,
            "phone": phone,
            "description": description,
            "status": status,
            "is_active": True,
        }.items():
            if getattr(restaurant, field) != value:
                setattr(restaurant, field, value)
                changed = True
        if changed:
            restaurant.save()
        return restaurant

    def _location(self, restaurant, name, address, capacity):
        location, _ = DeliveryLocation.objects.get_or_create(
            restaurant=restaurant,
            name=name,
            defaults={
                "address": address,
                "capacity_per_slot": capacity,
                "is_active": True,
            },
        )
        location.address = address
        location.capacity_per_slot = capacity
        location.is_active = True
        location.save()
        return location

    def _slot(self, restaurant, name, cutoff, start, end):
        slot, _ = DeliverySlot.objects.get_or_create(
            restaurant=restaurant,
            name=name,
            defaults={
                "cutoff_time": cutoff,
                "delivery_start_time": start,
                "delivery_end_time": end,
                "is_active": True,
            },
        )
        slot.cutoff_time = cutoff
        slot.delivery_start_time = start
        slot.delivery_end_time = end
        slot.is_active = True
        slot.save()
        return slot

    def _category(self, restaurant, name, order):
        category, _ = MenuCategory.objects.get_or_create(
            restaurant=restaurant,
            name=name,
            defaults={"display_order": order, "is_active": True},
        )
        category.display_order = order
        category.is_active = True
        category.save()
        return category

    def _item(self, restaurant, category, name, description, price):
        item, _ = MenuItem.objects.get_or_create(
            restaurant=restaurant,
            name=name,
            defaults={
                "category": category,
                "description": description,
                "price": price,
                "is_available": True,
                "is_active": True,
            },
        )
        item.category = category
        item.description = description
        item.price = price
        item.is_available = True
        item.is_active = True
        item.save()
        return item
