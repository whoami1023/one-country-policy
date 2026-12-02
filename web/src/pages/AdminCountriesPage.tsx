import { useEffect, useState, type FormEvent } from "react";

import { Shell } from "../components/Shell.js";
import {
  ApiError,
  adminApi,
  countriesApi,
  type Country,
} from "../lib/api.js";

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "网络异常，请稍后再试";
}

const inputClass =
  "h-10 w-full rounded-md border border-stone-300 bg-white px-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-ink focus:ring-2 focus:ring-ink/10";

export function AdminCountriesPage() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [countries, setCountries] = useState<Country[] | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const { country } = await adminApi.addCountry({
        code: code.trim().toUpperCase(),
        name: name.trim(),
      });
      setCode("");
      setName("");
      setNotice(`已添加 ${country.name}（${country.code}）`);
      setReloadToken((value) => value + 1);
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Shell>
      <header className="mb-6">
        <h1 className="font-serif text-2xl text-ink">国家管理</h1>
        <p className="mt-1 text-sm text-stone-500">
          新增的国家会出现在普通用户的国家列表末尾。
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mb-8 rounded-lg border border-stone-200 bg-white p-5"
      >
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <label htmlFor="code" className="text-xs tracking-wide text-stone-500">
              代码（ISO 两位）
            </label>
            <input
              id="code"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              maxLength={2}
              required
              placeholder="GH"
              className={`${inputClass} uppercase tracking-[0.2em]`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="name" className="text-xs tracking-wide text-stone-500">
              国家名称
            </label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              required
              placeholder="加纳"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-md bg-ink px-6 text-sm text-white transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "添加中…" : "添加国家"}
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="mt-4 text-sm text-emerald-700">{notice}</p>
        ) : null}
      </form>

      <section>
        <h2 className="mb-3 text-xs tracking-[0.2em] text-stone-400">
          现有国家{countries ? ` · ${countries.length}` : ""}
        </h2>

        <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {countries === null ? (
            <li className="px-4 py-6 text-sm text-stone-400">载入中…</li>
          ) : countries.length === 0 ? (
            <li className="px-4 py-6 text-sm text-stone-400">还没有国家</li>
          ) : (
            countries.map((country) => (
              <li
                key={country.id}
                className="flex items-center gap-4 px-4 py-3"
              >
                <span
                  className={`fi fi-${country.code.toLowerCase()} flag-thumb shrink-0 rounded-sm ring-1 ring-black/10`}
                  role="img"
                  aria-label={`${country.name}国旗`}
                />
                <span className="flex-1 font-serif text-base text-stone-800">
                  {country.name}
                </span>
                <span className="text-[10px] tracking-[0.28em] text-stone-400">
                  {country.code}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>
    </Shell>
  );
}
