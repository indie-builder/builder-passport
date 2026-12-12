import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import type { ResumeData } from '../../data/resume';
import { playThermalReprint } from '../../lib/sounds';

function useRollUp(target: number, isActive: boolean, durationMs: number): number {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (!isActive) {
      setValue(target);
      return;
    }

    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    setValue(0);

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isActive, target, durationMs]);

  return value;
}

// Deterministic micro barcode widths for authentic thermal receipt footer
const BARCODE_BARS = [
  2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 1, 2, 1, 3, 1, 1,
  2, 2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 1, 2,
] as const;

function getChapterHeroDisplay(
  chapter: ResumeData['career']['chapters'][number],
): { metric: string; caption: string; subline: string; isWord: boolean } {
  const numericMatch = chapter.duration.match(/\d+/);
  if (numericMatch) {
    return {
      metric: numericMatch[0],
      caption: `years at ${chapter.company}.`,
      subline: `${chapter.period} · ${chapter.role}`,
      isWord: false,
    };
  }
  return {
    metric: 'NOW',
    caption: `building at ${chapter.company}.`,
    subline: `${chapter.period} · ${chapter.role}`,
    isWord: true,
  };
}

export function Spread02Left({
  data,
  activeChapterId = null,
  isActive = true,
}: {
  data: ResumeData;
  activeChapterId?: string | null;
  isActive?: boolean;
}) {
  const yearsDisplay = useRollUp(data.career.totalYears, isActive, 460);
  const activeChapter =
    activeChapterId !== null
      ? (data.career.chapters.find((c) => c.id === activeChapterId) ?? null)
      : null;

  const chapterHero = activeChapter
    ? getChapterHeroDisplay(activeChapter)
    : null;

  const heroMetric = chapterHero ? chapterHero.metric : String(yearsDisplay);
  const heroCaption = chapterHero
    ? chapterHero.caption
    : 'years in production.';
  const heroSubline = chapterHero
    ? chapterHero.subline
    : '十二年 · 四段路 · 仍在增长';
  const swapKey = activeChapter?.id ?? 'total';

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#EA7773] p-[7%] text-[#1B1917]">
      {/* Top Pill Header */}
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center rounded-full bg-[#1B1917] px-2.5 py-[3px] font-mono text-[clamp(8.5px,0.72vw,10.5px)] font-semibold tracking-[0.08em] text-[#F1EFE7]">
          № 02
        </span>
        <span className="font-mono text-[clamp(8.5px,0.75vw,10.5px)] font-medium tracking-[0.14em] text-[#1B1917]/85 uppercase">
          CAREER · 十二年四段路
        </span>
      </div>

      {/* Massive Ultra-Condensed Hero Numeral (reacts to selected career chapter) */}
      <div className="my-auto flex items-center">
        <div
          key={`metric-${swapKey}`}
          className={`leading-[0.82] font-black tracking-[-0.03em] text-[#1B1917] tabular-nums select-none ${
            activeChapter ? 'reveal-rise' : ''
          }`}
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: chapterHero?.isWord
              ? 'clamp(4.6rem, 11.2vw, 9.8rem)'
              : 'clamp(7.5rem, 18.5vw, 17rem)',
          }}
          aria-label={
            activeChapter
              ? `${activeChapter.company} ${activeChapter.duration}`
              : `${data.career.totalYears} 年工程经历`
          }
        >
          {heroMetric}
        </div>
      </div>

      {/* Bottom Editorial Serif Caption */}
      <div
        key={`caption-${swapKey}`}
        className={`pb-[1%] ${isActive || activeChapter ? 'reveal-rise' : ''}`}
        style={{ '--d': activeChapter ? '40ms' : '140ms' } as CSSProperties}
      >
        <p
          className="leading-[1.08] font-normal tracking-[-0.01em] text-[#1B1917]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif",
            fontSize: 'clamp(1.3rem, 2.35vw, 2.15rem)',
          }}
        >
          {heroCaption}
        </p>
        <p
          className="mt-2 font-mono text-[clamp(9.5px,0.85vw,12px)] tracking-[0.14em] text-[#1B1917]/75"
          style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
        >
          {heroSubline}
        </p>
      </div>
    </div>
  );
}

