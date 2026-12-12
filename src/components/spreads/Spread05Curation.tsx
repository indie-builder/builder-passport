import { type CSSProperties, useEffect, useState } from "react";
import type { ResumeData, TopicSlice } from "../../data/resume";
import { playMicroTick } from "../../lib/sounds";

type RevealStyle = CSSProperties & { "--d"?: string };

const DIAL_SEGMENTS = 24;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function coveragePercent(value: number, totalCurations: number): number {
  if (totalCurations <= 0) return 0;
  return Math.round((value / totalCurations) * 100);
}

function allocateSegments(slices: TopicSlice[], total: number): number[] {
  if (slices.length === 0) return [];
  const weights = slices.map((s) => (s.share > 0 ? s.share : Math.max(s.value, 1)));
  const sum = weights.reduce((acc, v) => acc + v, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const counts = raw.map((v) => Math.max(1, Math.floor(v)));
  let assigned = counts.reduce((acc, v) => acc + v, 0);

  while (assigned < total) {
    let bestIdx = 0;
    let bestRem = -1;
    for (let i = 0; i < slices.length; i++) {
      const rem = raw[i] - counts[i];
      if (rem > bestRem) {
        bestRem = rem;
        bestIdx = i;
      }
    }
    counts[bestIdx] += 1;
    assigned += 1;
  }

  while (assigned > total) {
    let maxIdx = 0;
    for (let i = 1; i < counts.length; i++) {
      if (counts[i] > counts[maxIdx]) maxIdx = i;
    }
    if (counts[maxIdx] <= 1) break;
    counts[maxIdx] -= 1;
    assigned -= 1;
  }

  const map: number[] = [];
  counts.forEach((count, sliceIdx) => {
    for (let i = 0; i < count; i++) map.push(sliceIdx);
  });
  return map;
}

function buildWedgePath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number,
): string {
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const s = toRad(startDeg);
  const e = toRad(endDeg);
  const x1 = cx + rOuter * Math.cos(s);
  const y1 = cy + rOuter * Math.sin(s);
  const x2 = cx + rOuter * Math.cos(e);
  const y2 = cy + rOuter * Math.sin(e);
  const x3 = cx + rInner * Math.cos(e);
  const y3 = cy + rInner * Math.sin(e);
  const x4 = cx + rInner * Math.cos(s);
  const y4 = cy + rInner * Math.sin(s);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOuter} ${rOuter} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rInner} ${rInner} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

