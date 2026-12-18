"use client";

import { useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Compass, MapPin } from "lucide-react";
import { ITINERARY, TRIP_HIGHLIGHTS, TRIP_INFO } from "@/lib/trip-data";

const DAY_ACCENTS = [
  { border: "border-l-[#0284C7]", badge: "bg-[#0284C7] text-white", tag: "text-[#0284C7]" },
  { border: "border-l-[#0F766E]", badge: "bg-[#0F766E] text-white", tag: "text-[#0F766E]" },
  { border: "border-l-[#EA580C]", badge: "bg-[#EA580C] text-white", tag: "text-[#EA580C]" },
  { border: "border-l-[#7C3AED]", badge: "bg-[#7C3AED] text-white", tag: "text-[#7C3AED]" },
  { border: "border-l-[#0C1B2A]", badge: "bg-[#0C1B2A] text-white", tag: "text-[#0C1B2A]" },
];

export default function ItinerarySection() {
  const [activeDay, setActiveDay] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  function handleCarouselScroll() {
    const container = carouselRef.current;
    if (!container) return;
    const containerCenter = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let minDist = Infinity;

    cardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(containerCenter - cardCenter);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeDay) {
      setActiveDay(closestIdx);
    }
  }

  function scrollToDay(idx: number) {
    const bounded = Math.max(0, Math.min(ITINERARY.length - 1, idx));
    const card = cardRefs.current[bounded];
    if (card && carouselRef.current) {
      carouselRef.current.scrollTo({
        left: card.offsetLeft - 16,
        behavior: "smooth",
      });
    }
    setActiveDay(bounded);
  }

  return (
    <section id="itinerary" className="bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0284C7]">
              <Compass className="h-3.5 w-3.5" />
              Trip Schedule
            </p>
            <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#0C1B2A] sm:text-4xl">
              Day-Wise Manali – Kasol Itinerary
            </h2>
          </div>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">
            {TRIP_INFO.dates} • {TRIP_INFO.duration} • Pickup: {TRIP_INFO.departurePoint}
          </p>
        </div>

        {/* Mobile Swipe Hint & Quick Arrows */}
        <div className="mt-5 flex items-center justify-between lg:hidden">
          <p className="text-xs font-bold text-slate-500">
            Swipe tiles to explore all days ({activeDay + 1}/{ITINERARY.length})
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollToDay(activeDay - 1)}
              disabled={activeDay === 0}
              aria-label="Previous day"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#0C1B2A] transition active:scale-95 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToDay(activeDay + 1)}
              disabled={activeDay === ITINERARY.length - 1}
              aria-label="Next day"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#0C1B2A] transition active:scale-95 disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Swipeable Day Tiles */}
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden lg:hidden"
        >
          {ITINERARY.map((item, idx) => {
            const accent = DAY_ACCENTS[idx % DAY_ACCENTS.length];
            return (
              <article
                key={item.day}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className={`flex w-[86%] shrink-0 snap-center flex-col justify-between rounded-xl border border-slate-200 border-l-4 bg-white p-5 shadow-xs sm:w-[72%] ${accent.border}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${accent.badge}`}>
                      {item.day}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {item.date}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-[#0C1B2A]">
                    {item.title}
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  {item.places && (
                    <div className="mt-4 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Places to Explore
                      </p>
                      {item.places.map((p) => (
                        <div
                          key={p.name}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                        >
                          <p className="flex items-center gap-1.5 text-sm font-bold text-[#0C1B2A]">
                            <MapPin className={`h-3.5 w-3.5 ${accent.tag}`} />
                            {p.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {p.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {item.note && (
                  <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2.5 text-xs font-medium text-amber-950">
                    {item.note}
                  </p>
                )}
              </article>
            );
          })}
        </div>

        {/* Mobile Swipe Progress Dots */}
        <div className="mt-2 flex items-center justify-center gap-1.5 lg:hidden">
          {ITINERARY.map((item, idx) => (
            <button
              key={item.day}
              type="button"
              onClick={() => scrollToDay(idx)}
              aria-label={`Go to ${item.day}`}
              className={`h-2 rounded-full transition-all ${
                activeDay === idx
                  ? "w-6 bg-[#0C1B2A]"
                  : "w-2 bg-slate-300"
              }`}
            />
          ))}
        </div>

        {/* Desktop Clean Editorial Grid */}
        <div className="mt-8 hidden gap-5 lg:grid lg:grid-cols-2">
          {ITINERARY.map((item, idx) => {
            const accent = DAY_ACCENTS[idx % DAY_ACCENTS.length];
            const isLastOdd =
              ITINERARY.length % 2 === 1 && idx === ITINERARY.length - 1;
            return (
              <article
                key={item.day}
                className={`flex flex-col justify-between rounded-xl border border-slate-200 border-l-4 bg-white p-6 shadow-xs transition hover:shadow-md ${
                  accent.border
                } ${isLastOdd ? "lg:col-span-2" : ""}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-md px-2.5 py-1 text-xs font-bold tracking-wide ${accent.badge}`}>
                      {item.day}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {item.date}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-xl font-extrabold text-[#0C1B2A]">
                    {item.title}
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  {item.places && (
                    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      {item.places.map((p) => (
                        <div
                          key={p.name}
                          className="rounded-lg border border-slate-100 bg-slate-50/80 p-3"
                        >
                          <p className="flex items-center gap-1.5 text-sm font-bold text-[#0C1B2A]">
                            <MapPin className={`h-3.5 w-3.5 shrink-0 ${accent.tag}`} />
                            {p.name}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {p.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {item.note && (
                  <p className="mt-5 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs font-medium text-amber-950">
                    {item.note}
                  </p>
                )}
              </article>
            );
          })}
        </div>

        {/* Clean Highlights Strip */}
        <div className="mt-8 rounded-xl border border-slate-200 bg-[#0C1B2A] p-6 text-white sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">
                Trip Highlights
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold sm:text-2xl">
                Mountains Are Calling! Let&apos;s make this trip memorable.
              </h3>
            </div>
            <a
              href="#book-now"
              className="shrink-0 rounded-lg bg-[#EA580C] px-5 py-2.5 text-center text-xs font-bold text-white transition hover:bg-[#C2410C]"
            >
              Reserve Your Seat
            </a>
          </div>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {TRIP_HIGHLIGHTS.map((hl) => (
              <div
                key={hl}
                className="rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200"
              >
                <span className="mr-1.5 text-[#38BDF8]">✓</span>
                {hl}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
