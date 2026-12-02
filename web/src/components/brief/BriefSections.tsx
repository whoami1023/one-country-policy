import { useMemo, useState } from "react";

import type {
  BriefSection,
  EventCategory,
  HotItem,
  PointItem,
} from "../../content/brief.js";
import { Tag } from "./Tag.js";

const CATEGORY_META: Record<EventCategory, { label: string; dot: string }> = {
  project: { label: "项目", dot: "border-emerald-700" },
  policy: { label: "法规", dot: "border-amber-600" },
  external: { label: "外部力量", dot: "border-slate-500" },
  china: { label: "中方动作", dot: "border-emerald-700" },
  out: { label: "不计入", dot: "border-red-700" },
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

function TopicTimeline({
  section,
}: {
  section: Extract<BriefSection, { kind: "topic" }>;
}) {
  const [filter, setFilter] = useState<EventCategory | "all">("all");
  const events = useMemo(
    () =>
      filter === "all"
        ? section.topic.events
        : section.topic.events.filter((event) => event.category === filter),
    [filter, section.topic.events],
  );

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800">
          {section.topic.status}
        </span>
      </div>
      <h3 className="mt-2 font-serif text-lg text-ink">{section.topic.title}</h3>
      <p className="mt-2 text-sm leading-7 text-stone-600">{section.topic.dek}</p>

      <div className="mt-5 mb-4 flex flex-wrap gap-2">
        {(["all", "project", "policy", "external", "china", "out"] as const).map(
          (key) => {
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
          },
        )}
      </div>

      {events.length === 0 ? (
        <p className="rounded-md border border-dashed border-stone-300 px-4 py-6 text-sm text-stone-400">
          该分类下暂无记录。
        </p>
      ) : (
        <ol className="border-l-2 border-stone-300 pl-5">
          {events.map((event, index) => (
            <li key={`${event.date}-${index}`} className="relative pb-5 last:pb-0">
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
              </div>
              <p className="mt-1 text-sm text-stone-800">{event.title}</p>
              {event.note ? (
                <p className="mt-0.5 text-xs leading-6 text-stone-400">{event.note}</p>
              ) : null}
            </li>
          ))}
        </ol>
      )}

      {section.topic.watchpoints.length > 0 ? (
        <div className="mt-5 rounded-r-md border-l-[3px] border-emerald-700 bg-white px-4 py-3">
          <p className="text-[11px] tracking-[0.16em] text-stone-400">跟踪要点</p>
          <ul className="mt-2 space-y-1.5">
            {section.topic.watchpoints.map((point) => (
              <li key={point} className="text-sm leading-6 text-stone-700">
                · {point}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function NumberedCards({
  items,
  showSource = false,
}: {
  items: Array<HotItem | PointItem>;
  showSource?: boolean;
}) {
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

          {showSource && "date" in item ? (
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
          ) : null}
        </article>
      ))}
    </div>
  );
}

export function BriefSectionView({ section }: { section: BriefSection }) {
  return (
    <section id={section.id} className="mb-11 scroll-mt-24">
      <SectionHead section={section} />

      {section.kind === "hot" ? (
        <NumberedCards items={section.items} showSource />
      ) : null}

      {section.kind === "topic" ? <TopicTimeline section={section} /> : null}

      {section.kind === "judgments" ? (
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
            </article>
          ))}
        </div>
      ) : null}

      {section.kind === "points" ? <NumberedCards items={section.items} /> : null}
    </section>
  );
}
