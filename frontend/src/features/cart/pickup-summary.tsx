"use client";

import { pickupMatchesCart } from "./selection";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { formatDateLabel, formatTime, todayIsoDate } from "@/lib/date";
import { listDeliveryLocations, listSlots } from "@/services/api";
import { queryKeys } from "@/services/query-keys";
import { useLocalCartStore, useOrderContextStore } from "@/store";

export function usePickupReady() {
  const restaurant = useLocalCartStore((state) => state.restaurant);
  const selection = useOrderContextStore();
  return pickupMatchesCart(restaurant?.id, selection, todayIsoDate());
}

export function PickupSummary() {
  const { deliveryLocationId, slotId, deliveryDate, restaurantId: restaurant } = useOrderContextStore();
  const ready = usePickupReady();
  const locations = useQuery({
    queryKey: queryKeys.locations({ restaurant }),
    queryFn: () => listDeliveryLocations({ restaurant, page_size: 50 }), enabled: ready,
  });
  const slots = useQuery({
    queryKey: queryKeys.slots({ restaurant }),
    queryFn: () => listSlots({ restaurant, page_size: 50 }), enabled: ready,
  });
  const place = locations.data?.results.find((item) => item.id === deliveryLocationId);
  const slot = slots.data?.results.find((item) => item.id === slotId);
  return (
    <section className="rounded-2xl bg-secondary p-5 text-primary">
      <div className="flex items-center gap-2 font-semibold">
        <MapPin size={18}/>{place?.name || "Pickup details"}
        {ready && <Link href="/locations?from=cart" className="ml-auto text-sm underline">Change</Link>}
      </div>
      <p className="mt-2 text-sm">
        {!ready ? "Choose a pickup location and time before checkout." :
          <>{formatDateLabel(deliveryDate)} {slot && <> · {slot.name} · {formatTime(slot.delivery_start_time)} – {formatTime(slot.delivery_end_time)}</>}</>}
      </p>
      {ready && (locations.error || slots.error || (locations.isSuccess && !place) || (slots.isSuccess && !slot)) &&
        <p role="alert" className="mt-2 text-sm">Couldn’t confirm this pickup. Choose a location and time again.</p>}
    </section>
  );
}
