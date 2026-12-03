# one-country-policy

[![CI](https://github.com/whoami1023/one-country-policy/actions/workflows/ci.yml/badge.svg)](https://github.com/whoami1023/one-country-policy/actions/workflows/ci.yml)

「深度报道 · 一国一策」的编辑后台：账号注册登录、管理员对普通用户的管理。

## Requirements

- Node.js >= 22
- npm >= 10
- Docker（本地 PostgreSQL）

## Setup

```bash
npm install
Copy-Item .env.example .env      # macOS/Linux: cp .env.example .env
npm run db:up                    # 启动 PostgreSQL 17，等健康检查通过
npm run db:migrate               # 应用 drizzle/ 下的迁移
npm run seed:countries           # 写入初始的 7 个国家
npm run seed:admin               # 按 .env 中的 ADMIN_* 创建管理员
```

管理员账号只通过脚本创建，公开注册的账号一律是普通用户。

## Development

```bash
npm run dev
```

- 前端 http://localhost:5173（Vite，`/api` 代理到 3000）
- 后端 http://localhost:3000

登录页：`/login`。登录后普通用户进入 `/app`（国家列表），管理员进入 `/admin/users`。管理员还可以在 `/admin/countries` 新增国家，在 `/admin/reports` 录入周报。

点击国家卡片进入 `/countries/:code` 期次列表，再点某一期进入 `/countries/:code/:issue` 国别简报页。期次与简报内容全部来自数据库（`reports` 表），页面不再包含硬编码文案。

当前国家列表固定为 12 个：尼日利亚、几内亚、尼日尔、埃塞俄比亚、斯威士兰、南非、刚果（金）、津巴布韦、肯尼亚、赞比亚、坦桑尼亚、安哥拉。`npm run seed:countries` 会按该顺序同步，并删除列表之外的国家。

国家页头图使用 Wikimedia Commons 的真实照片（乞力马扎罗、金字塔、Zuma Rock、桌山、肯尼亚山、烈士纪念塔、库图比亚清真寺等），授权与作者信息记录在 `web/src/assets/countries/credits.json`，页面右下角也会显示署名链接。新增国家时若无照片，会回退到内置剪影图案。

### 周报录入

管理员在 `/admin/reports` 选择国家 → 点「填入模板」或「选择 JSON 文件」→ 修改 JSON → 「保存草稿」或「保存并发布」。草稿只有管理员可见；发布后普通用户才能在期次列表和简报页看到。已录入的期次可以「发布 / 转为草稿 / 删除」，同一国家、同一 `issueLabel` 再次保存会覆盖原内容。

### 周报生成技能

仓库内置 `skills/tanzania-weekly-report`，用于按固定信源矩阵收集上一周坦桑尼亚信息、调用 `last30days` 补充社交信号、抓取原文并翻译，最后生成可导入的 `briefs/tz-YYYY-Www.json`。

```bash
# 校验生成的 JSON
npx tsx skills/tanzania-weekly-report/scripts/validate-report.ts briefs/tz-2026-W49.json
```

触发方式：直接说「生成上一周坦桑尼亚周报」。技能只产出文件，不会自动入库或发布。管理页「选择 JSON 文件」可把文件直接读入 textarea。

顶层字段：`issueLabel`（如 `2026-W49`）、`dateRange`、`headline`、`summary`、`deck`、`tags`、`sections`。`sections` 支持四种类型：`hot` / `topic` / `judgments` / `points`，服务端用 zod 校验，格式错误会返回具体字段路径。`topic`（专题聚合）用 `topics` 数组承载一个或多个专题，每个专题有独立的事件时间轴；`hot` 与 `points` 中的每一条都必须带 `date`（发表日期）和 `url`（原文链接，完整 URL），专题时间轴的每个事件同样需要 `url`。`points`（项目前线、法规雷达、第三方棋手、中方落子、权力水位）中的每一条还必须提供 `original`（从原文链接抓取的整篇正文，而不是摘要）与 `translation`（对应的中文机器翻译），页面通过「阅读全文」弹窗分「原文 / 中文译文」两个标签阅读。抓取不到的付费墙或 PDF 来源，会退化为可得正文。原文版权归来源方，仅限内部研究使用。

## Production

```bash
npm run build                    # 编译服务端 + 构建前端到 dist/web
$env:NODE_ENV="production"; npm start   # macOS/Linux: NODE_ENV=production npm start
```

生产模式下 Express 直接托管 `dist/web`，非 `/api` 的 GET 请求回退到 `index.html`。部署前务必修改 `ADMIN_PASSWORD`，并使用 HTTPS（此时 Cookie 带 `Secure`）。

`APP_ORIGIN` 用于 CSRF 校验：同源请求（`Origin` 的 host 与请求的 `Host` 一致）会自动放行，因此直接用 `https://your-domain` 打开页面即可登录；若前后端分域部署，把 `APP_ORIGIN` 设为前端地址。

## Scripts

| Command                | Description                                  |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | 同时启动 API 与 Vite 开发服务器              |
| `npm run dev:api`      | 只启动 API                                   |
| `npm run dev:web`      | 只启动前端                                   |
| `npm run build`        | 编译服务端并构建前端                         |
| `npm start`            | 运行编译后的服务端                           |
| `npm run typecheck`    | 服务端与前端类型检查                         |
| `npm test`             | 运行 Vitest（需要本地数据库）                |
| `npm run clean`        | 清理构建产物                                 |
| `npm run db:up`        | 启动本地数据库（Docker Compose）             |
| `npm run db:down`      | 停止数据库，保留数据                         |
| `npm run db:reset`     | 停止并删除数据库卷                           |
| `npm run db:generate`  | 根据 schema 生成迁移                         |
| `npm run db:migrate`   | 应用迁移                                     |
| `npm run db:studio`    | 打开 Drizzle Studio                          |
| `npm run db:check`     | 连通性自检                                   |
| `npm run seed:admin`   | 创建或升级管理员账号                         |
| `npm run seed:countries` | 写入初始国家（幂等）                       |

## Environment

| Variable            | Default                  | 说明                                   |
| ------------------- | ------------------------ | -------------------------------------- |
| `DATABASE_URL`      | —                        | 必填，PostgreSQL 连接串                |
| `PORT`              | `3000`                   | API 端口                               |
| `APP_ORIGIN`        | `http://localhost:5173`  | 允许的请求来源（CSRF 校验）            |
| `SESSION_TTL_HOURS` | `168`                    | Session 有效期（小时）                 |
| `ADMIN_EMAIL`       | —                        | `seed:admin` 使用                      |
| `ADMIN_PASSWORD`    | —                        | `seed:admin` 使用，至少 8 位           |
| `ADMIN_NAME`        | `管理员`                 | `seed:admin` 使用                      |

## Auth design

- 密码用 `node:crypto` scrypt（N=16384, r=8, p=1, 64 字节）哈希，格式 `scrypt$N$r$p$salt$key`
- 登录成功后写入 httpOnly + SameSite=Lax 的 `sid` Cookie，Session 以 sha256 哈希存库，可随时吊销
- 同一 IP + 邮箱 15 分钟内失败 5 次后返回 429
- 修改类请求校验 `Origin`，不匹配返回 403；同源请求（`Origin` 与请求的 `Host` 一致）始终放行
- 开发环境额外放行 `localhost` / `127.0.0.1` / `[::1]` 的任意端口，避免 Vite 代理改写 `Host` 造成误判
- 停用用户立即失去访问权限；管理员接口仅 `admin` 可访问，且列表不含管理员账号

## Project layout

```
src/            服务端（Express + Drizzle）
src/auth/       密码、Session、限流、中间件
src/reports/    周报 JSON 校验与类型
src/routes/     认证、国家、周报与管理员接口
src/db/         schema、连接、迁移脚本、种子数据
web/            前端（Vite + React + Tailwind）
drizzle/        SQL 迁移
tests/          Vitest 测试
dist/           构建产物（git-ignored）
```
