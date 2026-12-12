import { useEffect, useMemo, useRef, useState } from "react";
import type { ResumeData } from "../../data/resume";
import { playMicroTick, playScanChime, playShutterClick } from "../../lib/sounds";
import {
  PORTRAIT_GLYPHS, PORTRAIT_LABELS, STAMP_ROTATIONS, STAMP_TONE_STYLES, useRollUp, type RevealStyle,
} from "../../lib/visuals";

const PORTRAIT_GLYPH_SETS = PORTRAIT_GLYPHS.map((bm) => {
  const cell = 3.1, sx = 60 - (bm[0].length * cell) / 2, sy = 52 - (bm.length * cell) / 2;
  const pts: { x: number; y: number }[] = [];
  bm.forEach((row, r) => Array.from(row).forEach((ch, c) => { if (ch === "1") pts.push({ x: sx + c * cell, y: sy + r * cell }); }));
  return pts;
});

const PORTRAIT_DOTS = (() => {
  const scatter: { x: number; y: number; s: number; o: number }[] = [];
  const solid: { x: number; y: number; s: number }[] = [];
  const h = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  for (let y = 4; y <= 140; y += 3) {
    for (let x = 4; x <= 116; x += 3) {
      const dh = Math.hypot(x - 60, y - 52), ds = Math.hypot((x - 60) / 46, (y - 138) / 47);
      if (dh <= 25) {
        const er = dh / 25;
        if (er < 0.88 || h(x, y) > (er - 0.88) * 6.5) solid.push({ x, y, s: 2.6 });
      } else if (ds <= 1 && y >= 92) {
        if (ds < 0.9 || h(x, y) > (ds - 0.9) * 7) solid.push({ x, y, s: 2.65 });
      } else {
        const prob = Math.max(0.03, 0.34 * Math.exp(-Math.min(dh - 25, Math.max(0, (ds - 1) * 46)) / 28));
        if (h(x, y) < prob) scatter.push({ x, y, s: h(y, x) > 0.7 ? 1.85 : 1.35, o: 0.78 });
      }
    }
  }
  return { scatter, solid };
})();

const LEGEND = [
  ["#2E418C", "PLUS"], ["#C54E49", "红星"], ["#96721A", "喜马拉雅"], ["#24755D", "PayerMax"],
] as const;

