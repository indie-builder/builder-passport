export type PassportState = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type YearStamp = {
  year: string;
  label: string;
  company: string;
  tone: "navy" | "coral" | "gold" | "mint";
  detail: string;
};

export type CareerChapter = {
  id: string;
  company: string;
  period: string;
  duration: string;
  role: string;
  focus: string;
  highlights: string[];
  stack: string[];
};

export type ProjectDossier = {
  id: string;
  visaCode: string;
  visaTitle: string;
  visaSubtitle: string;
  visaTone: "mint" | "rose" | "lavender" | "yellow";
  name: string;
  org: string;
  period: string;
  tagline: string;
  summary: string;
  highlights: string[];
  stack: string[];
  link?: { label: string; url: string };
};

export type TopicSlice = {
  label: string;
  value: number;
  share: number;
  color: string;
};

export type BarDatum = {
  label: string;
  shortLabel: string;
  count: number;
  highlight?: boolean;
};

export type LinkRow = {
  id: string;
  metric: string;
  title: string;
  pillLabel: string;
  pillTone: "coral" | "gold" | "mint";
  url: string;
  subtitle: string;
};

export type QuickQA = {
  question: string;
  answer: string;
};

export type FeaturedRepo = {
  name: string;
  tag: string;
  url: string;
};

export type ResumeData = {
  identity: {
    nameZh: string;
    nameEn: string;
    handle: string;
    title: string;
    yearsCount: number;
    companiesCount: number;
    tagline: string;
    bioParagraphs: string[];
    mrzLine1: string;
    mrzLine2: string;
    sinceYear: string;
    currentYear: string;
  };
  yearStamps: YearStamp[];
  career: {
    totalYears: number;
    totalCompanies: number;
    receiptTagline: string;
    chapters: CareerChapter[];
  };
  engineering: {
    flagshipCount: number;
    pillarsCount: number;
    pillars: { title: string; desc: string }[];
    bibTitle: string;
    bibMetric: string;
    bibSubtitle: string;
    bibFooter: string;
    coreStack: string[];
    trackMilestones: { year: string; label: string; sub: string }[];
  };
  visas: {
    platformsCount: number;
    platformLayers: { label: string; sub: string }[];
    footnoteMetric: string;
    footnoteText: string;
    projects: ProjectDossier[];
  };
  signal: {
    headlineTop: string;
    headlineAccent: string;
    peakLabel: string;
    peakValue: string;
    topicSlices: TopicSlice[];
    totalCurations: number;
    featuredNews: number;
    totalNewsScanned: number;
    newsSources: number;
    designSaves: number;
    ossReposCount: number;
    postcardTitle: string;
    postcardSubtitle: string;
    bars: BarDatum[];
    featuredRepos: FeaturedRepo[];
  };
  links: {
    rows: LinkRow[];
    closingTop: string;
    closingBottom: string;
    nowNote: string;
    stampTop: string;
    stampMain: string;
    stampSub: string;
    sealTop: string;
    sealMain: string;
  };
  contact: {
    cardTitle: string;
    cardRightTop: string;
    cardRightBottom: string;
    ctaLabel: string;
    ctaUrl: string;
    quickQAs: QuickQA[];
  };
};

