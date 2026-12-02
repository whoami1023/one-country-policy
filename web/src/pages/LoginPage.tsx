import { useState } from "react";
import { Navigate, useNavigate } from "react-router";

import { useAuth } from "../auth/AuthContext.js";
import { AuthForm, type AuthMode } from "../components/AuthForm.js";
import { BrandPanel } from "../components/BrandPanel.js";
import type { AuthUser } from "../lib/api.js";

const tabs: Array<{ mode: AuthMode; label: string }> = [
  { mode: "login", label: "登录" },
  { mode: "register", label: "注册" },
];

export function LoginPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("login");

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin/users" : "/app"} replace />;
  }

  function handleSuccess(current: AuthUser) {
    navigate(current.role === "admin" ? "/admin/users" : "/app", { replace: true });
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <BrandPanel />

      <section className="flex items-center justify-center bg-paper px-6 py-12">
        <div className="w-full max-w-sm">
          <header className="mb-8">
            <p className="text-[10px] tracking-[0.3em] text-stone-400">
              SIGN IN / CREATE ACCOUNT
            </p>
            <h2 className="mt-3 font-serif text-2xl text-ink">
              {mode === "login" ? "欢迎回来" : "创建账号"}
            </h2>
          </header>

          <div className="mb-8 flex gap-6 border-b border-stone-200">
            {tabs.map((tab) => {
              const active = mode === tab.mode;
              return (
                <button
                  key={tab.mode}
                  type="button"
                  onClick={() => setMode(tab.mode)}
                  aria-selected={active}
                  role="tab"
                  className={`-mb-px border-b-2 pb-3 text-sm transition ${
                    active
                      ? "border-ink text-ink"
                      : "border-transparent text-stone-400 hover:text-stone-600"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <AuthForm key={mode} mode={mode} onSuccess={handleSuccess} />

          <footer className="mt-12 border-t border-stone-200 pt-5 text-[11px] leading-6 text-stone-400">
            深度报道 · 一国一策 — 编辑部内部系统
          </footer>
        </div>
      </section>
    </div>
  );
}
