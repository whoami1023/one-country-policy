export type TagTone = "new" | "talk" | "gap" | "out" | "none";

export type BriefTag = { label: string; tone: TagTone };

export type SourceItem = {
  title: string;
  body: string;
  tag?: BriefTag;
  date: string;
  url: string;
};

export type HotItem = SourceItem & { why: string };
export type PointItem = SourceItem & {
  original: string;
  translation: string;
};

export type EventCategory = "project" | "policy" | "external" | "china" | "out";

export type TimelineEvent = {
  date: string;
  title: string;
  note?: string;
  category: EventCategory;
  url: string;
};

export type Topic = {
  title: string;
  dek: string;
  status: string;
  events: TimelineEvent[];
};

export type Judgment = {
  title: string;
  body: string;
  confidence: "高" | "中" | "低";
  chinaExposure: string[];
  watch: string[];
};

export type BriefSection =
  | {
      kind: "hot";
      id: string;
      no: string;
      title: string;
      hint?: string;
      items: HotItem[];
    }
  | {
      kind: "topic";
      id: string;
      no: string;
      title: string;
      hint?: string;
      topics: Topic[];
    }
  | {
      kind: "judgments";
      id: string;
      no: string;
      title: string;
      hint?: string;
      overview?: string;
      items: Judgment[];
    }
  | {
      kind: "points";
      id: string;
      no: string;
      title: string;
      hint?: string;
      items: PointItem[];
    };

const ENGLISH_NAMES: Record<string, string> = {
  NG: "NIGERIA",
  GN: "GUINEA",
  NE: "NIGER",
  ET: "ETHIOPIA",
  SZ: "ESWATINI",
  ZA: "SOUTH AFRICA",
  CD: "DR CONGO",
  ZW: "ZIMBABWE",
  KE: "KENYA",
  ZM: "ZAMBIA",
  TZ: "TANZANIA",
  AO: "ANGOLA",
};

export function englishNameFor(code: string): string {
  const upper = code.toUpperCase();
  return ENGLISH_NAMES[upper] ?? upper;
}

/**
 * JSON skeleton offered in the admin "paste report" form. Section ids are
 * assigned by the server, so the template leaves them out.
 */
export function buildReportTemplate(country: {
  name: string;
}): Record<string, unknown> {
  return {
    issueLabel: "2026-W50",
    dateRange: "11-30 — 12-07",
    headline: `${country.name}本周焦点`,
    summary: "一句话摘要，用于期次列表。",
    deck: "报头导语：本期最值得关注的变化，以及它为什么重要。",
    tags: [
      { label: "涉华", tone: "new" },
      { label: "项目", tone: "talk" },
    ],
    sections: [
      {
        kind: "hot",
        no: "一",
        title: "风暴眼",
        hint: "本周头条 · 涉华事件 · 舆论爆点",
        items: [
          {
            title: "本周最具冲击力的头条",
            body: "展开事件本身、信源层级与后续影响。",
            tag: { label: "涉华", tone: "new" },
            date: "2026-11-24",
            url: "https://example.com/article",
            why: "说明它为什么构成本周头条：直接影响、涉华程度、舆论强度或不可逆性。",
          },
        ],
      },
      {
        kind: "topic",
        no: "二",
        title: "专题聚合",
        hint: "一个专题 · 一条时间轴",
        topics: [
          {
            title: "本周专题",
            dek: "用一句话说明为什么值得单独跟踪。",
            status: "跟踪中",
            events: [
              {
                date: "2026-11-24",
                title: "专题起点",
                note: "记录一手信源与当事方。",
                category: "project",
                url: "https://example.com/article",
              },
              {
                date: "2026-11-27",
                title: "关键转折",
                note: "标注是否改变既有判断。",
                category: "policy",
                url: "https://example.com/article",
              },
            ],
          },
        ],
      },
      {
        kind: "judgments",
        no: "三",
        title: "棋局前瞻",
        hint: "研判与跟踪",
        overview:
          "把本周各板块事件放在一起看，哪些直接涉及中方利益，哪些只是背景变量。",
        items: [
          {
            title: "本周形势判断",
            body: "把事实收敛成可执行的判断：发生了什么、意味着什么、下一步看什么。",
            confidence: "中",
            chinaExposure: ["风暴眼：直接涉华事件", "项目前线：中资项目进展"],
            watch: ["需要核验的进度节点", "可能改变判断的政策或合同"],
          },
        ],
      },
      {
        kind: "points",
        no: "四",
        title: "项目前线",
        hint: "签约 · 开工 · 融资 · 停摆",
        items: [{ title: "项目动态", body: "新签、开工、融资、延期或撤出。", date: "2026-11-24", url: "https://example.com/article", original: "Source sentence describing the project development.", translation: "描述该项目进展的原文中文译文。" }],
      },
      {
        kind: "points",
        no: "五",
        title: "法规雷达",
        hint: "公报 · 税则 · 监管",
        items: [{ title: "法规动态", body: "公报编号、主管部门、生效时间与新增义务。", date: "2026-11-24", url: "https://example.com/article", original: "Source sentence describing the regulation.", translation: "描述该法规的原文中文译文。" }],
      },
      {
        kind: "points",
        no: "六",
        title: "第三方棋手",
        hint: "美欧日 · 机制化动作",
        items: [{ title: "外部力量动作", body: "区分机制性表态与实际资源投入。", date: "2026-11-24", url: "https://example.com/article", original: "Source sentence describing the external actor.", translation: "描述该外部力量动作的原文中文译文。" }],
      },
      {
        kind: "points",
        no: "七",
        title: "中方落子",
        hint: "政策与博弈",
        items: [{ title: "中方动作", body: "使馆、部委与企业的公开动作与博弈策略。", date: "2026-11-24", url: "https://example.com/article", original: "Source sentence describing the Chinese action.", translation: "描述该中方动作的原文中文译文。" }],
      },
      {
        kind: "points",
        no: "八",
        title: "权力水位",
        hint: "任免 · 选举 · 派系",
        items: [{ title: "人事与政治", body: "任免、调查、选举与派系变化。", date: "2026-11-24", url: "https://example.com/article", original: "Source sentence describing the political development.", translation: "描述该人事与政治变化的原文中文译文。" }],
      },
    ],
  };
}
