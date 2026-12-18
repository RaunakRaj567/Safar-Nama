"use client";

import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight, X } from "lucide-react";
import { GALLERY_ITEMS, type GalleryItem } from "@/lib/trip-data";

export default function GallerySection() {
  const [filter, setFilter] = useState<"all" | "destinations" | "stay">("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleItems =
    filter === "all"
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === filter);

  const openItem: GalleryItem | null =
    lightboxIndex !== null ? visibleItems[lightboxIndex] ?? null : null;

  return (
    <section id="gallery" className="border-y border-slate-200 bg-[#F3F6FA] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0F766E]">
              <Camera className="h-3.5 w-3.5" />
              Visual Preview
            </p>
            <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#0C1B2A] sm:text-4xl">
              Manali, Kasol &amp; Manikaran Gallery
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Tap any photograph to enlarge — Kasol riverside cafés, Manikaran hot springs, snowy peaks, and 4-star hotel rooms.
            </p>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: "all", label: "All Photos" },
              { id: "destinations", label: "Sightseeing & Snow" },
              { id: "stay", label: "Hotel Rooms" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id as "all" | "destinations" | "stay");
                  setLightboxIndex(null);
                }}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  filter === tab.id
                    ? "bg-[#0C1B2A] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:text-[#0C1B2A]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Bento / Magazine Photo Grid */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {visibleItems.map((item, idx) => {
            const isFeatured = filter === "all" && idx === 0;
            return (
              <button
                key={item.src}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-left shadow-xs transition hover:shadow-lg ${
                  isFeatured
                    ? "col-span-2 row-span-2 aspect-[4/3] sm:aspect-auto sm:h-full"
                    : "aspect-[4/3]"
                }`}
              >
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3">
                  <p className="line-clamp-1 text-xs font-bold text-white sm:text-sm">
                    {item.title}
                  </p>
                  <p className="hidden line-clamp-1 text-[11px] text-slate-200 sm:block">
                    {item.caption}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lightbox */}
      {openItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#0C1B2A]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close image"
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex max-h-[72vh] items-center justify-center bg-black">
              <img
                src={openItem.src}
                alt={openItem.title}
                className="max-h-[72vh] w-full object-contain"
              />
              {visibleItems.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + visibleItems.length) %
                          visibleItems.length
                      )
                    }
                    className="absolute left-2 rounded-full bg-black/60 p-2 text-white hover:bg-black"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % visibleItems.length)
                    }
                    className="absolute right-2 rounded-full bg-black/60 p-2 text-white hover:bg-black"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-4 text-white">
              <p className="text-sm font-bold">{openItem.title}</p>
              <p className="mt-0.5 text-xs text-slate-300">{openItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
