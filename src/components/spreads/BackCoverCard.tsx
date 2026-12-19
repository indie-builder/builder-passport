import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { PassportState, ResumeData } from "../../data/resume";
import { playCardSlide, playMicroTick } from "../../lib/sounds";
import { CY_MONOGRAM_PATHS, PASSPORT_STAGE_VARS, prefersReducedMotion, type RevealStyle } from "../../lib/visuals";

const MAGNETIC_R = 42, COLS = 27, ROWS = 13;

const CY_DOT_PATTERN = [
  "...........................",
  "....1111111.....111...111..",
  "...111111111....111...111..",
  "...111...111.....111.111...",
  "...111............11111....",
  "...111.............111.....",
  "...111.............111.....",
  "...111.............111.....",
  "...111...111.......111.....",
  "...111111111.......111.....",
  "....1111111........111.....",
  "...........................",
  "...........................",
] as const;

function halftoneRadius(col: number, row: number): number {
  if (CY_DOT_PATTERN[row]?.[col] === "1") return 2.9;
  const dist = Math.hypot((col - 13) / 13, (row - 5.8) / 6.2);
  return dist < 1.15 ? 0.98 : 0.72;
}

export function BackCover({ data, onReopen }: { data: ResumeData; onReopen: () => void }) {
  return (
    <button
      type="button" onClick={(e) => { e.stopPropagation(); onReopen(); }}
      aria-label={`重新翻开 ${data.identity.nameEn} 个人工程护照`}
      className="group relative flex h-full w-full cursor-pointer flex-col items-center justify-between overflow-hidden rounded-l-[18px] rounded-r-[3px] bg-[#334383] p-[8%] text-center select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
      style={{ containerType: "inline-size", backgroundImage: "var(--leather-texture), linear-gradient(135deg, #3D4F98 0%, #2B3972 62%, #232F60 100%)", backgroundSize: "110px 110px, cover", boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.16), inset -4px 0 12px rgba(10,16,42,0.42)" }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-45" style={{ background: "radial-gradient(circle at 22% 18%, rgba(145,165,255,0.25), transparent 54%), linear-gradient(90deg, transparent 84%, rgba(12,18,46,0.35) 100%)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-[7.5%] w-[6px]" style={{ background: "linear-gradient(90deg, rgba(16,22,54,0.55) 0%, rgba(18,25,60,0.72) 45%, rgba(140,158,232,0.2) 100%)" }} />
      <div className="relative z-10 h-5" />
      <div className="relative z-10 flex flex-col items-center justify-center transition-transform duration-300 group-hover:scale-[1.03]">
        <svg viewBox="0 0 96 96" className="h-[clamp(66px,26cqi,108px)] w-[clamp(66px,26cqi,108px)]" aria-hidden="true">
          <circle cx="48" cy="48" r="41" fill="none" stroke="rgba(162,178,245,0.14)" strokeWidth="1.2" transform="translate(0.9, 1.1)" />
          <circle cx="48" cy="48" r="41" fill="none" stroke="rgba(15,21,50,0.48)" strokeWidth="1.4" />
          <g transform="translate(1.1, 1.3)" fill="rgba(162,178,245,0.16)">
            {CY_MONOGRAM_PATHS.map((d) => <path key={`hi-${d}`} d={d} />)}
          </g>
          <g fill="#222D5E" opacity="0.9">
            {CY_MONOGRAM_PATHS.map((d) => <path key={`fg-${d}`} d={d} />)}
          </g>
          <g fill="none" stroke="rgba(12,18,44,0.52)" strokeWidth="0.9" transform="translate(-0.5, -0.5)">
            {CY_MONOGRAM_PATHS.map((d) => <path key={`lo-${d}`} d={d} />)}
          </g>
        </svg>
      </div>
      <div className="relative z-10 flex flex-col items-center gap-1 pb-[1%]">
        <span className="font-mono-mrz font-medium tracking-[0.26em] text-[#D0D8F5]/82 uppercase drop-shadow-[0_1px_1px_rgba(12,18,46,0.55)] transition-colors group-hover:text-[#EFF3FF]" style={{ fontSize: "clamp(0.48rem, 1.9cqi, 0.66rem)" }}>CHEN YUAN · BUILDER PASSPORT</span>
        <span className="font-mono-mrz tracking-[0.14em] text-[#C8D2F5]/0 transition-all duration-200 group-hover:text-[#C8D2F5]/55" style={{ fontSize: "clamp(0.42rem, 1.55cqi, 0.54rem)" }}>点击重新翻开护照</span>
      </div>
    </button>
  );
}

export function CompanionCard({ data, onJump, isActive = true }: { data: ResumeData; onJump: (s: PassportState) => void; isActive?: boolean }) {
  const [qaIdx, setQaIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const quickQAs = data.contact.quickQAs.slice(0, 3);
  const activeQa = qaIdx !== null ? quickQAs[qaIdx] : null;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const circleRefs = useRef<(SVGCircleElement | null)[]>([]);
  const activeDotsRef = useRef<Set<number>>(new Set());
  const rectRef = useRef<DOMRect | null>(null);
  const ptrRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef(0);

  const resetDots = () => {
    cancelAnimationFrame(rafRef.current); rafRef.current = 0; ptrRef.current = null;
    for (const i of activeDotsRef.current) { const el = circleRefs.current[i]; if (el) { el.style.transform = ""; el.style.fill = ""; } }
    activeDotsRef.current.clear();
  };

  useEffect(() => () => { cancelAnimationFrame(rafRef.current); if (copyTimer.current !== null) window.clearTimeout(copyTimer.current); }, []);

  const copyLink = () => {
    playMicroTick();
    if (typeof window === "undefined") return;
    void navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => { setCopied(false); copyTimer.current = null; }, 1800);
  };

  const flushRipple = () => {
    rafRef.current = 0;
    const pt = ptrRef.current; if (!pt) return;
    const next = new Set<number>();
    for (let c = 0; c < COLS; c++) {
      const dx = 5 + c * 10 - pt.x;
      if (Math.abs(dx) > MAGNETIC_R) continue;
      for (let r = 0; r < ROWS; r++) {
        const dist = Math.hypot(dx, 5 + r * 10 - pt.y);
        if (dist >= MAGNETIC_R) continue;
        const idx = c * ROWS + r, el = circleRefs.current[idx];
        if (!el) continue;
        const inf = Math.cos((dist / MAGNETIC_R) * (Math.PI / 2));
        el.style.transform = `scale(${(1 + 0.45 * inf).toFixed(3)})`;
        el.style.fill = inf > 0.18 ? "#394A8F" : "";
        next.add(idx);
      }
    }
    for (const i of activeDotsRef.current) { if (!next.has(i)) { const el = circleRefs.current[i]; if (el) { el.style.transform = ""; el.style.fill = ""; } } }
    activeDotsRef.current = next;
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (prefersReducedMotion()) return;
    const rect = (rectRef.current ??= svgRef.current?.getBoundingClientRect() ?? null);
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    ptrRef.current = { x: ((e.clientX - rect.left) / rect.width) * 270, y: ((e.clientY - rect.top) / rect.height) * 130 };
    if (!rafRef.current) rafRef.current = requestAnimationFrame(flushRipple);
  };

  const rows = data.links.rows;
  const githubUrl = rows.find((r) => r.url.toLowerCase().includes("github"))?.url ?? `https://github.com/${data.identity.handle.replace(/^@/, "")}`;
  const portfolioUrl = rows.find((r) => r.id === "portfolio" || r.url.toLowerCase().includes("portfolio"))?.url;
  const yuqueUrl = rows.find((r) => r.url.toLowerCase().includes("yuque") || r.title.includes("语雀"))?.url ?? "https://www.yuque.com";

  return (
    <aside className="relative flex h-full w-full flex-col justify-between bg-[#EFE3CE] p-[7.5%] text-[#171614]" style={{ containerType: "inline-size" }} aria-label="联系与快速问答卡片">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-sans-cn max-w-[60%] font-semibold tracking-[-0.02em] text-[#171614]" style={{ fontSize: "clamp(1.02rem, 4.7cqi, 1.52rem)", lineHeight: 1.16 }}>{data.contact.cardTitle}</h2>
        <div className="shrink-0 text-right">
          <div className="font-sans-cn font-semibold tracking-[-0.015em] text-[#171614]" style={{ fontSize: "clamp(0.84rem, 3.6cqi, 1.18rem)", lineHeight: 1.16 }}>{data.contact.cardRightTop}</div>
          <div className="font-mono-mrz font-medium text-[#171614]/80" style={{ fontSize: "clamp(0.8rem, 3.4cqi, 1.12rem)", lineHeight: 1.18 }}>{data.contact.cardRightBottom}</div>
        </div>
      </div>

      <div className="relative my-[3%] flex-1 min-h-0">
        <div aria-hidden={activeQa !== null} className={`absolute inset-0 flex items-center justify-center transition-all duration-200 ${activeQa === null ? "opacity-100 scale-100" : "pointer-events-none opacity-0 scale-[0.97]"}`}>
          <svg
            ref={svgRef} viewBox="0 0 270 130" className="h-auto max-h-full w-full max-w-[94%] cursor-crosshair" role="img" aria-label="点阵半调图形插画"
            onPointerEnter={() => { if (!prefersReducedMotion()) rectRef.current = svgRef.current?.getBoundingClientRect() ?? null; }}
            onPointerMove={onMove} onPointerLeave={() => { rectRef.current = null; resetDots(); }}
          >
            {Array.from({ length: COLS }, (_, col) => (
              <g key={col} className={isActive ? "reveal-rise" : undefined} style={{ "--d": `${col * 16}ms` } as RevealStyle}>
                {Array.from({ length: ROWS }, (_, row) => {
                  const r = halftoneRadius(col, row), idx = col * ROWS + row;
                  return <circle key={row} ref={(n) => { circleRefs.current[idx] = n; }} cx={5 + col * 10} cy={5 + row * 10} r={r} fill="#171614" opacity={r > 1.3 ? 0.96 : 0.62} style={{ transformBox: "fill-box", transformOrigin: "center", transition: "transform 160ms ease-out, fill 160ms ease-out" }} />;
                })}
              </g>
            ))}
          </svg>
        </div>

        <div aria-live="polite" className={`absolute inset-0 flex flex-col justify-between rounded-[3px] border border-dashed border-[#171614]/25 bg-[#F6EFE1] p-[5.5%] transition-all duration-200 ${activeQa !== null ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-1.5"}`}>
          {activeQa && qaIdx !== null && (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-[#171614]/12 pb-2">
                <span className="font-mono-mrz inline-flex items-center rounded-[2px] bg-[#171614] px-1.5 py-0.5 font-semibold tracking-[0.08em] text-[#F5EFE2]" style={{ fontSize: "clamp(0.48rem, 1.8cqi, 0.62rem)" }}>Q{qaIdx + 1}</span>
                <button type="button" onClick={(e) => { e.stopPropagation(); playCardSlide(false); setQaIdx(null); }} className="font-mono-mrz cursor-pointer text-[#524B3E] transition-colors hover:text-[#171614]" style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}>← 返回插画</button>
              </div>
              <div className="my-auto overflow-y-auto py-2">
                <h3 className="font-sans-cn font-semibold text-[#171614]" style={{ fontSize: "clamp(0.68rem, 2.55cqi, 0.86rem)", lineHeight: 1.32 }}>{activeQa.question}</h3>
                <p className="font-sans-cn mt-2 text-[#2D2922]" style={{ fontSize: "clamp(0.58rem, 2.15cqi, 0.74rem)", lineHeight: 1.56 }}>{activeQa.answer}</p>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mb-[3.5%] flex flex-wrap gap-1.5">
        {quickQAs.map((qa, idx) => {
          const sel = qaIdx === idx;
          return (
            <button
              key={qa.question} type="button" aria-pressed={sel}
              onClick={(e) => { e.stopPropagation(); const n = sel ? null : idx; playCardSlide(n !== null); setQaIdx(n); }}
              className="cursor-pointer rounded-full border px-2.5 py-1 text-left transition-colors"
              style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)", borderColor: sel ? "#171614" : "rgba(23,22,20,0.22)", backgroundColor: sel ? "#171614" : "rgba(255,252,245,0.45)", color: sel ? "#F5EFE2" : "#1D1B17" }}
            >
              {qa.question}
            </button>
          );
        })}
      </div>

      <div>
        <a href={data.contact.ctaUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="group flex w-full items-center justify-between bg-[#151513] px-4 py-[clamp(9px,2.8cqi,14px)] text-[#F5EFE2] transition-colors hover:bg-[#272621]" style={{ fontSize: "clamp(0.7rem, 2.65cqi, 0.88rem)" }}>
          <span className="font-medium tracking-[0.01em]">{data.contact.ctaLabel}</span>
          <span aria-hidden="true" className="font-mono-mrz transition-transform duration-200 group-hover:translate-x-1">→</span>
        </a>
        <div className="font-mono-mrz mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[#524B3E]" style={{ fontSize: "clamp(0.52rem, 1.95cqi, 0.66rem)" }}>
          <div className="flex items-center gap-2">
            <a href={githubUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="hover:text-[#171614] hover:underline underline-offset-2">GitHub</a>
            <span aria-hidden="true" className="opacity-35">·</span>
            {portfolioUrl ? (
              <a href={portfolioUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="hover:text-[#171614] hover:underline underline-offset-2">作品集</a>
            ) : (
              <button type="button" onClick={(e) => { e.stopPropagation(); onJump(4); }} className="cursor-pointer hover:text-[#171614] hover:underline underline-offset-2">作品集</button>
            )}
            <span aria-hidden="true" className="opacity-35">·</span>
            <a href={yuqueUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="hover:text-[#171614] hover:underline underline-offset-2">语雀</a>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={(e) => { e.stopPropagation(); playMicroTick(); window.print(); }} className="cursor-pointer hover:text-[#171614] hover:underline underline-offset-2">保存 PDF</button>
            <span aria-hidden="true" className="opacity-35">·</span>
            <button type="button" onClick={(e) => { e.stopPropagation(); copyLink(); }} className="cursor-pointer hover:text-[#171614] hover:underline underline-offset-2">{copied ? "已复制 ✓" : "复制链接"}</button>
            <span aria-hidden="true" className="opacity-35">·</span>
            <button type="button" onClick={(e) => { e.stopPropagation(); onJump(0); }} className="cursor-pointer hover:text-[#171614] hover:underline underline-offset-2">重翻护照 ↺</button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function CompanionCardStage({ visible, data, onJump }: { visible: boolean; data: ResumeData; onJump: (s: PassportState) => void }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-34 flex items-center justify-center overflow-hidden" style={PASSPORT_STAGE_VARS} inert={!visible} aria-hidden={!visible}>
      <div className="relative" style={{ width: "calc(var(--page-w) * 2)", height: "var(--page-h)" }}>
        <div
          className={`absolute inset-x-4 top-[14%] bottom-[8%] mx-auto max-w-[420px] shadow-[0_20px_50px_rgba(10,18,14,0.45)] transition-all duration-650 ease-out lg:inset-x-auto lg:top-[6%] lg:bottom-[6%] lg:left-[53%] lg:mx-0 lg:w-[45.5%] lg:max-w-none lg:shadow-none ${visible ? "pointer-events-auto translate-x-0 scale-100 opacity-100" : "pointer-events-none translate-x-8 scale-[0.97] opacity-0"}`}
          style={{ transitionDelay: visible ? "180ms" : "0ms" }}
        >
          <CompanionCard data={data} isActive={visible} onJump={onJump} />
        </div>
      </div>
    </div>
  );
}
