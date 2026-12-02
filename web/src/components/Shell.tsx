import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";

import { useAuth } from "../auth/AuthContext.js";

export function Shell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link to="/app" className="flex items-baseline gap-3">
            <span className="font-serif text-lg tracking-tight text-ink">深度报道</span>
            <span className="hidden text-[11px] tracking-[0.3em] text-stone-400 sm:inline">
              一国一策
            </span>
          </Link>

          <div className="flex items-center gap-4">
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
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
