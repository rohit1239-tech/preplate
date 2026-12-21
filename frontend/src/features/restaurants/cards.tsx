import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { Restaurant } from "@/types";
import { restaurantPhoto } from "@/lib/demo-assets";

export function RestaurantCard({ restaurant, locations }: { restaurant: Restaurant; locations?: string[] }) {
  return (
    <Link href={`/restaurants/${restaurant.id}`} className="kitchen group">
      <div className="relative aspect-[2.4] overflow-hidden bg-surface-subtle">
        <Image src={restaurantPhoto(restaurant.name)} alt="" fill className="object-cover transition-transform duration-500 group-hover:scale-105" sizes="(max-width: 640px) 100vw, 560px"/>
        {restaurant.prepaid_only && <span className="absolute bottom-3 left-4 rounded-full bg-primary px-3 py-1 text-sm font-semibold text-white">Prepaid pickup</span>}
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2"><h3>{restaurant.name}</h3><ArrowUpRight size={22}/></div>
        <p className="mt-1 text-sm text-text-secondary">{restaurant.description}</p>
        {!!locations?.length && <p className="mt-4 flex items-center gap-2 text-sm font-medium text-primary"><MapPin size={16}/>{locations.join(" · ")}</p>}
      </div>
    </Link>
  );
}
