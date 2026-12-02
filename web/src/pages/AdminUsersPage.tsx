import { useEffect, useState } from "react";

import { useAuth } from "../auth/AuthContext.js";
import { Shell } from "../components/Shell.js";
import { ApiError, adminApi, type AdminUser } from "../lib/api.js";

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value: string | null): string {
  if (!value) return "—";
  return dateFormatter.format(new Date(value));
}

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "网络异常，请稍后再试";
}

export function AdminUsersPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    adminApi
      .listUsers({ page, ...(debouncedQuery ? { q: debouncedQuery } : {}) })
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users);
        setTotal(data.total);
        setPageSize(data.pageSize);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(messageOf(caught));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, page, reloadToken]);

  async function run(id: string, action: () => Promise<void>, success: string) {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleStatus(target: AdminUser) {
    const next = target.status === "active" ? "disabled" : "active";
    await run(
      target.id,
      async () => {
        const { user: updated } = await adminApi.updateStatus(target.id, next);
        setUsers((current) =>
          current.map((row) => (row.id === updated.id ? updated : row)),
        );
      },
      next === "disabled" ? "已停用该用户" : "已启用该用户",
    );
  }

  async function submitReset(target: AdminUser) {
    if (resetPassword.length < 8) {
      setError("新密码至少 8 位");
      return;
    }
    await run(
      target.id,
      async () => {
        await adminApi.resetPassword(target.id, resetPassword);
        setResetFor(null);
        setResetPassword("");
      },
      `已重置 ${target.email} 的密码`,
    );
  }

  async function remove(target: AdminUser) {
    const confirmed = window.confirm(
      `确定删除 ${target.email}？该操作不可撤销，其登录状态会立即失效。`,
    );
    if (!confirmed) return;

    await run(
      target.id,
      async () => {
        await adminApi.deleteUser(target.id);
        setReloadToken((value) => value + 1);
      },
      `已删除 ${target.email}`,
    );
  }

  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Shell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-ink">用户管理</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {total} 位普通用户 · 管理员账号不在此列表中
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索邮箱或显示名"
          className="h-10 w-64 rounded-md border border-stone-300 bg-white px-3 text-sm outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="bg-stone-50 text-xs tracking-wide text-stone-500">
            <tr>
              <th className="w-[30%] px-4 py-3 font-medium">邮箱</th>
              <th className="w-[16%] px-4 py-3 font-medium">显示名</th>
              <th className="w-[10%] px-4 py-3 font-medium">状态</th>
              <th className="w-[18%] px-4 py-3 font-medium">注册时间</th>
              <th className="w-[16%] px-4 py-3 font-medium">最后登录</th>
              <th className="w-[10%] px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-stone-400">
                  载入中…
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-stone-400">
                  还没有注册用户
                </td>
              </tr>
            ) : (
              users.map((row) => (
                <tr key={row.id} className="align-middle">
                  <td className="truncate px-4 py-3 text-stone-800">{row.email}</td>
                  <td className="truncate px-4 py-3 text-stone-600">{row.displayName}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${
                        row.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {row.status === "active" ? "正常" : "已停用"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-500">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-500">
                    {formatDate(row.lastLoginAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-end gap-1">
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void toggleStatus(row)}
                        className="text-xs text-stone-500 underline-offset-4 transition hover:text-ink hover:underline disabled:opacity-40"
                      >
                        {row.status === "active" ? "停用" : "启用"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === row.id || row.id === user?.id}
                        onClick={() =>
                          setResetFor((current) => (current === row.id ? null : row.id))
                        }
                        className="text-xs text-stone-500 underline-offset-4 transition hover:text-ink hover:underline disabled:opacity-40"
                      >
                        重置密码
                      </button>
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void remove(row)}
                        className="text-xs text-red-600/80 underline-offset-4 transition hover:text-red-700 hover:underline disabled:opacity-40"
                      >
                        删除
                      </button>
                    </div>

                    {resetFor === row.id ? (
                      <div className="mt-2 flex items-center justify-end gap-1">
                        <input
                          type="text"
                          value={resetPassword}
                          onChange={(event) => setResetPassword(event.target.value)}
                          placeholder="新密码 ≥ 8 位"
                          className="h-8 w-36 rounded border border-stone-300 px-2 text-xs outline-none focus:border-ink"
                        />
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => void submitReset(row)}
                          className="rounded bg-ink px-2 py-1 text-xs text-white disabled:opacity-50"
                        >
                          确认
                        </button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {total > pageSize ? (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm text-stone-500">
          <span>
            第 {page} / {lastPage} 页
          </span>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="rounded border border-stone-300 px-3 py-1 transition hover:border-ink hover:text-ink disabled:opacity-40"
          >
            上一页
          </button>
          <button
            type="button"
            disabled={page >= lastPage}
            onClick={() => setPage((value) => value + 1)}
            className="rounded border border-stone-300 px-3 py-1 transition hover:border-ink hover:text-ink disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      ) : null}
    </Shell>
  );
}
