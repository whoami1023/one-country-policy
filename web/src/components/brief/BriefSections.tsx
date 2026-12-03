import { useMemo, useState } from "react";

import type {
  BriefSection,
  EventCategory,
  HotItem,
  PointItem,
  Topic,
} from "../../content/brief.js";
import { Tag } from "./Tag.js";

const CATEGORY_META: Record<EventCategory, { label: string; dot: string }> = {
  project: { label: "项目", dot: "border-emerald-700" },
  policy: { label: "法规", dot: "border-amber-600" },
  external: { label: "第三方", dot: "border-slate-500" },
  china: { label: "中方", dot: "border-emerald-700" },
  out: { label: "其他", dot: "border-red-700" },
};

const CONFIDENCE_TONES = {
  高: "border-emerald-300 bg-emerald-50 text-emerald-800",
  中: "border-amber-300 bg-amber-50 text-amber-800",
  低: "border-slate-300 bg-slate-100 text-slate-600",
} as const;

function SectionHead({ section }: { section: BriefSection }) {
  return (
    <div className="mb-5 flex items-baseline gap-3 border-b-2 border-ink pb-2">
      <span className="rounded-sm bg-ink px-2 py-0.5 font-serif text-xs tracking-wider text-white">
        {section.no}
      </span>
      <h2 className="font-serif text-xl text-ink sm:text-2xl">{section.title}</h2>
      {section.hint ? (
        <span className="ml-auto hidden text-right text-xs text-stone-400 sm:block">
          {section.hint}
        </span>
      ) : null}
    </div>
  );
}

function dateRank(value: string): number {
  const match = value.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  if (!match) return 0;

  const year = Number(match[1]);
  const month = match[2]?.length === 2 ? Number(match[2]) : 0;
  const day = match[3]?.length === 2 ? Number(match[3]) : 0;
  return year * 10000 + month * 100 + day;
}

