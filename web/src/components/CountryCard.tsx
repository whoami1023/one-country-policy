import type { Country } from "../lib/api.js";
import { Link } from "react-router";

export function CountryCard({ country }: { country: Country }) {
  return (
    <Link
      to={`/countries/${country.code.toLowerCase()}`}
      className="group block overflow-hidden rounded-md border border-stone-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_12px_28px_-20px_rgba(13,26,23,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      aria-label={`查看${country.name}的国家简报`}
    >
      <div className="relative aspect-[3/2] overflow-hidden bg-stone-100">
        <span
          className={`fi fi-${country.code.toLowerCase()} flag-fill absolute inset-0`}
          role="img"
          aria-label={`${country.name}国旗`}
        />
        <div className="pointer-events-none absolute inset-0 ring-1 ring-black/5 ring-inset" />
      </div>

      <div className="flex items-baseline justify-between gap-2 px-3 py-2.5">
        <h2 className="truncate font-serif text-[15px] text-ink">{country.name}</h2>
        <span className="shrink-0 text-[9px] tracking-[0.22em] text-stone-400">
          {country.code}
        </span>
      </div>
    </Link>
  );
}
