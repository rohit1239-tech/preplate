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

export default function OrdersPage() {
  const user = useAuthStore((state) => state.user);
  const { isConnected } = useOrderUpdates(!!user);
  const orders = useQuery({ enabled: !!user, refetchInterval: isConnected ? false : 15000, queryKey: queryKeys.orders(user?.id), queryFn: () => listOrders({ page_size: 20 }) });
  if (!user) return <main className="p-8"><Link href="/login">Sign in to see orders</Link></main>;
  if (orders.isPending) return <main className="p-8">Loading orders…</main>;
  if (orders.error) return <main className="p-8" role="alert">{orders.error.message}</main>;
  return <main className="min-h-screen bg-background px-4 py-6"><div className="mx-auto max-w-4xl"><h1 className="text-3xl font-semibold">Orders</h1><div className="mt-6 space-y-3">{orders.data?.results.map((order) => <div key={order.id} className="rounded-xl border border-border bg-surface p-4"><div className="flex items-center justify-between"><div><p className="font-semibold">{order.order_number}</p><p className="text-sm text-text-secondary">{order.delivery_pin && <>PIN {order.delivery_pin} · </>}{formatMoney(order.total)}</p></div><OrderStatusBadge status={order.status} /></div></div>)}</div>{!orders.data?.results.length ? <div className="mt-8 rounded-xl border border-border bg-surface p-8 text-center"><p className="font-semibold">No orders yet</p><Button asChild className="mt-4"><Link href="/restaurants">Order food</Link></Button></div> : null}</div></main>;
}
