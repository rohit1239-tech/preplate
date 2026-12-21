"use client";

import { ChevronDown, LogOut, MapPin, Menu, ShoppingBag, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuthStore, useLocalCartStore } from "@/store";

export function SiteHeader() {
  const path = usePathname();
  return <Navigation key={path} path={path} />;
}

function Navigation({ path }: { path: string }) {
  const { user, clearSession } = useAuthStore();
  const count = useLocalCartStore((state) => state.items.reduce((n, item) => n + item.quantity, 0));
  const [open, setOpen] = useState(false);
  const links = [
    ["/", "Home"], ["/restaurants", "Restaurants"], ["/orders", "My orders"],
  ];
  if (user?.role === "RESTAURANT_ADMIN") links.push(["/restaurant", "Dashboard"]);
  if (user?.role === "PLATFORM_ADMIN") links.push(["/admin", "Dashboard"]);
  const nav = links.map(([url, title]) => (
    <Link key={url} href={url} aria-current={path === url || path.startsWith(url + "/") ? "page" : undefined}>
      {title}
    </Link>
  ));
  return (
    <header className="site-head" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <div className="wrap bar">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="13" fill="currentColor"/>
            <path d="M7 25h26M10 21a10 10 0 0 1 20 0ZM20 11V8M12 29h16" fill="none" stroke="#ffda6a" strokeWidth="2.6" strokeLinecap="round"/>
          </svg>Preplate
        </Link>
        <nav className="desktop-nav">{nav}</nav>
        <Link className="pickup-link" href="/locations"><MapPin size={17}/>Pickup location<ChevronDown size={14}/></Link>
        {user ? <button className="account" onClick={clearSession} aria-label="Sign out"><LogOut size={18}/><span>Sign out</span></button>
          : <Link className="account" href="/login" aria-label="Sign in"><UserRound size={18}/><span>Sign in</span></Link>}
        <Link className="cart-link" href="/cart" aria-label={`Cart, ${count} items`}>
          <ShoppingBag size={17}/> Cart <span>{count}</span>
        </Link>
        <button className="mobile-toggle" aria-label="Navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X/> : <Menu/>}
        </button>
      </div>
      {open && <nav className="mobile-nav" onClick={() => setOpen(false)}>{nav}<Link href="/locations">Pickup location</Link>
        {user && <Link href="/notifications">Notifications</Link>}
      </nav>}
    </header>
  );
}