export function Spread02Right({
  data,
  activeChapterId = null,
  onSelectChapter,
  isActive = true,
}: {
  data: ResumeData;
  activeChapterId?: string | null;
  onSelectChapter?: (id: string | null) => void;
  isActive?: boolean;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#EA7773] py-[7%] pr-[11%] pl-[7%] text-[#1B1917]">
      {/* Upper spacer echoing Google's airy top coral rhythm */}
      <div className="pt-[10%]">
        {/* Hairline rule + Thin numeral 4 + chapters label */}
        <div className="border-t border-[#1B1917]/65 pt-[5%]">
          <div className="flex items-end justify-between gap-2">
            <span
              className="leading-[0.86] font-extralight tracking-[-0.03em] text-[#1B1917]"
              style={{
                fontFamily: "'Helvetica Neue', 'Noto Sans SC', sans-serif",
                fontSize: 'clamp(2.6rem, 4.6vw, 4.1rem)',
              }}
            >
              {data.career.totalCompanies}
            </span>
            <span
              className="pb-1 text-[clamp(12px,1.1vw,15.5px)] font-medium text-[#1B1917]"
              style={{ fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif" }}
            >
              chapters
            </span>
          </div>
        </div>
      </div>

      {/* Ultra-Clean 4 Career Chapters Vertical List */}
      <div className="my-auto py-[4%]">
        <ol className="divide-y divide-[#1B1917]/18 border-y border-[#1B1917]/18">
          {data.career.chapters.map((chapter, idx) => {
            const isSelected = activeChapterId === chapter.id;
            const isHovered = hoveredId === chapter.id;
            return (
              <li
                key={chapter.id}
                className={isActive ? 'reveal-rise' : undefined}
                style={{ '--d': `${80 + idx * 55}ms` } as CSSProperties}
              >
                <button
                  type="button"
                  onMouseEnter={() => setHoveredId(chapter.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectChapter?.(isSelected ? null : chapter.id);
                  }}
                  aria-pressed={isSelected}
                  className="group -mx-2 block w-[calc(100%+1rem)] cursor-pointer rounded-[4px] border-l-2 px-2 py-[clamp(7px,1.15vh,12px)] text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B1917]/60"
                  style={{
                    borderLeftColor: isSelected ? '#1B1917' : 'transparent',
                    backgroundColor: isSelected
                      ? 'rgba(27, 25, 23, 0.13)'
                      : isHovered
                        ? 'rgba(27, 25, 23, 0.07)'
                        : 'transparent',
                  }}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span className="font-mono text-[clamp(8.5px,0.7vw,10px)] font-medium text-[#1B1917]/55">
                        0{idx + 1}
                      </span>
                      <span
                        className="truncate text-[clamp(12px,1.08vw,15px)] font-semibold text-[#1B1917]"
                        style={{ fontFamily: "'Noto Serif SC', 'Newsreader', serif" }}
                      >
                        {chapter.company}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[clamp(8.5px,0.72vw,10.5px)] tracking-[0.04em] text-[#1B1917]/75">
                      {chapter.period}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 pl-[calc(1.1rem+0.25rem)]">
                    <span
                      className="truncate text-[clamp(9.5px,0.78vw,11.5px)] text-[#1B1917]/75"
                      style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
                    >
                      {chapter.role}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[clamp(8px,0.65vw,9.5px)] text-[#1B1917]/65">
                      <span>{chapter.duration}</span>
                      <span
                        aria-hidden="true"
                        className={`transition-opacity duration-200 ${
                          isSelected || isHovered ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        →
                      </span>
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Bottom Subtle Pointer toward Fold-Out Flap */}
      <div className="flex items-center justify-between font-mono text-[clamp(8px,0.7vw,10px)] tracking-[0.1em] text-[#1B1917]/65 uppercase">
        <span>2014 → 2026</span>
        <span className="inline-flex items-center gap-1">
          <span>{activeChapterId ? '右侧查看明细' : '点击查看小票'}</span>
          <span aria-hidden="true">→</span>
        </span>
      </div>
    </div>
  );
}

export function Spread02Flap({
  data,
  isOpen,
  activeChapterId,
  onSelectChapter,
}: {
  data: ResumeData;
  isOpen: boolean;
  activeChapterId?: string | null;
  onSelectChapter?: (id: string | null) => void;
}) {
  const [revealed, setRevealed] = useState(isOpen);
  const [internalChapterId, setInternalChapterId] = useState<string | null>(null);

  const isControlled = onSelectChapter !== undefined;
  const currentChapterId = isControlled
    ? (activeChapterId ?? null)
    : internalChapterId;

  const selectChapter = (id: string | null) => {
    if (isControlled) {
      onSelectChapter(id);
    } else {
      setInternalChapterId(id);
    }
  };

  const activeChapter =
    currentChapterId !== null
      ? (data.career.chapters.find((c) => c.id === currentChapterId) ?? null)
      : null;

  const prevChapterRef = useRef<string | null>(null);

  useEffect(() => {
    const prev = prevChapterRef.current;
    prevChapterRef.current = currentChapterId;
    if (isOpen && currentChapterId !== null && currentChapterId !== prev) {
      playThermalReprint();
    }
  }, [currentChapterId, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setRevealed(false);
      if (!isControlled) setInternalChapterId(null);
      return;
    }
    setRevealed(false);
    const timer = window.setTimeout(() => setRevealed(true), 70);
    return () => window.clearTimeout(timer);
  }, [isOpen, currentChapterId, isControlled]);

  const handleReprint = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    playThermalReprint();
    setRevealed(false);
    window.setTimeout(() => setRevealed(true), 70);
  };

  // Precompute SVG barcode x-positions
  const barcodeRects: { x: number; w: number }[] = [];
  let cursor = 0;
  for (let i = 0; i < BARCODE_BARS.length; i++) {
    const w = BARCODE_BARS[i];
    if (i % 2 === 0) {
      barcodeRects.push({ x: cursor, w });
    }
    cursor += w + 0.9;
  }

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-r-[16px] bg-[#ECEAE2] px-[8%] py-[6.5%] text-[#1B1917]"
      style={{
        boxShadow:
          'inset 10px 0 18px -12px rgba(0, 0, 0, 0.24), inset 1px 0 0 rgba(255, 255, 255, 0.5)',
      }}
    >
      {activeChapter ? (
        /* ===== Detailed Thermal Receipt View (In-Place) ===== */
        <>
          <div className="shrink-0">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectChapter(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#1B1917]/22 bg-[#F5F3EC] px-2 py-0.5 font-mono text-[clamp(7.5px,0.62vw,9px)] font-medium text-[#1B1917]/85 transition-colors hover:border-[#1B1917]/55 hover:text-[#1B1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
              >
                <span aria-hidden="true">←</span>
                <span>返回总览</span>
              </button>

              <button
                type="button"
                onClick={handleReprint}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#1B1917]/20 bg-[#F5F3EC] px-2 py-0.5 font-mono text-[clamp(7.5px,0.62vw,9px)] text-[#1B1917]/75 transition-colors hover:border-[#1B1917]/50 hover:text-[#1B1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
                title="重新打印明细小票"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="h-2.5 w-2.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 8a5.5 5.5 0 1 1 1.3 3.55" />
                  <path d="M2.5 4.5v3.5H6" />
                </svg>
                <span>重新打印</span>
              </button>
            </div>

            <div className="mt-2 border-t border-dashed border-[#1B1917]/25" />
          </div>

          {/* Detailed Chapter Body */}
          <div className="min-h-0 flex-1 overflow-y-auto py-2 pr-0.5">
            <div
              style={{ transitionDelay: revealed ? '0ms' : '0ms' }}
              className={`transition-all duration-300 ${
                revealed ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3
                  className="truncate text-[clamp(12px,1.05vw,15px)] font-bold text-[#1B1917]"
                  style={{ fontFamily: "'Noto Serif SC', 'Newsreader', serif" }}
                >
                  {activeChapter.company}
                </h3>
                <span className="shrink-0 font-mono text-[clamp(8px,0.68vw,10px)] font-semibold text-[#1B1917]/75">
                  {activeChapter.duration}
                </span>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[clamp(7.5px,0.64vw,9.5px)] text-[#1B1917]/65">
                <span>{activeChapter.period}</span>
                <span className="text-[#1B1917]/35">·</span>
                <span style={{ fontFamily: "'Noto Sans SC', sans-serif" }}>
                  {activeChapter.role}
                </span>
              </div>

              <p
                className="mt-1 rounded-[4px] bg-[#1B1917]/[0.045] px-2 py-1 text-[clamp(8px,0.68vw,10px)] leading-[1.38] text-[#1B1917]/78"
                style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
              >
                {activeChapter.focus}
              </p>
            </div>

            {/* Highlights Bullet Lines */}
            <div className="mt-2.5 border-t border-dashed border-[#1B1917]/22 pt-2">
              <div className="mb-1.5 font-mono text-[clamp(7px,0.58vw,8.5px)] tracking-[0.12em] text-[#1B1917]/50 uppercase">
                WORK LOG · 核心履历
              </div>
              <ul className="space-y-1.5">
                {activeChapter.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    style={{
                      transitionDelay: revealed ? `${(idx + 1) * 70}ms` : '0ms',
                      fontFamily: "'Noto Sans SC', sans-serif",
                    }}
                    className={`flex items-start gap-1.5 text-[clamp(8.5px,0.7vw,10.5px)] leading-[1.45] text-[#1B1917]/84 transition-all duration-300 ${
                      revealed
                        ? 'translate-y-0 opacity-100'
                        : '-translate-y-1.5 opacity-0'
                    }`}
                  >
                    <span className="mt-[2px] shrink-0 font-mono text-[clamp(7px,0.58vw,8.5px)] font-semibold text-[#1B1917]/50">
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Compact Tech Stack Tags */}
            <div
              style={{
                transitionDelay: revealed
                  ? `${(activeChapter.highlights.length + 1) * 70}ms`
                  : '0ms',
              }}
              className={`mt-2.5 border-t border-dashed border-[#1B1917]/22 pt-2 transition-all duration-300 ${
                revealed ? 'translate-y-0 opacity-100' : '-translate-y-1.5 opacity-0'
              }`}
            >
              <div className="mb-1.5 font-mono text-[clamp(7px,0.58vw,8.5px)] tracking-[0.12em] text-[#1B1917]/50 uppercase">
                STACK · 技术栈
              </div>
              <div className="flex flex-wrap gap-1">
                {activeChapter.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-[3px] border border-[#1B1917]/18 bg-[#F5F3EC] px-1.5 py-[1px] font-mono text-[clamp(7px,0.58vw,8.5px)] text-[#1B1917]/78"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom 4-Company Quick-Switch Pills + Barcode */}
          <div className="shrink-0 border-t border-dashed border-[#1B1917]/25 pt-2">
            <div className="grid grid-cols-2 gap-1">
              {data.career.chapters.map((chapter, idx) => {
                const isCurrent = chapter.id === activeChapter.id;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectChapter(chapter.id);
                    }}
                    className={`flex cursor-pointer items-center gap-1 truncate rounded-[4px] border px-1.5 py-[2.5px] text-left font-mono text-[clamp(7px,0.58vw,8.5px)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5] ${
                      isCurrent
                        ? 'border-[#1B1917] bg-[#1B1917] text-[#F5F3EC]'
                        : 'border-[#1B1917]/16 bg-[#F5F3EC]/80 text-[#1B1917]/70 hover:border-[#1B1917]/40 hover:text-[#1B1917]'
                    }`}
                  >
                    <span className="shrink-0 opacity-65">0{idx + 1}</span>
                    <span
                      className="truncate"
                      style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
                    >
                      {chapter.company}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 border-t border-[#1B1917]/12 pt-1.5">
              <svg
                viewBox={`0 0 ${cursor} 15`}
                className="h-[15px] w-full"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {barcodeRects.map((bar, idx) => (
                  <rect
                    key={idx}
                    x={bar.x}
                    y={0}
                    width={bar.w}
                    height={15}
                    fill="#1B1917"
                    fillOpacity="0.76"
                  />
                ))}
              </svg>
              <div className="mt-0.5 flex items-center justify-between font-mono text-[clamp(6.5px,0.54vw,8px)] tracking-[0.12em] text-[#1B1917]/55 uppercase">
                <span>SLIP · {activeChapter.id.toUpperCase()}</span>
                <span>CY-1426</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ===== 4-Company Summary Thermal Receipt ===== */
        <>
          {/* Thermal Receipt Header */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-[clamp(10px,0.9vw,12.5px)] font-bold tracking-[0.06em] text-[#1B1917]">
                {data.identity.sinceYear}–{data.identity.currentYear}
              </div>

              <button
                type="button"
                onClick={handleReprint}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#1B1917]/20 bg-[#F5F3EC] px-2 py-0.5 font-mono text-[clamp(7.5px,0.62vw,9px)] text-[#1B1917]/75 transition-colors hover:border-[#1B1917]/50 hover:text-[#1B1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
                title="重新打印履历小票"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="h-2.5 w-2.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 8a5.5 5.5 0 1 1 1.3 3.55" />
                  <path d="M2.5 4.5v3.5H6" />
                </svg>
                <span>重新打印</span>
              </button>
            </div>

            <div className="mt-1 truncate font-mono text-[clamp(7.5px,0.62vw,9px)] tracking-[0.09em] whitespace-nowrap text-[#1B1917]/58 uppercase">
              CAREER RECEIPT · 履历小票
            </div>

            <div className="mt-2.5 border-t border-dashed border-[#1B1917]/25" />
          </div>

          {/* Receipt Itemized Career Chapters */}
          <div className="my-auto flex flex-col gap-[clamp(4px,0.85vh,9px)] py-2">
            {data.career.chapters.map((chapter, idx) => (
              <button
                key={chapter.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectChapter(chapter.id);
                }}
                style={{
                  transitionDelay: revealed ? `${idx * 75}ms` : '0ms',
                }}
                className={`group w-full cursor-pointer rounded-[5px] border border-transparent px-2 py-[clamp(5px,0.85vh,8px)] text-left transition-all duration-300 hover:border-[#1B1917]/18 hover:bg-[#1B1917]/[0.05] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5] ${
                  revealed
                    ? 'translate-y-0 opacity-100'
                    : '-translate-y-2 opacity-0'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="truncate text-[clamp(10.5px,0.9vw,13px)] font-semibold text-[#1B1917]"
                    style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
                  >
                    {chapter.company}
                  </span>
                  <span className="shrink-0 font-mono text-[clamp(8.5px,0.72vw,10.5px)] font-semibold text-[#1B1917]">
                    {chapter.duration}
                  </span>
                </div>

                <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[clamp(7.5px,0.64vw,9.5px)] text-[#1B1917]/60">
                  <span className="truncate">{chapter.role}</span>
                  <span className="shrink-0">{chapter.period}</span>
                </div>

                <div
                  className="mt-0.5 flex items-center justify-between gap-1 text-[clamp(8.5px,0.7vw,10px)] text-[#1B1917]/68"
                  style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
                >
                  <span className="truncate">{chapter.focus}</span>
                  <span className="shrink-0 font-mono text-[9px] text-[#4C5BE5] opacity-0 transition-opacity group-hover:opacity-100">
                    明细 →
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Receipt Total + Micro Barcode Footer */}
          <div
            style={{
              transitionDelay: revealed
                ? `${data.career.chapters.length * 75}ms`
                : '0ms',
            }}
            className={`transition-all duration-300 ${
              revealed ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
            }`}
          >
            <div className="border-t border-dashed border-[#1B1917]/30 pt-2">
              <div className="flex items-baseline justify-between font-mono text-[clamp(9px,0.78vw,11px)] font-bold text-[#1B1917]">
                <span>合计 TOTAL</span>
                <span>{data.career.totalYears} 年</span>
              </div>
              <p
                className="mt-0.5 truncate text-[clamp(8px,0.66vw,9.5px)] text-[#1B1917]/58"
                style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
              >
                {data.career.receiptTagline}
              </p>
            </div>

            {/* Micro Barcode Graphic */}
            <div className="mt-2.5 border-t border-[#1B1917]/12 pt-2">
              <svg
                viewBox={`0 0 ${cursor} 18`}
                className="h-[18px] w-full"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {barcodeRects.map((bar, idx) => (
                  <rect
                    key={idx}
                    x={bar.x}
                    y={0}
                    width={bar.w}
                    height={18}
                    fill="#1B1917"
                    fillOpacity="0.78"
                  />
                ))}
              </svg>
              <div className="mt-1 flex items-center justify-between font-mono text-[clamp(6.5px,0.56vw,8.5px)] tracking-[0.12em] text-[#1B1917]/55 uppercase">
                <span>CLICK ROW · 展开小票明细</span>
                <span>CY-1426</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function Spread02FlapCover() {
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-l-[16px] rounded-r-[3px] bg-[#17191C] px-[11%] py-[12%] text-[#F1EFE7] select-none"
      style={{
        backgroundImage:
          'radial-gradient(rgba(241, 239, 231, 0.22) 0.75px, transparent 0.75px), radial-gradient(rgba(234, 119, 115, 0.16) 0.65px, transparent 0.65px), radial-gradient(rgba(241, 239, 231, 0.14) 0.6px, transparent 0.6px)',
        backgroundSize: '29px 29px, 41px 41px, 19px 19px',
        backgroundPosition: '3px 5px, 15px 22px, 9px 11px',
        boxShadow:
          'inset -10px 0 18px -12px rgba(0, 0, 0, 0.65), inset 1px 0 0 rgba(255, 255, 255, 0.08)',
      }}
    >
      {/* Subtle archival matte cardstock vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(155deg, rgba(255, 255, 255, 0.04) 0%, transparent 45%, rgba(0, 0, 0, 0.26) 100%)',
        }}
      />

      {/* Top/Middle Bold Coral Stacked Display Typography */}
      <div className="relative z-10 pt-[6%]">
        <div
          className="leading-[0.88] font-black tracking-[0.01em] text-[#EA7773] uppercase"
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: 'clamp(2.25rem, 4.3vw, 3.85rem)',
          }}
        >
          <span className="block">CAREER</span>
          <span className="block">RECEIPT</span>
        </div>

        <p
          className="mt-4 text-[clamp(11px,0.96vw,13.5px)] leading-[1.45] font-medium text-[#F1EFE7]/92"
          style={{ fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif" }}
        >
          十二年 · 四段路 · 完整履历
        </p>

        <div className="mt-2 font-mono text-[clamp(8px,0.68vw,10px)] tracking-[0.16em] text-[#F1EFE7]/45 uppercase">
          2014 — 2026
        </div>
      </div>

      {/* Bottom-Left Tilted Coral Opening Cue */}
      <div className="relative z-10 pb-[6%]">
        <span
          className="inline-flex -rotate-[12deg] items-center gap-1 font-bold tracking-[0.04em] text-[#EA7773]"
          style={{
            fontFamily: "'Caveat', 'JetBrains Mono', sans-serif",
            fontSize: 'clamp(14px, 1.35vw, 19px)',
          }}
        >
          <span>OPENING</span>
          <span aria-hidden="true">→</span>
        </span>
      </div>
    </div>
  );
}