export function Spread05Left({
  data,
  isActive = true,
  syncedTopicIdx = null,
  onSyncTopic,
}: {
  data: ResumeData;
  isActive?: boolean;
  syncedTopicIdx?: number | null;
  onSyncTopic?: (idx: number | null) => void;
}) {
  const [localSliceIdx, setLocalSliceIdx] = useState<number | null>(null);
  const [pinnedSliceIdx, setPinnedSliceIdx] = useState<number | null>(null);
  const slices = data.signal.topicSlices;
  const activeSliceIdx =
    syncedTopicIdx !== null && syncedTopicIdx < slices.length
      ? syncedTopicIdx
      : (localSliceIdx ?? pinnedSliceIdx);
  const segmentOwner = allocateSegments(slices, DIAL_SEGMENTS);
  const activeSlice = activeSliceIdx !== null ? slices[activeSliceIdx] : null;

  const hoverSlice = (idx: number | null) => {
    setLocalSliceIdx(idx);
    onSyncTopic?.(idx ?? pinnedSliceIdx);
  };

  const toggleSlice = (idx: number) => {
    playMicroTick();
    const next = pinnedSliceIdx === idx ? null : idx;
    setPinnedSliceIdx(next);
    setLocalSliceIdx(next);
    onSyncTopic?.(next);
  };

  // Start angle so the primary gold arc rests gracefully along the lower-right/bottom quadrant like Google's dial
  const startOffsetDeg = 128;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#4C5BE5] p-[7%] text-white select-none"
      style={{
        containerType: "inline-size",
        backgroundImage:
          "radial-gradient(circle at 28% 18%, rgba(110, 126, 255, 0.28), transparent 58%), linear-gradient(165deg, #4F5EE8 0%, #4452D6 100%)",
      }}
    >
      {/* Subtle paper tooth over cobalt blue */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.11] mix-blend-soft-light"
        style={{
          backgroundImage: "var(--paper-texture)",
          backgroundSize: "240px 240px",
        }}
      />

      {/* Top cream pill + mono label */}
      <div className="relative z-10 flex items-center gap-2.5">
        <span
          className="inline-flex items-center rounded-full bg-[#F1EFE7] px-2.5 py-[3px] font-mono font-bold tracking-[0.08em] text-[#4C5BE5]"
          style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}
        >
          № 05
        </span>
        <span
          className="font-mono font-medium tracking-[0.14em] text-white/90 uppercase"
          style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}
        >
          SIGNAL · 持续输入与开源
        </span>
      </div>

      {/* Expressive editorial serif headline + crescent spark */}
      <div className="relative z-10 mt-[2%]">
        <p
          className="mb-1 text-white/85"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(0.76rem, 3.1cqi, 1.04rem)",
            lineHeight: 1.25,
          }}
        >
          Your focus sparked on
        </p>
        <h2
          className="font-normal tracking-[-0.02em]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(1.95rem, 11.2cqi, 3.75rem)",
            lineHeight: 1.0,
          }}
        >
          <span className="block text-white">{data.signal.headlineTop}</span>
          <span className="block text-[#F1D262]">{data.signal.headlineAccent}</span>
        </h2>

        {/* Centered small crescent/spark glyph echoing Google's night/day rhythm icon */}
        <div className="mt-[4%] flex justify-center">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-white/90"
          >
            <path
              d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.5 8.5 0 1 0 10 10Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </div>

      {/* Centered 24-segment circular radar dial */}
      <div className="relative z-10 my-[1%] flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 260 212"
          className="h-auto w-full max-w-[92%] overflow-visible"
          role="img"
          aria-label="技术信号主题分布雷达环"
        >
          {/* Left subtle horizon icon */}
          <g transform="translate(22, 102)" stroke="rgba(255,255,255,0.58)" strokeWidth="1.2" fill="none">
            <line x1="-10" y1="4" x2="10" y2="4" />
            <path d="M -5 4 A 5 5 0 0 1 5 4" />
            <line x1="0" y1="-5" x2="0" y2="-2" />
            <line x1="-7" y1="-2" x2="-5" y2="0" />
            <line x1="7" y1="-2" x2="5" y2="0" />
          </g>

          {/* Right subtle sunrise/compass icon */}
          <g transform="translate(238, 102)" stroke="rgba(255,255,255,0.58)" strokeWidth="1.2" fill="none">
            <line x1="-10" y1="4" x2="10" y2="4" />
            <path d="M -5 4 A 5 5 0 0 1 5 4" />
            <line x1="0" y1="-6" x2="0" y2="-3" />
            <path d="M -2.5 8 L 0 5.5 L 2.5 8" />
          </g>

          {/* Bottom subtle sun/spark icon */}
          <g transform="translate(130, 198)" stroke="rgba(255,255,255,0.55)" strokeWidth="1.15" fill="none">
            <circle cx="0" cy="0" r="3.2" fill="rgba(255,255,255,0.45)" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={(Math.cos(rad) * 5.2).toFixed(1)}
                  y1={(Math.sin(rad) * 5.2).toFixed(1)}
                  x2={(Math.cos(rad) * 7.8).toFixed(1)}
                  y2={(Math.sin(rad) * 7.8).toFixed(1)}
                />
              );
            })}
          </g>

          {/* 24 radial segments */}
          {Array.from({ length: DIAL_SEGMENTS }, (_, segIdx) => {
            const sliceIdx = segmentOwner[segIdx] ?? 0;
            const isPrimary = sliceIdx === 0;
            const isSecondary = sliceIdx === 1;
            const isFocused = activeSliceIdx === sliceIdx;
            const isDimmed = activeSliceIdx !== null && activeSliceIdx !== sliceIdx;

            const step = 360 / DIAL_SEGMENTS;
            const gap = 2.8;
            const start = startOffsetDeg + segIdx * step + gap / 2;
            const end = startOffsetDeg + (segIdx + 1) * step - gap / 2;

            const rInner = 46;
            const rOuter = isFocused
              ? 79
              : isPrimary
                ? 76
                : isSecondary
                  ? 68
                  : 58;

            const fill = isPrimary
              ? "#F1D262"
              : isFocused
                ? "#FFFFFF"
                : isSecondary
                  ? "rgba(218, 224, 255, 0.48)"
                  : "rgba(218, 224, 255, 0.24)";

            return (
              <g
                key={segIdx}
                className={isActive ? "reveal-stamp" : undefined}
                style={
                  {
                    transformOrigin: "130px 102px",
                    "--d": `${segIdx * 18}ms`,
                  } as RevealStyle
                }
              >
                <path
                  d={buildWedgePath(130, 102, rInner, rOuter, start, end)}
                  fill={fill}
                  opacity={isDimmed ? 0.35 : 1}
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => hoverSlice(sliceIdx)}
                  onMouseLeave={() => hoverSlice(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSlice(sliceIdx);
                  }}
                />
              </g>
            );
          })}

          {/* Inner subtle ring */}
          <circle
            cx="130"
            cy="102"
            r="41"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="0.75"
            strokeDasharray="2 3"
          />

          {/* Center readout */}
          <text
            x="130"
            y="91"
            textAnchor="middle"
            fill="rgba(255,255,255,0.88)"
            fontSize="8.2"
            fontFamily="'JetBrains Mono', 'Noto Sans SC', monospace"
            letterSpacing="0.12em"
          >
            {(activeSlice ? activeSlice.label : data.signal.peakLabel).toUpperCase()}
          </text>
          <text
            x="130"
            y="112"
            textAnchor="middle"
            fill="#F1D262"
            fontSize="20"
            fontWeight="800"
            fontFamily="'Anton', 'Oswald', sans-serif"
            letterSpacing="0.02em"
          >
            {activeSlice
              ? `${coveragePercent(activeSlice.value, data.signal.totalCurations)}%`
              : data.signal.peakValue}
          </text>
          <text
            x="130"
            y="124"
            textAnchor="middle"
            fill="rgba(255,255,255,0.68)"
            fontSize="6.8"
            fontFamily="'JetBrains Mono', 'Noto Sans SC', monospace"
          >
            {activeSlice
              ? `${activeSlice.value.toLocaleString()} / ${data.signal.totalCurations.toLocaleString()} 篇`
              : `占 ${data.signal.totalCurations.toLocaleString()} 篇策展`}
          </text>
        </svg>
      </div>

      {/* Surrounding / bottom domain legend from real curation.sqlite percentages */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 pt-1">
        {slices.map((slice, idx) => {
          const isFocused = activeSliceIdx === idx;
          return (
            <button
              key={slice.label}
              type="button"
              onMouseEnter={() => hoverSlice(idx)}
              onMouseLeave={() => hoverSlice(null)}
              onFocus={() => hoverSlice(idx)}
              onBlur={() => hoverSlice(null)}
              onClick={(e) => {
                e.stopPropagation();
                toggleSlice(idx);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-left transition-colors cursor-pointer ${
                isActive ? "reveal-rise" : ""
              }`}
              style={
                {
                  backgroundColor: isFocused
                    ? "rgba(255, 255, 255, 0.18)"
                    : "rgba(255, 255, 255, 0.06)",
                  "--d": `${220 + idx * 55}ms`,
                } as RevealStyle
              }
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    idx === 0
                      ? "#F1D262"
                      : slice.color || (idx === 1 ? "#C7CEFF" : "rgba(255,255,255,0.5)"),
                }}
              />
              <span
                className="text-white/92"
                style={{ fontSize: "clamp(0.52rem, 1.9cqi, 0.66rem)" }}
              >
                {slice.label}
              </span>
              <span
                className="font-mono font-semibold text-[#F1D262]"
                style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}
              >
                {coveragePercent(slice.value, data.signal.totalCurations)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Spread05Right({
  data,
  isActive = true,
  syncedTopicIdx = null,
  onSyncTopic,
}: {
  data: ResumeData;
  isActive?: boolean;
  syncedTopicIdx?: number | null;
  onSyncTopic?: (idx: number | null) => void;
}) {
  const [localBarIdx, setLocalBarIdx] = useState<number | null>(null);
  const [pinnedBarIdx, setPinnedBarIdx] = useState<number | null>(null);
  const [displayTotal, setDisplayTotal] = useState(data.signal.totalCurations);
  const bars = data.signal.bars.slice(0, 7);
  const sliceCount = data.signal.topicSlices.length;
  const maxCount = Math.max(...bars.map((b) => b.count), 1);
  const defaultHighlightIdx = bars.findIndex((b) => b.highlight);
  const peakIdx =
    defaultHighlightIdx >= 0
      ? defaultHighlightIdx
      : bars.findIndex((b) => b.count === maxCount);
  const hoveredBarIdx =
    localBarIdx ??
    (syncedTopicIdx !== null && syncedTopicIdx < bars.length ? syncedTopicIdx : pinnedBarIdx);
  const activeBar = hoveredBarIdx !== null ? bars[hoveredBarIdx] : null;

  const hoverBar = (idx: number | null) => {
    setLocalBarIdx(idx);
    const target = idx ?? pinnedBarIdx;
    onSyncTopic?.(target !== null && target < sliceCount ? target : null);
  };

  const toggleBar = (idx: number) => {
    playMicroTick();
    const next = pinnedBarIdx === idx ? null : idx;
    setPinnedBarIdx(next);
    setLocalBarIdx(next);
    onSyncTopic?.(next !== null && next < sliceCount ? next : null);
  };

  useEffect(() => {
    const target = data.signal.totalCurations;
    if (!isActive || prefersReducedMotion()) {
      setDisplayTotal(target);
      return;
    }

    let frameId = 0;
    const durationMs = 500;
    const startTime = performance.now();
    setDisplayTotal(0);

    const tick = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - startTime) / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayTotal(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isActive, data.signal.totalCurations]);

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] pr-[10%] text-[#1C1B18]"
      style={{
        containerType: "inline-size",
        backgroundImage: "var(--paper-texture)",
        backgroundSize: "240px 240px",
      }}
    >
      {/* Top-left curation hero block — leaves top-right quadrant clear for PeekingEphemera's vintage postcard */}
      <div className="relative z-10 max-w-[64%] pt-[2%]">
        <p
          className="text-[#1D1C18]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(0.95rem, 3.8cqi, 1.38rem)",
            lineHeight: 1.2,
          }}
        >
          Curated engineering signal
        </p>

        <div
          className="my-[3%] font-black tracking-[-0.025em] text-[#4C5BE5]"
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: "clamp(2.9rem, 16.5cqi, 5.4rem)",
            lineHeight: 0.9,
          }}
        >
          {displayTotal.toLocaleString()}
        </div>

        <p
          className="text-[#1D1C18]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(0.95rem, 3.8cqi, 1.38rem)",
            lineHeight: 1.2,
          }}
        >
          items archived.
        </p>
      </div>

      {/* Framed archival signal stat badge + curated open-source picks */}
      <div className="relative z-10 my-[2%]">
        <div
          className="mb-1.5 font-mono tracking-[0.12em] text-[#4E4C44] uppercase"
          style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}
        >
          ARCHIVE LEDGER · {data.signal.newsSources} SOURCES
        </div>
        <div
          className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 border border-[#2C2A25]/40 bg-[#EAE6DA]/65 px-2.5 py-1.5 font-mono text-[#23211C]"
          style={{ fontSize: "clamp(0.52rem, 1.9cqi, 0.66rem)" }}
        >
          <span>
            <strong className="font-semibold text-[#4C5BE5]">{data.signal.featuredNews}</strong> /{" "}
            {data.signal.totalNewsScanned.toLocaleString()} 精选 AI 资讯
          </span>
          <span aria-hidden="true" className="opacity-35">
            ·
          </span>
          <span>
            <strong className="font-semibold text-[#1D1C18]">{data.signal.designSaves}</strong>{" "}
            设计收藏
          </span>
          <span aria-hidden="true" className="opacity-35">
            ·
          </span>
          <span>
            <strong className="font-semibold text-[#1D1C18]">{data.signal.ossReposCount}</strong>{" "}
            开源精读
          </span>
        </div>

        {/* Curated open-source reading links */}
        {data.signal.featuredRepos.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span
              className="mr-0.5 font-mono tracking-[0.12em] text-[#5B5850] uppercase"
              style={{ fontSize: "clamp(0.45rem, 1.65cqi, 0.58rem)" }}
            >
              OSS PICKS
            </span>
            {data.signal.featuredRepos.map((repo) => (
              <a
                key={repo.name}
                href={repo.url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  playMicroTick();
                }}
                title={`${repo.name} · ${repo.tag}`}
                className="inline-flex items-center gap-1 rounded-[3px] border border-[#2C2A25]/25 bg-[#F8F5EC]/80 px-1.5 py-[2px] font-mono text-[#252420] transition-colors hover:border-[#4C5BE5] hover:bg-[#4C5BE5]/8 hover:text-[#4C5BE5]"
                style={{ fontSize: "clamp(0.46rem, 1.68cqi, 0.58rem)" }}
              >
                <span>{repo.name}</span>
                <span aria-hidden="true" className="opacity-65">
                  ↗
                </span>
              </a>
            ))}
          </div>
        ) : null}
      </div>

      {/* Bottom 7-column real Domain Bar Chart */}
      <div className="relative z-10 pt-[2%]">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span
            className="font-mono tracking-[0.12em] text-[#4E4C44] uppercase"
            style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}
          >
            TOP ENGINEERING DOMAINS
          </span>
          <span
            className="font-mono font-medium text-[#4C5BE5] transition-opacity duration-150"
            style={{
              fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)",
              opacity: activeBar ? 1 : 0.72,
            }}
          >
            {activeBar
              ? `${activeBar.label} · ${activeBar.count.toLocaleString()}`
              : "悬停查看条目数"}
          </span>
        </div>

        {/* Bars standing on crisp archival baseline */}
        <div className="grid grid-cols-7 items-end gap-[clamp(4px,1.7cqi,10px)] border-b border-[#2B2924]/45 pb-0">
          {bars.map((bar, idx) => {
            const ratio = bar.count / maxCount;
            const heightPct = Math.max(16, Math.round(ratio * 100));
            const isPrimary = idx === peakIdx;
            const isHovered = hoveredBarIdx === idx;

            const bgColor =
              isHovered || isPrimary
                ? "#4C5BE5"
                : ratio > 0.45
                  ? "#C8CDF0"
                  : "#B9BEDF";

            return (
              <button
                key={bar.label}
                type="button"
                onMouseEnter={() => hoverBar(idx)}
                onMouseLeave={() => hoverBar(null)}
                onFocus={() => hoverBar(idx)}
                onBlur={() => hoverBar(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleBar(idx);
                }}
                aria-label={`${bar.label}: ${bar.count} 条`}
                className="group relative flex h-[clamp(58px,19cqi,108px)] w-full flex-col justify-end focus-visible:outline-none cursor-pointer"
              >
                {/* Exact count pill floating above bar on hover */}
                <span
                  className="pointer-events-none mb-1 block text-center font-mono font-semibold text-[#4C5BE5] transition-opacity duration-150"
                  style={{
                    fontSize: "clamp(0.46rem, 1.6cqi, 0.58rem)",
                    opacity: isHovered ? 1 : 0,
                  }}
                >
                  {bar.count}
                </span>
                <span
                  className={`block w-full transition-colors duration-200 ${
                    isActive ? "reveal-bar" : ""
                  }`}
                  style={
                    {
                      height: `${heightPct}%`,
                      backgroundColor: bgColor,
                      "--d": `${120 + idx * 45}ms`,
                    } as RevealStyle
                  }
                />
              </button>
            );
          })}
        </div>

        {/* X-axis short labels */}
        <div className="mt-1.5 grid grid-cols-7 gap-[clamp(4px,1.7cqi,10px)]">
          {bars.map((bar, idx) => {
            const isActive = hoveredBarIdx === idx || (hoveredBarIdx === null && idx === peakIdx);
            return (
              <span
                key={bar.label}
                className="truncate text-center font-mono uppercase transition-colors"
                style={{
                  fontSize: "clamp(0.45rem, 1.6cqi, 0.58rem)",
                  color: isActive ? "#4C5BE5" : "#4E4C44",
                  fontWeight: isActive ? 700 : 500,
                }}
                title={bar.label}
              >
                {bar.shortLabel}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
