import { wouldReplaceCart } from "@/features/cart/selection";
import { useRef } from "react";
import Image from "next/image";
import { Minus, Plus, Coffee, Soup } from "lucide-react";

import { Button } from "@/components/ui/button";
import { menuPhoto } from "@/lib/demo-assets";
import { formatMoney } from "@/lib/utils";
import { useLocalCartStore } from "@/store";
import type { MenuItem, Restaurant } from "@/types";

export function MenuItemCard({ item, restaurant }: { item: MenuItem; restaurant: Restaurant }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { items, addItem, decrementItem, restaurant: current } = useLocalCartStore();
  const photo = menuPhoto(item.name);
  const Icon = item.name.includes("Coffee") ? Coffee : Soup;
  const quantity = items.find((cartItem) => cartItem.menuItem.id === item.id)?.quantity ?? 0;

  return (
    <div className="grid grid-cols-[1fr_112px] gap-4 rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-sm)]">
      <div className="min-w-0">
        <h3 className="text-lg font-semibold text-text-primary">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-text-secondary">{item.description}</p>
        <p className="mt-3 text-sm font-semibold text-text-primary">{formatMoney(item.price)}</p>
      </div>
      <div className="space-y-2">
        <div className="relative h-24 overflow-hidden rounded-lg bg-surface-subtle">
          {photo ? <Image src={photo} alt="" fill className="object-cover" sizes="112px" /> :
            <div className="grid size-full place-items-center bg-secondary text-primary"><Icon size={36}/></div>}
        </div>
        {quantity ? (
          <div className="grid h-9 grid-cols-3 overflow-hidden rounded-md border border-primary bg-primary text-surface">
            <button type="button" aria-label={`Remove one ${item.name}`} onClick={() => decrementItem(item.id)} className="grid place-items-center"><Minus className="size-4" /></button>
            <div className="grid place-items-center text-sm font-semibold">{quantity}</div>
            <button type="button" aria-label={`Add one ${item.name}`} onClick={() => addItem(restaurant, item)} className="grid place-items-center"><Plus className="size-4" /></button>
          </div>
        ) : (
          <>
            <Button className="w-full" size="sm" onClick={() => {
              if (wouldReplaceCart(current?.id, items.length, restaurant.id)) dialog.current?.showModal();
              else addItem(restaurant, item);
            }}><Plus size={15}/>Add</Button>
            <dialog ref={dialog} aria-label="Replace cart" className="m-auto w-[min(92%,400px)] rounded-3xl bg-surface p-6 text-text-primary backdrop:bg-black/45">
              <h2 className="text-2xl font-semibold">Start a new cart?</h2>
              <p className="my-4 text-text-secondary">Adding {item.name} from {restaurant.name} will remove your items from {current?.name}.</p>
              <form method="dialog" className="flex flex-wrap justify-end gap-2">
                <Button variant="outline">Keep cart</Button>
                <Button type="button" onClick={() => { dialog.current?.close(); addItem(restaurant, item); }}>Replace cart</Button>
              </form>
            </dialog>
          </>
        )}
      </div>
    </div>
  );
}
