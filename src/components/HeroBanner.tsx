import { Bird, Fish, PawPrint } from 'lucide-react';

export function HeroBanner() {
  return (
    <section
      aria-label="FaunaSort welcome banner"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#38BDF8] px-6 py-8 text-white shadow-[0_24px_60px_-24px_rgba(37,99,235,0.58)] sm:px-10 sm:py-10 dark:from-[#0B1E4E] dark:via-[#1D4ED8] dark:to-[#0284C7] dark:shadow-[0_24px_60px_-22px_rgba(2,132,199,0.45)]"
    >
      {/* Subtle luminous radial highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-[#38BDF8]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-[#6366F1]/25 blur-3xl"
      />

      {/* Subtle glass sheen stripe */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent"
      />

      <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl [text-wrap:balance]">
            FaunaSort
          </h1>
          <p className="mt-2.5 text-base font-medium text-white/90 sm:text-lg">
            Upload. Classify. Sorted.
          </p>
        </div>

        {/* Floating animated Paw, Bird, and Fish icons */}
        <div
          aria-hidden="true"
          className="relative flex items-center gap-3 self-end sm:gap-4 md:self-center"
        >
          <div className="hero-float-a flex h-14 w-14 items-center justify-center rounded-2xl border border-white/30 bg-white/16 backdrop-blur-md shadow-[0_14px_30px_-10px_rgba(15,23,42,0.3)] sm:h-16 sm:w-16">
            <PawPrint className="h-7 w-7 text-white sm:h-8 sm:w-8" />
          </div>
          <div className="hero-float-b -mt-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/35 bg-white/20 backdrop-blur-md shadow-[0_16px_34px_-10px_rgba(15,23,42,0.32)] sm:h-[74px] sm:w-[74px]">
            <Bird className="h-8 w-8 text-white sm:h-9 sm:w-9" />
          </div>
          <div className="hero-float-c mt-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/30 bg-white/16 backdrop-blur-md shadow-[0_14px_30px_-10px_rgba(15,23,42,0.3)] sm:h-16 sm:w-16">
            <Fish className="h-7 w-7 text-white sm:h-8 sm:w-8" />
          </div>
        </div>
      </div>
    </section>
  );
}
