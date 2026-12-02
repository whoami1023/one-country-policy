# 登录与用户管理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 提供「深度报道 · 一国一策」的登录/注册页、基于数据库 session 的认证，以及管理员对普通用户的增删停用与密码重置。

**Architecture:** Express 5 提供 `/api` 下的认证与管理员接口，Drizzle 操作 PostgreSQL；Vite + React SPA 负责登录页与受保护页面，开发期由 Vite 代理 `/api` 到 3000 端口，生产期由 Express 托管构建产物。

**Tech Stack:** Node 22、TypeScript（ESM/NodeNext）、Express 5、Drizzle ORM + pg、Vitest + Supertest、Vite、React 19、react-router 7、Tailwind CSS 4。

**Spec:** `docs/superpowers/specs/2026-12-02-login-auth-design.md`

## Global Constraints

- Node >= 22；`package.json` 已声明 `"type": "module"`，服务端相对导入必须带 `.js` 后缀。
- TypeScript 严格模式已开启：`strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`、`verbatimModuleSyntax`。
- 所有 API 位于 `/api` 前缀下；错误响应体固定为 `{ "error": "<中文提示>" }`。
- 密码哈希使用 `node:crypto` scrypt，参数 N=16384、r=8、p=1、keylen=64；存储格式 `scrypt$16384$8$1$<saltBase64>$<keyBase64>`。
- Session 使用 httpOnly Cookie `sid`，`SameSite=Lax`，`Path=/`，默认有效期 168 小时；生产环境加 `Secure`。
- 不使用 JWT；session token 只以 sha256 哈希入库。
- 公开注册的角色固定 `user`；管理员接口仅 `admin` 可访问。
- UI 文案使用中文；不引入外部字体或图标 CDN。
- 每个任务结束时工作区必须通过 `npm run typecheck` 与对应测试。

## Review Focus

1. Cookie 过期或缺失时，所有受保护 API 返回 401 JSON，前端跳转 `/login` 而不是白屏。
2. 普通用户请求 `/api/admin/*` 返回 403；管理员列表永远不包含 `role=admin` 的账号。
3. 邮箱大小写不同或重复注册时只产生一个账号，重复请求返回 409。
4. 同一 IP + 邮箱 15 分钟内失败 5 次后返回 429，窗口期内正确密码也被拒绝。
5. 停用用户即使持有未过期 session，下一次请求也立即返回 401；管理员不能停用/删除自己。

---

### Task 1: 数据库表与密码哈希

**Files:**
- Modify: `src/db/schema.ts`
- Create: `src/auth/password.ts`
- Create: `vitest.config.ts`
- Create: `tests/global-setup.ts`
- Create: `tests/setup.ts`
- Create: `tests/auth/password.test.ts`
- Modify: `package.json`（测试脚本与 devDependencies）

**Interfaces:**
- Consumes: 现有 `src/db/client.ts`、`src/db/load-env.ts`
- Produces: `users`、`sessions` 表定义及 `User`、`NewUser`、`Session` 类型；`hashPassword(password: string): Promise<string>`、`verifyPassword(password: string, stored: string): Promise<boolean>`

- [ ] **Step 1: 安装测试依赖**

```bash
npm install --save-dev vitest supertest @types/supertest
```

- [ ] **Step 2: 写失败测试 `tests/auth/password.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../../src/auth/password.js";

describe("password hashing", () => {
  it("verifies a correct password", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored.startsWith("scrypt$16384$8$1$")).toBe(true);
    await expect(verifyPassword("correct horse battery", stored)).resolves.toBe(true);
  });

  it("rejects a wrong password and a malformed hash", async () => {
    const stored = await hashPassword("correct horse battery");
    await expect(verifyPassword("wrong", stored)).resolves.toBe(false);
    await expect(verifyPassword("correct horse battery", "nonsense")).resolves.toBe(false);
  });

  it("produces a different salt per hash", async () => {
    const a = await hashPassword("same");
    const b = await hashPassword("same");
    expect(a).not.toBe(b);
  });
});
```

- [ ] **Step 3: 运行并确认失败**

Run: `npx vitest run tests/auth/password.test.ts`
Expected: FAIL，`Cannot find module '../../src/auth/password.js'`

