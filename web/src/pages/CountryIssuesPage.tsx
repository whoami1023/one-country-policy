import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";

import { CountryMotif } from "../components/brief/CountryMotif.js";
import { Tag } from "../components/brief/Tag.js";
import { SiteHeader } from "../components/SiteHeader.js";
import { englishNameFor } from "../content/brief.js";
import { countryPhoto } from "../content/country-photos.js";
import {
  ApiError,
  countriesApi,
  reportsApi,
  type Country,
  type ReportSummary,
} from "../lib/api.js";

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "网络异常，请稍后再试";
}

function groupByYear(reports: ReportSummary[]): Array<[string, ReportSummary[]]> {
  const groups = new Map<string, ReportSummary[]>();

  for (const report of reports) {
    const year = report.label.slice(0, 4);
    const bucket = groups.get(year) ?? [];
    bucket.push(report);
    groups.set(year, bucket);
  }

  return [...groups.entries()];
}

export function CountryIssuesPage() {
  const params = useParams();
  const code = (params["code"] ?? "").toLowerCase();

  const [country, setCountry] = useState<Country | null>(null);
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setCountry(null);
    setReports(null);
    setError(null);

    Promise.all([countriesApi.get(code), reportsApi.list(code)])
      .then(([countryResponse, reportsResponse]) => {
        if (cancelled) return;
        setCountry(countryResponse.country);
        setReports(reportsResponse.reports);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(messageOf(caught));
      });

    return () => {
      cancelled = true;
    };
  }, [code]);

  const groups = useMemo(() => (reports ? groupByYear(reports) : []), [reports]);

  if (error) {
    return (
      <div className="min-h-screen bg-paper">
        <SiteHeader wide />
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <p className="text-[10px] tracking-[0.3em] text-stone-400">NOT FOUND</p>
          <h1 className="mt-4 font-serif text-2xl text-ink">{error}</h1>
          <Link
            to="/app"
            className="mt-6 inline-block rounded-md bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-ink-soft"
          >
            返回国家列表
          </Link>
        </div>
      </div>
    );
  }

  if (!country || !reports) {
    return (
      <div className="min-h-screen bg-paper">
        <SiteHeader wide />
        <div className="mx-auto max-w-3xl px-6 py-20">
          <div className="h-10 w-48 animate-pulse rounded bg-stone-200" />
          <div className="mt-6 h-28 animate-pulse rounded-md bg-stone-200/60" />
          <div className="mt-3 h-28 animate-pulse rounded-md bg-stone-200/40" />
        </div>
      </div>
    );
  }

  const englishName = englishNameFor(country.code);
  const photo = countryPhoto(country.code);

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader wide />

      <header className="relative min-h-[16rem] overflow-hidden bg-ink text-white">
        {photo ? (
          <img
            src={photo.src}
            alt=""
            aria-hidden="true"
            style={{ objectPosition: photo.position }}
            className="absolute inset-0 h-full w-full object-cover opacity-100 brightness-105"
          />
        ) : (
          <CountryMotif
            code={country.code}
            className="pointer-events-none absolute right-0 bottom-0 hidden h-32 w-80 text-white/[0.17] lg:block"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(64,122,104,0.3),transparent_55%)]" />
        <div
          className="relative h-1 w-full bg-[linear-gradient(90deg,#155a3d_0_48%,#e9c46a_48%_52%,#155a3d_52%_100%)]"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-5xl px-6 pt-5 pb-10">
          <nav
            aria-label="面包屑"
            className="flex items-center gap-2 text-xs text-white/40"
          >
            <Link to="/app" className="transition hover:text-white">
              国家列表
            </Link>
            <span className="text-white/20">/</span>
            <span className="text-white/70">{country.name}</span>
          </nav>

          <div className="mt-5 flex items-center gap-4">
            <span className="relative h-9 w-[3.25rem] shrink-0 overflow-hidden rounded-sm ring-1 ring-white/20">
              <span
                className={`fi fi-${country.code.toLowerCase()} flag-fill absolute inset-0`}
                role="img"
                aria-label={`${country.name}国旗`}
              />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-3xl tracking-tight sm:text-4xl">
                {country.name}
              </h1>
              <p className="mt-1 text-[10px] tracking-[0.34em] text-white/35">
                {country.code} · {englishName} · 共 {reports.length} 期
              </p>
            </div>
          </div>
        </div>
        {photo ? (
          <a
            href={photo.source}
            target="_blank"
            rel="noreferrer"
            className="absolute right-3 bottom-2 rounded-sm bg-ink/55 px-2 py-0.5 text-[9px] tracking-wide text-white/70 backdrop-blur-sm transition hover:text-white"
          >
            图：{photo.author} / {photo.license}
          </a>
        ) : null}
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] tracking-[0.3em] text-stone-400">
            ISSUES / 期次
          </p>
          {reports.length > 0 ? (
            <p className="text-xs text-stone-400">按周次归档 · 最新在上</p>
          ) : null}
        </div>

        {reports.length === 0 ? (
          <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center">
            <p className="font-serif text-lg text-stone-600">还没有周报</p>
            <p className="mt-2 text-sm text-stone-400">
              管理员在「周报录入」中粘贴内容后，这里会出现期次。
            </p>
          </div>
        ) : null}

        {groups.map(([year, yearReports]) => (
          <section key={year} className="mb-9">
            <h2 className="mb-3 border-b border-stone-200 pb-2 font-serif text-sm tracking-[0.2em] text-stone-500">
              {year}
            </h2>

            <div className="grid gap-3">
              {yearReports.map((report) => {
                const latest = report === reports[0];
                return (
                  <Link
                    key={report.id}
                    to={`/countries/${code}/${report.label.toLowerCase()}`}
                    className="group grid gap-3 rounded-md border border-stone-200 bg-white px-5 py-4 transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_12px_28px_-20px_rgba(13,26,23,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:grid-cols-[9rem_minmax(0,1fr)_1.5rem] sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {latest ? (
                          <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] tracking-wider whitespace-nowrap text-white">
                            最新
                          </span>
                        ) : null}
                        <span className="font-serif text-lg whitespace-nowrap text-ink">
                          {report.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs whitespace-nowrap text-stone-400">
                        {report.dateRange}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-serif text-base text-ink transition group-hover:text-emerald-800">
                        {report.headline}
                      </h3>
                      <p className="mt-1 line-clamp-1 text-sm text-stone-500">
                        {report.summary}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {report.tags.map((tag) => (
                          <Tag key={tag.label} tag={tag} />
                        ))}
                        <span className="text-[11px] text-stone-400">
                          · {report.points} 条要点
                        </span>
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className="hidden justify-self-end font-serif text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-700 sm:block"
                    >
                      →
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
