export function BrandPanel() {
  return (
    <aside className="relative overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(64,122,104,0.38),transparent_55%),radial-gradient(circle_at_88%_88%,rgba(16,34,30,0.95),transparent_62%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:72px_72px]" />

      <div className="relative flex h-full min-h-[22rem] flex-col justify-between px-8 py-10 lg:min-h-screen lg:px-14 lg:py-14">
        <div className="flex items-center gap-3 text-[10px] tracking-[0.34em] text-white/45">
          <span className="h-px w-8 bg-white/30" />
          DEEP REPORTING
        </div>

        <div className="py-12 lg:py-0">
          <h1 className="font-serif text-[3.25rem] leading-[1.02] font-semibold tracking-tight lg:text-7xl">
            深度报道
          </h1>
          <p className="mt-6 text-sm tracking-[0.55em] text-white/65 lg:text-base">
            一国一策
          </p>
          <div className="mt-8 h-px w-10 bg-white/25" />
          <p className="mt-8 max-w-[17rem] text-sm leading-7 text-white/45">
            政策背后，是人。
            <br />
            我们记录每一个国家与它的人民。
          </p>
        </div>

        <div className="flex items-end justify-between text-[10px] tracking-[0.22em] text-white/30">
          <span>EDITORIAL DESK</span>
          <span>2026</span>
        </div>
      </div>
    </aside>
  );
}
