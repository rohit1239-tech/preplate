"use client";

import { demoMode } from "@/lib/config";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyOtp } from "@/services/api";
import { useAuthStore } from "@/store";
import type { UserRole } from "@/types";

const roleRedirects: Record<UserRole, string> = {
  CUSTOMER: "/locations",
  RESTAURANT_ADMIN: "/restaurant",
  PLATFORM_ADMIN: "/admin",
};

export function VerifyOtpClient({ phone, role }: { phone: string; role: UserRole }) {
  const router = useRouter();
  const [otp, setOtp] = useState(demoMode ? "123456" : "");
  const setSession = useAuthStore((state) => state.setSession);
  const mutation = useMutation({
    mutationFn: () => verifyOtp({ phone, otp, role }),
    onSuccess: (session) => {
      setSession(session);
      router.replace(roleRedirects[session.user.role]);
    },
  });

  return (
    <main className="grid place-items-center px-4 py-16">
      <section className="panel w-full max-w-md">
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-success-surface text-success"><ShieldCheck className="size-6" /></div>
        <h1 className="text-3xl font-semibold">Check your phone</h1>
        <p className="mt-2 text-text-secondary">Enter the six-digit code for {phone}.</p>

        <form className="mt-6 space-y-4" onSubmit={(event) => { event.preventDefault(); mutation.mutate(); }}>
          <Input required pattern="[0-9]{6}" className="text-center text-2xl tracking-[.35em]" aria-label="Verification code" autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value)} inputMode="numeric" maxLength={6} />
          <Button className="w-full" isLoading={mutation.isPending} type="submit">Verify and continue</Button>
          {mutation.error ? <p className="text-sm text-error">{mutation.error.message}</p> : null}
          <Link href="/login" className="block text-center text-sm text-primary underline">Change phone number</Link>
        </form>
      </section>
    </main>
  );
}
