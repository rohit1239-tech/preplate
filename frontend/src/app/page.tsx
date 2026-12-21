import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarClock, MapPin, ShoppingBag, KeyRound } from "lucide-react";
import { RestaurantList } from "@/features/restaurants/restaurant-list";

export default function Home() {
  return (
    <main className="wrap home">
      <section className="hero">
        <div className="copy">
          <p className="eyebrow"><CalendarClock size={17}/> Scheduled pickup</p>
          <h1>Good food,<br/><em>right on time.</em></h1>
          <p className="intro">Preorder lunch or dinner before the kitchen cutoff. Collect your meal with a pickup PIN.</p>
          <div className="actions">
            <Link className="start" href="/locations"><MapPin size={18}/>Choose pickup<ArrowRight size={17}/></Link>
            <a href="#restaurants">Browse menus <ArrowRight size={16}/></a>
          </div>
        </div>
        <div className="dish" aria-hidden="true">
          <div className="plate"><Image src="/photos/bowl.jpg" alt="" priority fill sizes="(max-width: 700px) 70vw, 450px"/></div>
          <svg viewBox="0 0 100 80" className="rays" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round">
            <path d="M25 41 37 8M48 54 82 26M60 74 94 68"/>
          </svg>
          <svg viewBox="0 0 126 126" className="seal">
            <defs><path id="rim" d="M63,63 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs>
            <circle cx="63" cy="63" r="62" fill="#ff9966"/>
            <text fill="currentColor" fontSize="12" fontWeight="800" letterSpacing="2">
              <textPath href="#rim" textLength="274">PREPLATE • PICKUP • PREPLATE • PICKUP • </textPath>
            </text>
            <circle cx="63" cy="63" r="32" fill="none" stroke="currentColor" strokeWidth="2"/>
            <path d="M52 53v6m22-6v6M47 70q16 21 32 0" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
          </svg>
        </div>
      </section>
      <RestaurantList home />
      <section className="how">
        <h2>How it works</h2>
        <div className="grid gap-7 md:grid-cols-3">
          <div><MapPin/><h3>Choose your pickup</h3><p>Select a nearby location, date and time slot.</p></div>
          <div><ShoppingBag/><h3>Order ahead</h3><p>Choose your meals and pay online at prepaid kitchens. Your order updates automatically.</p></div>
          <div><KeyRound/><h3>Collect with your PIN</h3><p>Show the PIN in My orders when you collect your meal. No screenshots needed.</p></div>
        </div>
      </section>
    </main>
  );
}
