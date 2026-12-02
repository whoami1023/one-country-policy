export type TagTone = "new" | "talk" | "gap" | "out" | "none";

export type BriefTag = { label: string; tone: TagTone };

export type HotItem = { title: string; body: string; tag?: BriefTag };

export type EventCategory = "project" | "policy" | "external" | "china" | "out";

export type TimelineEvent = {
  date: string;
  title: string;
  note?: string;
  category: EventCategory;
};

export type Topic = {
  title: string;
  dek: string;
  status: string;
  events: TimelineEvent[];
  watchpoints: string[];
};

export type Judgment = {
  title: string;
  body: string;
  confidence: "高" | "中" | "低";
};

export type PointItem = { title: string; body: string; tag?: BriefTag };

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
      topic: Topic;
    }
  | {
      kind: "judgments";
      id: string;
      no: string;
      title: string;
      hint?: string;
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

export type CountryBrief = {
  code: string;
  name: string;
  nameEn: string;
  kicker: string;
  issue: string;
  dateRange: string;
  deck: string;
  sections: BriefSection[];
};

export type IssueSummary = {
  id: string;
  label: string;
  dateRange: string;
  headline: string;
  summary: string;
  tags: BriefTag[];
  points: number;
};

const ENGLISH_NAMES: Record<string, string> = {
  TZ: "TANZANIA",
  EG: "EGYPT",
  NG: "NIGERIA",
  ZA: "SOUTH AFRICA",
  KE: "KENYA",
  DZ: "ALGERIA",
  MA: "MOROCCO",
  GH: "GHANA",
};

const PLACEHOLDER = "待接入";
const PENDING: BriefTag = { label: PLACEHOLDER, tone: "none" };

export function englishNameFor(code: string): string {
  const upper = code.toUpperCase();
  return ENGLISH_NAMES[upper] ?? upper;
}

/** Placeholder issue archive; replace with real per-country issues later. */
export function buildPlaceholderIssues(country: {
  code: string;
  name: string;
}): IssueSummary[] {
  return [
    {
      id: "2026-w49",
      label: "2026-W49",
      dateRange: "11-23 — 11-30",
      headline: `${country.name}本周焦点待接入`,
      summary: "本周最受关注的事件、涉华动作与舆论变化将在这里汇总。",
      tags: [
        { label: "涉华", tone: "new" },
        { label: "项目", tone: "talk" },
        { label: "风险", tone: "out" },
      ],
      points: 3,
    },
    {
      id: "2026-w48",
      label: "2026-W48",
      dateRange: "11-16 — 11-23",
      headline: `${country.name}上周回顾待接入`,
      summary: "上一期的头条与项目、法规进展将在这里回溯。",
      tags: [
        { label: "涉华", tone: "new" },
        { label: "外部", tone: "talk" },
      ],
      points: 2,
    },
    {
      id: "2026-w47",
      label: "2026-W47",
      dateRange: "11-09 — 11-16",
      headline: `${country.name}更早期次待接入`,
      summary: "更早的期次内容将在接入后按时间归档。",
      tags: [
        { label: "涉华", tone: "new" },
        { label: "法规", tone: "gap" },
      ],
      points: 2,
    },
  ];
}

/**
 * Framework data. Replace this builder with a real content source
 * (API or database) when the briefing content is ready.
 */
export function buildPlaceholderBrief(
  country: { code: string; name: string },
  issue?: { label: string; dateRange: string },
): CountryBrief {
  const code = country.code.toUpperCase();

  return {
    code,
    name: country.name,
    nameEn: englishNameFor(code),
    kicker: "一国一策 · 国别研究",
    issue: issue?.label ?? "2026-W49",
    dateRange: issue?.dateRange ?? "期次待接入",
    deck: "本页为国家简报框架：结构、版式与交互已就绪，具体内容将按周期接入。",
    sections: [
      {
        kind: "hot",
        id: "s1",
        no: "一",
        title: "风暴眼",
        hint: "本周头条 · 涉华事件 · 舆论爆点",
        items: [
          {
            title: "待接入：本周最具冲击力的头条",
            body: "这里将呈现本周该国最受关注的事件，优先收录突发、剧烈舆论与直接涉华的动作，并按重要性排序。",
            tag: PENDING,
          },
          {
            title: "待接入：涉华事件与中方回应",
            body: "集中展示涉华项目、表态与反制，标注信源层级与是否获得官方确认。",
            tag: { label: "涉华", tone: "new" },
          },
          {
            title: "待接入：舆论场温度",
            body: "记录当地媒体、社交平台与反对派的关注点，区分事实、表态与传闻。",
            tag: { label: "观察", tone: "talk" },
          },
        ],
      },
      {
        kind: "topic",
        id: "s2",
        no: "二",
        title: "专题聚合",
        hint: "一个专题 · 一条时间轴",
        topic: {
          title: "待定专题：本周持续跟踪的主线",
          dek: "专题聚合围绕一个议题展开，用事件时间轴呈现它的起势、转折与当前状态。",
          status: "跟踪中",
          events: [
            {
              date: "待接入",
              title: "专题起点：触发事件",
              note: "记录事件日期、当事方与一手信源。",
              category: "project",
            },
            {
              date: "待接入",
              title: "关键转折：政策或合同变化",
              note: "标注是否改变既有判断，以及受影响的中方主体。",
              category: "policy",
            },
            {
              date: "待接入",
              title: "外部变量：第三方的介入",
              note: "美欧日或其他力量的动作，注明是否具备排他性。",
              category: "external",
            },
            {
              date: "待接入",
              title: "当前状态：待确认或已落地",
              note: "给出下一步需要验证的动作与时间窗口。",
              category: "china",
            },
          ],
          watchpoints: [
            "关注点一：合同、融资或人事的下一步动作",
            "关注点二：目前仍是单一信源、需要交叉验证的信息",
          ],
        },
      },
      {
        kind: "judgments",
        id: "s3",
        no: "三",
        title: "棋局前瞻",
        hint: "研判与跟踪",
        items: [
          {
            title: "待接入：本周形势判断",
            body: "把事实收敛成可执行的判断：发生了什么、意味着什么、下一步看什么。",
            confidence: "中",
          },
          {
            title: "待接入：对我方的影响路径",
            body: "区分直接项目影响、政策环境变化与舆论风险三条路径，避免笼统表述。",
            confidence: "中",
          },
          {
            title: "待接入：需要跟踪的指标",
            body: "列出可核验的信号，例如公告、预算、招标、任免与卫星图像。",
            confidence: "低",
          },
        ],
      },
      {
        kind: "points",
        id: "s4",
        no: "四",
        title: "项目前线",
        hint: "签约 · 开工 · 融资 · 停摆",
        items: [
          {
            title: "待接入：中资项目新增与变化",
            body: "记录新签、开工、融资、延期与撤出，附合同额与生效条件（如有）。",
            tag: PENDING,
          },
          {
            title: "待接入：非中资项目的竞争信号",
            body: "同赛道第三方的授标与投资，判断是否形成替代或排他。",
            tag: { label: "竞争", tone: "talk" },
          },
        ],
      },
      {
        kind: "points",
        id: "s5",
        no: "五",
        title: "法规雷达",
        hint: "公报 · 税则 · 监管",
        items: [
          {
            title: "待接入：本周生效或公布的法规",
            body: "注明公报编号、主管部门、生效时间与对中资主体的新增义务。",
            tag: PENDING,
          },
          {
            title: "待接入：尚无法核验条文的事项",
            body: "只记录载体与时间，不据标题推断内容，避免过度解读。",
            tag: { label: "待核实", tone: "gap" },
          },
        ],
      },
      {
        kind: "points",
        id: "s6",
        no: "六",
        title: "第三方棋手",
        hint: "美欧日 · 机制化动作",
        items: [
          {
            title: "待接入：美欧日的官方动作",
            body: "区分机制性表态与实际资源投入，附金额、时限与执行主体。",
            tag: PENDING,
          },
          {
            title: "待接入：是否形成排他安排",
            body: "关注关键矿产、基础设施与安全合作中的排他条款。",
            tag: { label: "外部", tone: "out" },
          },
        ],
      },
      {
        kind: "points",
        id: "s7",
        no: "七",
        title: "中方落子",
        hint: "政策与博弈",
        items: [
          {
            title: "待接入：中方政策与表态",
            body: "汇总使馆、部委与企业的公开动作，标注层级与场合。",
            tag: PENDING,
          },
          {
            title: "待接入：博弈中的下一步",
            body: "梳理可用的政策工具与对方可能的反制，避免只做事件罗列。",
            tag: { label: "推演", tone: "talk" },
          },
        ],
      },
      {
        kind: "points",
        id: "s8",
        no: "八",
        title: "权力水位",
        hint: "任免 · 选举 · 派系",
        items: [
          {
            title: "待接入：关键人事变动",
            body: "记录任免、调查与选举结果，注明信源与是否获得官方确认。",
            tag: PENDING,
          },
          {
            title: "待接入：政治议程",
            body: "关注预算、修法与党内博弈对项目推进节奏的影响。",
            tag: { label: "政治", tone: "gap" },
          },
        ],
      },
    ],
  };
}
