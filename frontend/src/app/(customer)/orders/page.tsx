"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { OrderStatusBadge } from "@/components/data-display/status-badge";
import { Button } from "@/components/ui/button";
import { useOrderUpdates } from "@/hooks/use-order-updates";
import { useAuthStore } from "@/store";
import { listOrders } from "@/services/api";
import { queryKeys } from "@/services/query-keys";
import { formatMoney } from "@/lib/utils";
import { PaymentAction } from "@/features/orders/payment-action";
import { formatDateLabel, formatTime } from "@/lib/date";

export default function OrdersPage() {
  const user = useAuthStore((state) => state.user);
  const { isConnected } = useOrderUpdates(!!user);
  const orders = useQuery({
    enabled: !!user, refetchInterval: isConnected ? 30000 : 10000,
    queryKey: queryKeys.orders(user?.id), queryFn: () => listOrders({ page_size: 20 }),
  });

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-10">
      <h1 className="text-4xl font-bold">My orders</h1>
      {!user ? <div className="panel"><p className="mb-4">Sign in to track your meals and see pickup PINs.</p>
        <Button asChild><Link href="/login">Sign in</Link></Button></div> :
        orders.isPending ? <p>Loading orders…</p> :
        orders.error ? <p role="alert">{orders.error.message}</p> :
        !orders.data.results.length ? <div className="panel"><p className="mb-4">No orders yet.</p><Button asChild><Link href="/restaurants">Browse restaurants</Link></Button></div> :
        orders.data.results.map((order) => (
          <article id={order.id} key={order.id} className="panel">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2>{order.restaurant_name}</h2><OrderStatusBadge status={order.status}/>
            </div>
            <p className="mt-3 font-medium">{formatDateLabel(order.delivery_date)} · {order.meal} · {order.pickup}</p>
            <p className="text-sm">{formatTime(order.pickup_start)} – {formatTime(order.pickup_end)} IST</p>
            <p className="mt-1 text-sm text-text-secondary">{order.order_number}</p>
            <div className="my-4 space-y-2 border-y border-border py-4">
              {order.items.map(item => <p key={item.id} className="flex justify-between gap-4"><span>{item.quantity} × {item.name}</span><span>{formatMoney(item.line_total)}</span></p>)}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <strong>Total {formatMoney(order.total)}</strong>
              {order.delivery_pin && !["DELIVERED","CANCELLED"].includes(order.status) &&
                <p className="rounded-xl bg-secondary px-4 py-2 text-sm text-primary">Pickup PIN <strong className="ml-2 text-lg tracking-widest">{order.delivery_pin}</strong></p>}
            </div>
            {order.payment_method !== "COD" && <PaymentAction order={order} />}
          </article>
        ))}
    </main>
  );
}
