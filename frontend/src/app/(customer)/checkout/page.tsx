"use client";

import { PickupSummary, usePickupReady } from "@/features/cart/pickup-summary";
import { demoMode } from "@/lib/config";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Lock, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addCartItem, checkoutCart, initializeCart, sendOtp, verifyOtp } from "@/services/api";
import { getCartTotal, useAuthStore, useLocalCartStore, useOrderContextStore } from "@/store";
import { formatMoney } from "@/lib/utils";

export default function CheckoutPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [phone, setPhone] = useState(demoMode ? "9999990002" : "");
  const [otp, setOtp] = useState(demoMode ? "123456" : "");
  const [message, setMessage] = useState("");
  const { user, setSession } = useAuthStore();
  const { restaurant, items, clear } = useLocalCartStore();
  const ready = usePickupReady();
  const { deliveryLocationId, deliveryDate, slotId } = useOrderContextStore();
  const total = getCartTotal(items);

  const sendOtpMutation = useMutation({ mutationFn: () => sendOtp({ phone }), onSuccess: () => setMessage("OTP sent.") });
  const verifyOtpMutation = useMutation({ mutationFn: () => verifyOtp({ phone, otp, role: "CUSTOMER" }), onSuccess: (session) => { setSession(session); setMessage("Logged in. Ready to place order."); } });
  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      if (!restaurant || !deliveryLocationId || !slotId) throw new Error("Choose location, slot, and restaurant first.");
      const cart = await initializeCart({ restaurant_id: restaurant.id, delivery_location_id: deliveryLocationId, slot_id: slotId, delivery_date: deliveryDate });
      for (const item of items) await addCartItem(cart.id, { menu_item_id: item.menuItem.id, quantity: item.quantity });
      return checkoutCart(cart.id, { payment_method: restaurant.prepaid_only ? "ONLINE" : "COD" });
    },
    onSuccess: (order) => { clear(); void queryClient.invalidateQueries({ queryKey: ["orders"] }); router.replace(order.payment_method === "COD" ? "/orders/success" : `/orders#${order.id}`); },
  });

  if (!ready || !items.length) {
    return <main className="p-8"><Button onClick={() => router.replace("/cart")}>Review cart and pickup</Button></main>;
  }

  return (
    <main className="wrap py-10">
      <h1 className="mb-7 text-4xl font-bold">Checkout</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <section className="panel space-y-6">
          <PickupSummary />
          <h2>Contact details</h2>
          {!user ? (
            <div className="grid max-w-md gap-4">
              <label className="space-y-2">
                <span className="text-sm font-medium">Phone number</span>
                <Input value={phone} autoComplete="tel" onChange={(event) => {
                  setPhone(event.target.value);
                  setMessage("");
                  sendOtpMutation.reset();
                  verifyOtpMutation.reset();
                }} disabled={sendOtpMutation.isPending || verifyOtpMutation.isPending} inputMode="tel"/>
              </label>
              <Button variant={message ? "outline" : "primary"} disabled={!phone || verifyOtpMutation.isPending} onClick={() => sendOtpMutation.mutate()} isLoading={sendOtpMutation.isPending}>
                <Phone size={16}/>{message ? "Resend code" : "Send verification code"}
              </Button>
              {message && <>
                <label className="space-y-2">
                  <span className="text-sm font-medium">Enter the six-digit code sent to {phone}</span>
                  <Input value={otp} autoComplete="one-time-code" onChange={(event) => setOtp(event.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" maxLength={6}/>
                </label>
                <Button disabled={otp.length !== 6 || sendOtpMutation.isPending} onClick={() => verifyOtpMutation.mutate()} isLoading={verifyOtpMutation.isPending}>
                  <Lock size={16}/>Verify and continue
                </Button>
              </>}
              {(sendOtpMutation.error || verifyOtpMutation.error) && <p role="alert" className="text-error">{sendOtpMutation.error?.message || verifyOtpMutation.error?.message}</p>}
            </div>
          ) : <p className="flex items-center gap-2"><Phone size={17}/>{user.phone}</p>}
        </section>
        <aside className="panel space-y-5">
          <h2>{restaurant?.name}</h2>
          {items.map(({ menuItem, quantity }) => (
            <div key={menuItem.id} className="flex justify-between gap-4 text-sm">
              <span>{quantity} × {menuItem.name}</span><span>{formatMoney(Number(menuItem.price) * quantity)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-border pt-5 text-lg font-semibold"><span>Total</span><span>{formatMoney(total)}</span></div>
          <p className="text-sm text-text-secondary">{restaurant?.prepaid_only ? "Pay online to confirm your meal. Your slot is held for up to 10 minutes or until cutoff, whichever comes first." : "Pay in cash at pickup. Show your PIN to collect your meal."}</p>
          <Button className="w-full" disabled={!user} isLoading={placeOrderMutation.isPending} onClick={() => placeOrderMutation.mutate()}>{restaurant?.prepaid_only ? "Continue to payment" : "Place order"} · {formatMoney(total)}</Button>
          {placeOrderMutation.error && <p role="alert" className="text-error">{placeOrderMutation.error.message}</p>}
          <button className="block w-full text-center text-sm font-semibold text-primary" onClick={() => router.push("/cart")}>Edit cart</button>
        </aside>
      </div>
    </main>
  );
}
