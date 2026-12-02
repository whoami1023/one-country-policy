import type { BriefTag, TagTone } from "../../content/brief.js";

const TAG_TONES: Record<TagTone, string> = {
  new: "border-emerald-300 bg-emerald-50 text-emerald-800",
  talk: "border-amber-300 bg-amber-50 text-amber-800",
  gap: "border-slate-300 bg-slate-100 text-slate-600",
  out: "border-red-300 bg-red-50 text-red-800",
  none: "border-stone-300 bg-stone-100 text-stone-600",
};

export function Tag({ tag }: { tag: BriefTag }) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-[11px] leading-5 font-medium whitespace-nowrap ${TAG_TONES[tag.tone]}`}
    >
      {tag.label}
    </span>
  );
}
