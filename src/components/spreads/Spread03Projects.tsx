import { useState } from "react";
import type { ResumeData } from "../../data/resume";
import { playMicroTick } from "../../lib/sounds";
import { findProjectIdForTag, type RevealStyle } from "../../lib/visuals";

function RunningTrackHalf({
  side, milestones, offset, defaultText, isActive, activeMilestoneIdx, onSelectMilestone,
}: {
  side: "left" | "right"; milestones: { year: string; label: string; sub: string }[]; offset: number;
  defaultText: string; isActive: boolean; activeMilestoneIdx: number | null; onSelectMilestone?: (i: number) => void;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const display = hovered ?? activeMilestoneIdx;
  const shown = display !== null && display >= offset && display < offset + milestones.length ? milestones[display - offset] : null;
  const isRight = side === "right";

  return (
    <div className={isActive ? "reveal-track" : undefined} style={{ "--d": isRight ? "260ms" : "120ms" } as RevealStyle}>
      <div className={`flex h-[clamp(44px,6.2vh,58px)] items-center border-y border-dashed border-[#171717]/45 ${isRight ? "rounded-r-full border-r pr-6 pl-4" : "pr-3 pl-2"}`}>
        {shown ? (
          <p className="font-sans-cn truncate text-[clamp(10px,0.86vw,12.5px)] font-medium text-[#4C5BE5]">
            <span className="font-mono-mrz mr-1.5 font-bold">{shown.year}</span>
            <span>{shown.label}</span><span className="mx-1.5 text-[#4C5BE5]/40">·</span>
            <span className="text-[#171717]/82">{shown.sub}</span>
          </p>
        ) : (
          <p className="font-editorial truncate text-[clamp(10.5px,0.92vw,13px)] text-[#171717]/82">{defaultText}</p>
        )}
      </div>
      <div className={`grid h-[30px] grid-cols-2 items-start ${isRight ? "pl-4" : "pr-3"}`}>
        {milestones.map((m, idx) => {
          const gi = offset + idx, sel = display === gi, alignEnd = isRight && idx === 1;
          return (
            <button
              key={`${m.year}-${idx}`} type="button"
              onMouseEnter={() => setHovered(gi)} onMouseLeave={() => setHovered(null)}
              onClick={(e) => { e.stopPropagation(); playMicroTick(); onSelectMilestone?.(gi); }}
              aria-pressed={activeMilestoneIdx === gi}
              className={`group/ms relative flex cursor-pointer flex-col focus:outline-none ${alignEnd ? "items-end pr-1 text-right" : isRight ? "items-start pl-[14%] text-left" : "items-start text-left"}`}
              style={!isRight ? { paddingLeft: idx === 1 ? "18%" : "0%" } : undefined}
            >
              <span
                aria-hidden="true"
                className={`transition-all duration-200 ${sel ? `-mt-[2px] h-[8px] w-[8px] rounded-full bg-[#4C5BE5] ring-2 ring-[#4C5BE5]/25 ${alignEnd ? "translate-x-[3px]" : "-translate-x-[3px]"}` : "h-[6px] w-px bg-[#171717]/55 group-hover/ms:bg-[#4C5BE5]"}`}
              />
              <div className={`font-mono-mrz mt-0.5 flex items-baseline gap-1 text-[clamp(7.5px,0.66vw,9.5px)] leading-none transition-colors ${sel ? "text-[#4C5BE5]" : "text-[#171717]/80 group-hover/ms:text-[#4C5BE5]"}`}>
                <span className="font-bold">{m.year}</span>
                <span className={`font-sans-cn truncate ${sel ? "text-[#4C5BE5]" : "text-[#171717]/70"}`}>{m.label}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Spread03Left({
  data, isActive = true, activeMilestoneIdx = null, onSelectMilestone,
}: { data: ResumeData; isActive?: boolean; activeMilestoneIdx?: number | null; onSelectMilestone?: (idx: number) => void }) {
  const { engineering } = data;
  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] text-[#171717]">
      <div className="flex flex-1 flex-col justify-between px-[7%] pt-[7%] pb-[3%]">
        <div className="flex items-center gap-2.5">
          <span className="font-mono-mrz inline-flex items-center rounded-full bg-[#171717] px-2.5 py-[3px] text-[clamp(8.5px,0.72vw,10.5px)] font-semibold tracking-[0.08em] text-[#F1EFE7]">№ 03</span>
          <span className="font-mono-mrz text-[clamp(8.5px,0.75vw,10.5px)] font-medium tracking-[0.14em] text-[#171717]/80 uppercase">CRAFT · 工程方法</span>
        </div>

        <div className="my-auto flex flex-col gap-[clamp(10px,2vh,22px)] py-1.5">
          <div>
            <div className="leading-[0.86] font-extralight tracking-[-0.03em] text-[#4C5BE5]" style={{ fontFamily: "'Helvetica Neue', 'Noto Sans SC', sans-serif", fontSize: "clamp(3rem, 5.4vw, 4.9rem)" }}>{engineering.flagshipCount}</div>
            <p className="font-editorial mt-1.5 leading-[1.2] text-[#171717]" style={{ fontSize: "clamp(1rem, 1.55vw, 1.42rem)" }}>flagship systems shipped.</p>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <span className="font-display shrink-0 leading-[0.86] font-black text-[#4C5BE5]" style={{ fontSize: "clamp(2.2rem, 4vw, 3.6rem)" }}>{engineering.pillarsCount}</span>
              <p className="font-editorial leading-[1.2] text-[#171717]" style={{ fontSize: "clamp(0.9rem, 1.25vw, 1.18rem)" }}>long-term<br />engineering beliefs.</p>
            </div>
            <ul className="mt-2.5 space-y-1.5 border-l border-[#4C5BE5]/30 pl-2.5">
              {engineering.pillars.slice(0, 3).map((p, idx) => (
                <li key={p.title} className={`font-sans-cn text-[clamp(8.5px,0.72vw,10.5px)] leading-[1.38] ${isActive ? "reveal-rise" : ""}`} style={{ "--d": `${100 + idx * 65}ms` } as RevealStyle}>
                  <span className="font-mono-mrz mr-1 text-[clamp(7.5px,0.62vw,9px)] font-semibold text-[#4C5BE5]">0{idx + 1}</span>
                  <span className="font-semibold text-[#171717]">{p.title}</span>
                  <span className="mx-1 text-[#171717]/35">·</span>
                  <span className="text-[#171717]/68">{p.desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="shrink-0 pb-[5.5%] pl-[7%]">
        <RunningTrackHalf side="left" milestones={engineering.trackMilestones.slice(0, 2)} offset={0} defaultText="From ops & commerce infrastructure to agent platforms..." isActive={isActive} activeMilestoneIdx={activeMilestoneIdx} onSelectMilestone={onSelectMilestone} />
      </div>
    </div>
  );
}

const PIN_POS = ["top-2 left-2 bg-[#14201B]/20", "top-2 right-2 bg-[#14201B]/20", "bottom-2 left-2 bg-[#171717]/15", "right-2 bottom-2 bg-[#171717]/15"] as const;

export function Spread03Right({
  data, onInspectVisa, isActive = true, activeMilestoneIdx = null, onSelectMilestone,
}: { data: ResumeData; onInspectVisa: (projectId: string) => void; isActive?: boolean; activeMilestoneIdx?: number | null; onSelectMilestone?: (idx: number) => void }) {
  const { engineering } = data;
  const [activeTag, setActiveTag] = useState<string | null>(null);

  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] text-[#171717]">
      <div className="flex flex-1 flex-col items-center justify-center pt-[8%] pr-[11%] pl-[7%] pb-[3%]">
        <div className={`group/bib w-full max-w-[330px] ${isActive ? "reveal-rise" : ""}`} style={{ "--d": "80ms" } as RevealStyle}>
          <div className="bib-sway relative w-full -rotate-[2.5deg] rounded-[8px] border border-[#171717]/10 bg-[#FAF9F4] transition-transform duration-300 ease-out group-hover/bib:-rotate-[1deg]" style={{ boxShadow: "0 14px 30px -12px rgba(18,22,38,0.2), 0 2px 6px rgba(18,22,38,0.06)" }}>
            {PIN_POS.map((cls) => <span key={cls} aria-hidden="true" className={`pointer-events-none absolute z-10 h-1.5 w-1.5 rounded-full ${cls}`} />)}
            <div className="rounded-t-[7px] bg-[#93DFC3] px-4 py-[clamp(7px,1.1vh,11px)] text-center">
              <div className="font-display truncate font-bold tracking-[0.06em] text-[#14201B] uppercase" style={{ fontSize: "clamp(11px, 1.02vw, 14px)" }}>{engineering.bibTitle}</div>
            </div>
            <div className="px-4 pt-[clamp(14px,2.4vh,24px)] pb-[clamp(12px,2vh,20px)] text-center">
              <div className="font-display leading-[0.95] font-black tracking-[-0.01em] text-[#171717]" style={{ fontSize: "clamp(2.2rem, 4.3vw, 3.8rem)" }}>{engineering.bibMetric}</div>
              <div className="font-mono-mrz mt-2 text-[clamp(8px,0.7vw,10px)] font-medium tracking-[0.16em] text-[#171717]/65 uppercase">{engineering.bibSubtitle}</div>
            </div>
            <div className="relative border-t border-dashed border-[#171717]/22">
              <span aria-hidden="true" className="pointer-events-none absolute top-1/2 -left-[5px] h-[10px] w-[10px] -translate-y-1/2 rounded-full bg-[#F1EFE7]" />
              <span aria-hidden="true" className="pointer-events-none absolute top-1/2 -right-[5px] h-[10px] w-[10px] -translate-y-1/2 rounded-full bg-[#F1EFE7]" />
            </div>
            <div className="px-4 py-[clamp(9px,1.4vh,14px)] text-center">
              <div className="font-mono-mrz text-[clamp(9.5px,0.86vw,12px)] font-bold tracking-[0.12em] text-[#4C5BE5] uppercase">{engineering.bibFooter}</div>
            </div>
          </div>
        </div>

        <div className="mt-[clamp(10px,1.9vh,18px)] w-full max-w-[330px]">
          <div className="flex flex-wrap items-center justify-center gap-1">
            {engineering.coreStack.map((tag, idx) => (
              <button
                key={tag} type="button" title={`翻至 ${tag} 对应项目签证`}
                onClick={(e) => { e.stopPropagation(); playMicroTick(); setActiveTag(tag); const id = findProjectIdForTag(data, tag); if (id) onInspectVisa(id); }}
                style={{ "--d": `${170 + idx * 32}ms` } as RevealStyle}
                className={`font-mono-mrz cursor-pointer rounded-full border px-2 py-[2px] text-[clamp(7.5px,0.64vw,9.5px)] font-medium tracking-[0.03em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5] ${isActive ? "reveal-rise" : ""} ${activeTag === tag ? "border-[#4C5BE5] bg-[#4C5BE5] text-[#F1EFE7]" : "border-[#171717]/18 bg-[#FAF9F4]/85 text-[#171717]/80 hover:border-[#4C5BE5]/60 hover:text-[#4C5BE5]"}`}
              >
                {tag}
              </button>
            ))}
          </div>
          <p className="font-mono-mrz mt-1.5 text-center text-[clamp(7px,0.6vw,8.5px)] tracking-[0.08em] text-[#171717]/48">CLICK STACK TAG · 翻至对应项目签证 →</p>
        </div>
      </div>

      <div className="relative shrink-0 pr-[11%] pb-[5.5%]">
        <div aria-hidden="true" className={`pointer-events-none absolute -top-[21px] right-[calc(11%+14px)] ${isActive ? "reveal-stamp" : ""}`} style={{ "--d": "620ms" } as RevealStyle}>
          <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
            <line x1="17" y1="2" x2="17" y2="22" stroke="#171717" strokeWidth="1.2" />
            <rect x="2" y="2.5" width="14.5" height="10.5" fill="#FAF9F4" stroke="#171717" strokeWidth="0.9" />
            <path d="M2.5 3h3.5v3.2H2.5zM9.5 3H13v3.2H9.5zM6 6.2h3.5v3.2H6zM13 6.2h3.2v3.2H13zM2.5 9.4H6v3.2H2.5zM9.5 9.4H13v3.2H9.5z" fill="#171717" />
          </svg>
        </div>
        <RunningTrackHalf side="right" milestones={engineering.trackMilestones.slice(2, 4)} offset={2} defaultText="Still shipping production agent systems." isActive={isActive} activeMilestoneIdx={activeMilestoneIdx} onSelectMilestone={onSelectMilestone} />
      </div>
    </div>
  );
}
