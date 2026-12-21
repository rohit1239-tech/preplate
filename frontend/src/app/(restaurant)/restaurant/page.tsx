"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock3, KeyRound, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrderStatusBadge } from "@/components/data-display/status-badge";
import { useOrderUpdates } from "@/hooks/use-order-updates";
import { todayIsoDate, tomorrowIsoDate, formatTime } from "@/lib/date";
import { formatMoney } from "@/lib/utils";
import { apiClient, updateOrderStatus, verifyOrderPin } from "@/services/api";
import type { OrderStatus } from "@/types";

type Ticket = {
  id: string; number: string; pickup: string; status: OrderStatus; total: string;
  state: "cash" | "confirmed" | "refund"; reference: string;
  items: { name: string; quantity: number }[];
};
type Service = {
  id: string; restaurant: string; name: string; cutoff: string; start: string; end: string;
  closed: boolean; confirmed: number; pending: number; cash: number;
  dishes: Record<string, number>; orders: Ticket[];
};

const actions: Partial<Record<OrderStatus, [OrderStatus, string]>> = {
  PLACED: ["CONFIRMED", "Accept cash order"],
  CONFIRMED: ["PREPARING", "Start cooking"],
  PREPARING: ["OUT_FOR_DELIVERY", "Send for pickup"],
  OUT_FOR_DELIVERY: ["REACHED", "Ready for collection"],
};

export default function RestaurantDashboard() {
  const [day, setDay] = useState(todayIsoDate);
  const [selected, setSelected] = useState("");
  const { isConnected } = useOrderUpdates(true);
  const board = useQuery({
    queryKey: ["orders", "kitchen", day],
    queryFn: async () => (await apiClient.get<Service[]>("/orders/kitchen/", { params: { date: day } })).data,
    refetchInterval: isConnected ? 30000 : 10000,
    enabled: !!day,
  });
  const services = board.data ?? [];
  const active = services.find(s => s.id === selected) ?? services.find(s => !s.closed) ?? services[0];
  return (
    <main className="wrap space-y-7 py-9">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-4xl font-bold">Kitchen dashboard</h1>
          <p className="mt-2 text-sm text-text-secondary">{isConnected ? "Live order updates" : "Refreshing every 10 seconds"} · All times in IST</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setDay(todayIsoDate())}>Today</Button>
          <Button variant="secondary" onClick={() => setDay(tomorrowIsoDate())}>Tomorrow</Button>
          <label className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
            <CalendarDays size={17}/><input type="date" aria-label="Service date" value={day} onChange={e => setDay(e.target.value)}/>
          </label>
          <Button variant="ghost" aria-label="Refresh kitchen" disabled={!day} onClick={() => board.refetch()}><RefreshCw size={17}/></Button>
        </div>
      </header>
      <nav className="flex flex-wrap gap-5 text-sm font-semibold text-primary">
        {["menu","locations","slots","settings"].map(item => <Link key={item} className="capitalize underline underline-offset-4" href={`/restaurant/${item}`}>{item}</Link>)}
      </nav>
      {!day ? <p>Choose a service date.</p> : board.isPending ? <p>Loading meal slots…</p> :
        board.error ? <p role="alert" className="text-error">{board.error.message}</p> :
        !active ? <p>Set up your lunch and dinner slots to start taking preorders.</p> : <>
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map(slot => (
            <button key={slot.id} onClick={() => setSelected(slot.id)} aria-pressed={active.id === slot.id}
              className="rounded-3xl border border-border bg-white p-5 text-left aria-pressed:bg-primary aria-pressed:text-white">
              <p className="text-sm">{slot.restaurant}</p>
              <h2 className="mt-1 text-2xl font-semibold">{slot.name}</h2>
              <p className="my-4 flex items-center gap-2 text-sm"><Clock3 size={15}/>{slot.closed ? "Closed" : "Order by"} · {formatTime(slot.cutoff)}</p>
              <div className="flex flex-wrap items-baseline gap-2"><strong className="text-4xl">{slot.confirmed}</strong> paid orders</div>
              <p className="mt-2 text-sm">{slot.pending} awaiting payment · {slot.cash} cash orders</p>
            </button>
          ))}
        </section>
        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          <section className="panel space-y-4" aria-live="polite">
            <h2>{active.name} prep list</h2>
            <p className="text-sm text-text-secondary">Paid orders only · Pickup {formatTime(active.start)} – {formatTime(active.end)}</p>
            {Object.entries(active.dishes).map(([name,quantity]) => <div key={name} className="flex items-center justify-between gap-2 border-t border-border pt-3">
              <span>{name}</span><strong className="text-2xl text-primary">{quantity}</strong>
            </div>)}
            {!active.confirmed && <p>No paid orders yet.</p>}
          </section>
          <section className="space-y-4">
            <h2 className="text-2xl font-bold">Orders and pickup</h2>
            {!active.orders.length && <p>No tickets for this service.</p>}
            {active.orders.map(order => <OrderRow key={order.id} order={order}/>)}
          </section>
        </div>
      </>}
    </main>
  );
}

function OrderRow({ order }: { order: Ticket }) {
  const client = useQueryClient();
  const next = actions[order.status];
  const change = useMutation({
    mutationFn: async (pin?: string) => {
      if (pin) await verifyOrderPin(order.id, { pin });
      else if (next) await updateOrderStatus(order.id, { status: next[0] });
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["orders"] }),
  });
  return (
    <article className="panel space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{order.number}</strong><OrderStatusBadge status={order.status}/>
      </div>
      <p>{order.items.map(item => `${item.quantity} × ${item.name}`).join(" · ")}</p>
      <p className="text-sm text-text-secondary">{order.pickup} · {formatMoney(order.total)} · {order.state === "cash" ? "Cash order" : "Paid online"}</p>
      {order.state === "refund" && <p className="text-error">Refund review required · {order.reference}</p>}
      {next && <Button isLoading={change.isPending} onClick={() => change.mutate(undefined)}>{next[1]}</Button>}
      {order.status === "REACHED" && <form className="flex flex-wrap gap-2" onSubmit={e => {
        e.preventDefault();
        change.mutate(String(new FormData(e.currentTarget).get("pin")));
      }}>
        <Input name="pin" required pattern="[0-9]{4}" aria-label="Customer pickup PIN" placeholder="PIN" className="w-24" maxLength={4} inputMode="numeric"/>
        <Button isLoading={change.isPending} type="submit"><KeyRound size={16}/>{order.state === "cash" ? "Cash received · Verify PIN" : "Verify PIN"}</Button>
      </form>}
      {change.error && <p role="alert" className="text-error">{change.error.message}</p>}
    </article>
  );
}
