import { VerifyOtpClient } from "./verify-otp-client";
import { redirect } from "next/navigation";
import { normalizeRole } from "@/lib/auth-roles";

export default async function VerifyOtpPage({ searchParams }: { searchParams: Promise<{ phone?: string; role?: string }> }) {
  const params = await searchParams;
  if (!params.phone) redirect("/login");
  return <VerifyOtpClient phone={params.phone} role={normalizeRole(params.role)} />;
}
