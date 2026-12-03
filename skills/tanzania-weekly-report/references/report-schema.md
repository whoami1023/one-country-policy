# 周报 JSON 合同

与 `src/reports/schema.ts` 的 zod schema 保持一致。提交前运行校验脚本。

## 顶层

```json
{
  "issueLabel": "2026-W49",
  "dateRange": "11-23 — 11-30",
  "headline": "一句话焦点",
  "summary": "期次列表用的一行摘要",
  "deck": "报头导语",
  "tags": [{ "label": "涉华", "tone": "new" }],
  "sections": []
}
```

- `issueLabel`：`YYYY-Www`
- `tags[].tone`：`new` `talk` `gap` `out` `none`
- `sections` 固定 8 个，顺序：风暴眼、专题聚合、棋局前瞻、项目前线、法规雷达、第三方棋手、中方落子、权力水位。

## 板块通用

每个板块：`kind`、`id`（`s1`…`s8`）、`no`、`title`、`hint`。

## hot（风暴眼）

```json
{
  "kind": "hot",
  "items": [
    {
      "title": "事件标题",
      "body": "内容摘要",
      "tag": { "label": "涉华", "tone": "new" },
      "date": "2026-11-27",
      "url": "https://...",
      "why": "为什么它是头条：直接影响、涉华程度、舆论强度或不可逆性。"
    }
  ]
}
```

## topic（专题聚合）

```json
{
  "kind": "topic",
  "topics": [
    {
      "title": "专题名",
      "dek": "为什么值得单独跟踪",
      "status": "跟踪中",
      "events": [
        {
          "date": "2026-11-24",
          "title": "事件",
          "note": "备注或影响",
          "category": "project",
          "url": "https://..."
        }
      ]
    }
  ]
}
```

- `category`：`project` `policy` `external` `china` `out`
- 一个板块 1-3 个专题，每个 4-8 个节点。

## judgments（棋局前瞻）

```json
{
  "kind": "judgments",
  "overview": "把各板块放在一起看的综合判断",
  "items": [
    {
      "title": "判断标题",
      "body": "分析正文",
      "confidence": "高",
      "chinaExposure": ["风暴眼：某事件", "项目前线：某项目"],
      "watch": ["30% 节点是否有可核验证据"]
    }
  ]
}
```

- `confidence`：`高` `中` `低`
- `chinaExposure` 必须以「板块：事件」开头，能在本周报告中找到对应事件。
- `watch` 必须是可核验的下一步。

## points（项目前线 / 法规雷达 / 第三方棋手 / 中方落子 / 权力水位）

```json
{
  "kind": "points",
  "items": [
    {
      "title": "事件标题",
      "body": "中文摘要",
      "tag": { "label": "融资", "tone": "talk" },
      "date": "2026-11-24",
      "url": "https://...",
      "original": "原文正文（尽量完整）",
      "translation": "对应中文译文"
    }
  ]
}
```

- `original` 与 `translation` 均为必填，最多 50,000 字符。
- 付费墙只拿到摘要时，在 `body` 末尾注明「仅获取到公开摘要」。

## 长度限制速查

| 字段 | 限制 |
| --- | --- |
| `headline` | 1-120 |
| `summary` | ≤ 300 |
| `deck` | ≤ 600 |
| hot `title` | 1-200 |
| hot `body` | 1-4000 |
| `why` | 1-600 |
| point `original` / `translation` | 1-50000 |
| topic `title` | 1-120 |
| event `title` | 1-300 |
| judgment `body` | 1-4000 |

## 校验

```bash
npx tsx skills/tanzania-weekly-report/scripts/validate-report.ts briefs/tz-2026-W49.json
```
