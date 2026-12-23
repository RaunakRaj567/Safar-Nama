"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Mail, MessageCircle, Mountain, Phone, ShieldCheck, Ticket } from "lucide-react";
import type { PricingStatus } from "@/lib/db";
import { ENQUIRY_CONTACT, TRIP_INFO } from "@/lib/trip-data";
import GallerySection from "./GallerySection";
import HeroSection from "./HeroSection";
import InclusionsSection from "./InclusionsSection";
import ItinerarySection from "./ItinerarySection";
import JammingSpecialSection from "./JammingSpecialSection";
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
      if (
        typeof data?.currentUnitPrice !== "number" ||
        typeof data?.confirmedSlots !== "number"
      ) {
        return;
      }
      setPricing({
        originalPrice: data.originalPrice,
        earlyBirdPrice: data.earlyBirdPrice,
        regularOfferPrice: data.regularOfferPrice,
        earlyBirdLimit: data.earlyBirdLimit,
        confirmedSlots: data.confirmedSlots,
        earlyBirdRemaining: data.earlyBirdRemaining,
        isEarlyBirdActive: Boolean(data.isEarlyBirdActive),
        currentUnitPrice: data.currentUnitPrice,
        saveAmount: data.saveAmount,
        activeTier: data.activeTier === "regular" ? "regular" : "early_bird",
        pendingCount: Number(data.pendingCount ?? 0),
      });
    } catch {
      // ignore transient poll errors
    }
  }, []);

  useEffect(() => {
    // Terminate any active admin session whenever the user visits the main website
    fetch("/api/admin/logout", { method: "POST", keepalive: true }).catch(
      () => undefined
    );
    void refreshPricing();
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
        <JammingSpecialSection />
        <ItinerarySection />
        <GallerySection />
        <InclusionsSection />
        <PaymentAndBookingSection
          pricing={pricing}
          upi={upi}
          onPricingRefresh={refreshPricing}
        />

        {/* Highlighted Enquiry Contact Section */}
        <section className="border-t border-amber-200 bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7]/70 to-[#FFF7ED] py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-5 rounded-2xl border-2 border-[#EA580C]/30 bg-white p-6 shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div>
                <span className="inline-block rounded-md bg-[#EA580C] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  For Enquiry Contact
                </span>
                <h2 className="mt-2 font-serif text-xl font-bold text-[#0C1B2A] sm:text-2xl">
                  Have Questions About the Manali – Kasol Special?
                </h2>
                <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                  Call, WhatsApp, or email our trip coordinator directly for
                  seat availability, pickup, or payment help.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:min-w-[320px]">
                <a
                  href={ENQUIRY_CONTACT.phoneHref}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0C1B2A] px-4 py-2.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#162C44]"
                >
                  <Phone className="h-4 w-4 text-amber-300" />
                  {ENQUIRY_CONTACT.phoneDisplay}
                </a>
                <a
                  href={ENQUIRY_CONTACT.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#115E59]"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Enquiry ({ENQUIRY_CONTACT.phoneDisplay})
                </a>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <a
                    href={ENQUIRY_CONTACT.femalePhoneHref}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900 transition hover:bg-rose-100"
                  >
                    <Phone className="h-3.5 w-3.5 text-rose-600" />
                    Female: {ENQUIRY_CONTACT.femalePhoneDisplay}
                  </a>
                  <a
                    href={ENQUIRY_CONTACT.femaleWhatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#115E59]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Female WhatsApp
                  </a>
                </div>
                <a
                  href={ENQUIRY_CONTACT.emailHref}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
                >
                  <Mail className="h-4 w-4 text-[#EA580C]" />
                  {ENQUIRY_CONTACT.email}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0C1B2A] py-10 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-sky-300">
              <Mountain className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-wider text-white">
                TRIPSATHI – MANALI – KASOL SPECIAL
              </p>
              <p className="text-xs text-slate-400">
                {TRIP_INFO.dates} • Pickup: {TRIP_INFO.departurePoint}
              </p>
              <p className="mt-1 text-xs font-semibold text-amber-300">
                Enquiry: {ENQUIRY_CONTACT.phoneDisplay} • {ENQUIRY_CONTACT.email}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-rose-300">
                Female Enquiry:{" "}
                <a
                  href={ENQUIRY_CONTACT.femalePhoneHref}
                  className="hover:underline"
                >
                  {ENQUIRY_CONTACT.femalePhoneDisplay}
                </a>{" "}
                •{" "}
                <a
                  href={ENQUIRY_CONTACT.femaleWhatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-teal-300 hover:underline"
                >
                  WhatsApp
                </a>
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
