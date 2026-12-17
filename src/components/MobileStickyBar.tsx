"use client";

import { ArrowRight } from "lucide-react";
import type { PricingStatus } from "@/lib/db";
import { getEarlyBirdDisplayStats } from "@/lib/trip-data";

export default function MobileStickyBar({ pricing }: { pricing: PricingStatus }) {
  const { booked } = getEarlyBirdDisplayStats(
    pricing.confirmedSlots,
    pricing.earlyBirdLimit
  );

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 text-[#0C1B2A] shadow-[0_-4px_20px_rgba(12,27,42,0.08)] backdrop-blur-md md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs text-slate-400 line-through">
              ₹{pricing.originalPrice.toLocaleString("en-IN")}
            </span>
            <span className="text-lg font-black text-[#0C1B2A]">
              ₹{pricing.currentUnitPrice.toLocaleString("en-IN")}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              /person
            </span>
          </div>
          <p className="text-[11px] font-semibold text-[#0F766E]">
            {booked}/{pricing.earlyBirdLimit} Early Bird Slots
          </p>
        </div>
        <a
          href="#book-now"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-bold text-white shadow-xs"
        >
          Book Now
          <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
