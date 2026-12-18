import { Flame, Gift, Instagram, Music, Sparkles, Trophy } from "lucide-react";
import { GROUP_ACTIVITIES_PLACEHOLDER, JAMMING_SPECIAL } from "@/lib/trip-data";

export default function JammingSpecialSection() {
  return (
    <section
      id="jamming-special"
      className="relative overflow-hidden border-y border-amber-400/25 bg-gradient-to-br from-[#0C1B2A] via-[#17193B] to-[#26142C] py-12 text-white sm:py-16"
    >
      {/* Subtle warm ambient glows */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#EA580C]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-fuchsia-500/15 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              {JAMMING_SPECIAL.badge}
            </div>

            <h2 className="mt-4 font-serif text-2xl font-bold leading-tight text-white sm:text-4xl">
              {JAMMING_SPECIAL.title}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
              {JAMMING_SPECIAL.description}
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-amber-200">
                <Flame className="h-4 w-4 text-[#FB923C]" />
                Bonfire Night Both Days
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sky-200">
                <Music className="h-4 w-4 text-sky-300" />
                DJ Party Both Days
              </span>
            </div>
          </div>

          {/* Right Artist Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            {JAMMING_SPECIAL.artists.map((artist) => (
              <div
                key={artist.handle}
                className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition hover:border-amber-300/60 hover:bg-white/15"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#EA580C] to-pink-600 text-white shadow-md">
                      <Music className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                      Live Session
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-extrabold text-white">
                    {artist.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-amber-200">
                    {artist.role}
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-300">
                    {artist.handle}
                  </p>
                </div>

                <a
                  href={artist.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:brightness-110"
                >
                  <Instagram className="h-4 w-4" />
                  Follow on Instagram
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Exciting Group Activities Placeholder Banner */}
        <div className="mt-8 rounded-2xl border border-dashed border-amber-300/60 bg-gradient-to-r from-amber-500/15 via-[#EA580C]/15 to-fuchsia-500/15 p-5 backdrop-blur-md sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                  <Gift className="h-3 w-3" />
                  {GROUP_ACTIVITIES_PLACEHOLDER.badge}
                </span>
                <h3 className="mt-1.5 text-base font-extrabold text-white sm:text-xl">
                  {GROUP_ACTIVITIES_PLACEHOLDER.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {GROUP_ACTIVITIES_PLACEHOLDER.description}
                </p>
              </div>
            </div>
            <a
              href="#book-now"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-[#0C1B2A] shadow-sm transition hover:bg-amber-300"
            >
              Join &amp; Compete
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
