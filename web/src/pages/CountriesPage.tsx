import { useEffect, useState } from "react";

import { Shell } from "../components/Shell.js";
import { CountryCard } from "../components/CountryCard.js";
import {
  ApiError,
  countriesApi,
  type Country,
} from "../lib/api.js";

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "网络异常，请稍后再试";
}

/** Auto-fill keeps ~6 cards per row on desktop and adapts to zoom/width. */
const GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-4";

export function CountriesPage() {
  const [countries, setCountries] = useState<Country[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);

    countriesApi
      .list()
      .then(({ countries: rows }) => {
        if (!cancelled) setCountries(rows);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(messageOf(caught));
      });

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  return (
    <Shell wide>
      <header className="mb-6 border-b border-stone-200 pb-5">
        <p className="text-[10px] tracking-[0.32em] text-stone-400">
          COUNTRIES / 国家
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-serif text-3xl text-ink">一国一策</h1>
          <p className="text-sm text-stone-500">
            {countries ? `共 ${countries.length} 个国家` : "正在载入"} · 报道陆续上线
          </p>
        </div>
      </header>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
            className="ml-3 underline underline-offset-4 hover:text-red-900"
          >
            重试
          </button>
        </div>
      ) : null}

      {!error && countries === null ? (
        <div className={GRID_CLASS}>
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-md border border-stone-200 bg-white"
            >
              <div className="aspect-[3/2] animate-pulse bg-stone-100" />
              <div className="px-3 py-3">
                <div className="h-3.5 w-20 animate-pulse rounded bg-stone-100" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {!error && countries?.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center">
          <p className="text-sm text-stone-500">
            还没有国家，请联系管理员添加。
          </p>
        </div>
      ) : null}

      {countries && countries.length > 0 ? (
        <div className={GRID_CLASS}>
          {countries.map((country) => (
            <CountryCard key={country.id} country={country} />
          ))}
        </div>
      ) : null}
    </Shell>
  );
}