export const resumeData: ResumeData = {
  identity: {
    nameZh: "陈远",
    nameEn: "CHEN YUAN",
    handle: "indie-builder",
    title: "资深架构师 & 智能体平台研发",
    yearsCount: 12,
    companiesCount: 4,
    tagline: "十二年工程实践，横跨 Java、Python、TypeScript 与企业 AI 系统。",
    bioParagraphs: [
      "十余年项目开发经验，横跨 Java、Python、TypeScript 与前端；从业务平台、云服务到企业 AI，一直在做需要长期负责的工程系统。",
      "现在关心 AI 如何进入真实工作，Web 如何成为新的创造界面，以及系统如何经得起长期使用。",
      "这里记录正在构建的东西，以及那些值得继续拆解的工程问题。",
    ],
    mrzLine1: "P<CHNCHEN<<YUAN<<<<<<<<<<<<<<<<<<<<<<<<<<<<<",
    mrzLine2: "INDIEBUILDER<<2014<<<<<2026<<AGENTS<WEB<SYS<",
    sinceYear: "2014",
    currentYear: "2026",
  },
  yearStamps: [
    {
      year: "2014",
      label: "JAVA",
      company: "PLUS数字科技",
      tone: "navy",
      detail: "加入 PLUS数字科技，开启 Java 服务端开发与长期工程实践",
    },
    {
      year: "15–16",
      label: "OPS",
      company: "PLUS数字科技",
      tone: "navy",
      detail: "深入线上服务稳定性保障、自动化发布与生产运维体系",
    },
    {
      year: "2017",
      label: "PERF",
      company: "PLUS数字科技",
      tone: "navy",
      detail: "围绕数据库、缓存与消息链路开展高可用与性能调优",
    },
    {
      year: "2018",
      label: "SRV",
      company: "PLUS数字科技",
      tone: "navy",
      detail: "沉淀服务端治理与全链路排障经验，负责核心系统长期维护",
    },
    {
      year: "2019",
      label: "ARCH",
      company: "红星美凯龙",
      tone: "coral",
      detail: "加入红星美凯龙，转向集团信息化架构设计与核心业务线落地",
    },
    {
      year: "2020",
      label: "MID",
      company: "红星美凯龙",
      tone: "coral",
      detail: "推动招商地图中台 1.0→2.0 升级，支撑多角色多端协作",
    },
    {
      year: "2021",
      label: "SCALE",
      company: "红星美凯龙",
      tone: "coral",
      detail: "负责高并发营销与分销后端架构，保障复杂链路数据一致性",
    },
    {
      year: "2022",
      label: "K8S",
      company: "红星美凯龙",
      tone: "coral",
      detail: "主导集团核心系统容器化上云、微服务演进与链路可观测建设",
    },
    {
      year: "2023",
      label: "DATA",
      company: "喜马拉雅",
      tone: "gold",
      detail: "加入喜马拉雅，主导 DSTE 战略工作台与组织核心数据中台建模",
    },
    {
      year: "2024",
      label: "RAG",
      company: "喜马拉雅",
      tone: "gold",
      detail: "从 0 到 1 打造企业多域智能助手，落地 RAG 与多 Agent 协同",
    },
    {
      year: "2025",
      label: "SEAS",
      company: "喜马拉雅",
      tone: "gold",
      detail: "独立主导 SEAS 研发自动化平台，打通编码 Agent 与评测闭环",
    },
    {
      year: "2026",
      label: "AGENT",
      company: "PayerMax",
      tone: "mint",
      detail: "加入 PayerMax，负责异构 Coding Agent 智能体平台端到端交付",
    },
  ],
  career: {
    totalYears: 12,
    totalCompanies: 4,
    receiptTagline: "十二年 · 四段路 · 仍在增长",
    chapters: [
      {
        id: "plus",
        company: "PLUS数字科技",
        period: "2014—2019",
        duration: "5 年",
        role: "Java 开发 · 服务运维",
        focus: "服务端开发 · 稳定性治理 · 长期运维",
        highlights: [
          "负责核心业务系统 Java 服务端开发与长期迭代维护，夯实后端工程与数据链路基础。",
          "承担线上服务运维、发布保障与故障排查，建立面向生产确定性的工程习惯。",
        ],
        stack: ["Java", "Spring", "MySQL", "Redis", "Linux / Ops"],
      },
      {
        id: "macalline",
        company: "红星美凯龙",
        period: "2019—2023",
        duration: "4 年",
        role: "集团信息化架构师",
        focus: "业务中台 · 集团架构 · K8s 上云",
        highlights: [
          "负责集团信息化企划与招商业务线整体架构设计与落地，推动招商地图中台 1.0 到 2.0 平滑升级。",
          "构建分层服务、运营配置、消息削峰与任务调度体系，支撑高并发营销与多端协作场景。",
          "参与集团基础架构演进，推进核心系统 K8s 容器化上云与微服务链路治理。",
        ],
        stack: [
          "Spring Boot",
          "Dubbo",
          "RocketMQ",
          "ShardingSphere",
          "Redis",
          "K8s",
          "ELK",
        ],
      },
      {
        id: "ximalaya",
        company: "喜马拉雅",
        period: "2023—2026",
        duration: "3 年",
        role: "组织效能 · 资深开发",
        focus: "企业 AI 应用 · Agent 研发平台 · 数据中台",
        highlights: [
          "独立主导 SEAS 研发自动化平台建设，基于 OpenSpec 与 Coding Agent 打通需求分析、方案生成、自动化编码到 Evaluation 评测闭环。",
          "从 0 到 1 主导企业多域智能助手落地，整合 RAG、向量检索与多 Agent 路由协同，覆盖 HR、IT、行政、法务等内部高频场景。",
          "主导 DSTE 战略工作台与核心 HR 数据中台架构落地，贯通 Web 任务中心、Python Agent 执行层与 Java 业务服务。",
        ],
        stack: [
          "Claude Agent SDK",
          "OpenSpec",
          "Agno",
          "RAG / Milvus",
          "FastAPI",
          "React / TypeScript",
          "Spring Boot",
          "Langfuse",
        ],
      },
      {
        id: "payermax",
        company: "PayerMax",
        period: "2026—至今",
        duration: "至今",
        role: "智能体平台开发",
        focus: "OPT · 异构 Coding Agent 平台 · 端到端交付",
        highlights: [
          "负责智能体平台核心架构与端到端实现，将 Claude Code、Codex 与 Pi 等异构 Coding Agent 封装为可编排执行 Runtime。",
          "串联 Web 任务工作台、服务端调度与开发者 CLI 接入，统一管理 Agent 生命周期、SSE 事件协议与 Tool 调用。",
          "建立可观测、可度量、可回放的工程闭环，让 Coding Agent 从单次对话升级为可持续优化的生产级任务系统。",
        ],
        stack: [
          "Claude Code",
          "Codex",
          "Pi",
          "React / TypeScript",
          "Python",
          "Java",
          "SSE",
          "Langfuse",
        ],
      },
    ],
  },
  engineering: {
    flagshipCount: 4,
    pillarsCount: 3,
    pillars: [
      {
        title: "AI 进入真实工作",
        desc: "不把 Coding Agent 当聊天工具，而是工程化为可编排、可观测、可评测、可回放的任务执行系统。",
      },
      {
        title: "Web 成为创造界面",
        desc: "用 React、TypeScript 与实时事件协议重塑任务工作台，打通人机协作的交互态与状态机。",
      },
      {
        title: "经得起长期使用的系统",
        desc: "横跨前端、Python Agent Runtime 与 Java 分布式服务，用统一系统视角把业务复杂度收敛为工程确定性。",
      },
    ],
    bibTitle: "FULL-CYCLE ENGINEERING",
    bibMetric: "12 YRS",
    bibSubtitle: "AGENT RUNTIME · FULL-STACK · CLOUD ARCH",
    bibFooter: "REACT / TS · PYTHON · JAVA · K8S",
    coreStack: [
      "Claude Agent SDK",
      "OpenSpec",
      "Agno / RAG",
      "React / TypeScript",
      "Python / FastAPI",
      "Java / Spring",
      "Langfuse / Eval",
      "K8s / Observability",
    ],
    trackMilestones: [
      { year: "2014", label: "服务运维", sub: "Java 后端与系统稳定性" },
      { year: "2019", label: "集团架构", sub: "业务中台与 K8s 上云" },
      { year: "2023", label: "企业 AI", sub: "RAG 助手与研发自动化" },
      { year: "2026", label: "智能体平台", sub: "多 Runtime 端到端交付" },
    ],
  },
  visas: {
    platformsCount: 4,
    platformLayers: [
      { label: "WEB & CLI SURFACE", sub: "React / TypeScript 任务工作台与开发者终端" },
      { label: "AGENT RUNTIME", sub: "Python · Claude Agent SDK · 多 Agent 编排" },
      { label: "CORE SERVICES", sub: "Java 微服务 · 领域建模 · SSE 事件协议" },
      { label: "OBSERVABILITY & EVAL", sub: "Langfuse · Prompt 治理 · K8s 稳定性" },
    ],
    footnoteMetric: "4",
    footnoteText: "端到端系统视角：Web · iOS · Android · 小程序全栈协同",
    projects: [
      {
        id: "agent-platform",
        visaCode: "AI-01",
        visaTitle: "AGENT PLATFORM",
        visaSubtitle: "异构 Coding Agent 平台",
        visaTone: "mint",
        name: "多 Runtime 智能体平台",
        org: "PayerMax",
        period: "2026 — 至今",
        tagline: "将多种异构 Coding Agent 工程化为可编排、可观测、可回放的任务执行系统",
        summary:
          "面向真实研发交付场景设计并实现智能体平台，统一封装 Claude Code、Codex 与 Pi 等异构执行引擎，贯通 Web 任务工作台、服务端调度与 CLI 接入，实现全链路状态追踪与持续优化。",
        highlights: [
          "抽象统一 Agent Runtime 适配层，屏蔽多引擎差异并支持任务生命周期管理与恢复。",
          "基于 React / TypeScript、Python 与 Java 打通前端交互态、SSE 结构化事件流与 Tool 调用协议。",
          "构建执行过程可观测、成本度量与任务回放能力，支撑团队持续迭代工程效能。",
        ],
        stack: [
          "Claude Code",
          "Codex",
          "Pi",
          "React / TypeScript",
          "Python",
          "Java",
          "SSE",
          "Langfuse",
        ],
      },
      {
        id: "seas",
        visaCode: "SE-02",
        visaTitle: "SEAS ENGINE",
        visaSubtitle: "AI 原生研发自动化流水线",
        visaTone: "rose",
        name: "SEAS · 软件工程自动化平台",
        org: "喜马拉雅",
        period: "2025",
        tagline: "基于 OpenSpec 驱动与阶段状态机的 AI Native 云端研发闭环",
        summary:
          "独立主导面向研发团队的 Agentic Software Engineering 平台架构与核心链路，围绕“需求探索 → 方案生成 → 自动化编码 → 质量评测”建立可回退、可恢复的标准化自动化研发流水线。",
        highlights: [
          "设计阶段状态机（INIT / EXPLORING / PROPOSING / APPLYING / EVALUATING），支持失败重试、会话恢复与评测回流。",
          "落地 OpenSpec 驱动开发与 Prompt Manager 治理机制，提升多阶段指令一致性与可维护性。",
          "集成 Claude Agent SDK、SSE 实时 Diff/Tool/Cost 事件流与 Langfuse 观测体系，贯通前端任务中心、Python 执行层与 Java 服务层。",
        ],
        stack: [
          "OpenSpec",
          "Claude Agent SDK",
          "FastAPI",
          "React / Vite / TS",
          "Spring Boot",
          "Langfuse",
          "MySQL / Redis",
        ],
      },
      {
        id: "enterprise-assistant",
        visaCode: "RA-03",
        visaTitle: "MULTI-AGENT",
        visaSubtitle: "企业级 RAG 与多域智能助手",
        visaTone: "lavender",
        name: "企业多域智能助手与协同平台",
        org: "喜马拉雅",
        period: "2023 — 2025",
        tagline: "深度整合 RAG 检索增强与多 Agent 路由协同的统一企业智能入口",
        summary:
          "从 0 到 1 打造企业内部统一智能助手，将 HR、IT 运维、行政、法务等高复杂度业务场景收敛为可复用的 AI 应用能力，支撑制度问答、流程指引与跨部门一站式协同。",
        highlights: [
          "设计“知识入库 → 向量检索 → 答案生成 → 结果反馈”工程闭环，提升问答准确性与可解释性。",
          "基于 Agno Team / Router 编排多节点工作流，支持多轮对话、意图分流、人工兜底与失败重试。",
          "沉淀多业务域接入与跨域编排范式，支撑入职、离职、出差等复合流程与多部门快速复制落地。",
        ],
        stack: [
          "Agno AgentOS",
          "RAG",
          "Milvus",
          "PostgreSQL",
          "FastAPI",
          "FastMCP",
          "OpenAI API",
        ],
      },
      {
        id: "personal-archive",
        visaCode: "OS-04",
        visaTitle: "OPEN ARCHIVE",
        visaSubtitle: "小站 · 持续运行的工程档案",
        visaTone: "yellow",
        name: "小站 · 个人工程档案与多端客户端",
        org: "INDIE-BUILDER",
        period: "持续演进",
        tagline: "公开策展、开源精读与带引用 Ask 问答组成的个人工程系统",
        summary:
          "以 Web 为主站、延伸至 iOS / Android / 微信小程序的持续运行工程档案；聚合每日 AI 动态、2,551 条精选策展、10 篇开源仓库个人判读，以及严格限定公开引用来源的流式「问一问」助手。",
        highlights: [
          "采用 TanStack Start + Vite + Nitro + 只读 SQLite 快照与 Supabase 混合数据架构，兼顾速度与增量更新。",
          "建立严格的敏感数据隔离与本地私有知识管道，浏览器与部署产物只接触经审核的公开投影。",
          "围绕同一套公开 API 同步演进 Web、SwiftUI (iOS)、Jetpack Compose (Android) 与微信小程序客户端。",
        ],
        stack: [
          "TanStack Start",
          "React",
          "TypeScript",
          "SQLite",
          "Supabase",
          "SwiftUI",
          "Jetpack Compose",
        ],
        link: {
          label: "访问小站线上版",
          url: "https://default-coder.lovemyrmb.cn/",
        },
      },
    ],
  },
  signal: {
    headlineTop: "Agent",
    headlineAccent: "engineering.",
    peakLabel: "AGENT 工程",
    peakValue: "49%",
    topicSlices: [
      { label: "Agent 工程", value: 1244, share: 0.33, color: "#F1D262" },
      { label: "研发效能", value: 918, share: 0.24, color: "#93DFC3" },
      { label: "AI 应用", value: 727, share: 0.19, color: "#EA7773" },
      { label: "前端工程", value: 447, share: 0.12, color: "#FFFFFF" },
      { label: "架构与基建", value: 441, share: 0.12, color: "#A9B4FF" },
    ],
    totalCurations: 2551,
    featuredNews: 301,
    totalNewsScanned: 11666,
    newsSources: 405,
    designSaves: 499,
    ossReposCount: 10,
    postcardTitle: "小站 ARCHIVE",
    postcardSubtitle: "2,551 CURATIONS · 499 DESIGN · 10 OSS",
    bars: [
      { label: "Agent 工程", shortLabel: "AGT", count: 1244, highlight: true },
      { label: "研发效能", shortLabel: "DEV", count: 918 },
      { label: "AI 应用", shortLabel: "APP", count: 727 },
      { label: "前端工程", shortLabel: "WEB", count: 447 },
      { label: "架构基建", shortLabel: "SYS", count: 441 },
      { label: "Agent 技能", shortLabel: "SKL", count: 301 },
      { label: "产品商业", shortLabel: "PRD", count: 242 },
    ],
    featuredRepos: [
      {
        name: "agentos",
        tag: "agents",
        url: "https://default-coder.lovemyrmb.cn/open-source/agentos",
      },
      {
        name: "skill-recorder",
        tag: "skills",
        url: "https://default-coder.lovemyrmb.cn/open-source/microsoft-skill-recorder",
      },
      {
        name: "herdr",
        tag: "agents",
        url: "https://default-coder.lovemyrmb.cn/open-source/herdr",
      },
      {
        name: "qmd",
        tag: "context",
        url: "https://default-coder.lovemyrmb.cn/open-source/qmd",
      },
    ],
  },
  links: {
    rows: [
      {
        id: "github",
        metric: "01",
        title: "GitHub · @indie-builder",
        pillLabel: "CODE & OSS",
        pillTone: "coral",
        url: "https://github.com/indie-builder",
        subtitle: "开源代码、工程实验与个人项目仓库",
      },
      {
        id: "site",
        metric: "02",
        title: "小站 · 持续工程档案",
        pillLabel: "2,551 NOTES",
        pillTone: "gold",
        url: "https://default-coder.lovemyrmb.cn/",
        subtitle: "每日 AI 动态、设计收藏、开源精读与 Ask 问一问",
      },
      {
        id: "portfolio",
        metric: "03",
        title: "作品集 · Portfolio",
        pillLabel: "SHOWCASE",
        pillTone: "mint",
        url: "https://portfolio.default-coder.lovemyrmb.cn/",
        subtitle: "精选产品界面与工程交互作品展示",
      },
      {
        id: "yuque",
        metric: "04",
        title: "语雀 · 深度技术笔记",
        pillLabel: "KNOWLEDGE",
        pillTone: "gold",
        url: "https://www.yuque.com/defulat-coder",
        subtitle: "长期沉淀的架构拆解、实践复盘与知识体系",
      },
    ],
    closingTop: "STILL",
    closingBottom: "BUILDING.",
    nowNote:
      "当下聚焦：让 Coding Agent 成为可编排、可观测、可评测的生产级软件工程系统，并持续探索 Web 作为新一代创造界面的可能。",
    stampTop: "BUILDER PASSPORT",
    stampMain: "VERIFIED",
    stampSub: "2014 — 2026 · LONG-TERMIST",
    sealTop: "ACTIVE",
    sealMain: "12 YRS",
  },
  contact: {
    cardTitle: "陈远的下一程",
    cardRightTop: "OPEN TO TALK",
    cardRightBottom: "AGENT · ARCH · WEB",
    ctaLabel: "访问小站并体验「问一问」",
    ctaUrl: "https://default-coder.lovemyrmb.cn/",
    quickQAs: [
      {
        question: "这 12 年的技术演进主线是什么？",
        answer:
          "从 2014 年 Java 服务端与运维起步，到红星美凯龙主导业务中台与 K8s 上云，再到喜马拉雅落地企业多域智能助手与 SEAS 研发自动化平台，如今在 PayerMax 负责异构 Coding Agent 平台端到端交付——核心始终是构建经得起长期使用的工程系统。",
      },
      {
        question: "如何把 Coding Agent 做成真正的工程系统？",
        answer:
          "不把 Agent 当一次性对话工具，而是围绕阶段状态机、OpenSpec 规范、Prompt 治理、SSE 结构化事件流、Langfuse 观测与 Evaluation 评测回流构建执行平台，让每次任务可定位、可度量、可回放。",
      },
      {
        question: "小站里持续维护了哪些公开信号？",
        answer:
          "小站汇总了 2,551 条精选策展（其中 499 条设计收藏）、10 篇基于原始 README 的开源精读判读、从 405 个信源精选的 301 条 AI 动态，以及严格引用公开资料的流式「问一问」助手。",
      },
      {
        question: "如何进一步了解项目或建立联系？",
        answer:
          "可以直接浏览 GitHub (@indie-builder) 仓库、在小站体验「问一问」并订阅 RSS，或前往作品集与语雀查看长期沉淀的技术实践与案例。",
      },
    ],
  },
};
