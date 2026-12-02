import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router";

import { useAuth } from "../auth/AuthContext.js";

function navClass({ isActive }: { isActive: boolean }): string {
  return `text-sm transition ${
    isActive
      ? "text-ink underline decoration-ink/40 underline-offset-8"
      : "text-stone-500 hover:text-ink"
  }`;
}

export function Shell({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const widthClass = wide ? "max-w-6xl" : "max-w-5xl";

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-paper/90 backdrop-blur">
        <div
          className={`mx-auto flex h-14 items-center justify-between gap-4 px-6 ${widthClass}`}
        >
          <Link to="/app" className="flex items-baseline gap-3">
            <span className="font-serif text-lg tracking-tight text-ink">深度报道</span>
            <span className="hidden text-[11px] tracking-[0.3em] text-stone-400 sm:inline">
              一国一策
            </span>
          </Link>

          <div className="flex items-center gap-4 sm:gap-6">
            {user?.role === "admin" ? (
              <nav className="flex items-center gap-4 sm:gap-5">
                <NavLink to="/admin/users" className={navClass}>
                  用户管理
                </NavLink>
                <NavLink to="/admin/countries" className={navClass}>
                  国家管理
                </NavLink>
              </nav>
            ) : null}

            <div className="flex items-center gap-3 sm:gap-4">
              <span className="hidden text-sm text-stone-500 sm:inline">
                {user?.displayName}
              </span>
              {user?.role === "admin" ? (
                <span className="rounded-sm bg-ink px-2 py-0.5 text-[10px] tracking-widest text-white">
                  管理员
                </span>
              ) : null}
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm text-stone-500 underline-offset-4 transition hover:text-ink hover:underline"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className={`mx-auto px-6 py-8 ${widthClass}`}>{children}</main>
    </div>
  );
}
