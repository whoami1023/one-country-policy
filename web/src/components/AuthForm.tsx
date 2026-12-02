import { useState, type FormEvent } from "react";

import { useAuth } from "../auth/AuthContext.js";
import { ApiError, type AuthUser } from "../lib/api.js";

export type AuthMode = "login" | "register";

const inputClass =
  "h-11 w-full rounded-md border border-stone-300 bg-white px-3 text-[15px] text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-ink focus:ring-2 focus:ring-ink/10";

export function AuthForm({
  mode,
  onSuccess,
}: {
  mode: AuthMode;
  onSuccess: (user: AuthUser) => void;
}) {
  const { login, register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const user = isRegister
        ? await register({ email: email.trim(), password, displayName: displayName.trim() })
        : await login({ email: email.trim(), password });

      onSuccess(user);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "网络异常，请稍后再试",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error ? (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm leading-6 text-red-700"
        >
          {error}
        </div>
      ) : null}

      {isRegister ? (
        <div className="space-y-1.5">
          <label htmlFor="displayName" className="text-xs tracking-wide text-stone-500">
            显示名
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            autoComplete="nickname"
            required
            maxLength={40}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className={inputClass}
            placeholder="你希望被如何称呼"
          />
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="email" className="text-xs tracking-wide text-stone-500">
          邮箱
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
          placeholder="name@example.com"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="text-xs tracking-wide text-stone-500">
          密码
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`${inputClass} pr-14`}
            placeholder={isRegister ? "至少 8 位" : "请输入密码"}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded px-2 py-1 text-xs text-stone-400 transition hover:text-ink"
          >
            {showPassword ? "隐藏" : "显示"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-2 h-11 w-full rounded-md bg-ink text-sm font-medium tracking-[0.24em] text-white transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "处理中…" : isRegister ? "注 册" : "登 录"}
      </button>

      <p className="pt-1 text-center text-xs leading-6 text-stone-400">
        {isRegister
          ? "注册即表示你同意本站记录你的登录状态，仅用于身份识别。"
          : "忘记密码请联系管理员重置。"}
      </p>
    </form>
  );
}
