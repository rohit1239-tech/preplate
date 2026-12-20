"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { listOrders, listRestaurants, reviewRestaurant } from "@/services/api";
import { queryKeys } from "@/services/query-keys";
import { useAuthStore } from "@/store";

export default function AdminDashboard() {
  const enabled = useAuthStore((state) => state.user?.role === "PLATFORM_ADMIN");
  const client = useQueryClient();
  const restaurants = useQuery({
    queryKey: queryKeys.restaurants({ admin: true }), enabled,
    queryFn: () => listRestaurants({ page_size: 1 }),
  });
  const pending = useQuery({
    queryKey: queryKeys.restaurants({ status: "PENDING" }), enabled,
    queryFn: () => listRestaurants({ status: "PENDING" }),
  });
  const orders = useQuery({
    queryKey: queryKeys.orders({ admin: true }), enabled,
    queryFn: () => listOrders({ page_size: 1 }),
  });
  const review = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) => reviewRestaurant(id, decision),
    onSuccess: () => client.invalidateQueries({ queryKey: ["restaurants"] }),
  });

  if (!enabled) return <main className="p-8"><Link href="/login?role=PLATFORM_ADMIN">Sign in as a platform administrator</Link></main>;
  const error = restaurants.error || pending.error || orders.error || review.error;
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <Link href="/">Home</Link>
      <h1 className="text-3xl font-semibold">Platform admin</h1>
      {error && <p role="alert" className="text-error">{error.message}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Restaurants" value={restaurants.data?.count} />
        <Kpi label="Orders" value={orders.data?.count} />
        <Kpi label="Awaiting approval" value={pending.data?.count} />
      </div>
      <h2 className="text-xl font-semibold">Restaurant applications</h2>
      {pending.data?.count === 0 && <p>No pending applications.</p>}
      {pending.data?.results.map(({ id, name, phone }) => (
        <section key={id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="mr-auto"><h3 className="font-semibold">{name}</h3><p>{phone}</p></div>
          <Button disabled={review.isPending} onClick={() => review.mutate({ id, decision: "approve" })}>Approve</Button>
          <Button disabled={review.isPending} variant="outline" onClick={() => review.mutate({ id, decision: "reject" })}>Reject</Button>
        </section>
      ))}
    </main>
  );
}

function Kpi({ label, value }: { label: string; value?: number }) {
  return <div className="rounded-xl border border-border bg-surface p-5">
    <p className="text-sm text-text-secondary">{label}</p>
    <p className="mt-2 text-3xl font-semibold">{value ?? "—"}</p>
  </div>;
}
