import { type CSSProperties, useState } from "react";
import type { ProjectDossier, ResumeData } from "../../data/resume";
import { playCardSlide, playMicroTick } from "../../lib/sounds";

type RevealStyle = CSSProperties & { "--d"?: string };

const VISA_PALETTE: Record<
  ProjectDossier["visaTone"],
  { bg: string; ink: string; muted: string; ring: string }
> = {
  mint: {
    bg: "#D7E5DC",
    ink: "#1A241E",
    muted: "#445B4D",
    ring: "rgba(58, 94, 72, 0.28)",
  },
  rose: {
    bg: "#E9D1D1",
    ink: "#261818",
    muted: "#6B4343",
    ring: "rgba(125, 68, 68, 0.28)",
  },
  lavender: {
    bg: "#DCD8E8",
    ink: "#1F1C2A",
    muted: "#544C6E",
    ring: "rgba(86, 76, 120, 0.28)",
  },
  yellow: {
    bg: "#EFE6C6",
    ink: "#262113",
    muted: "#695C33",
    ring: "rgba(122, 104, 48, 0.28)",
  },
};

const LAYER_FILLS = [
  { top: "#FAF9F5", left: "#DEDBD0", right: "#C9C5B7" },
  { top: "#F2F0E8", left: "#D4D0C3", right: "#BEB9AA" },
  { top: "#E9E6DC", left: "#C9C5B7", right: "#B2AD9D" },
  { top: "#DFDCD0", left: "#BEB9AA", right: "#A5A08F" },
];

const STAMP_PERFORATION_BG = [
  "radial-gradient(circle 3.4px at 5px 0px, #F1EFE7 2.9px, transparent 3.3px)",
  "radial-gradient(circle 3.4px at 5px 6px, #F1EFE7 2.9px, transparent 3.3px)",
  "radial-gradient(circle 3.4px at 0px 5px, #F1EFE7 2.9px, transparent 3.3px)",
  "radial-gradient(circle 3.4px at 6px 5px, #F1EFE7 2.9px, transparent 3.3px)",
].join(", ");

const LAYER_PROJECTS: Record<number, readonly string[]> = {
  0: ["agent-platform", "seas", "personal-archive"],
  1: ["agent-platform", "seas", "enterprise-assistant"],
  2: ["agent-platform", "seas", "enterprise-assistant"],
  3: ["agent-platform", "seas"],
};

