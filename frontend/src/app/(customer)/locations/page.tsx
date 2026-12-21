"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Clock, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { locationImages, pickImage } from "@/lib/demo-assets";
import { formatDateLabel, todayIsoDate } from "@/lib/date";
import { listDeliveryLocations, listSlots } from "@/services/api";
import { queryKeys } from "@/services/query-keys";
import { useLocalCartStore, useOrderContextStore } from "@/store";

export default function LocationsPage() {
  const router = useRouter();
  const [time, setTime] = useState("");
  useEffect(() => {
    const update = () => setTime(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date()));
    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, []);
  const closed = (cutoff: string) => deliveryDate === todayIsoDate() && time >= cutoff;
  const cartRestaurant = useLocalCartStore((state) => state.items.length ? state.restaurant : null);
  const fromCart = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("from") === "cart" && cartRestaurant;
  const restaurant = fromCart ? cartRestaurant.id : undefined;
  const { deliveryLocationId, deliveryDate, slotId, setDeliveryLocation, setDeliveryDate, setSlot } = useOrderContextStore();
  const locations = useQuery({ queryKey: queryKeys.locations({ restaurant }), queryFn: () => listDeliveryLocations({ restaurant, page_size: 50 }) });
  const slots = useQuery({ queryKey: queryKeys.slots({ restaurant }), queryFn: () => listSlots({ restaurant, page_size: 50 }) });
  const selectedLocation = locations.data?.results.find((location) => location.id === deliveryLocationId);
  const relevantSlots = selectedLocation ? slots.data?.results.filter((slot) => slot.restaurant === selectedLocation.restaurant) ?? [] : [];

  return (
    <main className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between"><h1 className="text-3xl font-semibold">Choose your pickup</h1><Button variant="ghost" onClick={() => router.push("/")}>Back home</Button></div>
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="grid content-start gap-5 sm:grid-cols-2">
            {locations.isPending && <p>Loading pickup locations…</p>}
            {(locations.error || slots.error) && <p role="alert">{locations.error?.message || slots.error?.message}</p>}
            {locations.data?.results.length === 0 && <p>No pickup locations available.</p>}
            {locations.data?.results.map((location) => (
              <button key={location.id} type="button" aria-pressed={deliveryLocationId === location.id} onClick={() => setDeliveryLocation(location.id, location.restaurant)} className={`overflow-hidden rounded-2xl border text-left shadow-[var(--shadow-sm)] transition hover:-translate-y-0.5 ${deliveryLocationId === location.id ? "border-primary bg-secondary ring-2 ring-primary" : "border-border bg-surface"}`}>
                <div className="relative h-36"><Image src={location.name.includes("Hostel") ? locationImages[0] : location.name.includes("Office") ? locationImages[1] : pickImage(locationImages, location.name)} alt="" fill className="object-cover" sizes="50vw" /></div>
                <div className="p-4"><h2 className="font-semibold">{location.name}</h2><p className="mt-1 text-sm text-text-secondary">{location.address}</p><p className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-text-muted"><MapPin className="size-3" /> {location.capacity_per_slot} meals per slot</p></div>
              </button>
            ))}
          </div>
          <Card className="h-fit lg:sticky lg:top-4">
            <CardHeader><CardTitle>Pickup details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <label className="block space-y-2"><span className="text-sm font-medium">Pickup date</span><input type="date" min={todayIsoDate()} value={deliveryDate} onChange={(event) => setDeliveryDate(event.target.value)} className="h-11 w-full rounded-md border border-border bg-surface px-3" /></label>
              <div className="space-y-2"><p className="text-sm font-medium">Pickup time</p>{!selectedLocation && <p className="text-sm text-text-muted">Select a location to see available times.</p>}{selectedLocation && slots.isSuccess && !relevantSlots.length && <p>No times available at this location.</p>}<div className="grid gap-2">{relevantSlots.map((slot) => <button key={slot.id} type="button" disabled={closed(slot.cutoff_time)} aria-pressed={slotId === slot.id} onClick={() => setSlot(slot.id)} className={`rounded-xl border px-3 py-3 text-left disabled:opacity-50 ${slotId === slot.id ? "border-primary bg-primary text-white" : "border-border bg-surface"}`}><span className="block font-medium">{slot.name} · {slot.delivery_start_time.slice(0,5)} – {slot.delivery_end_time.slice(0,5)}</span><span className="block text-xs opacity-90">{closed(slot.cutoff_time) ? "Closed" : "Order by"} {slot.cutoff_time.slice(0,5)} IST</span></button>)}</div></div>
              <div className="rounded-md bg-surface-subtle p-3 text-sm text-text-secondary"><CalendarDays className="mr-2 inline size-4" /> {formatDateLabel(deliveryDate)} <Clock className="ml-2 mr-2 inline size-4" /> Choose before cutoff</div>
              <Button className="w-full" disabled={!selectedLocation || !relevantSlots.some((slot) => slot.id === slotId && !closed(slot.cutoff_time)) || deliveryDate < todayIsoDate()} onClick={() => router.push(fromCart ? "/checkout" : "/restaurants")}>{fromCart ? "Checkout" : "Show restaurants"} <ArrowRight className="size-4" /></Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
