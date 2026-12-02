import type { ReactNode } from "react";

import { SiteHeader } from "./SiteHeader.js";

export function Shell({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  const widthClass = wide ? "max-w-6xl" : "max-w-5xl";

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader wide={wide} />
      <main className={`mx-auto px-6 py-8 ${widthClass}`}>{children}</main>
    </div>
  );
}