export function Spread04Left({
  data,
  isActive = true,
  activeLayerIdx,
  onHoverLayer,
}: {
  data: ResumeData;
  isActive?: boolean;
  activeLayerIdx?: number | null;
  onHoverLayer?: (idx: number | null) => void;
}) {
  const [localLayer, setLocalLayer] = useState<number | null>(null);
  const [pinnedLayer, setPinnedLayer] = useState<number | null>(null);
  const hoveredLayer =
    activeLayerIdx !== undefined ? activeLayerIdx : (localLayer ?? pinnedLayer);
  const layers = data.visas.platformLayers.slice(0, 4);

  const updateLayer = (next: number | null) => {
    setLocalLayer(next);
    onHoverLayer?.(next);
  };

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1D262] p-[7%] text-[#1B1A16] select-none"
      style={{ containerType: "inline-size" }}
    >
      {/* Subtle uncoated archival stock tooth over mustard ink */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-multiply"
        style={{
          backgroundImage: "var(--paper-texture)",
          backgroundSize: "240px 240px",
        }}
      />

      {/* Top chapter badge */}
      <div className="relative z-10 flex items-center gap-2.5">
        <span
          className="inline-flex items-center rounded-full bg-[#1B1A16] px-2.5 py-[3px] font-mono font-semibold tracking-[0.08em] text-[#F1EFE7]"
          style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}
        >
          № 04
        </span>
        <span
          className="font-mono font-medium tracking-[0.14em] text-[#1D1B16]/85 uppercase"
          style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}
        >
          BUILDS · 作品与能力
        </span>
      </div>

      {/* Giant condensed numeral + editorial serif caption */}
      <div className="relative z-10 mt-[2.5%]">
        <div
          className="font-black tracking-[-0.03em] text-[#1B1A16]"
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: "clamp(5.5rem, 36cqi, 10.2rem)",
            lineHeight: 0.84,
          }}
        >
          {data.visas.platformsCount}
        </div>
        <div
          className="mt-[4%] text-[#1E1C17]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(0.95rem, 4.4cqi, 1.52rem)",
            lineHeight: 1.24,
          }}
        >
          <p>platforms &amp; domains.</p>
          <p className="text-[#1E1C17]/90">全链路系统交付</p>
        </div>
      </div>

      {/* Isometric 4-layer stacked plates */}
      <div className="relative z-10 my-[2%] flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 384 166"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="四层全链路平台架构示意图"
        >
          <defs>
            <filter id="plateShadow" x="-12%" y="-12%" width="124%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#6E5A14" floodOpacity="0.22" />
            </filter>
          </defs>

          {/* Render bottom-to-top so upper layers overlap lower layers cleanly */}
          {[...layers].reverse().map((layer, revIdx) => {
            const idx = layers.length - 1 - revIdx;
            const yBase = 36 + idx * 29;
            const isHovered = hoveredLayer === idx;
            const lift =
              hoveredLayer === null
                ? 0
                : isHovered
                  ? -9
                  : idx < hoveredLayer
                    ? -5
                    : 9;
            const layerOpacity = hoveredLayer === null || isHovered ? 1 : 0.78;
            const fills = LAYER_FILLS[idx % LAYER_FILLS.length];

            // Isometric plate vertices (matching Google's crisp angled parallelogram silhouette)
            const topPts = `10,${yBase + 22} 66,${yBase} 162,${yBase} 106,${yBase + 22}`;
            const frontPts = `10,${yBase + 22} 106,${yBase + 22} 106,${yBase + 28} 10,${yBase + 28}`;
            const sidePts = `106,${yBase + 22} 162,${yBase} 162,${yBase + 6} 106,${yBase + 28}`;

            const settleDelayMs = (layers.length - 1 - idx) * 75;

            return (
              <g
                key={layer.label}
                className={isActive ? "reveal-rise" : undefined}
                style={{ "--d": `${settleDelayMs}ms` } as RevealStyle}
              >
                <g
                  className="cursor-pointer transition-all duration-250 ease-out"
                  style={{
                    transform: `translate3d(0, ${lift}px, 0)`,
                    opacity: layerOpacity,
                  }}
                  onMouseEnter={() => updateLayer(idx)}
                  onMouseLeave={() => updateLayer(pinnedLayer)}
                  onClick={(e) => {
                    e.stopPropagation();
                    playMicroTick();
                    const next = pinnedLayer === idx ? null : idx;
                    setPinnedLayer(next);
                    updateLayer(next);
                  }}
                >
                  <g filter={idx === layers.length - 1 ? "url(#plateShadow)" : undefined}>
                    <polygon
                      points={frontPts}
                      fill={fills.left}
                      stroke="#3B3629"
                      strokeWidth="0.75"
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={sidePts}
                      fill={fills.right}
                      stroke="#3B3629"
                      strokeWidth="0.75"
                      strokeLinejoin="round"
                    />
                    <polygon
                      points={topPts}
                      fill={isHovered ? "#FFFFFF" : fills.top}
                      stroke="#2E2A20"
                      strokeWidth="0.85"
                      strokeLinejoin="round"
                    />
                  </g>

                  {/* Subtle layer index mark on plate surface */}
                  <text
                    x="60"
                    y={yBase + 14}
                    fill="#4B4639"
                    fontSize="7.5"
                    fontFamily="'JetBrains Mono', monospace"
                    fontWeight="600"
                    opacity="0.72"
                  >
                    0{idx + 1}
                  </text>

                  {/* Leader tick + right-side label */}
                  <line
                    x1="164"
                    y1={yBase + 4}
                    x2="178"
                    y2={yBase + 4}
                    stroke="#1E1C17"
                    strokeWidth={isHovered ? "1.2" : "0.7"}
                    strokeOpacity={isHovered ? "0.9" : "0.45"}
                  />
                  <circle
                    cx="178"
                    cy={yBase + 4}
                    r={isHovered ? "2.1" : "1.5"}
                    fill="#1B1A16"
                    opacity={isHovered ? "1" : "0.6"}
                  />
                  <text
                    x="185"
                    y={yBase + 3}
                    fill="#1B1A16"
                    fontSize="9.2"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', 'Noto Sans SC', monospace"
                    letterSpacing="0.03em"
                  >
                    {layer.label}
                  </text>
                  <text
                    x="185"
                    y={yBase + 14.5}
                    fill="#3B3524"
                    fontSize="7.5"
                    fontFamily="'Noto Sans SC', sans-serif"
                    opacity="0.86"
                  >
                    {layer.sub}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom split footnote metric */}
      <div className="relative z-10 flex items-baseline gap-[6%] pt-[2%]">
        <span
          className="shrink-0 font-black tracking-[-0.02em] text-[#1B1A16]"
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: "clamp(1.6rem, 8.2cqi, 2.65rem)",
            lineHeight: 0.95,
          }}
        >
          {data.visas.footnoteMetric}
        </span>
        <p
          className="max-w-[74%] text-[#1F1D17]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(0.72rem, 2.9cqi, 0.96rem)",
            lineHeight: 1.38,
          }}
        >
          {data.visas.footnoteText}
        </p>
      </div>
    </div>
  );
}

