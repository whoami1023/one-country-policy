# 国家列表 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 普通用户登录后看到国家卡片列表；管理员可以新增国家。

**Architecture:** 新增 `countries` 表与只读列表接口，管理员新增走 `/api/admin/countries`；前端 `/app` 渲染卡片网格，`/admin/countries` 提供新增表单。

**Tech Stack:** 现有 Express + Drizzle + Vite/React/Tailwind；国旗用 `flag-icons` 本地 SVG。

**Spec:** `docs/superpowers/specs/2026-12-02-countries-design.md`

## Global Constraints

- 沿用现有约定：API 前缀 `/api`，错误体 `{ "error": "<中文提示>" }`，ESM 导入带 `.js`，严格 TS。
- `code` 为 ISO 3166-1 alpha-2，统一大写存库；`name` 1–40 字。
- 所有国家接口要求登录；写接口仅 `admin`。
- 国旗只允许本地 `flag-icons` 资源，不请求外部 CDN。

## Review Focus

1. 未登录访问 `/api/countries` 返回 401，而不是空列表。
2. 普通用户 POST `/api/admin/countries` 返回 403。
3. 重复代码（含大小写差异）返回 409，不会插入第二条。
4. 管理员新增后，普通用户刷新列表能看到且排在最后。
5. 国旗代码为两位字母，非法 code 不会产生坏图或 500。

---

### Task 1: countries 表与接口

**Files:**
- Modify: `src/db/schema.ts`
- Create: `drizzle/0002_countries.sql`（生成）
- Create: `src/db/errors.ts`
- Modify: `src/routes/auth.ts`（改用共享 `isUniqueViolation`）
- Create: `src/routes/countries.ts`
- Create: `src/routes/admin-countries.ts`
- Modify: `src/app.ts`
- Create: `tests/routes/countries.test.ts`
- Modify: `tests/setup.ts`（truncate countries）

**Interfaces:**
- Produces: `countries` 表、`Country` 类型；`countriesRouter`（GET `/api/countries` → `{ countries }`）；`adminCountriesRouter`（POST `/api/admin/countries` → 201 `{ country }`）；`isUniqueViolation(error: unknown): boolean`

- [ ] **Step 1: 写失败测试 `tests/routes/countries.test.ts`**

覆盖：未登录 GET 401；登录 GET 200 且按 `sortOrder` 排序；普通用户 POST 403；管理员 POST 201 且排在最后；重复 code（不同大小写）409；`code: "CHN"` 400；名称 41 字 400。

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/routes/countries.test.ts` → FAIL（路由不存在）

- [ ] **Step 3: 扩展 schema 并生成迁移**

`countries`：`id uuid pk`、`code text unique notNull`、`name text notNull`、`sortOrder integer notNull default 0`、`createdAt/updatedAt timestamptz`。

Run: `npm run db:generate -- --name countries && npm run db:migrate`

- [ ] **Step 4: 实现接口**

- 抽出 `src/db/errors.ts` 的 `isUniqueViolation`（沿 `cause` 链，兼容 Drizzle 包装）
- `countriesRouter.get("/")`：`requireAuth`，`orderBy(asc(sortOrder), asc(name))`，返回 `{ countries }`
- `adminCountriesRouter.post("/")`：`requireAuth, requireAdmin`；校验 code 两位字母、name 1–40；`max(sortOrder)+1`；冲突 409「该国家已存在」
- `src/app.ts` 挂载 `/api/countries` 与 `/api/admin/countries`

- [ ] **Step 5: 全量测试与类型检查**

Run: `npm test`、`npm run typecheck` → 通过

- [ ] **Step 6: 提交**

### Task 2: 初始国家数据

**Files:**
- Create: `src/db/seed-countries.ts`
- Modify: `package.json`（`seed:countries`）、`README.md`

**Interfaces:**
- Produces: `npm run seed:countries`，幂等写入 7 个国家（TZ、EG、NG、ZA、KE、DZ、MA，按此顺序）

- [ ] **Step 1: 实现脚本**

逐条 `onConflictDoNothing({ target: countries.code })`；`sortOrder` 按数组下标；结束打印新增/已存在数量并 `closeDb()`。

- [ ] **Step 2: 执行并验证**

Run: `npm run seed:countries` → 新增 7 条；重复执行 → 新增 0 条

- [ ] **Step 3: 提交**

### Task 3: 国家卡片页与管理员新增页

**Files:**
- Create: `web/src/pages/CountriesPage.tsx`
- Create: `web/src/components/CountryCard.tsx`
- Create: `web/src/pages/AdminCountriesPage.tsx`
- Modify: `web/src/lib/api.ts`（`Country`、`countriesApi.list`、`adminApi.addCountry`）
- Modify: `web/src/components/Shell.tsx`（管理员导航）
- Modify: `web/src/App.tsx`（`/app` → 列表、`/admin/countries`）
- Delete: `web/src/pages/HomePage.tsx`
- Modify: `web/src/index.css`（引入 flag-icons）

**Interfaces:**
- Consumes: Task 1 接口
- Produces: `/app` 卡片网格；`/admin/countries` 表单 + 列表

- [ ] **Step 1: 安装 flag-icons 并引入样式**

`npm install flag-icons`；`web/src/index.css` 顶部 `@import "flag-icons/css/flag-icons.min.css";`

- [ ] **Step 2: 扩展 API 客户端**

`Country = { id, code, name, sortOrder }`；`countriesApi.list()`；`adminApi.addCountry({ code, name })`。

- [ ] **Step 3: `CountryCard`**

白底卡片、边框、hover 抬升；国旗容器 `aspect-[3/2]`、`overflow-hidden`、`<span className={`fi fi-${code.toLowerCase()}`}>` 铺满并 `background-size: cover`；下方衬线国名与两位代码。

- [ ] **Step 4: `CountriesPage`**

标题「一国一策」+ 副标题「共 N 个国家 · 报道陆续上线」；`sm:grid-cols-2 lg:grid-cols-3` 网格；加载骨架、空状态、错误状态（含重试按钮）。

- [ ] **Step 5: `AdminCountriesPage`**

表单（代码、名称）+ 现有国家列表；提交成功后清空表单、提示「已添加」，并刷新列表；错误显示在表单上方。

- [ ] **Step 6: 路由与导航**

`/app` 用 `RequireAuth` 包 `CountriesPage`；`/admin/countries` 用 `role="admin"`；`Shell` 顶栏管理员显示「用户管理」「国家管理」两个 `NavLink`（当前页高亮）。

- [ ] **Step 7: 类型检查、构建、浏览器验证**

Run: `npm run typecheck && npm run build`
浏览器：普通用户看到 7 张卡片且国旗正确；管理员新增「加纳 GH」后列表出现且排在最后；普通用户访问 `/admin/countries` 跳 `/app`。

- [ ] **Step 8: 提交**