export function Spread01Left({ data, isActive = true }: { data: ResumeData; isActive?: boolean }) {
  const { identity } = data;
  const years = useRollUp(identity.yearsCount, isActive, 420);
  const companies = useRollUp(identity.companiesCount, isActive, 420);
  const [portraitMode, setPortraitMode] = useState(0);
  const [shutterKey, setShutterKey] = useState(0);
  const [scanKey, setScanKey] = useState(0);
  const [mrzVerified, setMrzVerified] = useState(false);
  const mrzTimer = useRef<number | null>(null);

  useEffect(() => () => { if (mrzTimer.current !== null) window.clearTimeout(mrzTimer.current); }, []);

  const cyclePortrait = () => { playShutterClick(); setPortraitMode((p) => (p + 1) % PORTRAIT_GLYPH_SETS.length); setShutterKey((k) => k + 1); };
  const scanMrz = () => {
    playScanChime(); setScanKey((k) => k + 1); setMrzVerified(true);
    if (mrzTimer.current !== null) window.clearTimeout(mrzTimer.current);
    mrzTimer.current = window.setTimeout(() => { setMrzVerified(false); mrzTimer.current = null; }, 2600);
  };

  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] p-[7%] text-[#171717]">
      <div className="flex items-center gap-2.5">
        <span className="font-mono-mrz inline-flex items-center rounded-full bg-[#171717] px-2.5 py-[3px] text-[clamp(8.5px,0.72vw,10.5px)] font-semibold tracking-[0.08em] text-[#F1EFE7]">№ 01</span>
        <span className="font-mono-mrz text-[clamp(8.5px,0.75vw,10.5px)] font-medium tracking-[0.14em] text-[#171717]/80 uppercase">IDENTITY · 个人档案</span>
      </div>

      <div className="mt-[3%] grid grid-cols-[1.15fr_0.85fr] items-start gap-[7%]">
        <div className="relative pr-[7px] pb-[7px]">
          <div aria-hidden="true" className="absolute top-[7px] right-0 bottom-0 left-[7px] bg-[#EA7773]" />
          <button
            type="button" onClick={(e) => { e.stopPropagation(); cyclePortrait(); }}
            aria-label={`切换证件照样式（当前 ${PORTRAIT_LABELS[portraitMode]} ${portraitMode + 1}/3）`}
            className="group/portrait relative block aspect-[5/6] w-full cursor-pointer overflow-hidden bg-[#F7F6F1] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
          >
            <svg viewBox="0 0 120 144" className="h-full w-full" role="img" aria-label={`${identity.nameZh} 点阵肖像印记`}>
              <g fill="#4C5BE5">
                {PORTRAIT_DOTS.scatter.map((d, i) => <rect key={i} x={d.x} y={d.y} width={d.s} height={d.s} fillOpacity={d.o} />)}
                {PORTRAIT_DOTS.solid.map((d, i) => <rect key={i} x={d.x} y={d.y} width={d.s} height={d.s} rx="0.4" />)}
              </g>
              <g fill="#F7F6F1">
                {PORTRAIT_GLYPH_SETS[portraitMode].map((p, i) => <rect key={`${portraitMode}-${i}`} x={p.x} y={p.y} width={3.15} height={3.15} />)}
                <path d="M77 118 L78.6 121.4 L82 123 L78.6 124.6 L77 128 L75.4 124.6 L72 123 L75.4 121.4 Z" />
                <circle cx="85" cy="123" r="1.15" /><circle cx="69" cy="123" r="1.15" />
              </g>
              <g stroke="#4C5BE5" strokeWidth="2.2" fill="none" strokeLinecap="square">
                <path d="M8 17 V8 H17 M103 8 H112 V17 M8 127 V136 H17 M103 136 H112 V127" />
              </g>
            </svg>
            {shutterKey > 0 && <span key={shutterKey} aria-hidden="true" className="shutter-flash pointer-events-none absolute inset-0 bg-white/90" />}
            <span className="font-mono-mrz pointer-events-none absolute inset-x-1.5 bottom-1.5 rounded-[3px] bg-[#171717]/78 px-1.5 py-[2px] text-center text-[clamp(7px,0.58vw,8.5px)] tracking-[0.04em] text-[#F1EFE7] opacity-0 transition-opacity duration-200 group-hover/portrait:opacity-100">
              点击换证件照 {portraitMode + 1}/3
            </span>
          </button>
        </div>

        <div className="flex flex-col pt-1">
          <div className="pb-[11%]">
            <div className="font-mono-mrz text-[clamp(8px,0.7vw,10px)] font-medium tracking-[0.12em] text-[#171717]/60 uppercase">YEARS IN ENGINEERING</div>
            <div className="font-display mt-1 font-bold leading-none text-[#4C5BE5] tabular-nums" style={{ fontSize: "clamp(1.7rem, 2.8vw, 2.5rem)" }}>{years}+</div>
          </div>
          <div className="border-t border-[#171717]/15 py-[11%]">
            <div className="font-mono-mrz text-[clamp(8px,0.7vw,10px)] font-medium tracking-[0.12em] text-[#171717]/60 uppercase">COMPANIES</div>
            <div className="font-display mt-1 font-bold leading-none text-[#171717] tabular-nums" style={{ fontSize: "clamp(1.7rem, 2.8vw, 2.5rem)" }}>{companies}</div>
          </div>
          <div className="font-mono-mrz border-t border-[#171717]/15 pt-[10%] text-[clamp(8px,0.68vw,9.5px)] tracking-[0.08em] text-[#171717]/55">
            <div>{identity.sinceYear} — {identity.currentYear}</div>
            <div className="mt-0.5 text-[#4C5BE5]/85">{identity.handle.startsWith("@") ? identity.handle : `@${identity.handle}`}</div>
          </div>
        </div>
      </div>

      <div className="my-[2%]">
        <h2 className="font-display leading-[0.94] font-black tracking-[0.02em] text-[#4C5BE5] uppercase" style={{ fontSize: "clamp(2.15rem, 4.4vw, 3.85rem)", textShadow: "2.5px 2.5px 0 #EA7773" }}>
          {identity.nameEn}
        </h2>
        <div className="font-editorial mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[clamp(11px,0.98vw,13.5px)] font-semibold text-[#171717]">
          <span>{identity.nameZh}</span><span className="text-[#171717]/35">·</span><span className="font-medium text-[#171717]/85">{identity.title}</span>
        </div>
        {identity.bioParagraphs[0] && (
          <p className="font-sans-cn mt-1.5 line-clamp-2 text-[clamp(10px,0.82vw,12px)] leading-[1.55] text-[#171717]/72">{identity.bioParagraphs[0]}</p>
        )}
      </div>

      <button
        type="button" onClick={(e) => { e.stopPropagation(); scanMrz(); }} title="点击扫描护照机读码 MRZ" aria-label="扫描护照机读码 MRZ"
        className="group/mrz relative w-full cursor-pointer overflow-hidden rounded-[3px] border border-[#171717]/[0.08] bg-[#E5E1D6]/85 px-[3.5%] py-[2.8%] text-left shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:border-[#4C5BE5]/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
      >
        <div className={`font-mono-mrz overflow-hidden text-[clamp(7.5px,0.7vw,10.5px)] leading-[1.65] tracking-[0.11em] whitespace-nowrap transition-opacity duration-200 ${mrzVerified ? "text-[#4C5BE5]/30" : "text-[#171717]/75"}`}>
          <div className="truncate">{identity.mrzLine1}</div>
          <div className="truncate">{identity.mrzLine2}</div>
        </div>
        {scanKey > 0 && <span key={`beam-${scanKey}`} aria-hidden="true" className="mrz-scan-beam pointer-events-none absolute inset-0" />}
        {mrzVerified && (
          <span key={`v-${scanKey}`} style={{ "--d": "340ms" } as RevealStyle} className="reveal-stamp font-mono-mrz pointer-events-none absolute inset-0 flex items-center justify-center bg-[#E5E1D6]/88 text-[clamp(8px,0.72vw,10px)] font-bold tracking-[0.14em] text-[#4C5BE5] uppercase">
            <span className="rounded-[2px] border border-[#4C5BE5]/60 bg-[#F7F6F1]/90 px-2 py-[2px]">PASSPORT VERIFIED · READY TO BUILD</span>
          </span>
        )}
      </button>
    </div>
  );
}