export function Spread04Right({
  data,
  activeProjectId = null,
  onSelectProject,
  isActive = true,
  highlightedLayerIdx = null,
}: {
  data: ResumeData;
  activeProjectId?: string | null;
  onSelectProject: (id: string | null) => void;
  isActive?: boolean;
  highlightedLayerIdx?: number | null;
}) {
  const projects = data.visas.projects.slice(0, 4);
  const activeProject = activeProjectId
    ? (projects.find((p) => p.id === activeProjectId) ?? null)
    : null;
  const highlightedIds =
    highlightedLayerIdx !== null ? (LAYER_PROJECTS[highlightedLayerIdx] ?? []) : null;

  if (activeProject) {
    const palette = VISA_PALETTE[activeProject.visaTone];

    return (
      <div
        className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[6.5%] pr-[10.5%] text-[#1C1B18]"
        style={{
          containerType: "inline-size",
          backgroundImage: "var(--paper-texture)",
          backgroundSize: "240px 240px",
        }}
      >
        <div
          key={activeProject.id}
          className="reveal-rise relative z-10 flex h-full min-h-0 flex-col justify-between"
          style={{ "--d": "0ms" } as RevealStyle}
        >
          {/* Top bar: pastel visa badge + return to all visas */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-dashed border-[#C9C3B4] pb-[clamp(6px,2cqi,10px)]">
            <span
              className="inline-flex items-center rounded-[3px] border px-2 py-[3px] font-mono font-semibold tracking-[0.1em] uppercase"
              style={{
                backgroundColor: palette.bg,
                color: palette.ink,
                borderColor: palette.ring,
                fontSize: "clamp(0.48rem, 1.75cqi, 0.62rem)",
              }}
            >
              VISA · {activeProject.visaCode}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playCardSlide(false);
                onSelectProject(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#BDB7A8] bg-[#FAF7F0]/85 px-2.5 py-[3px] font-mono font-medium text-[#2A2823] transition-colors hover:border-[#1B1A16] hover:bg-[#1B1A16] hover:text-[#F1EFE7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383] cursor-pointer"
              style={{ fontSize: "clamp(0.48rem, 1.75cqi, 0.62rem)" }}
            >
              ← 全部签证
            </button>
          </div>

          {/* Scrollable middle dossier body */}
          <div className="min-h-0 flex-1 space-y-[clamp(7px,2.3cqi,12px)] overflow-y-auto py-[clamp(7px,2.4cqi,12px)] pr-0.5">
            {/* Project header */}
            <div>
              <div
                className="font-mono tracking-[0.08em] text-[#5B5850] uppercase"
                style={{ fontSize: "clamp(0.46rem, 1.65cqi, 0.58rem)" }}
              >
                {activeProject.org} · {activeProject.period}
              </div>
              <h3
                className="mt-0.5 font-semibold tracking-[-0.015em] text-[#1A1916]"
                style={{
                  fontFamily: "'Newsreader', 'Noto Serif SC', serif",
                  fontSize: "clamp(1rem, 4.2cqi, 1.44rem)",
                  lineHeight: 1.18,
                }}
              >
                {activeProject.name}
              </h3>
              <p
                className="mt-1 text-[#45423B]"
                style={{
                  fontFamily: "'Noto Sans SC', sans-serif",
                  fontSize: "clamp(0.58rem, 2.15cqi, 0.74rem)",
                  lineHeight: 1.42,
                }}
              >
                {activeProject.tagline}
              </p>
            </div>

            {/* Compact summary box */}
            <div className="rounded-[4px] border border-[#DFD9CB] bg-[#FAF7F0] px-[clamp(8px,2.8cqi,12px)] py-[clamp(6px,2.2cqi,10px)]">
              <p
                className="text-[#2A2823]"
                style={{
                  fontFamily: "'Noto Sans SC', sans-serif",
                  fontSize: "clamp(0.56rem, 2.05cqi, 0.71rem)",
                  lineHeight: 1.5,
                }}
              >
                {activeProject.summary}
              </p>
            </div>

            {/* Key highlights */}
            <div>
              <div
                className="mb-1.5 font-mono font-medium tracking-[0.12em] text-[#5B5850] uppercase"
                style={{ fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)" }}
              >
                KEY HIGHLIGHTS · 架构与交付亮点
              </div>
              <ul className="space-y-1.5">
                {activeProject.highlights.slice(0, 3).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-[2px] inline-flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-bold"
                      style={{
                        backgroundColor: palette.bg,
                        color: palette.ink,
                      }}
                    >
                      ✓
                    </span>
                    <span
                      className="text-[#24221D]"
                      style={{
                        fontFamily: "'Noto Sans SC', sans-serif",
                        fontSize: "clamp(0.55rem, 2cqi, 0.69rem)",
                        lineHeight: 1.46,
                      }}
                    >
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Tech stack pills + optional external link */}
            <div>
              <div
                className="mb-1.5 font-mono font-medium tracking-[0.12em] text-[#5B5850] uppercase"
                style={{ fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)" }}
              >
                TECH STACK
              </div>
              <div className="flex flex-wrap gap-1">
                {activeProject.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-[3px] border border-[#D4CEC0] bg-[#EAE6DA]/75 px-1.5 py-[2px] font-mono text-[#2B2924]"
                    style={{ fontSize: "clamp(0.45rem, 1.6cqi, 0.57rem)" }}
                  >
                    {tech}
                  </span>
                ))}
              </div>

              {activeProject.link ? (
                <a
                  href={activeProject.link.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-[3px] bg-[#1B1A16] px-2.5 py-1 font-mono font-medium text-[#F1EFE7] transition-colors hover:bg-[#334383]"
                  style={{ fontSize: "clamp(0.48rem, 1.75cqi, 0.62rem)" }}
                >
                  <span>{activeProject.link.label}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              ) : null}
            </div>
          </div>

          {/* Bottom 4-project quick switcher pills */}
          <div className="flex shrink-0 flex-wrap items-center gap-1 border-t border-dashed border-[#C9C3B4] pt-[clamp(6px,2cqi,10px)]">
            {projects.map((p) => {
              const isCurrent = p.id === activeProject.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isCurrent) {
                      playMicroTick();
                      onSelectProject(p.id);
                    }
                  }}
                  className={`rounded-full border px-2 py-[3px] font-mono font-medium tracking-[0.04em] uppercase transition-colors cursor-pointer ${
                    isCurrent
                      ? "border-[#1B1A16] bg-[#1B1A16] text-[#F1EFE7]"
                      : "border-[#CBC5B7] bg-[#FAF7F0]/80 text-[#3F3C35] hover:border-[#1B1A16]/55 hover:text-[#1B1A16]"
                  }`}
                  style={{ fontSize: "clamp(0.43rem, 1.5cqi, 0.55rem)" }}
                >
                  {p.visaTitle}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] pr-[10.5%] text-[#1C1B18]"
      style={{
        containerType: "inline-size",
        backgroundImage: "var(--paper-texture)",
        backgroundSize: "240px 240px",
      }}
    >
      {/* Top editorial heading */}
      <div className="relative z-10 pt-[2%]">
        <h2
          className="font-normal tracking-[-0.015em] text-[#1A1916]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(1.35rem, 5.7cqi, 2.15rem)",
            lineHeight: 1.12,
          }}
        >
          Project Visas Collected
        </h2>
        <p
          className="mt-1.5 font-mono tracking-[0.13em] text-[#4E4C44] uppercase"
          style={{ fontSize: "clamp(0.52rem, 1.95cqi, 0.68rem)" }}
        >
          核心代表项目签证 · 点击展开完整档案
        </p>
      </div>

      {/* Dashed inner collector frame with 2x2 scalloped visa stamps */}
      <div className="relative z-10 my-[4.5%] flex flex-1 flex-col justify-between rounded-[4px] border border-dashed border-[#C7C2B5] px-[5%] py-[5.5%]">
        <div className="grid flex-1 grid-cols-2 gap-[clamp(8px,3cqi,16px)]">
          {projects.map((project, idx) => {
            const palette = VISA_PALETTE[project.visaTone];
            const isLayerMatch =
              highlightedIds !== null && highlightedIds.includes(project.id);
            const isLayerDimmed = highlightedIds !== null && !isLayerMatch;
            return (
              <div
                key={project.id}
                className={`flex min-h-0 ${isActive ? "reveal-stamp" : ""}`}
                style={{ "--d": `${idx * 70}ms` } as RevealStyle}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playCardSlide(true);
                    onSelectProject(project.id);
                  }}
                  aria-label={`在当前页展开项目档案：${project.name}`}
                  className={`group relative flex min-h-0 flex-1 flex-col justify-between px-[9%] py-[8%] text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383] active:translate-y-0 cursor-pointer ${
                    isLayerMatch
                      ? "-translate-y-0.5 ring-2 ring-[#334383]/85"
                      : isLayerDimmed
                        ? "opacity-70"
                        : ""
                  }`}
                  style={{
                    backgroundColor: palette.bg,
                    color: palette.ink,
                    backgroundImage: STAMP_PERFORATION_BG,
                    backgroundSize: "10px 6px, 10px 6px, 6px 10px, 6px 10px",
                    backgroundPosition: "top left, bottom left, top left, top right",
                    backgroundRepeat: "repeat-x, repeat-x, repeat-y, repeat-y",
                    boxShadow: isLayerMatch
                      ? "0 8px 18px -8px rgba(51, 67, 131, 0.38)"
                      : undefined,
                  }}
                >
                  {/* Crisp subtle inner stamp frame that illuminates on hover or layer sync */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-[5px] transition-all duration-200 ${
                      isLayerMatch
                        ? "border-[1.5px]"
                        : "border group-hover:border-current/40"
                    }`}
                    style={{
                      borderColor: isLayerMatch ? "#334383" : palette.ring,
                    }}
                  />

                  {/* Top micro code + hover arrow */}
                  <div className="relative z-10 flex items-center justify-between gap-1">
                    <span
                      className="truncate font-mono font-medium tracking-[0.1em] uppercase"
                      style={{
                        color: palette.muted,
                        fontSize: "clamp(0.46rem, 1.7cqi, 0.6rem)",
                      }}
                    >
                      VISA · {project.visaCode}
                    </span>
                    <span
                      aria-hidden="true"
                      className="font-mono text-[10px] opacity-40 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-90"
                      style={{ color: palette.ink }}
                    >
                      ↗
                    </span>
                  </div>

                  {/* Bold condensed title + org/period */}
                  <div className="relative z-10 my-auto py-1">
                    <div
                      className="font-bold tracking-[0.01em] uppercase"
                      style={{
                        fontFamily: "'Oswald', 'Anton', 'Noto Sans SC', sans-serif",
                        fontSize: "clamp(0.84rem, 3.6cqi, 1.32rem)",
                        lineHeight: 1.04,
                      }}
                    >
                      {project.visaTitle}
                    </div>
                    <div
                      className="mt-1 truncate font-mono"
                      style={{
                        color: palette.muted,
                        fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)",
                      }}
                    >
                      {project.org} · {project.period}
                    </div>
                  </div>

                  {/* Bottom subtitle */}
                  <div
                    className="relative z-10 line-clamp-2 font-mono tracking-[0.05em] uppercase"
                    style={{
                      color: palette.muted,
                      fontSize: "clamp(0.46rem, 1.65cqi, 0.58rem)",
                      lineHeight: 1.25,
                    }}
                  >
                    {project.visaSubtitle}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom prompt inside dashed frame */}
        <p
          className="mt-[5.5%] text-center text-[#3A3832]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(0.66rem, 2.45cqi, 0.84rem)",
            lineHeight: 1.4,
          }}
        >
          点击任意签证章，在当前页展开完整项目档案。
        </p>
      </div>
    </div>
  );
}
