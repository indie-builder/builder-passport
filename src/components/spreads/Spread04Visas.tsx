import { useState } from "react";
import type { ResumeData } from "../../data/resume";
import { playCardSlide, playMicroTick } from "../../lib/sounds";
import { LAYER_FILLS, LAYER_PROJECTS, VISA_PALETTE, type RevealStyle } from "../../lib/visuals";

const STAMP_PERF_BG = [
  "radial-gradient(circle 3.4px at 5px 0px, #F1EFE7 2.9px, transparent 3.3px)",
  "radial-gradient(circle 3.4px at 5px 6px, #F1EFE7 2.9px, transparent 3.3px)",
  "radial-gradient(circle 3.4px at 0px 5px, #F1EFE7 2.9px, transparent 3.3px)",
  "radial-gradient(circle 3.4px at 6px 5px, #F1EFE7 2.9px, transparent 3.3px)",
].join(", ");

const PAPER_BG_STYLE = { containerType: "inline-size", backgroundImage: "var(--paper-texture)", backgroundSize: "240px 240px" } as const;

export function Spread04Left({
  data, isActive = true, activeLayerIdx, onHoverLayer,
}: { data: ResumeData; isActive?: boolean; activeLayerIdx?: number | null; onHoverLayer?: (idx: number | null) => void }) {
  const [localLayer, setLocalLayer] = useState<number | null>(null);
  const [pinnedLayer, setPinnedLayer] = useState<number | null>(null);
  const hovered = activeLayerIdx !== undefined ? activeLayerIdx : (localLayer ?? pinnedLayer);
  const layers = data.visas.platformLayers.slice(0, 4);
  const update = (next: number | null) => { setLocalLayer(next); onHoverLayer?.(next); };

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1D262] p-[7%] text-[#1B1A16] select-none" style={{ containerType: "inline-size" }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-multiply" style={{ backgroundImage: "var(--paper-texture)", backgroundSize: "240px 240px" }} />
      <div className="relative z-10 flex items-center gap-2.5">
        <span className="font-mono-mrz inline-flex items-center rounded-full bg-[#1B1A16] px-2.5 py-[3px] font-semibold tracking-[0.08em] text-[#F1EFE7]" style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}>№ 04</span>
        <span className="font-mono-mrz font-medium tracking-[0.14em] text-[#1D1B16]/85 uppercase" style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}>BUILDS · 作品与能力</span>
      </div>

      <div className="relative z-10 mt-[2.5%]">
        <div className="font-display font-black tracking-[-0.03em] text-[#1B1A16]" style={{ fontSize: "clamp(5.5rem, 36cqi, 10.2rem)", lineHeight: 0.84 }}>{data.visas.platformsCount}</div>
        <div className="font-editorial mt-[4%] text-[#1E1C17]" style={{ fontSize: "clamp(0.95rem, 4.4cqi, 1.52rem)", lineHeight: 1.24 }}>
          <p>platforms &amp; domains.</p><p className="text-[#1E1C17]/90">全链路系统交付</p>
        </div>
      </div>

      <div className="relative z-10 my-[2%] flex flex-1 items-center justify-center">
        <svg viewBox="0 0 384 166" className="h-auto w-full overflow-visible" role="img" aria-label="四层全链路平台架构示意图">
          <defs><filter id="plateShadow" x="-12%" y="-12%" width="124%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#6E5A14" floodOpacity="0.22" /></filter></defs>
          <g onMouseLeave={() => update(pinnedLayer)}>
            {[...layers].reverse().map((layer, revIdx) => {
              const idx = layers.length - 1 - revIdx, y = 36 + idx * 29, isHov = hovered === idx;
              const lift = hovered === null ? 0 : isHov ? -9 : idx < hovered ? -5 : 9;
              const fills = LAYER_FILLS[idx % LAYER_FILLS.length];
              return (
                <g key={layer.label} className={isActive ? "reveal-rise" : undefined} style={{ "--d": `${revIdx * 75}ms` } as RevealStyle}>
                  <g
                    className="pointer-events-none transition-all duration-250 ease-out"
                    style={{ transform: `translate3d(0, ${lift}px, 0)`, opacity: hovered === null || isHov ? 1 : 0.78 }}
                  >
                    <g filter={idx === layers.length - 1 ? "url(#plateShadow)" : undefined}>
                      <polygon points={`10,${y + 22} 106,${y + 22} 106,${y + 28} 10,${y + 28}`} fill={fills.left} stroke="#3B3629" strokeWidth="0.75" strokeLinejoin="round" />
                      <polygon points={`106,${y + 22} 162,${y} 162,${y + 6} 106,${y + 28}`} fill={fills.right} stroke="#3B3629" strokeWidth="0.75" strokeLinejoin="round" />
                      <polygon points={`10,${y + 22} 66,${y} 162,${y} 106,${y + 22}`} fill={isHov ? "#FFFFFF" : fills.top} stroke="#2E2A20" strokeWidth="0.85" strokeLinejoin="round" />
                    </g>
                    <text x="60" y={y + 14} fill="#4B4639" fontSize="7.5" fontFamily="'JetBrains Mono', monospace" fontWeight="600" opacity="0.72">0{idx + 1}</text>
                    <line x1="164" y1={y + 4} x2="178" y2={y + 4} stroke="#1E1C17" strokeWidth={isHov ? "1.2" : "0.7"} strokeOpacity={isHov ? "0.9" : "0.45"} />
                    <circle cx="178" cy={y + 4} r={isHov ? "2.1" : "1.5"} fill="#1B1A16" opacity={isHov ? "1" : "0.6"} />
                    <text x="185" y={y + 3} fill="#1B1A16" fontSize="9.2" fontWeight="700" fontFamily="'JetBrains Mono', 'Noto Sans SC', monospace" letterSpacing="0.03em">{layer.label}</text>
                    <text x="185" y={y + 14.5} fill="#3B3524" fontSize="7.5" fontFamily="'Noto Sans SC', sans-serif" opacity="0.86">{layer.sub}</text>
                  </g>
                  <rect
                    x="4" y={y - 2} width="376" height="29" fill="transparent" className="cursor-pointer"
                    role="button" tabIndex={0} aria-label={`${layer.label}: ${layer.sub}`} aria-pressed={pinnedLayer === idx}
                    onMouseEnter={() => update(idx)} onFocus={() => update(idx)} onBlur={() => update(pinnedLayer)}
                    onClick={(e) => { e.stopPropagation(); playMicroTick(); const n = pinnedLayer === idx ? null : idx; setPinnedLayer(n); update(n); }}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); playMicroTick(); const n = pinnedLayer === idx ? null : idx; setPinnedLayer(n); update(n); } }}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="relative z-10 flex items-baseline gap-[6%] pt-[2%]">
        <span className="font-display shrink-0 font-black tracking-[-0.02em] text-[#1B1A16]" style={{ fontSize: "clamp(1.6rem, 8.2cqi, 2.65rem)", lineHeight: 0.95 }}>{data.visas.footnoteMetric}</span>
        <p className="font-editorial max-w-[74%] text-[#1F1D17]" style={{ fontSize: "clamp(0.72rem, 2.9cqi, 0.96rem)", lineHeight: 1.38 }}>{data.visas.footnoteText}</p>
      </div>
    </div>
  );
}

