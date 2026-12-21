"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PickupSummary, usePickupReady } from "@/features/cart/pickup-summary";
import { getCartTotal, useLocalCartStore } from "@/store";
import { formatMoney } from "@/lib/utils";

export default function CartPage() {
  const { restaurant, items, addItem, decrementItem, clear } = useLocalCartStore();
  const ready = usePickupReady();

  if (!restaurant || !items.length) return (
    <main className="wrap py-24 text-center">
      <ShoppingBag className="mx-auto mb-5 size-14 rounded-2xl bg-secondary p-3 text-primary"/>
      <h1 className="text-3xl font-bold">Your cart is empty</h1>
      <p className="my-5 text-text-secondary">Explore the menus and add something you like.</p>
      <Button asChild><Link href="/restaurants">Browse restaurants <ArrowRight size={16}/></Link></Button>
    </main>
  );

  return (
    <main className="wrap py-10">
      <h1 className="mb-7 text-4xl font-bold">Your cart</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_375px]">
        <section className="panel">
          <div className="flex items-center justify-between gap-3">
            <h2>{restaurant.name}</h2>
            <button onClick={clear} className="shrink-0 text-sm text-error">Clear cart</button>
          </div>
          <ul className="my-4 divide-y divide-border border-y border-border">
            {items.map(({menuItem, quantity}) => (
              <li key={menuItem.id} className="flex flex-wrap items-center gap-4 py-5">
                <div className="min-w-32 flex-1">
                  <p className="font-semibold">{menuItem.name}</p>
                  <p className="text-sm text-text-secondary">{formatMoney(menuItem.price)} each</p>
                </div>
                <div className="flex items-center rounded-full border border-border bg-background text-primary">
                  <button className="p-3" aria-label={`Remove one ${menuItem.name}`} onClick={() => decrementItem(menuItem.id)}><Minus size={16}/></button>
                  <span className="min-w-5 text-center font-semibold">{quantity}</span>
                  <button className="p-3" aria-label={`Add one ${menuItem.name}`} onClick={() => addItem(restaurant, menuItem)}><Plus size={16}/></button>
                </div>
                <strong className="min-w-16 text-right">{formatMoney(Number(menuItem.price) * quantity)}</strong>
              </li>
            ))}
          </ul>
          <Link href={`/restaurants/${restaurant.id}`} className="inline-flex items-center gap-2 font-semibold text-primary"><Plus size={16}/>Add more items</Link>
        </section>
        <aside className="panel space-y-5">
          <h2>Order summary</h2>
          <PickupSummary />
          <div className="flex justify-between text-lg font-semibold"><span>Total</span><span>{formatMoney(getCartTotal(items))}</span></div>
          <p className="text-sm text-text-secondary">{restaurant.prepaid_only ? "Online payment confirms your preorder." : "Pay in cash at pickup."}</p>
          <Button asChild className="w-full"><Link href={ready ? "/checkout" : "/locations?from=cart"}>{ready ? "Checkout" : "Choose pickup"}<ArrowRight size={17}/></Link></Button>
        </aside>
      </div>
    </main>
  );
}