export function Spread01Right({ data, isActive = true }: { data: ResumeData; isActive?: boolean }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const selected = hovered ?? pinned;
  const activeStamp = useMemo(() => (selected !== null ? data.yearStamps[selected] ?? null : null), [data.yearStamps, selected]);

  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] py-[7%] pr-[10.5%] pl-[7%] text-[#171717]">
      <div className="pt-[2%]">
        <h2 className="font-display leading-[0.98] font-black tracking-[0.01em] text-[#171717] uppercase" style={{ fontSize: "clamp(1.65rem, 3.05vw, 2.7rem)" }}>12 YEARS, STAMPED</h2>
        <p className="font-editorial mt-2 text-[clamp(11.5px,1.02vw,14.5px)] leading-[1.45] text-[#171717]/80">{data.identity.tagline}</p>
      </div>

      <div className="my-auto grid grid-cols-4 gap-x-[3.5%] gap-y-[6%] py-[2%]" onMouseLeave={() => setHovered(null)}>
        {data.yearStamps.slice(0, 12).map((stamp, idx) => {
          const tone = STAMP_TONE_STYLES[stamp.tone];
          const rot = STAMP_ROTATIONS[idx % STAMP_ROTATIONS.length];
          const isSel = selected === idx;
          return (
            <div
              key={`${stamp.year}-${idx}`}
              onMouseEnter={() => setHovered(idx)}
              className={isActive ? "reveal-stamp" : undefined}
              style={{ "--d": `${idx * 32}ms` } as RevealStyle}
            >
              <button
                type="button" onFocus={() => setHovered(idx)}
                onClick={(e) => { e.stopPropagation(); playMicroTick(); setPinned((p) => (p === idx ? null : idx)); }}
                aria-pressed={pinned === idx} aria-label={`${stamp.year} ${stamp.company}: ${stamp.label}`}
                style={{ transform: `rotate(${isSel ? 0 : rot}deg) scale(${isSel ? 1.07 : 1})`, color: tone.ink, backgroundColor: isSel ? tone.activeBg : tone.wash, borderColor: isSel ? tone.ink : tone.border }}
                className="group relative mx-auto flex aspect-square w-full max-w-[78px] cursor-pointer flex-col items-center justify-center rounded-full border border-dashed p-1 text-center transition-[transform,background-color,border-color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-[3.5px] rounded-full border" style={{ borderColor: isSel ? tone.ink : tone.border, opacity: isSel ? 0.55 : 0.35 }} />
                <span className="font-display relative leading-none font-bold tracking-[0.03em]" style={{ fontSize: "clamp(12px, 1.25vw, 17px)" }}>{stamp.year}</span>
                <span className="font-mono-mrz relative mt-[3px] max-w-[92%] truncate text-[clamp(6.5px,0.56vw,8.5px)] font-medium tracking-[0.02em] opacity-85">{stamp.label}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="h-[68px] shrink-0 max-w-[68%] overflow-hidden border-t border-[#171717]/12 pt-2.5">
        {activeStamp ? (
          <div className="space-y-0.5">
            <div className="font-mono-mrz flex items-center gap-1.5 text-[clamp(8.5px,0.72vw,10.5px)] font-semibold tracking-[0.06em]">
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAMP_TONE_STYLES[activeStamp.tone].ink }} />
              <span style={{ color: STAMP_TONE_STYLES[activeStamp.tone].ink }}>{activeStamp.year}</span>
              <span className="text-[#171717]/35">·</span>
              <span className="truncate text-[#171717]/80">{activeStamp.company}</span>
            </div>
            <p className="font-sans-cn line-clamp-2 text-[clamp(10px,0.82vw,12px)] leading-[1.45] text-[#171717]/80">{activeStamp.detail}</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="font-mono-mrz text-[clamp(8px,0.68vw,10px)] leading-[1.45] tracking-[0.04em] text-[#171717]/55">悬停或点击任意年份印章，查看里程碑</p>
            <div className="font-mono-mrz flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[clamp(7.5px,0.62vw,9px)] text-[#171717]/60">
              {LEGEND.map(([color, name]) => (
                <span key={name} className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />{name}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
