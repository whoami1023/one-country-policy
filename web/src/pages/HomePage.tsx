import { Link } from "react-router";

import { useAuth } from "../auth/AuthContext.js";
import { Shell } from "../components/Shell.js";

export function HomePage() {
  const { user } = useAuth();

  return (
    <Shell>
      <div className="mx-auto mt-16 max-w-xl rounded-lg border border-stone-200 bg-white p-10 text-center">
        <p className="text-[10px] tracking-[0.3em] text-stone-400">COMING NEXT</p>
        <h1 className="mt-4 font-serif text-3xl text-ink">主页建设中</h1>
        <p className="mt-4 text-sm leading-7 text-stone-500">
          报道内容与主页设计将在下一步确认。
          <br />
          当前登录：{user?.displayName}（
          {user?.role === "admin" ? "管理员" : "普通用户"}）
        </p>
        {user?.role === "admin" ? (
          <Link
            to="/admin/users"
            className="mt-6 inline-block rounded-md bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-ink-soft"
          >
            前往用户管理
          </Link>
        ) : null}
      </div>
    </Shell>
  );
}
