import { useState } from "react";
import type { ResumeData } from "../../data/resume";
import { playMicroTick } from "../../lib/sounds";
import { allocateDialSegments, useRollUp, type RevealStyle } from "../../lib/visuals";

const DIAL_SEGMENTS = 24;
const covPct = (v: number, total: number) => (total <= 0 ? 0 : Math.round((v / total) * 100));

function wedgePath(cx: number, cy: number, ri: number, ro: number, sDeg: number, eDeg: number): string {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const s = rad(sDeg), e = rad(eDeg);
  const p = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(ro, s)} A ${ro} ${ro} 0 0 1 ${p(ro, e)} L ${p(ri, e)} A ${ri} ${ri} 0 0 0 ${p(ri, s)} Z`;
}

export function Spread05Left({
  data, isActive = true, syncedTopicIdx = null, onSyncTopic,
}: { data: ResumeData; isActive?: boolean; syncedTopicIdx?: number | null; onSyncTopic?: (idx: number | null) => void }) {
  const [localIdx, setLocalIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
  const slices = data.signal.topicSlices;
  const activeIdx = syncedTopicIdx !== null && syncedTopicIdx < slices.length ? syncedTopicIdx : (localIdx ?? pinnedIdx);
  const owners = allocateDialSegments(slices, DIAL_SEGMENTS);
  const activeSlice = activeIdx !== null ? slices[activeIdx] : null;
  const hover = (i: number | null) => { setLocalIdx(i); onSyncTopic?.(i ?? pinnedIdx); };
  const toggle = (i: number) => { playMicroTick(); const n = pinnedIdx === i ? null : i; setPinnedIdx(n); setLocalIdx(n); onSyncTopic?.(n); };

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#4C5BE5] p-[7%] text-white select-none"
      style={{ containerType: "inline-size", backgroundImage: "radial-gradient(circle at 28% 18%, rgba(110,126,255,0.28), transparent 58%), linear-gradient(165deg, #4F5EE8 0%, #4452D6 100%)" }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.11] mix-blend-soft-light" style={{ backgroundImage: "var(--paper-texture)", backgroundSize: "240px 240px" }} />
      <div className="relative z-10 flex items-center gap-2.5">
        <span className="font-mono-mrz inline-flex items-center rounded-full bg-[#F1EFE7] px-2.5 py-[3px] font-bold tracking-[0.08em] text-[#4C5BE5]" style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}>№ 05</span>
        <span className="font-mono-mrz font-medium tracking-[0.14em] text-white/90 uppercase" style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}>SIGNAL · 持续输入与开源</span>
      </div>

      <div className="relative z-10 mt-[2%]">
        <p className="font-editorial mb-1 text-white/85" style={{ fontSize: "clamp(0.76rem, 3.1cqi, 1.04rem)", lineHeight: 1.25 }}>Your focus sparked on</p>
        <h2 className="font-editorial font-normal tracking-[-0.02em]" style={{ fontSize: "clamp(1.95rem, 11.2cqi, 3.75rem)", lineHeight: 1.0 }}>
          <span className="block text-white">{data.signal.headlineTop}</span>
          <span className="block text-[#F1D262]">{data.signal.headlineAccent}</span>
        </h2>
        <div className="mt-[4%] flex justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-white/90">
            <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.5 8.5 0 1 0 10 10Z" fill="currentColor" />
          </svg>
        </div>
      </div>

      <div className="relative z-10 my-[1%] flex flex-1 items-center justify-center">
        <svg viewBox="0 0 260 212" className="h-auto w-full max-w-[92%] overflow-visible" role="img" aria-label="技术信号主题分布雷达环">
          <g transform="translate(22, 102)" stroke="rgba(255,255,255,0.58)" strokeWidth="1.2" fill="none">
            <path d="M-10 4 H10 M-5 4 A5 5 0 0 1 5 4 M0 -5 V-2 M-7 -2 L-5 0 M7 -2 L5 0" />
          </g>
          <g transform="translate(238, 102)" stroke="rgba(255,255,255,0.58)" strokeWidth="1.2" fill="none">
            <path d="M-10 4 H10 M-5 4 A5 5 0 0 1 5 4 M0 -6 V-3 M-2.5 8 L0 5.5 L2.5 8" />
          </g>
          <g transform="translate(130, 198)" stroke="rgba(255,255,255,0.55)" strokeWidth="1.15" fill="none">
            <circle cx="0" cy="0" r="3.2" fill="rgba(255,255,255,0.45)" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => {
              const r = (d * Math.PI) / 180;
              return <line key={d} x1={(Math.cos(r) * 5.2).toFixed(1)} y1={(Math.sin(r) * 5.2).toFixed(1)} x2={(Math.cos(r) * 7.8).toFixed(1)} y2={(Math.sin(r) * 7.8).toFixed(1)} />;
            })}
          </g>

          <g onMouseLeave={() => hover(null)}>
            {Array.from({ length: DIAL_SEGMENTS }, (_, seg) => {
              const si = owners[seg] ?? 0, pri = si === 0, sec = si === 1, foc = activeIdx === si, dim = activeIdx !== null && !foc;
              const step = 360 / DIAL_SEGMENTS, start = 128 + seg * step + 1.4, end = 128 + (seg + 1) * step - 1.4;
              const ro = foc ? 79 : pri ? 76 : sec ? 68 : 58;
              const fill = pri ? "#F1D262" : foc ? "#FFFFFF" : sec ? "rgba(218,224,255,0.48)" : "rgba(218,224,255,0.24)";
              return (
                <g key={seg} className={isActive ? "reveal-stamp" : undefined} style={{ transformOrigin: "130px 102px", "--d": `${seg * 18}ms` } as RevealStyle}>
                  <path d={wedgePath(130, 102, 46, ro, start, end)} fill={fill} opacity={dim ? 0.35 : 1} className="cursor-pointer transition-all duration-200" onMouseEnter={() => hover(si)} onClick={(e) => { e.stopPropagation(); toggle(si); }} />
                </g>
              );
            })}
          </g>

          <circle cx="130" cy="102" r="41" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.75" strokeDasharray="2 3" />
          <text x="130" y="91" textAnchor="middle" fill="rgba(255,255,255,0.88)" fontSize="8.2" fontFamily="'JetBrains Mono', 'Noto Sans SC', monospace" letterSpacing="0.12em">
            {(activeSlice ? activeSlice.label : data.signal.peakLabel).toUpperCase()}
          </text>
          <text x="130" y="112" textAnchor="middle" fill="#F1D262" fontSize="20" fontWeight="800" fontFamily="'Anton', 'Oswald', sans-serif" letterSpacing="0.02em">
            {activeSlice ? `${covPct(activeSlice.value, data.signal.totalCurations)}%` : data.signal.peakValue}
          </text>
          <text x="130" y="124" textAnchor="middle" fill="rgba(255,255,255,0.68)" fontSize="6.8" fontFamily="'JetBrains Mono', 'Noto Sans SC', monospace">
            {activeSlice ? `${activeSlice.value.toLocaleString()} / ${data.signal.totalCurations.toLocaleString()} 篇` : `占 ${data.signal.totalCurations.toLocaleString()} 篇策展`}
          </text>
        </svg>
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 pt-1">
        {slices.map((s, idx) => (
          <button
            key={s.label} type="button"
            onMouseEnter={() => hover(idx)} onMouseLeave={() => hover(null)} onFocus={() => hover(idx)} onBlur={() => hover(null)}
            onClick={(e) => { e.stopPropagation(); toggle(idx); }}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-0.5 text-left transition-colors ${isActive ? "reveal-rise" : ""}`}
            style={{ backgroundColor: activeIdx === idx ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.06)", "--d": `${220 + idx * 55}ms` } as RevealStyle}
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: idx === 0 ? "#F1D262" : s.color || (idx === 1 ? "#C7CEFF" : "rgba(255,255,255,0.5)") }} />
            <span className="text-white/92" style={{ fontSize: "clamp(0.52rem, 1.9cqi, 0.66rem)" }}>{s.label}</span>
            <span className="font-mono-mrz font-semibold text-[#F1D262]" style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}>{covPct(s.value, data.signal.totalCurations)}%</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Spread05Right({
  data, isActive = true, syncedTopicIdx = null, onSyncTopic,
}: { data: ResumeData; isActive?: boolean; syncedTopicIdx?: number | null; onSyncTopic?: (idx: number | null) => void }) {
  const [localBar, setLocalBar] = useState<number | null>(null);
  const [pinnedBar, setPinnedBar] = useState<number | null>(null);
  const displayTotal = useRollUp(data.signal.totalCurations, isActive, 500);
  const bars = data.signal.bars.slice(0, 7);
  const sliceCount = data.signal.topicSlices.length;
  const maxCount = Math.max(...bars.map((b) => b.count), 1);
  const hlIdx = bars.findIndex((b) => b.highlight);
  const peakIdx = hlIdx >= 0 ? hlIdx : bars.findIndex((b) => b.count === maxCount);
  const hoveredBar = localBar ?? (syncedTopicIdx !== null && syncedTopicIdx < bars.length ? syncedTopicIdx : pinnedBar);
  const activeBar = hoveredBar !== null ? bars[hoveredBar] : null;
  const hover = (i: number | null) => { setLocalBar(i); const t = i ?? pinnedBar; onSyncTopic?.(t !== null && t < sliceCount ? t : null); };
  const toggle = (i: number) => { playMicroTick(); const n = pinnedBar === i ? null : i; setPinnedBar(n); setLocalBar(n); onSyncTopic?.(n !== null && n < sliceCount ? n : null); };

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] pr-[10%] text-[#1C1B18]" style={{ containerType: "inline-size", backgroundImage: "var(--paper-texture)", backgroundSize: "240px 240px" }}>
      <div className="relative z-10 max-w-[64%] pt-[2%]">
        <p className="font-editorial text-[#1D1C18]" style={{ fontSize: "clamp(0.95rem, 3.8cqi, 1.38rem)", lineHeight: 1.2 }}>Curated engineering signal</p>
        <div className="font-display my-[3%] font-black tracking-[-0.025em] text-[#4C5BE5]" style={{ fontSize: "clamp(2.9rem, 16.5cqi, 5.4rem)", lineHeight: 0.9 }}>{displayTotal.toLocaleString()}</div>
        <p className="font-editorial text-[#1D1C18]" style={{ fontSize: "clamp(0.95rem, 3.8cqi, 1.38rem)", lineHeight: 1.2 }}>items archived.</p>
      </div>

      <div className="relative z-10 my-[2%]">
        <div className="font-mono-mrz mb-1.5 tracking-[0.12em] text-[#4E4C44] uppercase" style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}>ARCHIVE LEDGER · {data.signal.newsSources} SOURCES</div>
        <div className="font-mono-mrz inline-flex flex-wrap items-center gap-x-2 gap-y-1 border border-[#2C2A25]/40 bg-[#EAE6DA]/65 px-2.5 py-1.5 text-[#23211C]" style={{ fontSize: "clamp(0.52rem, 1.9cqi, 0.66rem)" }}>
          <span><strong className="font-semibold text-[#4C5BE5]">{data.signal.featuredNews}</strong> / {data.signal.totalNewsScanned.toLocaleString()} 精选 AI 资讯</span>
          <span aria-hidden="true" className="opacity-35">·</span>
          <span><strong className="font-semibold text-[#1D1C18]">{data.signal.designSaves}</strong> 设计收藏</span>
          <span aria-hidden="true" className="opacity-35">·</span>
          <span><strong className="font-semibold text-[#1D1C18]">{data.signal.ossReposCount}</strong> 开源精读</span>
        </div>

        {data.signal.featuredRepos.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="font-mono-mrz mr-0.5 tracking-[0.12em] text-[#5B5850] uppercase" style={{ fontSize: "clamp(0.45rem, 1.65cqi, 0.58rem)" }}>OSS PICKS</span>
            {data.signal.featuredRepos.map((repo) => (
              <a key={repo.name} href={repo.url} target="_blank" rel="noreferrer" onClick={(e) => { e.stopPropagation(); playMicroTick(); }} title={`${repo.name} · ${repo.tag}`} className="font-mono-mrz inline-flex items-center gap-1 rounded-[3px] border border-[#2C2A25]/25 bg-[#F8F5EC]/80 px-1.5 py-[2px] text-[#252420] transition-colors hover:border-[#4C5BE5] hover:bg-[#4C5BE5]/8 hover:text-[#4C5BE5]" style={{ fontSize: "clamp(0.46rem, 1.68cqi, 0.58rem)" }}>
                <span>{repo.name}</span><span aria-hidden="true" className="opacity-65">↗</span>
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="relative z-10 pt-[2%]">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="font-mono-mrz shrink-0 tracking-[0.12em] whitespace-nowrap text-[#4E4C44] uppercase" style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}>TOP ENGINEERING DOMAINS</span>
          <span className="font-mono-mrz min-w-0 truncate text-right font-medium whitespace-nowrap text-[#4C5BE5] transition-opacity duration-150" style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)", opacity: activeBar ? 1 : 0.72 }}>
            {activeBar ? `${activeBar.label} · ${activeBar.count.toLocaleString()}` : "悬停查看条目数"}
          </span>
        </div>

        <div className="grid grid-cols-7 items-end gap-[clamp(4px,1.7cqi,10px)] border-b border-[#2B2924]/45 pb-0">
          {bars.map((bar, idx) => {
            const ratio = bar.count / maxCount, isHov = hoveredBar === idx;
            const bg = isHov || idx === peakIdx ? "#4C5BE5" : ratio > 0.45 ? "#C8CDF0" : "#B9BEDF";
            return (
              <button
                key={bar.label} type="button" aria-label={`${bar.label}: ${bar.count} 条`}
                onMouseEnter={() => hover(idx)} onMouseLeave={() => hover(null)} onFocus={() => hover(idx)} onBlur={() => hover(null)}
                onClick={(e) => { e.stopPropagation(); toggle(idx); }}
                className="group relative flex h-[clamp(64px,20cqi,114px)] w-full cursor-pointer flex-col focus-visible:outline-none"
              >
                <span className="font-mono-mrz pointer-events-none mb-1 block shrink-0 text-center leading-none font-semibold text-[#4C5BE5] transition-opacity duration-150" style={{ fontSize: "clamp(0.46rem, 1.6cqi, 0.58rem)", opacity: isHov ? 1 : 0 }}>{bar.count}</span>
                <span className="flex min-h-0 w-full flex-1 items-end">
                  <span className={`block w-full transition-colors duration-200 ${isActive ? "reveal-bar" : ""}`} style={{ height: `${Math.max(16, Math.round(ratio * 100))}%`, backgroundColor: bg, "--d": `${120 + idx * 45}ms` } as RevealStyle} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-1.5 grid grid-cols-7 gap-[clamp(4px,1.7cqi,10px)]">
          {bars.map((bar, idx) => {
            const active = hoveredBar === idx || (hoveredBar === null && idx === peakIdx);
            return (
              <span key={bar.label} title={bar.label} className="font-mono-mrz truncate text-center uppercase transition-colors" style={{ fontSize: "clamp(0.45rem, 1.6cqi, 0.58rem)", color: active ? "#4C5BE5" : "#4E4C44", fontWeight: active ? 700 : 500 }}>
                {bar.shortLabel}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
