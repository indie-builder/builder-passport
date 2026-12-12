import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { ResumeData } from '../../data/resume';
import { playMicroTick } from '../../lib/sounds';

function findProjectIdForTag(data: ResumeData, tag: string): string | null {
  const tokens = tag
    .toLowerCase()
    .split(/[\s/·,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const matched = data.visas.projects.find((project) =>
    project.stack.some((item) => {
      const lower = item.toLowerCase();
      return tokens.some((tok) => lower.includes(tok) || tok.includes(lower));
    }),
  );
  return matched?.id ?? data.visas.projects[0]?.id ?? null;
}

export function Spread03Left({
  data,
  isActive = true,
  activeMilestoneIdx = null,
  onSelectMilestone,
}: {
  data: ResumeData;
  isActive?: boolean;
  activeMilestoneIdx?: number | null;
  onSelectMilestone?: (idx: number) => void;
}) {
  const { engineering } = data;
  const leftMilestones = engineering.trackMilestones.slice(0, 2);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const displayIdx = hoveredIdx ?? activeMilestoneIdx;
  const highlightedMilestone =
    displayIdx !== null && displayIdx >= 0 && displayIdx <= 1
      ? engineering.trackMilestones[displayIdx]
      : null;

  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] text-[#171717]">
      {/* Upper Content Area */}
      <div className="flex flex-1 flex-col justify-between px-[7%] pt-[7%] pb-[3%]">
        {/* Top Pill Header */}
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[#171717] px-2.5 py-[3px] font-mono text-[clamp(8.5px,0.72vw,10.5px)] font-semibold tracking-[0.08em] text-[#F1EFE7]">
            № 03
          </span>
          <span className="font-mono text-[clamp(8.5px,0.75vw,10.5px)] font-medium tracking-[0.14em] text-[#171717]/80 uppercase">
            CRAFT · 工程方法
          </span>
        </div>

        {/* Stacked Metrics */}
        <div className="my-auto flex flex-col gap-[clamp(10px,2vh,22px)] py-1.5">
          {/* Metric 1: Thin Cobalt Numeral + Editorial Serif */}
          <div>
            <div
              className="leading-[0.86] font-extralight tracking-[-0.03em] text-[#4C5BE5]"
              style={{
                fontFamily: "'Helvetica Neue', 'Noto Sans SC', sans-serif",
                fontSize: 'clamp(3rem, 5.4vw, 4.9rem)',
              }}
            >
              {engineering.flagshipCount}
            </div>
            <p
              className="mt-1.5 leading-[1.2] text-[#171717]"
              style={{
                fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif",
                fontSize: 'clamp(1rem, 1.55vw, 1.42rem)',
              }}
            >
              flagship systems shipped.
            </p>
          </div>

          {/* Metric 2: Bold Condensed Cobalt Numeral + Engineering Pillars */}
          <div>
            <div className="flex items-center gap-3">
              <span
                className="shrink-0 leading-[0.86] font-black text-[#4C5BE5]"
                style={{
                  fontFamily: "'Anton', 'Oswald', sans-serif",
                  fontSize: 'clamp(2.2rem, 4vw, 3.6rem)',
                }}
              >
                {engineering.pillarsCount}
              </span>
              <p
                className="leading-[1.2] text-[#171717]"
                style={{
                  fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif",
                  fontSize: 'clamp(0.9rem, 1.25vw, 1.18rem)',
                }}
              >
                long-term
                <br />
                engineering beliefs.
              </p>
            </div>

            {/* Concise Pillars List */}
            <ul className="mt-2.5 space-y-1.5 border-l border-[#4C5BE5]/30 pl-2.5">
              {engineering.pillars.slice(0, 3).map((pillar, idx) => (
                <li
                  key={pillar.title}
                  className={`text-[clamp(8.5px,0.72vw,10.5px)] leading-[1.38] ${
                    isActive ? 'reveal-rise' : ''
                  }`}
                  style={
                    {
                      fontFamily: "'Noto Sans SC', sans-serif",
                      '--d': `${100 + idx * 65}ms`,
                    } as CSSProperties
                  }
                >
                  <span className="mr-1 font-mono text-[clamp(7.5px,0.62vw,9px)] font-semibold text-[#4C5BE5]">
                    0{idx + 1}
                  </span>
                  <span className="font-semibold text-[#171717]">
                    {pillar.title}
                  </span>
                  <span className="mx-1 text-[#171717]/35">·</span>
                  <span className="text-[#171717]/68">{pillar.desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Dotted Running Track — Left Half (flush to right gutter edge) */}
      <div
        className={`shrink-0 pb-[5.5%] pl-[7%] ${isActive ? 'reveal-track' : ''}`}
        style={{ '--d': '120ms' } as CSSProperties}
      >
        <div className="flex h-[clamp(44px,6.2vh,58px)] items-center border-y border-dashed border-[#171717]/45 pr-3 pl-2">
          {highlightedMilestone ? (
            <p
              className="truncate text-[clamp(10px,0.86vw,12.5px)] font-medium text-[#4C5BE5]"
              style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
            >
              <span className="mr-1.5 font-mono font-bold">
                {highlightedMilestone.year}
              </span>
              <span>{highlightedMilestone.label}</span>
              <span className="mx-1.5 text-[#4C5BE5]/40">·</span>
              <span className="text-[#171717]/82">
                {highlightedMilestone.sub}
              </span>
            </p>
          ) : (
            <p
              className="truncate text-[clamp(10.5px,0.92vw,13px)] text-[#171717]/82"
              style={{ fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif" }}
            >
              From ops &amp; commerce infrastructure to agent platforms...
            </p>
          )}
        </div>

        {/* Left Milestones (matching exact height of Spread03Right's milestone bar) */}
        <div className="grid h-[30px] grid-cols-2 items-start pr-3">
          {leftMilestones.map((m, idx) => {
            const globalIdx = idx;
            const isSelected = displayIdx === globalIdx;
            return (
              <button
                key={`${m.year}-${idx}`}
                type="button"
                onMouseEnter={() => setHoveredIdx(globalIdx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  playMicroTick();
                  onSelectMilestone?.(globalIdx);
                }}
                aria-pressed={activeMilestoneIdx === globalIdx}
                className="group/ms relative flex cursor-pointer flex-col items-start text-left focus:outline-none"
                style={{ paddingLeft: idx === 1 ? '18%' : '0%' }}
              >
                <span
                  aria-hidden="true"
                  className={`transition-all duration-200 ${
                    isSelected
                      ? '-mt-[4px] h-[8px] w-[8px] -translate-x-[3px] rounded-full bg-[#4C5BE5] ring-2 ring-[#4C5BE5]/25'
                      : 'h-[6px] w-px bg-[#171717]/55 group-hover/ms:bg-[#4C5BE5]'
                  }`}
                />
                <div
                  className={`mt-0.5 flex items-baseline gap-1 font-mono text-[clamp(7.5px,0.66vw,9.5px)] leading-none transition-colors ${
                    isSelected
                      ? 'text-[#4C5BE5]'
                      : 'text-[#171717]/80 group-hover/ms:text-[#4C5BE5]'
                  }`}
                >
                  <span className="font-bold">{m.year}</span>
                  <span
                    className={`truncate ${
                      isSelected ? 'text-[#4C5BE5]' : 'text-[#171717]/70'
                    }`}
                    style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
                  >
                    {m.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Spread03Right({
  data,
  onInspectVisa,
  isActive = true,
  activeMilestoneIdx = null,
  onSelectMilestone,
}: {
  data: ResumeData;
  onInspectVisa: (projectId: string) => void;
  isActive?: boolean;
  activeMilestoneIdx?: number | null;
  onSelectMilestone?: (idx: number) => void;
}) {
  const { engineering } = data;
  const rightMilestones = engineering.trackMilestones.slice(2, 4);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const displayIdx = hoveredIdx ?? activeMilestoneIdx;
  const highlightedMilestone =
    displayIdx !== null && displayIdx >= 2 && displayIdx <= 3
      ? engineering.trackMilestones[displayIdx]
      : null;

  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] text-[#171717]">
      {/* Upper Content Area: Tilted Perforated Credential Bib + Stack Pills */}
      <div className="flex flex-1 flex-col items-center justify-center pt-[8%] pr-[11%] pl-[7%] pb-[3%]">
        {/* Tilted (-2.5deg) Perforated Engineering Credential Bib Card */}
        <div
          className={`w-full max-w-[330px] ${isActive ? 'reveal-rise' : ''}`}
          style={{ '--d': '80ms' } as CSSProperties}
        >
        <div
          className="bib-sway relative w-full -rotate-[2.5deg] rounded-[8px] border border-[#171717]/10 bg-[#FAF9F4] transition-transform duration-300 ease-out hover:-rotate-[1deg]"
          style={{
            boxShadow:
              '0 14px 30px -12px rgba(18, 22, 38, 0.2), 0 2px 6px rgba(18, 22, 38, 0.06)',
          }}
        >
          {/* Four authentic race-bib pin holes */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 z-10 h-1.5 w-1.5 rounded-full bg-[#14201B]/20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 z-10 h-1.5 w-1.5 rounded-full bg-[#14201B]/20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 z-10 h-1.5 w-1.5 rounded-full bg-[#171717]/15"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 bottom-2 z-10 h-1.5 w-1.5 rounded-full bg-[#171717]/15"
          />

          {/* Mint Green Header Bar */}
          <div className="rounded-t-[7px] bg-[#93DFC3] px-4 py-[clamp(7px,1.1vh,11px)] text-center">
            <div
              className="truncate font-bold tracking-[0.06em] text-[#14201B] uppercase"
              style={{
                fontFamily: "'Oswald', 'Anton', sans-serif",
                fontSize: 'clamp(11px, 1.02vw, 14px)',
              }}
            >
              {engineering.bibTitle}
            </div>
          </div>

          {/* Center Hero Stat */}
          <div className="px-4 pt-[clamp(14px,2.4vh,24px)] pb-[clamp(12px,2vh,20px)] text-center">
            <div
              className="leading-[0.95] font-black tracking-[-0.01em] text-[#171717]"
              style={{
                fontFamily: "'Anton', 'Oswald', sans-serif",
                fontSize: 'clamp(2.2rem, 4.3vw, 3.8rem)',
              }}
            >
              {engineering.bibMetric}
            </div>
            <div className="mt-2 font-mono text-[clamp(8px,0.7vw,10px)] font-medium tracking-[0.16em] text-[#171717]/65 uppercase">
              {engineering.bibSubtitle}
            </div>
          </div>

          {/* Dashed Tear-Off Line with subtle side notches */}
          <div className="relative border-t border-dashed border-[#171717]/22">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -left-[5px] h-[10px] w-[10px] -translate-y-1/2 rounded-full bg-[#F1EFE7]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -right-[5px] h-[10px] w-[10px] -translate-y-1/2 rounded-full bg-[#F1EFE7]"
            />
          </div>

          {/* Cobalt Footer */}
          <div className="px-4 py-[clamp(9px,1.4vh,14px)] text-center">
            <div className="font-mono text-[clamp(9.5px,0.86vw,12px)] font-bold tracking-[0.12em] text-[#4C5BE5] uppercase">
              {engineering.bibFooter}
            </div>
          </div>
        </div>
        </div>

        {/* Clickable Core Tech-Stack Tags */}
        <div className="mt-[clamp(10px,1.9vh,18px)] w-full max-w-[330px]">
          <div className="flex flex-wrap items-center justify-center gap-1">
            {engineering.coreStack.map((tag, idx) => {
              const isSelected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playMicroTick();
                    setActiveTag(tag);
                    const targetId = findProjectIdForTag(data, tag);
                    if (targetId) onInspectVisa(targetId);
                  }}
                  style={{ '--d': `${170 + idx * 32}ms` } as CSSProperties}
                  className={`cursor-pointer rounded-full border px-2 py-[2px] font-mono text-[clamp(7.5px,0.64vw,9.5px)] font-medium tracking-[0.03em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5] ${
                    isActive ? 'reveal-rise' : ''
                  } ${
                    isSelected
                      ? 'border-[#4C5BE5] bg-[#4C5BE5] text-[#F1EFE7]'
                      : 'border-[#171717]/18 bg-[#FAF9F4]/85 text-[#171717]/80 hover:border-[#4C5BE5]/60 hover:text-[#4C5BE5]'
                  }`}
                  title={`翻至 ${tag} 对应项目签证`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-center font-mono text-[clamp(7px,0.6vw,8.5px)] tracking-[0.08em] text-[#171717]/48">
            CLICK STACK TAG · 翻至对应项目签证 →
          </p>
        </div>
      </div>

      {/* Bottom Dotted Running Track — Right Half (flush to left gutter edge, looping into checkered flag) */}
      <div className="relative shrink-0 pr-[11%] pb-[5.5%]">
        {/* Crisp SVG Checkered Racing Flag perched on top of the right track bend */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-[21px] right-[calc(11%+14px)] ${
            isActive ? 'reveal-stamp' : ''
          }`}
          style={{ '--d': '620ms' } as CSSProperties}
        >
          <svg
            width="20"
            height="22"
            viewBox="0 0 20 22"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Flagpole */}
            <line
              x1="17"
              y1="2"
              x2="17"
              y2="22"
              stroke="#171717"
              strokeWidth="1.2"
            />
            {/* 4x3 Checkered Flag */}
            <rect
              x="2"
              y="2.5"
              width="14.5"
              height="10.5"
              fill="#FAF9F4"
              stroke="#171717"
              strokeWidth="0.9"
            />
            <rect x="2.5" y="3" width="3.5" height="3.2" fill="#171717" />
            <rect x="9.5" y="3" width="3.5" height="3.2" fill="#171717" />
            <rect x="6" y="6.2" width="3.5" height="3.2" fill="#171717" />
            <rect x="13" y="6.2" width="3.2" height="3.2" fill="#171717" />
            <rect x="2.5" y="9.4" width="3.5" height="3.2" fill="#171717" />
            <rect x="9.5" y="9.4" width="3.5" height="3.2" fill="#171717" />
          </svg>
        </div>

        <div
          className={isActive ? 'reveal-track' : undefined}
          style={{ '--d': '260ms' } as CSSProperties}
        >
          {/* Semicircular Dotted U-turn Track Lane */}
          <div className="flex h-[clamp(44px,6.2vh,58px)] items-center rounded-r-full border-y border-r border-dashed border-[#171717]/45 pr-6 pl-4">
            {highlightedMilestone ? (
              <p
                className="truncate text-[clamp(10px,0.86vw,12.5px)] font-medium text-[#4C5BE5]"
                style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
              >
                <span className="mr-1.5 font-mono font-bold">
                  {highlightedMilestone.year}
                </span>
                <span>{highlightedMilestone.label}</span>
                <span className="mx-1.5 text-[#4C5BE5]/40">·</span>
                <span className="text-[#171717]/82">
                  {highlightedMilestone.sub}
                </span>
              </p>
            ) : (
              <p
                className="truncate text-[clamp(10.5px,0.92vw,13px)] text-[#171717]/82"
                style={{ fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif" }}
              >
                Still shipping production agent systems.
              </p>
            )}
          </div>

          {/* Right Milestones (matching exact height of Spread03Left's milestone bar) */}
          <div className="grid h-[30px] grid-cols-2 items-start pl-4">
            {rightMilestones.map((m, idx) => {
              const globalIdx = idx + 2;
              const isSelected = displayIdx === globalIdx;
              return (
                <button
                  key={`${m.year}-${idx}`}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(globalIdx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    playMicroTick();
                    onSelectMilestone?.(globalIdx);
                  }}
                  aria-pressed={activeMilestoneIdx === globalIdx}
                  className={`group/ms relative flex cursor-pointer flex-col focus:outline-none ${
                    idx === 1
                      ? 'items-end pr-1 text-right'
                      : 'items-start pl-[14%] text-left'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`transition-all duration-200 ${
                      isSelected
                        ? `-mt-[4px] h-[8px] w-[8px] rounded-full bg-[#4C5BE5] ring-2 ring-[#4C5BE5]/25 ${
                            idx === 1 ? 'translate-x-[3px]' : '-translate-x-[3px]'
                          }`
                        : 'h-[6px] w-px bg-[#171717]/55 group-hover/ms:bg-[#4C5BE5]'
                    }`}
                  />
                  <div
                    className={`mt-0.5 flex items-baseline gap-1 font-mono text-[clamp(7.5px,0.66vw,9.5px)] leading-none transition-colors ${
                      isSelected
                        ? 'text-[#4C5BE5]'
                        : 'text-[#171717]/80 group-hover/ms:text-[#4C5BE5]'
                    }`}
                  >
                    <span className="font-bold">{m.year}</span>
                    <span
                      className={`truncate ${
                        isSelected ? 'text-[#4C5BE5]' : 'text-[#171717]/70'
                      }`}
                      style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
                    >
                      {m.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