function TopicBlock({ topic, index }: { topic: Topic; index: number }) {
  const [filter, setFilter] = useState<EventCategory | "all">("all");
  const [expanded, setExpanded] = useState(false);
  const events = useMemo(() => {
    const filtered =
      filter === "all"
        ? topic.events
        : topic.events.filter((event) => event.category === filter);
    return [...filtered].sort((a, b) => dateRank(b.date) - dateRank(a.date));
  }, [filter, topic.events]);

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span className="rounded-sm bg-ink px-2 py-0.5 font-serif text-xs tracking-[0.18em] text-white">
          专题 {String(index + 1).padStart(2, "0")}
        </span>
        <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800">
          {topic.status}
        </span>
      </div>
      <h3 className="mt-2 font-serif text-lg text-ink">{topic.title}</h3>
      <p className="mt-2 text-sm leading-7 text-stone-600">{topic.dek}</p>

      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        className="group mt-5 flex w-full items-center gap-3 border-y border-stone-200 py-2.5 text-left transition hover:border-stone-300"
      >
        <span className="text-[10px] tracking-[0.26em] text-stone-400">
          TIMELINE
        </span>
        <span className="h-3 w-px bg-stone-200" aria-hidden="true" />
        <span className="text-sm text-stone-700 transition group-hover:text-ink">
          {expanded ? "收起时间轴" : "展开时间轴"}
        </span>
        <span className="text-[11px] text-stone-400">
          {topic.events.length} 个节点
        </span>
        <svg
          viewBox="0 0 12 8"
          aria-hidden="true"
          className={`ml-auto h-2 w-3 text-stone-400 transition-transform group-hover:text-emerald-800 ${
            expanded ? "rotate-180" : ""
          }`}
        >
          <path
            d="M1 1.5 6 6.5 11 1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {expanded ? (
        <div className="mt-4">
          <div className="mb-4 flex flex-wrap gap-2">
            {(
              ["all", "project", "policy", "external", "china", "out"] as const
            ).map((key) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-stone-300 bg-white text-stone-600 hover:border-ink hover:text-ink"
                  }`}
                >
                  {key === "all" ? "全部" : CATEGORY_META[key].label}
                </button>
              );
            })}
          </div>

          {events.length === 0 ? (
            <p className="rounded-md border border-dashed border-stone-300 px-4 py-6 text-sm text-stone-400">
              该分类下暂无记录。
            </p>
          ) : (
            <ol className="border-l-2 border-stone-300 pl-5">
              {events.map((event, index) => (
                <li
                  key={`${event.date}-${index}`}
                  className="relative pb-5 last:pb-0"
                >
                  <span
                    className={`absolute top-1.5 -left-[26px] h-3 w-3 rounded-full border-2 bg-white ${CATEGORY_META[event.category].dot}`}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xs font-bold tracking-wide text-stone-500">
                      {event.date}
                    </span>
                    <span className="rounded-sm bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-500">
                      {CATEGORY_META[event.category].label}
                    </span>
                    <a
                      href={event.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ml-auto text-[11px] text-emerald-800 underline-offset-4 hover:underline"
                    >
                      原文 ↗
                    </a>
                  </div>
                  <p className="mt-1 text-sm text-stone-800">{event.title}</p>
                  {event.note ? (
                    <p className="mt-0.5 text-xs leading-6 text-stone-400">
                      {event.note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ArticleBody({
  text,
  variant,
}: {
  text: string;
  variant: "original" | "translation";
}) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-2xl">
      {paragraphs.map((paragraph, index) => {
        const isHeading =
          paragraph.length <= 48 &&
          !/[.。!?！？:：;,，]$/.test(paragraph) &&
          !paragraph.includes("\n");

        if (isHeading) {
          return (
            <h5
              key={index}
              className="mt-6 mb-2 text-[11px] tracking-[0.18em] text-stone-400 uppercase first:mt-0"
            >
              {paragraph}
            </h5>
          );
        }

        return (
          <p
            key={index}
            className={`mb-3.5 text-[15px] leading-8 last:mb-0 ${
              variant === "original"
                ? "text-stone-600 italic"
                : "text-stone-800"
            }`}
          >
            {paragraph}
          </p>
        );
      })}
    </div>
  );
}

function PointCard({ item, index }: { item: PointItem; index: number }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"original" | "translation">("original");

  return (
    <>
      <article className="relative rounded-md border border-stone-200 bg-white px-4 py-3.5 pl-11">
        <span className="absolute top-4 left-4 font-serif text-sm font-bold text-stone-300">
          {index + 1}
        </span>
        <h3 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-stone-800">
          {item.title}
          {item.tag ? <Tag tag={item.tag} /> : null}
        </h3>
        <p className="mt-1 text-sm leading-7 text-stone-600">{item.body}</p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-400">
          <span>发布于 {item.date}</span>
          <span className="text-stone-300">·</span>
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer noopener"
            className="text-emerald-800 underline-offset-4 hover:underline"
          >
            原文 ↗
          </a>
        </div>

        <button
          type="button"
          onClick={() => {
            setTab("original");
            setOpen(true);
          }}
          className="group mt-3 flex w-full items-center gap-2 border-t border-stone-100 pt-2.5 text-left text-[11px] text-stone-500 transition hover:text-ink"
        >
          <span className="text-[9px] tracking-[0.22em] text-stone-400">SOURCE</span>
          <span>阅读全文</span>
          <span className="text-stone-300">·</span>
          <span className="text-stone-400">原文与机器译文</span>
          <span className="ml-auto text-stone-400 transition group-hover:text-emerald-800">
            ↗
          </span>
        </button>
      </article>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          onClick={() => setOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4">
              <div className="min-w-0">
                <p className="text-[10px] tracking-[0.22em] text-stone-400">
                  SOURCE
                </p>
                <h4 className="mt-1 font-serif text-base text-ink">{item.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="关闭"
                className="rounded-md border border-stone-200 px-2 py-1 text-xs text-stone-500 transition hover:border-ink hover:text-ink"
              >
                关闭
              </button>
            </header>

            <div className="flex gap-4 border-b border-stone-200 px-5">
              {(
                [
                  ["original", "原文"],
                  ["translation", "中文译文"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`-mb-px border-b-2 pb-2.5 pt-3 text-sm transition ${
                    tab === key
                      ? "border-ink text-ink"
                      : "border-transparent text-stone-400 hover:text-stone-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {tab === "original" ? (
                <ArticleBody text={item.original} variant="original" />
              ) : (
                <ArticleBody text={item.translation} variant="translation" />
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-5 py-3 text-[11px] text-stone-400">
              <span>译文由机器翻译生成，仅供阅读参考。</span>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-emerald-800 underline-offset-4 hover:underline"
              >
                在来源网站打开 ↗
              </a>
            </footer>
          </div>
        </div>
      ) : null}
    </>
  );
}

