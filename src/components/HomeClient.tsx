"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Mountain, ShieldCheck, Ticket } from "lucide-react";
import type { PricingStatus } from "@/lib/db";
import GallerySection from "./GallerySection";
import HeroSection from "./HeroSection";
import InclusionsSection from "./InclusionsSection";
import ItinerarySection from "./ItinerarySection";
import MobileStickyBar from "./MobileStickyBar";
import Navbar from "./Navbar";
import PaymentAndBookingSection, {
  type UpiConfig,
} from "./PaymentAndBookingSection";

export default function HomeClient({
  initialPricing,
  upi,
}: {
  initialPricing: PricingStatus;
  upi: UpiConfig;
}) {
  const [pricing, setPricing] = useState<PricingStatus>(initialPricing);

  const refreshPricing = useCallback(async () => {
    try {
      const res = await fetch("/api/pricing-status", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setPricing({
        originalPrice: data.originalPrice,
        earlyBirdPrice: data.earlyBirdPrice,
        regularOfferPrice: data.regularOfferPrice,
        earlyBirdLimit: data.earlyBirdLimit,
        confirmedSlots: data.confirmedSlots,
        earlyBirdRemaining: data.earlyBirdRemaining,
        isEarlyBirdActive: data.isEarlyBirdActive,
        currentUnitPrice: data.currentUnitPrice,
        saveAmount: data.saveAmount,
        activeTier: data.activeTier,
        pendingCount: data.pendingCount,
      });
    } catch {
      // ignore transient poll errors
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      void refreshPricing();
    }, 20000);
    const onFocus = () => void refreshPricing();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshPricing]);

  return (
    <div className="min-h-screen pb-16 md:pb-0">
      <Navbar />
      <main>
        <HeroSection pricing={pricing} />
        <ItinerarySection />
        <GallerySection />
        <InclusionsSection />
        <PaymentAndBookingSection
          pricing={pricing}
          upi={upi}
          onPricingRefresh={refreshPricing}
        />
      </main>

      <footer className="bg-[#0C1B2A] py-10 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-sky-300">
              <Mountain className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-wider text-white">
                SAFARNAMA – MANALI WINTER TRIP
              </p>
              <p className="text-xs text-slate-400">
                22nd – 25th January • Ex-LPU, Jalandhar
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-semibold">
            <Link
              href="/track"
              className="inline-flex items-center gap-1.5 text-sky-300 hover:text-white"
            >
              <Ticket className="h-4 w-4" />
              Track Registration &amp; E-Ticket
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4 text-sky-300" />
              Admin Payment Portal
            </Link>
          </div>
        </div>
      </footer>

      <MobileStickyBar pricing={pricing} />
    </div>
  );
}