- [ ] **Step 4: 实现 `src/auth/password.ts`**

```ts
export async function hashPassword(password: string): Promise<string>;
export async function verifyPassword(password: string, stored: string): Promise<boolean>;
```

实现要点：`scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 })` 包成 Promise；盐为 `randomBytes(16)`；比较用 `timingSafeEqual`，长度不等或格式错误返回 `false`，不抛异常。

- [ ] **Step 5: 扩展 `src/db/schema.ts`**

在保留 `appMeta` 的前提下新增两张表：

```ts
users: id uuid pk defaultRandom, email text notNull unique,
  passwordHash text notNull, displayName text notNull,
  role text notNull default "user", status text notNull default "active",
  createdAt/updatedAt timestamptz notNull defaultNow,
  lastLoginAt timestamptz nullable

sessions: id uuid pk defaultRandom, tokenHash text notNull unique,
  userId uuid notNull references users.id onDelete cascade,
  expiresAt timestamptz notNull, createdAt timestamptz notNull defaultNow,
  userAgent text nullable, ip text nullable
```

`role` 与 `status` 用 `text().$type<"admin" | "user">()` / `$type<"active" | "disabled">()`；同时导出 `User = typeof users.$inferSelect`、`NewUser`、`Session`。

- [ ] **Step 6: 生成并应用迁移**

```bash
npm run db:generate -- --name users_and_sessions
npm run db:migrate
```

Expected: `drizzle/0001_users_and_sessions.sql` 已生成并应用。

- [ ] **Step 7: 建立测试环境**

`vitest.config.ts`：

```ts
export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./tests/global-setup.ts"],
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
  },
});
```

`tests/global-setup.ts`：读取 `TEST_DATABASE_URL`（默认 `postgres://postgres:postgres@localhost:5432/one_country_policy_test`），连接该 URL 的 `postgres` 库，若目标库不存在则 `CREATE DATABASE`，然后用 `drizzle-orm/node-postgres/migrator` 的 `migrate` 应用 `./drizzle`。

`tests/setup.ts`：把 `process.env.DATABASE_URL` 设为测试库 URL，设置 `NODE_ENV=test`、`APP_ORIGIN=http://localhost:5173`；`beforeEach` 中执行 `TRUNCATE TABLE sessions, users CASCADE`。

`package.json` 增加 `"test": "vitest run"`、`"test:watch": "vitest"`。

- [ ] **Step 8: 运行测试与类型检查**

Run: `npm test` → PASS（3 个用例）
Run: `npm run typecheck` → exit 0

- [ ] **Step 9: 提交**

```bash
git add -A && git commit -m "feat(auth): add users/sessions schema and scrypt password hashing"
```

---

### Task 2: 环境配置、Session 与访问控制中间件

**Files:**
- Create: `src/env.ts`
- Create: `src/auth/session.ts`
- Create: `src/auth/middleware.ts`
- Create: `src/types/express.d.ts`
- Create: `tests/auth/session.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `users`、`sessions`、`verifyPassword`、`db`
- Produces:
  - `env: { port: number; databaseUrl: string; sessionTtlMs: number; appOrigin: string; isProduction: boolean }`
  - `type AuthUser = { id: string; email: string; displayName: string; role: "admin" | "user" }`
  - `SESSION_COOKIE = "sid"`
  - `createSession(userId: string, req: Request, res: Response, now?: Date): Promise<void>`
  - `getSessionUser(req: Request, now?: Date): Promise<AuthUser | null>`
  - `destroySession(req: Request, res: Response): Promise<void>`
  - `requireAuth`、`requireAdmin`、`requireSameOrigin`（Express 中间件）

- [ ] **Step 1: 写失败测试 `tests/auth/session.test.ts`**

用 `supertest` 对一个最小 Express app 发请求，覆盖：

```ts
// 1. createSession 后响应头 set-cookie 含 "sid=" 与 "HttpOnly"、"SameSite=Lax"
// 2. 带上该 cookie 请求 /me 返回同一个用户
// 3. 把 sessions.expires_at 改成过去时间后，同一 cookie 访问 /me 得到 401
// 4. 用户 status 改为 disabled 后，同一 cookie 访问 /me 得到 401
// 5. 普通用户访问 requireAdmin 路由得到 403
// 6. POST 请求 Origin 不匹配时得到 403，匹配时放行
```

测试里用 `request.agent(app)` 保持 cookie；用 `db.insert(users)` 准备数据。

- [ ] **Step 2: 运行并确认失败**

Run: `npx vitest run tests/auth/session.test.ts`
Expected: FAIL，模块不存在

- [ ] **Step 3: 实现 `src/env.ts`**

从 `process.env` 读取并校验：`PORT`（默认 3000）、`DATABASE_URL`（缺失即抛错）、`SESSION_TTL_HOURS`（默认 168）、`APP_ORIGIN`（默认 `http://localhost:5173`）、`NODE_ENV`。同时 `import "./db/load-env.js"`，保证 `.env` 先加载。

