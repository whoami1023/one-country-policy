# 登录与用户管理 设计

日期：2026-12-02

## 目标

为「深度报道 / 一国一策」项目提供可用的账号体系与登录页：普通用户自助注册登录，管理员登录后可以管理普通用户。登录后的主页暂不实现，只留占位页。

## 非目标

- 主页内容、报道数据、图表（后续单独设计）
- 第三方登录（微信/GitHub 等）
- 邮箱验证、找回密码邮件流
- 多因素认证

## 页面

登录页左右分栏：

- 左侧：近黑墨绿渐变 + 极浅经纬网格纹理；衬线大标题「深度报道」，其下小标题「一国一策」（宽字距），一条短分隔线，一句编者按「政策背后，是人。」以及年份。
- 右侧：暖白纸感背景上的卡片，「登录 / 注册」切换 tab；字段为邮箱、密码（注册时多一个显示名）；提交按钮为深墨绿色；错误信息显示在表单内。
- 窄屏（< 1024px）：上下堆叠，左栏压缩为标题区。

登录成功后：普通用户进入占位主页 `/app`；管理员进入 `/admin/users`。管理员页面为普通用户表格，支持搜索、启用/停用、重置密码、删除。

## 技术选择

| 事项 | 选择 | 原因 |
| --- | --- | --- |
| 前端 | Vite + React 19 + TypeScript + Tailwind CSS 4 | 快速、可控，后续主页图表方便 |
| 路由 | react-router | 受保护路由简单 |
| 后端 | Express 5 + Drizzle ORM | 与现有数据库一致 |
| 认证 | 数据库不透明 session token + httpOnly Cookie | 可即时吊销，无 JWT 黑名单问题 |
| 密码 | `node:crypto` scrypt（N=16384, r=8, p=1, 64 字节） | 零原生依赖，抗暴力破解 |
| 管理员初始化 | `npm run seed:admin` 从环境变量创建 | 不把默认密码写进代码 |

## 数据模型

`users`

- `id` uuid 主键
- `email` text 唯一（统一小写存储）
- `password_hash` text
- `display_name` text
- `role` text，`admin` 或 `user`
- `status` text，`active` 或 `disabled`
- `created_at` / `updated_at` timestamptz，`last_login_at` timestamptz 可空

`sessions`

- `id` uuid 主键
- `token_hash` text 唯一（sha256(token)）
- `user_id` uuid → users.id，级联删除
- `expires_at` timestamptz
- `created_at` timestamptz
- `user_agent` / `ip` text 可空

## API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/register` | 邮箱 + 密码 + 显示名，注册为 `user` 并自动登录 |
| POST | `/api/auth/login` | 邮箱 + 密码，成功设置 Cookie |
| POST | `/api/auth/logout` | 删除 session 并清 Cookie |
| GET | `/api/auth/me` | 当前用户，未登录 401 |
| GET | `/api/admin/users` | 普通用户列表，支持 `q` 搜索与分页 |
| PATCH | `/api/admin/users/:id` | 修改 `status` |
| POST | `/api/admin/users/:id/reset-password` | 管理员重置密码 |
| DELETE | `/api/admin/users/:id` | 删除普通用户 |

统一错误格式 `{ "error": "中文提示" }`。

## 安全约束

- Cookie：`httpOnly`、`SameSite=Lax`、`Path=/`、生产环境 `Secure`，默认 7 天
- 修改类请求校验 `Origin`，不匹配返回 403
- 登录失败限流：同一 IP + 邮箱 15 分钟内 5 次，超出返回 429
- 登录失败提示统一为「邮箱或密码错误」，不泄露账号是否存在
- 公开注册的角色固定为 `user`
- 管理员接口仅 `role=admin` 可访问；管理员列表不包含管理员账号
- 停用的用户：登录返回 403，已存在的 session 在下一次请求失效
- 错误响应不返回堆栈

## 配置

`DATABASE_URL`、`PORT`（默认 3000）、`SESSION_TTL_HOURS`（默认 168）、`ADMIN_EMAIL`、`ADMIN_PASSWORD`、`ADMIN_NAME`、`APP_ORIGIN`（CSRF 校验来源，开发默认 `http://localhost:5173`）。
