"use client";

import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  Flame,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  Play,
  Snowflake,
  X,
} from "lucide-react";
import type { PricingStatus } from "@/lib/db";
import {
  ENQUIRY_CONTACT,
  getEarlyBirdDisplayStats,
  TRIP_INFO,
} from "@/lib/trip-data";

export default function HeroSection({
  pricing,
}: {
  pricing: PricingStatus;
}) {
  const [reelOpen, setReelOpen] = useState(false);

  const { booked, remaining, progressPct } = getEarlyBirdDisplayStats(
    pricing.confirmedSlots,
    pricing.earlyBirdLimit
  );

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#0C1B2A] text-white"
    >
      {/* Full-bleed Manali Photography with Ultra-Light Scrim so Atal Tunnel shines through clearly */}
      <div className="absolute inset-0">
        <img
          src="/images/atal-tunnel.jpeg"
          alt="Atal Tunnel and snow mountains in Manali"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C1B2A]/50 via-[#0C1B2A]/20 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C1B2A]/45 via-transparent to-[#0C1B2A]/10" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-16">
        <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Hero Story */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0C1B2A]/65 px-3.5 py-1.5 text-xs font-semibold text-sky-100 backdrop-blur-sm">
                <Snowflake className="h-3.5 w-3.5 text-sky-300" />
                <span>{TRIP_INFO.dates}</span>
                <span className="text-white/40">|</span>
                <span>{TRIP_INFO.duration}</span>
              </div>
              <span className="inline-flex items-center rounded-full border border-amber-300/40 bg-amber-500/20 px-3 py-1.5 text-[11px] font-extrabold tracking-wide text-amber-200 backdrop-blur-sm">
                {TRIP_INFO.partnerBanner}
              </span>
            </div>

            <h1 className="mt-4 font-serif text-3xl font-bold leading-[1.15] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] sm:text-5xl lg:text-[52px]">
              {TRIP_INFO.heroHeading}
            </h1>

            <p className="mt-4 max-w-xl rounded-xl bg-[#0C1B2A]/50 px-3.5 py-2.5 text-sm leading-relaxed text-white backdrop-blur-[2px] sm:text-base">
              {TRIP_INFO.heroDescription}
            </p>

            {/* Clean Editorial Metadata Strip */}
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-white">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C1B2A]/65 px-3 py-1.5 backdrop-blur-sm">
                <MapPin className="h-3.5 w-3.5 text-[#FB923C]" />
                Pickup: {TRIP_INFO.departurePoint}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C1B2A]/65 px-3 py-1.5 backdrop-blur-sm">
                <Calendar className="h-3.5 w-3.5 text-sky-300" />
                {TRIP_INFO.dates}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C1B2A]/65 px-3 py-1.5 backdrop-blur-sm">
                <Flame className="h-3.5 w-3.5 text-amber-300" />
                DJ Party &amp; Bonfire Both Days
              </span>
              <a
                href="#jamming-special"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/50 bg-amber-500/25 px-3 py-1.5 font-extrabold text-amber-100 backdrop-blur-sm transition hover:bg-amber-500/40"
              >
                <Music className="h-3.5 w-3.5 text-amber-300" />
                Special Jamming: Aryan Singh &amp; Sumit Sharma
              </a>
              <a
                href="#jamming-special"
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300/40 bg-sky-500/20 px-3 py-1.5 font-bold text-sky-100 backdrop-blur-sm transition hover:bg-sky-500/35"
              >
                🏆 Exciting Group Activities • Special Prizes to Winners
              </a>
            </div>

            {/* Real Photo Strip — Links to Gallery */}
            <a
              href="#gallery"
              className="group mt-6 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0C1B2A]/65 p-2 pr-4 backdrop-blur-sm transition hover:border-sky-300/60 hover:bg-[#0C1B2A]/80"
            >
              <div className="flex -space-x-2.5">
                {[
                  { src: "/images/kasol-parvati-valley.jpeg", alt: "Kasol Parvati Valley" },
                  { src: "/images/manikaran-sahib.jpeg", alt: "Manikaran Sahib" },
                  { src: "/images/sissu-valley.jpeg", alt: "Sissu Valley" },
                  { src: "/images/room-mountain-view.jpeg", alt: "4-Star Manali Stay" },
                ].map((thumb) => (
                  <img
                    key={thumb.src}
                    src={thumb.src}
                    alt={thumb.alt}
                    className="h-10 w-10 rounded-full border-2 border-white/80 object-cover shadow-md transition group-hover:scale-105"
                  />
                ))}
              </div>
              <div className="text-xs leading-snug text-slate-100">
                <p className="font-bold text-white">
                  Manali • Solang • Atal Tunnel • Kasol • Manikaran
                </p>
                <p className="text-slate-200 group-hover:text-sky-200">
                  Preview Kasol, Manikaran, snow peaks &amp; 4-star rooms →
                </p>
              </div>
            </a>

            {/* CTAs */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#book-now"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#C2410C]"
              >
                Book Now — ₹{pricing.currentUnitPrice.toLocaleString("en-IN")}
                <ArrowRight className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={() => setReelOpen(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#0C1B2A]/60 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-[#0C1B2A]/80"
              >
                <Play className="h-4 w-4 fill-white text-white" />
                Watch Trip Video
              </button>
            </div>

            {/* Highlighted Top Enquiry / Trip Discussion Bar */}
            <div className="mt-5 rounded-xl border border-amber-300/40 bg-[#0C1B2A]/75 p-3.5 backdrop-blur-md">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                For Enquiry &amp; Trip Discussion
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold">
                <a
                  href={ENQUIRY_CONTACT.phoneHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[#0C1B2A] transition hover:bg-amber-50"
                >
                  <Phone className="h-3.5 w-3.5 text-[#EA580C]" />
                  {ENQUIRY_CONTACT.phoneDisplay}
                </a>
                <a
                  href={ENQUIRY_CONTACT.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-white transition hover:bg-[#115E59]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
                <a
                  href={ENQUIRY_CONTACT.emailHref}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-white transition hover:bg-white/20"
                >
                  <Mail className="h-3.5 w-3.5 text-sky-300" />
                  <span className="break-all">{ENQUIRY_CONTACT.email}</span>
                </a>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2.5 text-xs font-bold">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-200">
                  Female Enquiry:
                </span>
                <a
                  href={ENQUIRY_CONTACT.femalePhoneHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-[#0C1B2A] transition hover:bg-rose-100"
                >
                  <Phone className="h-3.5 w-3.5 text-rose-600" />
                  {ENQUIRY_CONTACT.femalePhoneDisplay}
                </a>
                <a
                  href={ENQUIRY_CONTACT.femaleWhatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-white transition hover:bg-[#115E59]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Right Crisp Package Pricing Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-[#0C1B2A] shadow-2xl sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <span className="rounded-md bg-amber-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  {pricing.isEarlyBirdActive
                    ? "Early Bird Offer"
                    : "Standard Winter Offer"}
                </span>
                <span className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-bold text-[#0F766E]">
                  Save ₹{pricing.saveAmount.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="text-base font-semibold text-slate-400 line-through">
                  ₹{pricing.originalPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-4xl font-black tracking-tight text-[#0C1B2A]">
                  ₹{pricing.currentUnitPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  / person
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {pricing.isEarlyBirdActive ? (
                  <>
                    First <strong>{pricing.earlyBirdLimit} confirmed</strong> registrations pay ₹
                    {pricing.earlyBirdPrice.toLocaleString("en-IN")} per person. Price automatically switches to{" "}
                    <strong>₹{pricing.regularOfferPrice.toLocaleString("en-IN")}/person</strong> after {pricing.earlyBirdLimit} slots.
                  </>
                ) : (
                  <>
                    All {pricing.earlyBirdLimit} Early Bird slots are confirmed. Current package price is{" "}
                    <strong>₹{pricing.regularOfferPrice.toLocaleString("en-IN")} per person</strong> (₹
                    {(pricing.originalPrice - pricing.regularOfferPrice).toLocaleString("en-IN")} off ₹
                    {pricing.originalPrice.toLocaleString("en-IN")}).
                  </>
                )}
              </p>

              {/* Early Bird Slot Meter */}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#0C1B2A]">
                    {booked}/{pricing.earlyBirdLimit} Early Bird Slots Booked
                  </span>
                  <span className="text-[#EA580C]">
                    {pricing.isEarlyBirdActive
                      ? `${remaining} left`
                      : "Ended"}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#0284C7] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Counter updates only after payment verification.
                </p>
              </div>

              <a
                href="#payment"
                className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0C1B2A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#162C44]"
              >
                Proceed to Payment &amp; Register
                <ArrowRight className="h-4 w-4" />
              </a>

              <div className="mt-3 space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-950">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>Trip Discussion?</span>
                  <a
                    href={ENQUIRY_CONTACT.phoneHref}
                    className="font-extrabold text-[#EA580C] hover:underline"
                  >
                    {ENQUIRY_CONTACT.phoneDisplay}
                  </a>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 pt-1.5">
                  <span>Female Enquiry:</span>
                  <span className="flex items-center gap-2">
                    <a
                      href={ENQUIRY_CONTACT.femalePhoneHref}
                      className="font-extrabold text-rose-700 hover:underline"
                    >
                      {ENQUIRY_CONTACT.femalePhoneDisplay}
                    </a>
                    <a
                      href={ENQUIRY_CONTACT.femaleWhatsappHref}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-[#0F766E] hover:underline"
                    >
                      WhatsApp
                    </a>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Modal */}
      {reelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setReelOpen(false)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#0C1B2A] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-sm font-bold text-white">
                Tripsathi – Manali – Kasol Preview
              </span>
              <button
                type="button"
                onClick={() => setReelOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Close video"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <video
              src="/videos/manali-reel.mp4"
              controls
              autoPlay
              playsInline
              className="max-h-[75vh] w-full bg-black object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
