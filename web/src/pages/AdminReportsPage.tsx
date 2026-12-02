import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import { Shell } from "../components/Shell.js";
import { buildReportTemplate } from "../content/brief.js";
import {
  ApiError,
  adminApi,
  countriesApi,
  reportsApi,
  type Country,
  type ReportSummary,
} from "../lib/api.js";

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "网络异常，请稍后再试";
}

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function AdminReportsPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [selectedCode, setSelectedCode] = useState("");
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const selectedCountry = useMemo(
    () => countries.find((country) => country.code === selectedCode) ?? null,
    [countries, selectedCode],
  );

  useEffect(() => {
    let cancelled = false;

    countriesApi
      .list()
      .then(({ countries: rows }) => {
        if (cancelled) return;
        setCountries(rows);
        if (rows[0]) {
          setSelectedCode((current) => current || rows[0]!.code);
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(messageOf(caught));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedCode) return;
    let cancelled = false;
    setReports(null);

    reportsApi
      .list(selectedCode)
      .then(({ reports: rows }) => {
        if (!cancelled) setReports(rows);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(messageOf(caught));
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCode, reloadToken]);

  function fillTemplate() {
    if (!selectedCountry) return;
    setText(JSON.stringify(buildReportTemplate(selectedCountry), null, 2));
    setError(null);
    setNotice(null);
  }

  async function handleSave() {
    if (!selectedCode) return;
    setError(null);
    setNotice(null);

    let document: unknown;
    try {
      document = JSON.parse(text);
    } catch {
      setError("JSON 解析失败，请检查逗号、引号与括号。");
      return;
    }

    setSaving(true);
    try {
      const { report } = await adminApi.saveReport(selectedCode, document);
      setNotice(`已保存 ${report.issueLabel}：${report.headline}`);
      setReloadToken((value) => value + 1);
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(report: ReportSummary) {
    if (!selectedCode) return;
    const confirmed = window.confirm(`确定删除 ${report.label}？该操作不可撤销。`);
    if (!confirmed) return;

    setError(null);
    setNotice(null);
    try {
      await adminApi.deleteReport(selectedCode, report.label);
      setNotice(`已删除 ${report.label}`);
      setReloadToken((value) => value + 1);
    } catch (caught) {
      setError(messageOf(caught));
    }
  }

  return (
    <Shell>
      <header className="mb-6">
        <h1 className="font-serif text-2xl text-ink">周报录入</h1>
        <p className="mt-1 text-sm text-stone-500">
          粘贴一份符合格式的 JSON 并保存。同一国家、同一期次再次保存会覆盖原内容。
        </p>
      </header>

      <div className="mb-8 rounded-lg border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <label htmlFor="country" className="text-xs tracking-wide text-stone-500">
              国家
            </label>
            <select
              id="country"
              value={selectedCode}
              onChange={(event) => setSelectedCode(event.target.value)}
              className="h-10 w-52 rounded-md border border-stone-300 bg-white px-3 text-sm outline-none focus:border-ink"
            >
              {countries.map((country) => (
                <option key={country.id} value={country.code}>
                  {country.name}（{country.code}）
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={fillTemplate}
            disabled={!selectedCountry}
            className="h-10 rounded-md border border-stone-300 px-4 text-sm text-stone-600 transition hover:border-ink hover:text-ink disabled:opacity-40"
          >
            填入模板
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || !selectedCode || text.trim().length === 0}
            className="h-10 rounded-md bg-ink px-6 text-sm text-white transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "保存中…" : "保存并发布"}
          </button>
        </div>

        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          placeholder={'先点「填入模板」，再按需修改；内容为 JSON。'}
          className="mt-4 h-80 w-full resize-y rounded-md border border-stone-300 bg-stone-50 p-3 font-mono text-xs leading-6 text-stone-800 outline-none focus:border-ink"
        />

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="mt-3 text-sm text-emerald-700">{notice}</p>
        ) : null}
      </div>

      <section>
        <h2 className="mb-3 text-xs tracking-[0.2em] text-stone-400">
          已录入期次{reports ? ` · ${reports.length}` : ""}
        </h2>

        <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {reports === null ? (
            <li className="px-4 py-6 text-sm text-stone-400">载入中…</li>
          ) : reports.length === 0 ? (
            <li className="px-4 py-6 text-sm text-stone-400">
              该国家还没有周报
            </li>
          ) : (
            reports.map((report) => (
              <li
                key={report.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3"
              >
                <span className="w-24 font-serif text-sm text-ink">
                  {report.label}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-stone-700">
                  {report.headline}
                </span>
                <span className="text-xs text-stone-400">
                  {dateFormatter.format(new Date(report.publishedAt))}
                </span>
                <Link
                  to={`/countries/${selectedCode.toLowerCase()}/${report.label.toLowerCase()}`}
                  className="text-xs text-stone-500 underline-offset-4 hover:text-ink hover:underline"
                >
                  查看
                </Link>
                <button
                  type="button"
                  onClick={() => void handleDelete(report)}
                  className="text-xs text-red-600/80 underline-offset-4 hover:text-red-700 hover:underline"
                >
                  删除
                </button>
              </li>
            ))
          )}
        </ul>
      </section>
    </Shell>
  );
}
