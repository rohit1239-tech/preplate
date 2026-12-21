"use client";

import { demoMode } from "@/lib/config";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendOtp } from "@/services/api";
import type { UserRole } from "@/types";

const roleDefaults: Record<UserRole, { phone: string; label: string }> = {
  CUSTOMER: { phone: "9999990002", label: "Customer" },
  RESTAURANT_ADMIN: { phone: "9999990001", label: "Restaurant admin" },
  PLATFORM_ADMIN: { phone: "9999990000", label: "Platform admin" },
};

export function LoginClient({ initialRole }: { initialRole: UserRole }) {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>(initialRole);
  const [phone, setPhone] = useState(demoMode ? roleDefaults[initialRole].phone : "");
  const mutation = useMutation({
    mutationFn: () => sendOtp({ phone }),
    onSuccess: () => router.push(`/verify-otp?phone=${encodeURIComponent(phone)}&role=${role}`),
  });

  function chooseRole(nextRole: UserRole) {
    setRole(nextRole);
    setPhone(roleDefaults[nextRole].phone);
  }

  return (
    <main className="wrap grid items-center gap-8 py-10 md:grid-cols-2 lg:gap-16">
      <section className="relative hidden h-[min(72vh,640px)] overflow-hidden rounded-3xl bg-primary md:block">
        <Image src="/photos/thali.jpg" alt="" fill className="object-cover" sizes="50vw" priority/>
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-[#082f25] via-transparent to-transparent p-10">
          <p className="text-4xl font-semibold tracking-tight text-white lg:text-5xl">Your next meal<br/>is a few taps away.</p>
        </div>
      </section>
      <form className="mx-auto w-full max-w-md space-y-6" onSubmit={(event) => { event.preventDefault(); mutation.mutate(); }}>
        <div>
          <h1 className="text-4xl font-bold">Sign in to Preplate</h1>
          <p className="mt-3 text-text-secondary">We’ll send a one-time code to your phone.</p>
        </div>
        {demoMode && (
          <fieldset className="rounded-2xl bg-secondary p-4">
            <legend className="px-2 text-sm font-semibold text-primary">Local demo</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(roleDefaults) as UserRole[]).map((key) => (
                <button key={key} type="button" disabled={mutation.isPending} aria-pressed={role === key}
                  onClick={() => chooseRole(key)}
                  className="rounded-full bg-white px-3 py-2 text-sm font-medium aria-pressed:bg-primary aria-pressed:text-white">
                  {roleDefaults[key].label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm">Demo code <strong>123456</strong></p>
          </fieldset>
        )}
        <label className="block space-y-2">
          <span className="text-sm font-semibold">Phone number</span>
          <Input required type="tel" placeholder="Enter phone number" autoComplete="tel" disabled={mutation.isPending} value={phone} onChange={(event) => setPhone(event.target.value)}/>
        </label>
        <Button type="submit" className="h-12 w-full" isLoading={mutation.isPending}><Phone size={17}/>Send code</Button>
        {mutation.error && <p role="alert" className="text-sm text-error">{mutation.error.message}</p>}
      </form>
    </main>
  );
}
