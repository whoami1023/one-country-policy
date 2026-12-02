# 国家列表 设计

日期：2026-12-02

## 目标

普通用户登录后进入国家列表页，以卡片展示国旗与国家名称；管理员可以新增国家。

## 数据模型

`countries`

- `id` uuid 主键
- `code` text 唯一，ISO 3166-1 alpha-2，统一大写
- `name` text，1–40 字
- `sort_order` integer，升序展示
- `created_at` / `updated_at` timestamptz

初始数据按顺序：坦桑尼亚 TZ、埃及 EG、尼日利亚 NG、南非 ZA、肯尼亚 KE、阿尔及利亚 DZ、摩洛哥 MA。管理员新增的排在最后。

## 接口

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| GET | `/api/countries` | 登录用户 | 返回 `{ countries }`，按 `sort_order` 升序 |
| POST | `/api/admin/countries` | 管理员 | `{ code, name }`，成功 201 `{ country }` |

错误：未登录 401、非管理员 403、code 非两位字母 400、name 超长 400、重复 code 409。

## 前端

- `/app`：国家卡片网格，`sm` 两列、`lg` 三列；卡片为 3:2 国旗 + 衬线国名 + 代码；顶部显示数量；含加载/空/错误状态。暂无详情页，卡片不可点击。
- `/admin/countries`：新增表单 + 现有列表；管理员顶栏导航增加「国家管理」。
- 国旗使用 `flag-icons` 本地 SVG，不依赖外部 CDN。

## 非目标

- 国家详情页、报道内容
- 国家删除/编辑/排序调整（后续按需）
- 未登录访客浏览
