"use client";

import Link from "next/link";
import { useAuthStore } from "@/store";

export default function RestaurantLayout({ children }: { children: React.ReactNode }) {
  const role = useAuthStore((state) => state.user?.role);
  if (role !== "RESTAURANT_ADMIN") {
    return <main className="p-8"><Link href="/login?role=RESTAURANT_ADMIN">Sign in as a restaurant administrator</Link></main>;
  }
  return children;
}
