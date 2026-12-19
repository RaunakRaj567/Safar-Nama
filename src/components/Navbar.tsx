"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Mountain, ShieldCheck, Ticket, X } from "lucide-react";

const NAV_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "Itinerary", href: "/#itinerary" },
  { label: "Gallery", href: "/#gallery" },
  { label: "Inclusions", href: "/#inclusions" },
  { label: "Payment", href: "/#payment" },
  { label: "Book Now", href: "/#book-now" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 text-[#0C1B2A] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/#home" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0C1B2A] text-white">
            <Mountain className="h-5 w-5 text-sky-300" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-[0.14em] text-[#0C1B2A] sm:text-base">
              TRIPSATHI
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#0284C7]">
              Manali – Kasol Special
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((item) =>
            item.label === "Book Now" ? (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#C2410C]"
              >
                Book Now
              </a>
            ) : (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-600 transition hover:text-[#0C1B2A]"
              >
                {item.label}
              </a>
            )
          )}
          <div className="h-4 w-px bg-slate-200" />
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0C1B2A]"
          >
            <Ticket className="h-4 w-4" />
            Track Status
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-100"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#0284C7]" />
            Admin
          </Link>
        </nav>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <a
            href="/#book-now"
            className="rounded-lg bg-[#EA580C] px-3.5 py-1.5 text-xs font-bold text-white"
          >
            Book Now
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0C1B2A]"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-semibold text-[#0C1B2A] hover:bg-slate-50"
              >
                {item.label}
              </a>
            ))}
            <div className="my-1.5 border-t border-slate-100" />
            <Link
              href="/track"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#0F766E] hover:bg-teal-50"
            >
              <Ticket className="h-4 w-4" />
              Track Registration / E-Ticket
            </Link>
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ShieldCheck className="h-4 w-4 text-[#0284C7]" />
              Admin Payment Portal
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