export function Spread04Right({
  data, activeProjectId = null, onSelectProject, isActive = true, highlightedLayerIdx = null,
}: { data: ResumeData; activeProjectId?: string | null; onSelectProject: (id: string | null) => void; isActive?: boolean; highlightedLayerIdx?: number | null }) {
  const projects = data.visas.projects.slice(0, 4);
  const active = activeProjectId ? projects.find((p) => p.id === activeProjectId) ?? null : null;
  const matchIds = highlightedLayerIdx !== null ? (LAYER_PROJECTS[highlightedLayerIdx] ?? []) : null;

  if (active) {
    const pal = VISA_PALETTE[active.visaTone];
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[6.5%] pr-[10.5%] text-[#1C1B18]" style={PAPER_BG_STYLE}>
        <div key={active.id} className="reveal-rise relative z-10 flex h-full min-h-0 flex-col justify-between" style={{ "--d": "0ms" } as RevealStyle}>
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-dashed border-[#C9C3B4] pb-[clamp(6px,2cqi,10px)]">
            <span className="font-mono-mrz inline-flex items-center rounded-[3px] border px-2 py-[3px] font-semibold tracking-[0.1em] uppercase" style={{ backgroundColor: pal.bg, color: pal.ink, borderColor: pal.ring, fontSize: "clamp(0.48rem, 1.75cqi, 0.62rem)" }}>
              VISA · {active.visaCode}
            </span>
            <button type="button" onClick={(e) => { e.stopPropagation(); playCardSlide(false); onSelectProject(null); }} className="font-mono-mrz inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#BDB7A8] bg-[#FAF7F0]/85 px-2.5 py-[3px] font-medium text-[#2A2823] transition-colors hover:border-[#1B1A16] hover:bg-[#1B1A16] hover:text-[#F1EFE7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383]" style={{ fontSize: "clamp(0.48rem, 1.75cqi, 0.62rem)" }}>
              ← 全部签证
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-[clamp(7px,2.3cqi,12px)] overflow-y-auto py-[clamp(7px,2.4cqi,12px)] pr-0.5">
            <div>
              <div className="font-mono-mrz tracking-[0.08em] text-[#5B5850] uppercase" style={{ fontSize: "clamp(0.46rem, 1.65cqi, 0.58rem)" }}>{active.org} · {active.period}</div>
              <h3 className="font-editorial mt-0.5 font-semibold tracking-[-0.015em] text-[#1A1916]" style={{ fontSize: "clamp(1rem, 4.2cqi, 1.44rem)", lineHeight: 1.18 }}>{active.name}</h3>
              <p className="font-sans-cn mt-1 text-[#45423B]" style={{ fontSize: "clamp(0.58rem, 2.15cqi, 0.74rem)", lineHeight: 1.42 }}>{active.tagline}</p>
            </div>
            <div className="rounded-[4px] border border-[#DFD9CB] bg-[#FAF7F0] px-[clamp(8px,2.8cqi,12px)] py-[clamp(6px,2.2cqi,10px)]">
              <p className="font-sans-cn text-[#2A2823]" style={{ fontSize: "clamp(0.56rem, 2.05cqi, 0.71rem)", lineHeight: 1.5 }}>{active.summary}</p>
            </div>
            <div>
              <div className="font-mono-mrz mb-1.5 font-medium tracking-[0.12em] text-[#5B5850] uppercase" style={{ fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)" }}>KEY HIGHLIGHTS · 架构与交付亮点</div>
              <ul className="space-y-1.5">
                {active.highlights.slice(0, 3).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span aria-hidden="true" className="font-mono-mrz mt-[2px] inline-flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full text-[9px] font-bold" style={{ backgroundColor: pal.bg, color: pal.ink }}>✓</span>
                    <span className="font-sans-cn text-[#24221D]" style={{ fontSize: "clamp(0.55rem, 2cqi, 0.69rem)", lineHeight: 1.46 }}>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-mono-mrz mb-1.5 font-medium tracking-[0.12em] text-[#5B5850] uppercase" style={{ fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)" }}>TECH STACK</div>
              <div className="flex flex-wrap gap-1">
                {active.stack.map((t) => <span key={t} className="font-mono-mrz rounded-[3px] border border-[#D4CEC0] bg-[#EAE6DA]/75 px-1.5 py-[2px] text-[#2B2924]" style={{ fontSize: "clamp(0.45rem, 1.6cqi, 0.57rem)" }}>{t}</span>)}
              </div>
              {active.link && (
                <a href={active.link.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="font-mono-mrz mt-2 inline-flex items-center gap-1.5 rounded-[3px] bg-[#1B1A16] px-2.5 py-1 font-medium text-[#F1EFE7] transition-colors hover:bg-[#334383]" style={{ fontSize: "clamp(0.48rem, 1.75cqi, 0.62rem)" }}>
                  <span>{active.link.label}</span><span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1 border-t border-dashed border-[#C9C3B4] pt-[clamp(6px,2cqi,10px)]">
            {projects.map((p) => {
              const cur = p.id === active.id;
              return (
                <button
                  key={p.id} type="button" aria-pressed={cur}
                  onClick={(e) => { e.stopPropagation(); if (!cur) { playMicroTick(); onSelectProject(p.id); } }}
                  className={`font-mono-mrz cursor-pointer rounded-full border px-2 py-[3px] font-medium tracking-[0.04em] uppercase transition-colors ${cur ? "border-[#1B1A16] bg-[#1B1A16] text-[#F1EFE7]" : "border-[#CBC5B7] bg-[#FAF7F0]/80 text-[#3F3C35] hover:border-[#1B1A16]/55 hover:text-[#1B1A16]"}`}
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
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] pr-[10.5%] text-[#1C1B18]" style={PAPER_BG_STYLE}>
      <div className="relative z-10 pt-[2%]">
        <h2 className="font-editorial font-normal tracking-[-0.015em] text-[#1A1916]" style={{ fontSize: "clamp(1.35rem, 5.7cqi, 2.15rem)", lineHeight: 1.12 }}>Project Visas Collected</h2>
        <p className="font-mono-mrz mt-1.5 tracking-[0.13em] text-[#4E4C44] uppercase" style={{ fontSize: "clamp(0.52rem, 1.95cqi, 0.68rem)" }}>核心代表项目签证 · 点击展开完整档案</p>
      </div>

      <div className="relative z-10 my-[4.5%] flex flex-1 flex-col justify-between rounded-[4px] border border-dashed border-[#C7C2B5] px-[5%] py-[5.5%]">
        <div className="grid flex-1 grid-cols-2 gap-[clamp(8px,3cqi,16px)]">
          {projects.map((p, idx) => {
            const pal = VISA_PALETTE[p.visaTone], match = matchIds !== null && matchIds.includes(p.id), dim = matchIds !== null && !match;
            return (
              <div key={p.id} className={`flex min-h-0 ${isActive ? "reveal-stamp" : ""}`} style={{ "--d": `${idx * 70}ms` } as RevealStyle}>
                <button
                  type="button" aria-label={`在当前页展开项目档案：${p.name}`}
                  onClick={(e) => { e.stopPropagation(); playCardSlide(true); onSelectProject(p.id); }}
                  className={`group relative flex min-h-0 flex-1 cursor-pointer flex-col justify-between px-[9%] py-[8%] text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383] active:translate-y-0 ${match ? "-translate-y-0.5 ring-2 ring-[#334383]/85" : dim ? "opacity-70" : ""}`}
                  style={{ backgroundColor: pal.bg, color: pal.ink, backgroundImage: STAMP_PERF_BG, backgroundSize: "10px 6px, 10px 6px, 6px 10px, 6px 10px", backgroundPosition: "top left, bottom left, top left, top right", backgroundRepeat: "repeat-x, repeat-x, repeat-y, repeat-y", boxShadow: match ? "0 8px 18px -8px rgba(51,67,131,0.38)" : undefined }}
                >
                  <span aria-hidden="true" className={`pointer-events-none absolute inset-[5px] transition-all duration-200 ${match ? "border-[1.5px]" : "border group-hover:border-current/40"}`} style={{ borderColor: match ? "#334383" : pal.ring }} />
                  <div className="relative z-10 flex items-center justify-between gap-1">
                    <span className="font-mono-mrz truncate font-medium tracking-[0.1em] uppercase" style={{ color: pal.muted, fontSize: "clamp(0.46rem, 1.7cqi, 0.6rem)" }}>VISA · {p.visaCode}</span>
                    <span aria-hidden="true" className="font-mono-mrz text-[10px] opacity-40 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-90" style={{ color: pal.ink }}>↗</span>
                  </div>
                  <div className="relative z-10 my-auto py-1">
                    <div className="font-display font-bold tracking-[0.01em] uppercase" style={{ fontSize: "clamp(0.84rem, 3.6cqi, 1.32rem)", lineHeight: 1.04 }}>{p.visaTitle}</div>
                    <div className="font-mono-mrz mt-1 truncate" style={{ color: pal.muted, fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)" }}>{p.org} · {p.period}</div>
                  </div>
                  <div className="font-mono-mrz relative z-10 line-clamp-2 tracking-[0.05em] uppercase" style={{ color: pal.muted, fontSize: "clamp(0.46rem, 1.65cqi, 0.58rem)", lineHeight: 1.25 }}>{p.visaSubtitle}</div>
                </button>
              </div>
            );
          })}
        </div>
        <p className="font-editorial mt-[5.5%] text-center text-[#3A3832]" style={{ fontSize: "clamp(0.66rem, 2.45cqi, 0.84rem)", lineHeight: 1.4 }}>点击任意签证章，在当前页展开完整项目档案。</p>
      </div>
    </div>
  );
}