- [ ] **Step 4: 实现 `src/auth/session.ts`**

要点：
- token 为 `randomBytes(32).toString("base64url")`，入库 `sha256(token)` hex
- Cookie 解析/序列化手写（不引入 cookie-parser），设置 `httpOnly`、`sameSite: "lax"`、`path: "/"`、`maxAge: env.sessionTtlMs`，`secure: env.isProduction`
- `getSessionUser` 用一次 join 查询 `sessions` + `users`，条件：`tokenHash = sha256(token)`、`expiresAt > now`、`users.status = 'active'`；过期 session 顺手删除
- `destroySession` 按 token 删除记录并 `res.clearCookie(SESSION_COOKIE, { path: "/" })`

- [ ] **Step 5: 实现 `src/auth/middleware.ts` 与类型扩展**

`src/types/express.d.ts`：

```ts
declare global {
  namespace Express {
    interface Request { user?: AuthUser }
  }
}
```

`requireAuth` 调用 `getSessionUser`，无用户时 `res.status(401).json({ error: "请先登录" })`；`requireAdmin` 检查 `req.user?.role !== "admin"` 时 403 `{ error: "需要管理员权限" }`；`requireSameOrigin` 对非 GET/HEAD 请求比较 `req.headers.origin` 与 `env.appOrigin`，不匹配 403 `{ error: "请求来源不合法" }`。

`tsconfig.json` 的 `include` 加入 `src/types/**/*.d.ts`（若 `src/**/*.ts` 未覆盖）。

- [ ] **Step 6: 运行测试与类型检查**

Run: `npx vitest run tests/auth/session.test.ts` → PASS
Run: `npm run typecheck` → exit 0

- [ ] **Step 7: 提交**

```bash
git add -A && git commit -m "feat(auth): add env config, database sessions and access middleware"
```

---

### Task 3: 注册、登录、登出与当前用户 API

**Files:**
- Create: `src/auth/rate-limit.ts`
- Create: `src/routes/auth.ts`
- Create: `src/app.ts`
- Modify: `src/index.ts`
- Create: `tests/routes/auth.test.ts`

**Interfaces:**
- Consumes: Task 2 的 `createSession`、`getSessionUser`、`destroySession`、`requireAuth`、`requireSameOrigin`、`env`
- Produces:
  - `createApp(): Express`
  - `authRouter: Router`
  - `checkLoginRateLimit(key: string, now?: number): boolean`、`recordLoginFailure(key: string, now?: number): void`、`clearLoginFailures(key: string): void`、`resetLoginRateLimits(): void`（仅测试使用）

- [ ] **Step 1: 写失败测试 `tests/routes/auth.test.ts`**

```ts
// POST /api/auth/register (Origin 正确)
//   - 合法输入 -> 201, body.user.role === "user", set-cookie 含 sid
//   - 同一邮箱不同大小写再注册 -> 409 { error: "该邮箱已注册" }
//   - 密码 7 位 -> 400
// POST /api/auth/login
//   - 正确密码 -> 200 且返回用户
//   - 错误密码 -> 401 { error: "邮箱或密码错误" }
//   - 连续 5 次错误后第 6 次（即使密码正确）-> 429
// GET  /api/auth/me  -> 200 用户 / 未登录 401
// POST /api/auth/logout -> 204，之后 /me 401
// POST 不带 Origin -> 403
```

- [ ] **Step 2: 运行并确认失败**

Run: `npx vitest run tests/routes/auth.test.ts`
Expected: FAIL，`createApp` 不存在

