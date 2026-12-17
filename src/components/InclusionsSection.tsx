import { Check, Info, X } from "lucide-react";
import { EXCLUSIONS, INCLUSIONS } from "@/lib/trip-data";

export default function InclusionsSection() {
  return (
    <section id="inclusions" className="bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#EA580C]">
            <Info className="h-3.5 w-3.5" />
            Package Breakdown
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#0C1B2A] sm:text-4xl">
            Inclusions &amp; Exclusions
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Transparent summary of what your trip package covers.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {/* Inclusions */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-teal-100 bg-[#F0FDFA] px-5 py-4">
              <h3 className="text-base font-extrabold text-[#0F766E]">
                Included in Package
              </h3>
              <p className="text-xs text-teal-800">
                Confirmed stays, meals &amp; sightseeing
              </p>
            </div>
            <ul className="divide-y divide-slate-100 px-5 py-2">
              {INCLUSIONS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 py-3 text-sm text-slate-700"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[#0F766E]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Exclusions */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-rose-100 bg-[#FFF5F5] px-5 py-4">
              <h3 className="text-base font-extrabold text-[#BE123C]">
                Not Included (Exclusions)
              </h3>
              <p className="text-xs text-rose-800">
                Personal &amp; optional expenses
              </p>
            </div>
            <ul className="divide-y divide-slate-100 px-5 py-2">
              {EXCLUSIONS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 py-3 text-sm text-slate-700"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#BE123C]">
                    <X className="h-3.5 w-3.5" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
