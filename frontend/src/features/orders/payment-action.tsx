"use client";

import Script from "next/script";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/services/api";
import { formatMoney } from "@/lib/utils";
import type { Order } from "@/types";

type Session = { key: string; order_id: string; amount: number; currency: string };
type Gateway = new (options: Session & {
  name: string; handler: () => void; modal: { ondismiss: () => void };
}) => { open(): void };

export function PaymentAction({ order }: { order: Order }) {
  const client = useQueryClient();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const expiry = Date.parse(order.pay_until);
  const pending = order.status === "PLACED" && order.payment_status === "PENDING";
  const refresh = () => client.invalidateQueries({ queryKey: ["orders"] });
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [pending]);
  const payment = useMutation({
    mutationFn: async (simulate: boolean) => {
      const { data } = await apiClient.post<Session | { demo: true } | { paid: true }>(`/orders/${order.id}/payment/`, { simulate });
      return data;
    },
    onSuccess: (data) => { if ("paid" in data) void refresh(); },
  });

  if (order.status === "CANCELLED") return order.payment_status === "SUCCESS" ?
    <p className="mt-4 text-error">Payment received outside the reservation. Contact the restaurant for a refund and quote {order.order_number}.</p> : null;
  if (order.payment_status === "SUCCESS") return <p className="mt-4 text-sm font-semibold text-primary">Paid online · No payment due at pickup</p>;
  if (!pending || now >= expiry) return <p className="mt-4 text-error">Reservation expired. Check your payment status before placing another order.</p>;

  const session = payment.data;
  function openCheckout(data: Session) {
    const Razorpay = (window as Window & { Razorpay?: Gateway }).Razorpay;
    if (!Razorpay) return setFailed(true);
    new Razorpay({ ...data, name: order.restaurant_name,
      handler: () => { setChecking(true); void refresh(); },
      modal: { ondismiss: () => void refresh() },
    }).open();
  }
  return (
    <div className="mt-4 space-y-3 rounded-2xl bg-warning-surface p-4">
      <p>{checking ? "Waiting for bank confirmation. Please don’t pay again." :
        `Payment required by ${new Date(expiry).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })} IST. Your meal is not confirmed yet.`}</p>
      {checking ? <Button onClick={() => void refresh()}>Check payment</Button> :
        session && "demo" in session ? <Button isLoading={payment.isPending} onClick={() => payment.mutate(true)}>Simulate payment · Local demo only</Button> :
        session && "key" in session ? <>
          <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setLoaded(true)} onError={() => setFailed(true)}/>
          <Button disabled={!loaded} onClick={() => openCheckout(session)}>Pay {formatMoney(order.total)} with Razorpay</Button>
          {failed && <p role="alert">Payment window unavailable. Reload to try again.</p>}
        </> : <Button isLoading={payment.isPending} onClick={() => payment.mutate(false)}>Pay {formatMoney(order.total)} online</Button>}
      {payment.error && <p role="alert">{payment.error.message}</p>}
    </div>
  );
}
