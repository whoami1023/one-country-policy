import type { Country } from "../lib/api.js";

export function CountryCard({ country }: { country: Country }) {
  return (
    <article className="group overflow-hidden rounded-lg border border-stone-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_16px_36px_-24px_rgba(13,26,23,0.55)]">
      <div className="relative aspect-[3/2] overflow-hidden bg-stone-100">
        <span
          className={`fi fi-${country.code.toLowerCase()} flag-fill absolute inset-0`}
          role="img"
          aria-label={`${country.name}国旗`}
        />
        <div className="pointer-events-none absolute inset-0 ring-1 ring-black/5 ring-inset" />
      </div>

      <div className="flex items-baseline justify-between gap-3 px-4 py-3.5">
        <h2 className="font-serif text-lg text-ink">{country.name}</h2>
        <span className="text-[10px] tracking-[0.28em] text-stone-400">
          {country.code}
        </span>
      </div>
    </article>
  );
}
