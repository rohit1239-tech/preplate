"use client";

import { useQuery } from "@tanstack/react-query";
import { MapPin, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { listDeliveryLocations, listRestaurants } from "@/services/api";
import { queryKeys } from "@/services/query-keys";
import { useOrderContextStore } from "@/store";
import { RestaurantCard } from "./cards";

export function RestaurantList({ home = false }: { home?: boolean }) {
  const { deliveryLocationId, restaurantId, reset } = useOrderContextStore();
  const [search, setSearch] = useState("");
  const restaurants = useQuery({ queryKey: queryKeys.restaurants(), queryFn: () => listRestaurants({ page_size: 50 }) });
  const locations = useQuery({ queryKey: queryKeys.locations(), queryFn: () => listDeliveryLocations({ page_size: 50 }) });
  const selected = locations.data?.results.find((location) => location.id === deliveryLocationId);
  const visible = restaurants.data?.results.filter((r) => r.status === "APPROVED" && r.is_active &&
    (!restaurantId || restaurantId === r.id) &&
    [r.name, r.description].join(" ").toLowerCase().includes(search.trim().toLowerCase())).sort((a,b) => Number(b.prepaid_only) - Number(a.prepaid_only));
  const Heading = home ? "h2" : "h1";
  return (
    <section id="restaurants" className="directory">
      <div className="directory-head">
        <Heading>Explore restaurants</Heading>
        <label className="finder"><Search size={18}/><input aria-label="Search restaurants" type="search" placeholder="Search restaurants" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
      </div>
      {restaurantId && <div className="mb-5 flex flex-wrap items-center gap-3 text-sm">
        <Link className="flex items-center gap-1 font-semibold" href="/locations"><MapPin size={16}/>{selected?.name || "Your pickup"}</Link>
        <button className="underline" onClick={reset}>Show all locations</button>
      </div>}
      {restaurants.isPending && <div className="grid gap-6 sm:grid-cols-2" aria-label="Loading restaurants">{[1,2].map(i => <div key={i} className="h-64 animate-pulse rounded-3xl bg-surface-subtle"/>)}</div>}
      {restaurants.error && <p role="alert">Couldn’t load restaurants. <button className="underline" onClick={() => restaurants.refetch()}>Try again</button></p>}
      {visible?.length === 0 && <p className="rounded-2xl bg-surface-subtle p-8">No restaurants match your selection. {search && <button className="underline" onClick={() => setSearch("")}>Clear search</button>}</p>}
      <div className="grid gap-6 sm:grid-cols-2">
        {visible?.map(restaurant => <RestaurantCard key={restaurant.id} restaurant={restaurant} locations={locations.data?.results.filter(l => l.restaurant === restaurant.id).map(l => l.name)}/>)}
      </div>
    </section>
  );
}
