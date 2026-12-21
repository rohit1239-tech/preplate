import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";

import { AppProviders } from "@/app/providers";
import "@fontsource-variable/fraunces/wght-italic.css";
import { SiteHeader } from "@/components/layout/site-header";
import "./globals.css";
import "./storefront.css";

export const metadata: Metadata = {
  title: "Preplate",
  description: "Scheduled meals for fixed pickup locations.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf9f6",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AppProviders><SiteHeader />{children}</AppProviders>
      </body>
    </html>
  );
}
