---
name: tanzania-weekly-report
description: Use when generating the weekly Tanzania country brief (一国一策 周报) as an importable JSON file for the admin 周报录入 page, including source collection with last30days, full-text capture, Chinese translation, and schema validation.
---

# 坦桑尼亚周报生成

## 目标

产出**一份可直接导入管理后台的 JSON 文件**：`briefs/tz-<issueLabel>.json`。

固定八板块：风暴眼、专题聚合、棋局前瞻、项目前线、法规雷达、第三方棋手、中方落子、权力水位。**不自动入库、不自动发布**，只生成文件并给出导入步骤。

## 输入与输出

- 输入：可选周期（默认上一个完整自然周，周一至周日）、可选侧重方向。
- 输出：`briefs/tz-YYYY-Www.json`（如 `briefs/tz-2026-W49.json`）。
- 校验：`npx tsx skills/tanzania-weekly-report/scripts/validate-report.ts <file>`。
- 导入：管理员登录 `/admin/reports` → 选择坦桑尼亚 → 「选择 JSON 文件」→ 检查 → 保存草稿或发布。

## 流程

### 1. 确定周期

- 默认上一个完整自然周（Asia/Shanghai），日期范围写成 `MM-DD — MM-DD`。
- `issueLabel` 用 ISO 周：`YYYY-Www`，例如 `2026-W49`。
- 所有事件日期必须带年份（`2026-11-27`）；跨年区间写成 `1970-1975` 这类原样格式。

### 2. 信源扫描

按 `references/sources.md` 的六组信源并行搜索，每组至少 2 个查询。**社交信号只作补充，不作为唯一依据。**

必须先读 `references/sources.md`，按其中的查询模板执行；不要凭记忆编造媒体或链接。

**last30days 用法：**

1. 加载 `last30days` 技能。
2. 对 `Tanzania China` 运行一次，带 `--days=7`；必要时再跑 `Tazara railway`、`Tanzania mining`。
3. 只采用其中可回到原始链接的社交信号、引语和讨论热度；事实必须由 Primacy source（政府、公司、主流媒体）确认。
4. 社交信号写进对应板块的 `body` 或 `note`，不要单独开板块。

### 3. 抓正文与翻译

对**项目前线、法规雷达、第三方棋手、中方落子、权力水位**的每一条：

1. 打开 `url`，抓取正文（HTML 用 `<p>` 段落；PDF 可抽取文本）。
2. `original` 存原文正文（最多 50,000 字符），`translation` 存对应中文全文。
3. 付费墙或反爬导致只能拿到摘要时，在 `body` 末尾注明「仅获取到公开摘要」，不要把摘要伪装成全文。
4. 机器翻译可以接受，但不要改写事实；数字、日期、机构名以原文为准。

### 4. 组织八板块

| 板块 | 数量 | 必填字段 | 选取标准 |
| --- | --- | --- | --- |
| 风暴眼 `hot` | 3-5 条 | `title` `body` `date` `url` `why` | 本周最具冲击力、涉华、强舆论事件 |
| 专题聚合 `topic` | 1-3 个专题，每个 4-8 个节点 | `topics[].events[].url` | 一条能跨周跟踪的主线，含背景与最新节点 |
| 棋局前瞻 `judgments` | 3 条 + `overview` | `chinaExposure` `watch` | 只保留涉及中方利益、能落到时间节点的判断 |
| 项目前线 `points` | 2-4 条 | `date` `url` `original` `translation` | 签约、开工、融资、延期、停摆、竞争信号 |
| 法规雷达 `points` | 2-4 条 | 同上 | 公报、税则、海关、许可、监管、合规 |
| 第三方棋手 `points` | 2-4 条 | 同上 | 美欧日及其他外部力量的机制、资金、访问 |
| 中方落子 `points` | 2-4 条 | 同上 | 使馆、部委、企业、CSR、本地合作 |
| 权力水位 `points` | 2-4 条 | 同上 | 任免、选举、派系、司法、反对党 |

`why` 要回答「为什么它是头条」：直接影响、涉华程度、舆论强度、不可逆性，任选其一或组合，不要写空话。

`chinaExposure` 每条以「板块：事件」开头，例如「风暴眼：中坦赞三方会议设定 2027 年 1 月 30% 节点」，必须能在本周报告里找到对应事件。

`watch` 写可核验的下一步：公告、预算、招标、任免、交付节点、开庭日期，不要写「持续关注」这种无动作表述。

### 5. 校验

```bash
npx tsx skills/tanzania-weekly-report/scripts/validate-report.ts briefs/tz-2026-W49.json
```

校验器会检查 zod schema、八个板块是否齐全、条目数量、每个字段的长度和 URL 格式。**校验通过前不要交付文件。**

### 6. 输出与导入

- 文件写入 `briefs/tz-<issueLabel>.json`，控制台打印各板块条目数与信源数量。
- 管理后台 `/admin/reports` 选择国家「坦桑尼亚」→「选择 JSON 文件」→ 检查 textarea → 保存草稿或发布。
- 不调用任何发布接口，除非用户另行明确要求。

## JSON 合同

完整结构见 `references/report-schema.md`，模板见 `assets/report-template.json`。关键约束：

- `sections` 必须包含 8 个板块，顺序固定。
- `hot` 每条必须有 `why`。
- `points` 每条必须有 `date`、`url`、`original`、`translation`。
- `topic` 的每个事件必须有 `date`、`title`、`category`、`url`；`category` 取值：`project` `policy` `external` `china` `out`。
- `judgments` 每条必须有 `chinaExposure` 与 `watch`。
- `tags` 的 `tone` 取值：`new` `talk` `gap` `out` `none`。
- 日期显示时前端会自动按最新在前排序，录入顺序不重要。

## 质量红线

- 不编造事件、数字、引语或链接；每条事实必须回到 URL。
- 不把「表态」写成「签约」，不把「意向」写成「落地」。
- 同一事件不要重复塞进多个板块；需要跨板块引用时，用 `chinaExposure` 指回来源板块。
- 付费墙、单一信源、未确认的传闻，必须在 `body` 或 `note` 里标注。
- 不自动入库、不自动发布。