function WhyBlock({ why }: { why: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="group flex w-full items-center gap-2 border-t border-stone-100 pt-2.5 text-left text-[11px] text-stone-500 transition hover:text-ink"
      >
        <span className="text-[9px] tracking-[0.22em] text-amber-700">WHY</span>
        <span>{open ? "收起判断" : "为什么是头条"}</span>
        <svg
          viewBox="0 0 12 8"
          aria-hidden="true"
          className={`ml-auto h-2 w-3 text-stone-400 transition-transform group-hover:text-amber-700 ${
            open ? "rotate-180" : ""
          }`}
        >
          <path
            d="M1 1.5 6 6.5 11 1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <div className="mt-2 rounded-md border-l-[3px] border-amber-600/70 bg-[#f8eed7]/60 px-3.5 py-2.5">
          <p className="text-[13px] leading-6 text-stone-700">{why}</p>
        </div>
      ) : null}
    </div>
  );
}

function NumberedCards({ items }: { items: HotItem[] }) {
  return (
    <div className="grid gap-3">
      {items.map((item, index) => (
        <article
          key={`${item.title}-${index}`}
          className="relative rounded-md border border-stone-200 bg-white px-4 py-3.5 pl-11"
        >
          <span className="absolute top-4 left-4 font-serif text-sm font-bold text-stone-300">
            {index + 1}
          </span>
          <h3 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-stone-800">
            {item.title}
            {item.tag ? <Tag tag={item.tag} /> : null}
          </h3>
          <p className="mt-1 text-sm leading-7 text-stone-600">{item.body}</p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-400">
            <span>发布于 {item.date}</span>
            <span className="text-stone-300">·</span>
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer noopener"
              className="text-emerald-800 underline-offset-4 hover:underline"
            >
              原文 ↗
            </a>
          </div>

          <WhyBlock why={item.why} />
        </article>
      ))}
    </div>
  );
}

export function BriefSectionView({ section }: { section: BriefSection }) {
  return (
    <section id={section.id} className="mb-11 scroll-mt-24">
      <SectionHead section={section} />

      {section.kind === "hot" ? <NumberedCards items={section.items} /> : null}

      {section.kind === "topic" ? (
        <div className="space-y-4">
          {section.topics.map((topic, index) => (
            <article
              key={`${topic.title}-${index}`}
              className="rounded-lg border border-stone-200 bg-white px-5 py-5 sm:px-6 sm:py-6"
            >
              <TopicBlock topic={topic} index={index} />
            </article>
          ))}
        </div>
      ) : null}

      {section.kind === "judgments" ? (
        <div>
          {section.overview ? (
            <p className="mb-5 rounded-md border-l-[3px] border-emerald-700 bg-white px-4 py-3 text-sm leading-7 text-stone-600">
              {section.overview}
            </p>
          ) : null}

          <div className="grid gap-3">
            {section.items.map((item, index) => (
              <article
                key={`${item.title}-${index}`}
                className="relative rounded-md border border-stone-200 bg-white px-4 py-3.5 pl-11"
              >
                <span className="absolute top-4 left-4 font-serif text-sm font-bold text-stone-300">
                  {index + 1}
                </span>
                <h3 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-stone-800">
                  {item.title}
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-[11px] leading-5 ${CONFIDENCE_TONES[item.confidence]}`}
                  >
                    置信度 {item.confidence}
                  </span>
                </h3>
                <p className="mt-1 text-sm leading-7 text-stone-600">{item.body}</p>

                <div className="mt-3 rounded-md border border-emerald-100 bg-emerald-50/50 px-3.5 py-2.5">
                  <p className="text-[10px] tracking-[0.2em] text-emerald-800">
                    涉及中方利益
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {item.chinaExposure.map((exposure) => (
                      <li
                        key={exposure}
                        className="text-[13px] leading-6 text-stone-700"
                      >
                        · {exposure}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-2 rounded-md border-l-[3px] border-amber-600/70 bg-[#f8eed7]/60 px-3.5 py-2.5">
                  <p className="text-[10px] tracking-[0.2em] text-amber-800">
                    后续关注
                  </p>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                    {item.watch.map((next) => (
                      <li
                        key={next}
                        className="text-[13px] leading-6 text-stone-700"
                      >
                        {next}
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {section.kind === "points" ? (
        <div className="grid gap-3">
          {section.items.map((item, index) => (
            <PointCard key={`${item.title}-${index}`} item={item} index={index} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