- [ ] **Step 3: 实现 `src/auth/rate-limit.ts`**

内存 `Map<string, { count: number; resetAt: number }>`；`checkLoginRateLimit` 在 `count >= 5 && now < resetAt` 时返回 `false`；`recordLoginFailure` 在窗口过期时重置为 1；`clearLoginFailures` 删除 key；`resetLoginRateLimits` 清空 Map。

- [ ] **Step 4: 实现 `src/routes/auth.ts`**

输入校验：
- 邮箱：去空格转小写，正则 `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- 密码：长度 8–72
- 显示名：去空格后 1–40 字符

行为：
- 注册：重复邮箱捕获唯一约束错误（Postgres `23505`）返回 409；成功后 `createSession` 并返回 `{ user }`
- 登录：`checkLoginRateLimit(`${ip}:${email}`)`，失败记 `recordLoginFailure` 并返回 401；用户不存在也执行一次 `verifyPassword` 与假哈希比较以避免时序差异；`status === "disabled"` 返回 403 `{ error: "账号已被停用" }`；成功 `clearLoginFailures`、更新 `lastLoginAt`、`createSession`
- 登出：`requireAuth` + `destroySession`，204
- `/me`：`requireAuth` 返回 `{ user: req.user }`

- [ ] **Step 5: 实现 `src/app.ts` 并接入 `src/index.ts`**

`createApp()`：`express.json({ limit: "64kb" })`、`app.use("/api", requireSameOrigin)`？注意 Origin 只应校验修改类请求，因此把 `requireSameOrigin` 挂在 `/api` 上，由中间件内部跳过 GET/HEAD。挂载 `authRouter` 到 `/api/auth`。末尾加 404 JSON 与错误处理中间件，错误只记录到 console 并返回 `{ error: "服务器内部错误" }`（不泄露堆栈）。

`src/index.ts`：`createApp().listen(env.port)` 并打印地址；保留现有 health 输出改为 `console.log` 的启动日志。

- [ ] **Step 6: 运行测试与类型检查**

Run: `npm test` → 全部 PASS
Run: `npm run typecheck` → exit 0

- [ ] **Step 7: 提交**

```bash
git add -A && git commit -m "feat(auth): add register, login, logout and me endpoints"
```

---

### Task 4: 管理员用户管理 API 与管理员种子脚本

**Files:**
- Create: `src/routes/admin-users.ts`
- Create: `src/db/seed-admin.ts`
- Create: `tests/routes/admin-users.test.ts`
- Modify: `src/app.ts`
- Modify: `package.json`（`seed:admin` 脚本）
- Modify: `.env.example`

**Interfaces:**
- Consumes: `createApp`、`requireAuth`、`requireAdmin`、`hashPassword`、`users`、`sessions`
- Produces:
  - `adminUsersRouter: Router` 挂载于 `/api/admin/users`
  - `seedAdmin(): Promise<{ created: boolean; email: string }>`，CLI 入口 `npm run seed:admin`

- [ ] **Step 1: 写失败测试 `tests/routes/admin-users.test.ts`**

```ts
// 普通用户 token:
//   GET /api/admin/users -> 403
// 管理员 token:
//   GET /api/admin/users -> 200，只含 role=user 的账号，支持 ?q= 与 ?page=
//   PATCH /api/admin/users/:id { status: "disabled" } -> 200；该用户之后登录 -> 403
//   PATCH 把自己停用 -> 400（自己不在列表内，通过构造 admin id 断言）
//   POST  /api/admin/users/:id/reset-password { password } -> 200，旧密码登录失败、新密码成功
//   DELETE /api/admin/users/:id -> 204，其 session 被删除
//   DELETE 不存在的 id -> 404
```

- [ ] **Step 2: 运行并确认失败**

Run: `npx vitest run tests/routes/admin-users.test.ts`
Expected: FAIL，404 或模块不存在

- [ ] **Step 3: 实现 `src/routes/admin-users.ts`**

- 路由级 `router.use(requireAuth, requireAdmin)`
- `GET /`：`q` 对 `email`/`displayName` 做 `ilike`，`page` 默认 1、`pageSize` 固定 20，返回 `{ users, total, page, pageSize }`，排序 `createdAt desc`，只查 `role = "user"`
- `PATCH /:id`：只接受 `status` 为 `active|disabled`，目标必须存在且 `role = "user"`，返回更新后的用户
- `POST /:id/reset-password`：密码 8–72，重新哈希，并删除该用户所有 session
- `DELETE /:id`：仅普通用户，级联删除 session，204

- [ ] **Step 4: 实现 `src/db/seed-admin.ts`**

读取 `ADMIN_EMAIL`、`ADMIN_PASSWORD`（必填，缺失报错退出）、`ADMIN_NAME`（默认「管理员」）。邮箱已存在且是 admin 时打印「管理员已存在」；已存在但角色为 user 时升级为 admin；否则插入。密码走 `hashPassword`。成功打印邮箱与提示「可用 npm run dev 启动后登录」。

- [ ] **Step 5: 接入与配置**

`src/app.ts` 挂载 `adminUsersRouter` 到 `/api/admin/users`；`package.json` 增加 `"seed:admin": "tsx --env-file-if-exists=.env src/db/seed-admin.ts"`；`.env.example` 增加：

```
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-me-please
ADMIN_NAME=管理员
```

- [ ] **Step 6: 运行测试并实际创建管理员**

Run: `npm test` → PASS
Run: `npm run seed:admin` → 打印创建成功（.env 已存在，先补上三个变量）
Run: `npm run db:check` → 正常

- [ ] **Step 7: 提交**

```bash
git add -A && git commit -m "feat(admin): add user management API and admin seeding"
```

---

### Task 5: 前端脚手架、API 客户端与登录状态

**Files:**
- Create: `vite.config.ts`
- Create: `tsconfig.web.json`
- Create: `web/index.html`
- Create: `web/src/main.tsx`
- Create: `web/src/index.css`
- Create: `web/src/lib/api.ts`
- Create: `web/src/auth/AuthContext.tsx`
- Modify: `package.json`（依赖与 dev/build 脚本）

**Interfaces:**
- Consumes: Task 3/4 的 API 响应结构 `{ user }`、`{ users, total, page, pageSize }`
- Produces:
  - `api<T>(path: string, init?: RequestInit): Promise<T>`（自动 `credentials: "include"`、JSON、非 2xx 抛 `ApiError`）
  - `ApiError`（含 `status` 与中文 `message`）
  - `authApi.register/login/logout/me`、`adminApi.listUsers/updateStatus/resetPassword/deleteUser`
  - `AuthProvider`、`useAuth()`：`{ user, loading, login, register, logout, refresh }`

- [ ] **Step 1: 安装前端依赖**

```bash
npm install react react-dom react-router
npm install --save-dev vite @vitejs/plugin-react @types/react @types/react-dom tailwindcss @tailwindcss/vite concurrently
```

- [ ] **Step 2: 配置 `vite.config.ts`**

```ts
export default defineConfig({
  root: "web",
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { "/api": "http://localhost:3000" } },
  build: { outDir: "../dist/web", emptyOutDir: true },
});
```

- [ ] **Step 3: 实现 API 客户端 `web/src/lib/api.ts`**

`api` 统一解析 JSON、在响应非 2xx 时读取 `{ error }` 抛出 `ApiError`；`adminApi.listUsers` 接收 `{ q?: string; page?: number }` 并拼 query；类型 `Role`、`AuthUser`、`AdminUser`（增 `status`、`createdAt`、`lastLoginAt`）、`UserList`。

- [ ] **Step 4: 实现 `AuthContext.tsx`**

挂载时调用 `authApi.me()`，401 视为未登录；`login`/`register` 成功后写入 user；`logout` 调用接口并清空；导出 `useAuth`，在 Provider 外使用时抛错。

- [ ] **Step 5: 入口与样式**

`web/index.html` 设置 `lang="zh-CN"`、标题「深度报道 · 一国一策」。`web/src/index.css` 引入 Tailwind 并定义 `--font-serif`、`--font-sans` 与墨绿/纸白配色变量，设置 `body` 背景与中文字体栈。

`web/src/main.tsx` 用 `StrictMode` + `BrowserRouter` + `AuthProvider` 渲染 `<App />`。

- [ ] **Step 6: 脚本与类型检查**

`package.json`：

```json
"dev": "concurrently -k -n api,web -c cyan,magenta \"npm:dev:api\" \"npm:dev:web\"",
"dev:api": "tsx watch --env-file-if-exists=.env src/index.ts",
"dev:web": "vite",
"build": "tsc --build && vite build",
"typecheck": "tsc --noEmit && tsc -p tsconfig.web.json --noEmit"
```

Run: `npm run typecheck` → exit 0（此时 `App.tsx` 为最小占位）

- [ ] **Step 7: 提交**

```bash
git add -A && git commit -m "feat(web): scaffold Vite React app with auth context and API client"
```

---

### Task 6: 登录页（左右分栏 + 登录/注册）

**Files:**
- Create: `web/src/pages/LoginPage.tsx`
- Create: `web/src/components/BrandPanel.tsx`
- Create: `web/src/components/AuthForm.tsx`
- Modify: `web/src/App.tsx`

**Interfaces:**
- Consumes: `useAuth()`、`ApiError`
- Produces: `/login` 页面；成功后按角色跳转 `/admin/users` 或 `/app`

- [ ] **Step 1: 实现 `BrandPanel.tsx`**

左侧固定视觉：`relative overflow-hidden bg-[#0d1a17]`，叠加径向渐变与 1px 网格（CSS `backgroundImage` 两条 `linear-gradient`，`backgroundSize: "72px 72px"`，透明度 0.06），右侧一条 `border-r border-white/10`。内容自上而下：小字「DEEP REPORTING」宽字距、`<h1>` 深度报道（`font-serif`，`text-5xl lg:text-6xl`，`tracking-tight`）、`<p>` 一国一策（`tracking-[0.5em]`，`text-white/70`）、40px 宽细分隔线、编者按「政策背后，是人。」`text-white/50 text-sm`，底部年份与「编辑室」。窄屏隐藏装饰网格，只保留标题。

- [ ] **Step 2: 实现 `AuthForm.tsx`**

受控表单，`mode: "login" | "register"`；注册多一个显示名字段。提交时禁用按钮并显示「处理中…」；`ApiError` 显示在表单顶部红色区域；成功后调用父级传入的 `onSuccess(user)`。字段使用同风格 `input` 类：`h-11 w-full rounded-md border border-stone-300 bg-white px-3 text-stone-900 outline-none focus:border-[#0d1a17]`。

密码框不做「显示密码」以外的额外控件；回车提交。

- [ ] **Step 3: 实现 `LoginPage.tsx`**

`grid min-h-screen lg:grid-cols-[1.05fr_1fr]`，左 `BrandPanel`，右 `flex items-center justify-center bg-[#f7f4ee] p-6`，卡片 `w-full max-w-sm`。顶部 tab 两个按钮「登录」「注册」，选中态为下划线墨绿色，未选中为 `text-stone-400`。卡片下方小字版权。

已登录用户进入 `/login` 时直接重定向到角色对应首页（用 `useAuth().user` + `<Navigate replace />`）。

- [ ] **Step 4: 路由占位**

`web/src/App.tsx` 用 `<Routes>` 提供 `/login`、`/app`（占位「主页建设中」+ 退出按钮）、`/admin/users`（占位）与 `*` 跳 `/login`。

- [ ] **Step 5: 手动验证**

Run: `npm run dev`，浏览器打开 `http://localhost:5173/login`
Expected: 左右分栏、标题正确、窄屏堆叠；注册一个账号后跳 `/app`，再退出后用同一账号登录成功。

- [ ] **Step 6: 类型检查与提交**

Run: `npm run typecheck` → exit 0

```bash
git add -A && git commit -m "feat(web): build split-layout login and registration page"
```

---

### Task 7: 受保护路由、管理员用户页与占位主页

**Files:**
- Create: `web/src/components/RequireAuth.tsx`
- Create: `web/src/components/Shell.tsx`
- Create: `web/src/pages/AdminUsersPage.tsx`
- Create: `web/src/pages/HomePage.tsx`
- Modify: `web/src/App.tsx`

**Interfaces:**
- Consumes: `useAuth()`、`adminApi`
- Produces: `RequireAuth({ role?: "admin" })` 守卫；`Shell` 顶栏（品牌名、当前用户、退出）；`/admin/users` 完整管理界面；`/app` 占位主页

- [ ] **Step 1: 实现 `RequireAuth.tsx`**

`loading` 时显示最小加载态；未登录 `<Navigate to="/login" replace />`；`role="admin"` 且 `user.role !== "admin"` 时 `<Navigate to="/app" replace />`。

- [ ] **Step 2: 实现 `Shell.tsx`**

顶栏 `h-14 border-b border-stone-200 bg-white/80 backdrop-blur`，左侧「深度报道」衬线字 + 细分隔 + 「一国一策」小字；右侧显示名、角色徽标（管理员用墨绿底）、「退出」按钮（调用 `logout` 后跳 `/login`）。内容区 `mx-auto max-w-5xl px-6 py-8`。

- [ ] **Step 3: 实现 `AdminUsersPage.tsx`**

搜索框（回车或输入 300ms 后请求，`useEffect` + `AbortController` 取消旧请求）、表格列：邮箱、显示名、状态、注册时间、最后登录、操作。操作：启用/停用（`PATCH`）、重置密码（行内展开输入新密码 + 确认）、删除（`window.confirm` 二次确认）。操作中禁用对应行按钮，成功后本地更新并短暂显示提示条；失败显示错误条。空状态显示「还没有注册用户」。

- [ ] **Step 4: 实现 `HomePage.tsx`**

居中卡片：「主页建设中」、`当前登录：{displayName}（{role === "admin" ? "管理员" : "普通用户"}）`、一句「报道内容与主页设计将在下一步确认」。管理员额外显示「用户管理」链接。

- [ ] **Step 5: 更新路由**

`/app` 与 `/admin/users` 包在 `RequireAuth` 内；`/admin/users` 额外 `role="admin"`；`/` 根据角色重定向。

- [ ] **Step 6: 手动验证**

Run: `npm run dev`
Expected: 未登录访问 `/admin/users` 跳 `/login`；普通用户登录访问 `/admin/users` 跳 `/app`；管理员登录进入 `/admin/users`，可停用普通用户、重置密码、删除；停用后该用户登录提示「账号已被停用」。

- [ ] **Step 7: 类型检查与提交**

Run: `npm run typecheck` → exit 0

```bash
git add -A && git commit -m "feat(web): add route guards, admin user management and placeholder home"
```

---

### Task 8: 生产托管、文档与端到端验证

**Files:**
- Modify: `src/app.ts`
- Modify: `README.md`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `env.isProduction`、`createApp`
- Produces: 生产模式下 Express 托管 `dist/web` 并对未知路径回退 `index.html`（`/api/*` 除外）

- [ ] **Step 1: 在 `src/app.ts` 增加静态托管**

仅当 `env.isProduction` 时：`express.static(path.resolve("dist/web"), { index: false, maxAge: "1h" })`，并为非 `/api` 的 GET 请求回退 `dist/web/index.html`。开发环境不启用，避免干扰 Vite HMR。

- [ ] **Step 2: 用 curl 走一遍真实链路**

```bash
npm run build
$env:NODE_ENV="production"; node dist/index.js
```

另开终端（cookie 文件保存会话）：

```powershell
curl.exe -i -c cookies.txt -H "Origin: http://localhost:5173" -H "Content-Type: application/json" `
  -d '{"email":"smoke@example.com","password":"passw0rd!","displayName":"冒烟"}' `
  http://localhost:3000/api/auth/register
curl.exe -i -b cookies.txt http://localhost:3000/api/auth/me
```

Expected: 注册 201 且 `Set-Cookie: sid=...; HttpOnly; SameSite=Lax`；`/me` 200；`http://localhost:3000/` 返回登录页 HTML。

- [ ] **Step 3: 更新文档**

README 增加：认证与角色说明、`npm run seed:admin`、环境变量表（`PORT`、`SESSION_TTL_HOURS`、`APP_ORIGIN`、`ADMIN_*`）、`npm test`、开发/生产启动方式。`.env.example` 补 `PORT`、`SESSION_TTL_HOURS`、`APP_ORIGIN`。

- [ ] **Step 4: 全量验证**

Run: `npm test` → PASS
Run: `npm run typecheck` → exit 0
Run: `npm run build` → exit 0

- [ ] **Step 5: 提交**

```bash
git add -A && git commit -m "chore: serve built frontend in production and document auth setup"
```
