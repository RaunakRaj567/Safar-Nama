import { Check, Info, ShieldAlert, X } from "lucide-react";
import {
  EXCLUSIONS,
  INCLUSIONS,
  INCLUSIONS_NOTE,
  TERMS_AND_CONDITIONS,
} from "@/lib/trip-data";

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
            Inclusions, Exclusions &amp; Terms
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Transparent summary of what your Manali – Kasol Special package covers.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {/* Inclusions */}
          <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div>
              <div className="border-b border-teal-100 bg-[#F0FDFA] px-5 py-4">
                <h3 className="text-base font-extrabold text-[#0F766E]">
                  Included in Package
                </h3>
                <p className="text-xs text-teal-800">
                  4-Star stay, meals, DJ, bonfire &amp; complete transport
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
            <div className="border-t border-amber-200/70 bg-amber-50/70 px-5 py-3 text-xs font-semibold text-amber-950">
              {INCLUSIONS_NOTE}
            </div>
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

        {/* Terms & Conditions */}
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100/80 px-5 py-3.5">
            <ShieldAlert className="h-4 w-4 text-[#0C1B2A]" />
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#0C1B2A]">
              Terms &amp; Conditions
            </h3>
          </div>
          <ul className="grid gap-3 p-5 sm:grid-cols-2">
            {TERMS_AND_CONDITIONS.map((term) => (
              <li
                key={term}
                className="flex items-start gap-2.5 text-xs font-medium text-slate-700 sm:text-sm"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EA580C]" />
                <span>{term}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
