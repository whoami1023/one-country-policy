import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { BriefSectionView } from "../components/brief/BriefSections.js";
import { CountryMotif } from "../components/brief/CountryMotif.js";
import { SiteHeader } from "../components/SiteHeader.js";
import { englishNameFor } from "../content/brief.js";
import { countryPhoto } from "../content/country-photos.js";
import {
  ApiError,
  countriesApi,
  reportsApi,
  type Country,
  type ReportDetail,
} from "../lib/api.js";

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "网络异常，请稍后再试";
}

export function CountryBriefPage() {
  const params = useParams();
  const code = (params["code"] ?? "").toLowerCase();
  const issue = (params["issue"] ?? "").toLowerCase();

  const [country, setCountry] = useState<Country | null>(null);
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("s1");
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setCountry(null);
    setReport(null);
    setError(null);

    Promise.all([countriesApi.get(code), reportsApi.get(code, issue)])
      .then(([countryResponse, reportResponse]) => {
        if (cancelled) return;
        setCountry(countryResponse.country);
        setReport(reportResponse.report);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(messageOf(caught));
      });

    return () => {
      cancelled = true;
    };
  }, [code, issue]);

  useEffect(() => {
    function onScroll() {
      const root = document.documentElement;
      const max = root.scrollHeight - root.clientHeight;
      setProgress(max > 0 ? (root.scrollTop / max) * 100 : 0);
      setShowTop(root.scrollTop > 600);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!report) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        const first = visible[0];
        if (first) setActiveSection(first.target.id);
      },
      { rootMargin: "-88px 0px -62% 0px" },
    );

    for (const section of report.sections) {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    }

    return () => observer.disconnect();
  }, [report]);

  if (error) {
    return (
      <div className="min-h-screen bg-paper">
        <SiteHeader wide />
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <p className="text-[10px] tracking-[0.3em] text-stone-400">REPORT</p>
          <h1 className="mt-4 font-serif text-2xl text-ink">{error}</h1>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to={`/countries/${code}`}
              className="rounded-md bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-ink-soft"
            >
              返回期次列表
            </Link>
            <Link
              to="/app"
              className="rounded-md border border-stone-300 px-5 py-2.5 text-sm text-stone-600 transition hover:border-ink hover:text-ink"
            >
              国家列表
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!country || !report) {
    return (
      <div className="min-h-screen bg-paper">
        <SiteHeader wide />
        <div className="mx-auto max-w-3xl px-6 py-24">
          <div className="h-8 w-40 animate-pulse rounded bg-stone-200" />
          <div className="mt-6 h-24 animate-pulse rounded-md bg-stone-200/70" />
          <div className="mt-4 h-64 animate-pulse rounded-md bg-stone-200/50" />
        </div>
      </div>
    );
  }

  const photo = countryPhoto(country.code);

  return (
    <div className="min-h-screen bg-[#f4f1e9]">
      <div
        className="fixed top-0 left-0 z-40 h-[3px] bg-[linear-gradient(90deg,#2f9e6b,#e9c46a)] transition-[width] duration-100"
        style={{ width: `${progress}%` }}
        aria-hidden="true"
      />

      <SiteHeader wide />

      <header className="relative min-h-[21rem] overflow-hidden bg-ink text-white">
        {photo ? (
          <img
            src={photo.src}
            alt=""
            aria-hidden="true"
            style={{ objectPosition: photo.position }}
            className="absolute inset-0 h-full w-full object-cover opacity-100 brightness-105"
          />
        ) : null}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(64,122,104,0.3),transparent_55%)]" />
        <div
          className="relative h-1 w-full bg-[linear-gradient(90deg,#155a3d_0_48%,#e9c46a_48%_52%,#155a3d_52%_100%)]"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-6 pt-5 pb-9">
          <nav
            aria-label="面包屑"
            className="flex flex-wrap items-center gap-2 text-xs text-white/40"
          >
            <Link to="/app" className="transition hover:text-white">
              国家列表
            </Link>
            <span className="text-white/20">/</span>
            <Link
              to={`/countries/${code}`}
              className="transition hover:text-white"
            >
              {country.name}
            </Link>
            <span className="text-white/20">/</span>
            <span className="text-white/70">{report.issueLabel}</span>
          </nav>

          <div className="mt-6 flex items-end justify-between gap-8">
            <div className="min-w-0">
              <p className="text-[10px] tracking-[0.34em] text-white/40">
                一国一策 · 国别研究
              </p>
              <div className="mt-3 flex items-center gap-4">
                <span className="relative h-9 w-[3.25rem] shrink-0 overflow-hidden rounded-sm ring-1 ring-white/20">
                  <span
                    className={`fi fi-${country.code.toLowerCase()} flag-fill absolute inset-0`}
                    role="img"
                    aria-label={`${country.name}国旗`}
                  />
                </span>
                <h1 className="truncate font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
                  {country.name}
                </h1>
              </div>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-white/55">
                {report.deck}
              </p>
              <p className="mt-3 text-[11px] tracking-[0.12em] text-white/30">
                {report.issueLabel}
                <span className="mx-3 text-white/20">/</span>
                {report.dateRange}
              </p>
            </div>

            <div
              className="hidden shrink-0 flex-col items-end gap-3 lg:flex"
              aria-hidden="true"
            >
              {photo ? null : (
                <CountryMotif
                  code={country.code}
                  className="h-36 w-80 text-white/[0.16]"
                />
              )}
              <div className="flex items-baseline gap-3 text-white/40">
                <span className="font-serif text-2xl">{country.code}</span>
                <span className="text-[9px] tracking-[0.4em]">
                  {englishNameFor(country.code)}
                </span>
              </div>
            </div>
          </div>
        </div>
        {photo ? (
          <a
            href={photo.source}
            target="_blank"
            rel="noreferrer"
            className="absolute right-4 bottom-2 rounded-sm bg-ink/55 px-2 py-0.5 text-[9px] tracking-wide text-white/70 backdrop-blur-sm transition hover:text-white"
          >
            图：{photo.author} / {photo.license}
          </a>
        ) : null}
      </header>

      <div className="mx-auto max-w-6xl px-6 pt-7 pb-24">
        <div className="grid gap-8 lg:grid-cols-[206px_minmax(0,1fr)]">
          <nav
            aria-label="页面目录"
            className="sticky top-20 hidden self-start border-l-2 border-stone-300 lg:block"
          >
            <p className="mb-2 pl-3.5 text-[11px] tracking-[0.16em] text-stone-400">
              目录
            </p>
            {report.sections.map((section) => {
              const active = activeSection === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className={`-ml-0.5 block border-l-2 px-3.5 py-1.5 text-[13.5px] transition ${
                    active
                      ? "border-emerald-700 bg-white/70 font-semibold text-emerald-800"
                      : "border-transparent text-stone-600 hover:border-stone-300 hover:bg-white/50 hover:text-ink"
                  }`}
                >
                  {section.no}、{section.title}
                </a>
              );
            })}
          </nav>

          <main className="min-w-0">
            {report.sections.map((section) => (
              <BriefSectionView key={section.id} section={section} />
            ))}
          </main>
        </div>
      </div>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={`fixed right-6 bottom-7 z-40 h-10 w-10 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-600 shadow-sm transition hover:border-emerald-700 hover:text-emerald-800 ${
          showTop ? "flex" : "hidden"
        }`}
        aria-label="回到顶部"
      >
        ↑
      </button>
    </div>
  );
}
