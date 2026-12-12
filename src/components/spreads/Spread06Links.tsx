import { useState } from "react";
import type { ResumeData } from "../../data/resume";
import { playStampThunk } from "../../lib/sounds";
import {
  buildScallopedSealPath, clamp, COLLECTIBLE_STAMPS, PILL_STYLES, VISITOR_STAMP_ANGLES, type RevealStyle,
} from "../../lib/visuals";

const GOLD_SEAL_PATH = buildScallopedSealPath(64, 64, 38, 60, 54.5);
const PAPER_STYLE = { containerType: "inline-size", backgroundImage: "var(--paper-texture)", backgroundSize: "240px 240px" } as const;

type PlacedStamp = { id: number; xPct: number; yPct: number; variant: number; angle: number };

export function Spread06Left({ data, isActive = true }: { data: ResumeData; isActive?: boolean }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] text-[#1C1B18]" style={PAPER_STYLE}>
      <div className="relative z-10 flex items-center gap-2.5">
        <span className="font-mono-mrz inline-flex items-center rounded-full bg-[#1B1A16] px-2.5 py-[3px] font-semibold tracking-[0.08em] text-[#F1EFE7]" style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}>№ 06</span>
        <span className="font-mono-mrz font-medium tracking-[0.14em] text-[#4E4C44] uppercase" style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}>EXIT 2026 · 入口与戳记</span>
      </div>

      <h2 className="font-editorial relative z-10 mt-[3%] font-normal tracking-[-0.015em] text-[#1A1916]" style={{ fontSize: "clamp(1.25rem, 5.2cqi, 1.95rem)", lineHeight: 1.15 }}>
        <span className="block">Explore my work,</span><span className="block">across the web.</span>
      </h2>

      <div className="relative z-10 mt-[5%] flex flex-1 flex-col justify-center">
        {data.links.rows.map((row, idx) => {
          const pill = PILL_STYLES[row.pillTone];
          return (
            <a
              key={row.id} href={row.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
              className={`group flex flex-col justify-center border-t border-[#C9C4B7] py-[clamp(9px,3.2cqi,17px)] transition-colors hover:bg-[#E7E3D7]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383] ${isActive ? "reveal-rise" : ""}`}
              style={{ "--d": `${idx * 55}ms` } as RevealStyle}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <span className="font-display shrink-0 font-light tracking-[-0.03em] text-[#1B1A17]" style={{ fontSize: "clamp(1.7rem, 8.2cqi, 3.1rem)", lineHeight: 0.92 }}>{row.metric}</span>
                  <span className="font-sans-cn truncate font-medium text-[#2A2823]" style={{ fontSize: "clamp(0.68rem, 2.5cqi, 0.88rem)" }}>{row.title}</span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-[clamp(9px,3cqi,14px)] py-[clamp(3px,1.1cqi,5px)] font-medium whitespace-nowrap transition-transform duration-200 group-hover:translate-x-0.5" style={{ backgroundColor: pill.bg, color: pill.text, fontSize: "clamp(0.56rem, 2.05cqi, 0.74rem)" }}>
                  <span>{row.pillLabel}</span><span aria-hidden="true" className="text-[0.85em] opacity-80">↗</span>
                </span>
              </div>
              <p className="font-mono-mrz mt-1 truncate text-[#5D5A52]" style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.65rem)" }}>{row.subtitle}</p>
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function Spread06Right({ data, isActive = true }: { data: ResumeData; isActive?: boolean }) {
  const [stamps, setStamps] = useState<PlacedStamp[]>([]);
  const [count, setCount] = useState(0);
  const now = new Date();
  const stampDate = `${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;

  const placeStamp = (xPct: number, yPct: number) => {
    playStampThunk();
    const id = count + 1;
    setCount(id);
    const next: PlacedStamp = {
      id, xPct: clamp(xPct, 18, 82), yPct: clamp(yPct, 22, 78),
      variant: count % COLLECTIBLE_STAMPS.length,
      angle: VISITOR_STAMP_ANGLES[count % VISITOR_STAMP_ANGLES.length] ?? -6,
    };
    setStamps((prev) => [...prev.slice(-7), next]);
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] pr-[10.5%] text-[#1C1B18]" style={PAPER_STYLE}>
      <div className="relative z-10 pt-[1%]">
        <h2 className="font-display font-black tracking-[-0.015em] text-[#C84B55] uppercase" style={{ fontSize: "clamp(2.3rem, 12.2cqi, 4.65rem)", lineHeight: 0.91 }}>
          <span className="block">{data.links.closingTop}</span><span className="block">{data.links.closingBottom}</span>
        </h2>
        <div className="my-[6%] border-t border-[#C4BFB2]" />
        <p className="font-editorial text-[#2F2D27]" style={{ fontSize: "clamp(0.74rem, 2.75cqi, 0.96rem)", lineHeight: 1.55 }}>{data.links.nowNote}</p>
      </div>

      <div className="relative z-10 my-[2%] flex min-h-[clamp(78px,21cqi,132px)] flex-1 w-full">
        <div
          role="button" tabIndex={0} aria-label="点击空白处任意盖下访客收藏印章"
          onClick={(e) => {
            e.stopPropagation();
            const r = e.currentTarget.getBoundingClientRect();
            placeStamp(r.width > 0 ? ((e.clientX - r.left) / r.width) * 100 : 50, r.height > 0 ? ((e.clientY - r.top) / r.height) * 100 : 50);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); placeStamp(50 + ((count % 3) - 1) * 14, 50 + (count % 2 === 0 ? -8 : 8)); }
          }}
          className="group relative flex h-full w-full cursor-crosshair items-center justify-center rounded-[4px] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383]"
        >
          {stamps.length === 0 && (
            <span className="font-mono-mrz pointer-events-none rounded-full border border-dashed border-[#B7B2A3] px-3.5 py-1.5 tracking-[0.12em] text-[#7D786C] uppercase transition-all duration-200 group-hover:border-[#334383]/60 group-hover:text-[#334383]" style={{ fontSize: "clamp(0.46rem, 1.7cqi, 0.6rem)" }}>
              + 点击空白处任意盖章 · STAMP ANYWHERE
            </span>
          )}
          {stamps.map((s) => {
            const def = COLLECTIBLE_STAMPS[s.variant] ?? COLLECTIBLE_STAMPS[0];
            return (
              <div key={s.id} className="pointer-events-none absolute" style={{ left: `${s.xPct}%`, top: `${s.yPct}%`, transform: `translate(-50%, -50%) rotate(${s.angle}deg)` }}>
                <div className="reveal-stamp inline-flex flex-col items-center rounded-[5px] border-[1.7px] px-3 py-1 whitespace-nowrap" style={{ color: def.color, borderColor: def.color, boxShadow: `inset 0 0 0 1.4px ${def.ring}`, backgroundColor: def.bg, "--d": "0ms" } as RevealStyle}>
                  <span className="font-mono-mrz tracking-[0.16em] uppercase opacity-80" style={{ fontSize: "clamp(0.4rem, 1.35cqi, 0.5rem)" }}>{def.top} · {stampDate}</span>
                  <span className="font-display font-black tracking-[0.07em] uppercase" style={{ fontSize: "clamp(0.84rem, 3.3cqi, 1.2rem)", lineHeight: 1.08 }}>{def.main}</span>
                </div>
              </div>
            );
          })}
        </div>
        {stamps.length >= 2 && (
          <button type="button" onClick={(e) => { e.stopPropagation(); setStamps([]); }} className="font-mono-mrz absolute top-0.5 right-0.5 z-20 cursor-pointer rounded px-1.5 py-0.5 text-[#7D786C] transition-colors hover:bg-[#E4DFD2] hover:text-[#1A1917]" style={{ fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)" }}>
            清除 ({stamps.length})
          </button>
        )}
      </div>

      <div className="relative z-10 flex items-end justify-between gap-3 pb-[2%]">
        <div className={`max-w-[64%] ${isActive ? "reveal-stamp" : ""}`} style={{ "--d": "240ms" } as RevealStyle}>
          <div className="inline-block rounded-[4px] border-[1.8px] border-[#1A1917] p-[2.5px] text-[#1A1917] opacity-92 select-none" style={{ transform: "rotate(-5.5deg)" }}>
            <div className="flex flex-col items-center rounded-[2px] border border-[#1A1917]/75 px-[clamp(8px,2.8cqi,14px)] py-[clamp(4px,1.4cqi,8px)] text-center">
              <span className="font-mono-mrz font-medium tracking-[0.11em] uppercase" style={{ fontSize: "clamp(0.4rem, 1.45cqi, 0.52rem)" }}>{data.links.stampTop}</span>
              <span className="font-display my-0.5 font-black tracking-[0.02em] uppercase" style={{ fontSize: "clamp(1rem, 4.6cqi, 1.68rem)", lineHeight: 0.94 }}>{data.links.stampMain}</span>
              <span className="font-mono-mrz font-medium tracking-[0.09em] uppercase" style={{ fontSize: "clamp(0.38rem, 1.35cqi, 0.48rem)" }}>{data.links.stampSub}</span>
            </div>
          </div>
        </div>

        <div className="relative shrink-0 select-none" style={{ width: "clamp(66px, 24cqi, 108px)", height: "clamp(66px, 24cqi, 108px)" }} aria-label={`${data.links.sealTop} ${data.links.sealMain}`}>
          <svg viewBox="0 0 128 128" className="h-full w-full drop-shadow-[0_4px_7px_rgba(94,70,18,0.34)]">
            <defs>
              <linearGradient id="goldFoilBase" x1="12%" y1="8%" x2="88%" y2="92%">
                <stop offset="0%" stopColor="#F9E9A7" /><stop offset="22%" stopColor="#D4A642" /><stop offset="48%" stopColor="#FFF5C8" /><stop offset="72%" stopColor="#B68526" /><stop offset="100%" stopColor="#E6BE5E" />
              </linearGradient>
              <radialGradient id="goldFoilDome" cx="38%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#FFF9DA" stopOpacity="0.88" /><stop offset="35%" stopColor="#E9C767" stopOpacity="0.45" /><stop offset="75%" stopColor="#B88827" stopOpacity="0.6" /><stop offset="100%" stopColor="#7A5612" stopOpacity="0.82" />
              </radialGradient>
            </defs>
            <path d={GOLD_SEAL_PATH} fill="url(#goldFoilBase)" />
            <path d={GOLD_SEAL_PATH} fill="url(#goldFoilDome)" />
            <circle cx="64" cy="64" r="47" fill="none" stroke="#7A5513" strokeWidth="1.2" strokeOpacity="0.55" />
            <circle cx="64" cy="64" r="43" fill="none" stroke="#FFF6CB" strokeWidth="1.1" strokeDasharray="1.8 2.6" strokeOpacity="0.85" />
            <circle cx="64" cy="64" r="38" fill="none" stroke="#8B6319" strokeWidth="0.9" strokeOpacity="0.5" />
          </svg>
          <div aria-hidden="true" className="pointer-events-none absolute inset-[10%] overflow-hidden rounded-full">
            <div className={`h-full w-full rounded-full ${isActive ? "reveal-glint" : ""}`} style={{ "--d": "300ms" } as RevealStyle}>
              <div className="h-full w-full opacity-45 mix-blend-overlay" style={{ background: "conic-gradient(from 35deg, #fff8d6, #9f7019, #fff0ae, #845910, #f5d87d, #9f7019, #fff8d6)" }} />
            </div>
          </div>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center text-[#3F2C08]">
            <span className="font-mono-mrz font-bold tracking-[0.14em] uppercase" style={{ fontSize: "clamp(0.38rem, 1.35cqi, 0.48rem)", textShadow: "0 0.6px 0 rgba(255,246,200,0.7)" }}>{data.links.sealTop}</span>
            <span className="font-display mt-0.5 font-black tracking-[0.02em]" style={{ fontSize: "clamp(0.8rem, 3.2cqi, 1.18rem)", lineHeight: 0.95, textShadow: "0 0.8px 0 rgba(255,246,200,0.75)" }}>{data.links.sealMain}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
