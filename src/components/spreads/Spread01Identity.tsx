import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { ResumeData, YearStamp } from '../../data/resume';
import {
  playMicroTick,
  playScanChime,
  playShutterClick,
} from '../../lib/sounds';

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

// Three 7x12 pixel glyph bitmaps for the interactive portrait photo booth
const PORTRAIT_GLYPHS = [
  // 0: CY monogram
  [
    '.1111..1...1',
    '11..1..1...1',
    '11......1.1.',
    '11.......1..',
    '11.......1..',
    '11..1....1..',
    '.1111....1..',
  ],
  // 1: Pixel Geek Glasses
  [
    '............',
    '.1111..1111.',
    '11..1111..11',
    '1.1.1..1.1.1',
    '11..1..1..11',
    '.1111..1111.',
    '............',
  ],
  // 2: Terminal Spark >_
  [
    '11..........',
    '.11.........',
    '..11........',
    '...11.......',
    '..11........',
    '.11...11111.',
    '11....11111.',
  ],
] as const;

const PORTRAIT_LABELS = ['CY 印记', '极客眼镜', '终端 >_'] as const;

function buildGlyphPixels(bitmap: readonly string[]) {
  const pixels: { x: number; y: number }[] = [];
  const headCx = 60;
  const headCy = 52;
  const cell = 3.1;
  const startX = headCx - (bitmap[0].length * cell) / 2;
  const startY = headCy - (bitmap.length * cell) / 2;
  for (let r = 0; r < bitmap.length; r++) {
    for (let c = 0; c < bitmap[r].length; c++) {
      if (bitmap[r][c] === '1') {
        pixels.push({
          x: startX + c * cell,
          y: startY + r * cell,
        });
      }
    }
  }
  return pixels;
}

const PORTRAIT_GLYPH_SETS = PORTRAIT_GLYPHS.map(buildGlyphPixels);

type DitherDot = { x: number; y: number; size: number; opacity: number };

function buildDitherPortrait(): {
  scatter: DitherDot[];
  head: DitherDot[];
  shoulders: DitherDot[];
} {
  const scatter: DitherDot[] = [];
  const head: DitherDot[] = [];
  const shoulders: DitherDot[] = [];

  // Deterministic pseudo-random hash for crisp reproducible stipple dither
  const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  // Portrait canvas coordinate space: 120 x 144
  const headCx = 60;
  const headCy = 52;
  const headR = 25;

  const shoulderCx = 60;
  const shoulderCy = 138;
  const shoulderRx = 46;
  const shoulderRy = 47;

  // Scatter field (organic blue stipple halo radiating from silhouette)
  for (let y = 4; y <= 140; y += 3) {
    for (let x = 4; x <= 116; x += 3) {
      const dxH = x - headCx;
      const dyH = y - headCy;
      const distH = Math.hypot(dxH, dyH);

      const dxS = (x - shoulderCx) / shoulderRx;
      const dyS = (y - shoulderCy) / shoulderRy;
      const distS = Math.hypot(dxS, dyS);

      if (distH <= headR) {
        // Dense halftone head disc with subtle edge dither
        const edgeRatio = distH / headR;
        if (edgeRatio < 0.88 || hash(x, y) > (edgeRatio - 0.88) * 6.5) {
          head.push({ x, y, size: 2.6, opacity: 1 });
        }
      } else if (distS <= 1 && y >= 92) {
        // Dense halftone bust/shoulders
        if (distS < 0.9 || hash(x, y) > (distS - 0.9) * 7) {
          shoulders.push({ x, y, size: 2.65, opacity: 1 });
        }
      } else {
        // Subtle outer dither scatter denser near silhouette & edges
        const minD = Math.min(distH - headR, Math.max(0, (distS - 1) * 46));
        const prob = Math.max(0.03, 0.34 * Math.exp(-minD / 28));
        if (hash(x, y) < prob) {
          scatter.push({
            x,
            y,
            size: hash(y, x) > 0.7 ? 1.85 : 1.35,
            opacity: 0.78,
          });
        }
      }
    }
  }

  return { scatter, head, shoulders };
}

const PORTRAIT_DATA = buildDitherPortrait();

const STAMP_TONE_STYLES: Record<
  YearStamp['tone'],
  { ink: string; wash: string; border: string; activeBg: string }
> = {
  navy: {
    ink: '#2E418C',
    wash: 'rgba(46, 65, 140, 0.05)',
    border: 'rgba(46, 65, 140, 0.42)',
    activeBg: 'rgba(46, 65, 140, 0.12)',
  },
  coral: {
    ink: '#C54E49',
    wash: 'rgba(197, 78, 73, 0.06)',
    border: 'rgba(197, 78, 73, 0.44)',
    activeBg: 'rgba(197, 78, 73, 0.13)',
  },
  gold: {
    ink: '#96721A',
    wash: 'rgba(150, 114, 26, 0.06)',
    border: 'rgba(150, 114, 26, 0.44)',
    activeBg: 'rgba(150, 114, 26, 0.14)',
  },
  mint: {
    ink: '#24755D',
    wash: 'rgba(36, 117, 93, 0.06)',
    border: 'rgba(36, 117, 93, 0.44)',
    activeBg: 'rgba(36, 117, 93, 0.14)',
  },
};

const STAMP_ROTATIONS = [-4, 3, -2, 5, 2, -5, 4, -3, -2, 4, -4, 3] as const;

export function Spread01Left({
  data,
  isActive = true,
}: {
  data: ResumeData;
  isActive?: boolean;
}) {
  const { identity } = data;
  const bioSummary = identity.bioParagraphs[0] ?? '';
  const displayHandle = identity.handle.startsWith('@')
    ? identity.handle
    : `@${identity.handle}`;
  const yearsDisplay = useRollUp(identity.yearsCount, isActive, 420);
  const companiesDisplay = useRollUp(identity.companiesCount, isActive, 420);

  const [portraitMode, setPortraitMode] = useState(0);
  const [shutterKey, setShutterKey] = useState(0);
  const [scanKey, setScanKey] = useState(0);
  const [mrzVerified, setMrzVerified] = useState(false);
  const mrzTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (mrzTimerRef.current !== null) {
        window.clearTimeout(mrzTimerRef.current);
      }
    };
  }, []);

  const handleCyclePortrait = () => {
    playShutterClick();
    setPortraitMode((prev) => (prev + 1) % PORTRAIT_GLYPH_SETS.length);
    setShutterKey((prev) => prev + 1);
  };

  const handleScanMrz = () => {
    playScanChime();
    setScanKey((prev) => prev + 1);
    setMrzVerified(true);
    if (mrzTimerRef.current !== null) {
      window.clearTimeout(mrzTimerRef.current);
    }
    mrzTimerRef.current = window.setTimeout(() => {
      setMrzVerified(false);
      mrzTimerRef.current = null;
    }, 2600);
  };

  const activeGlyphPixels =
    PORTRAIT_GLYPH_SETS[portraitMode] ?? PORTRAIT_GLYPH_SETS[0];

  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] p-[7%] text-[#171717]">
      {/* Top Pill Header */}
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center rounded-full bg-[#171717] px-2.5 py-[3px] font-mono text-[clamp(8.5px,0.72vw,10.5px)] font-semibold tracking-[0.08em] text-[#F1EFE7]">
          № 01
        </span>
        <span className="font-mono text-[clamp(8.5px,0.75vw,10.5px)] font-medium tracking-[0.14em] text-[#171717]/80 uppercase">
          IDENTITY · 个人档案
        </span>
      </div>

      {/* Upper Split: Dithered Portrait + Stacked KPIs */}
      <div className="mt-[3%] grid grid-cols-[1.15fr_0.85fr] items-start gap-[7%]">
        {/* Cobalt Dithered Portrait Photo Booth with Coral Offset Drop Shadow */}
        <div className="relative pr-[7px] pb-[7px]">
          <div
            aria-hidden="true"
            className="absolute top-[7px] right-0 bottom-0 left-[7px] bg-[#EA7773]"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCyclePortrait();
            }}
            aria-label={`切换证件照样式（当前 ${PORTRAIT_LABELS[portraitMode]} ${portraitMode + 1}/3）`}
            className="group/portrait relative block aspect-[5/6] w-full cursor-pointer overflow-hidden bg-[#F7F6F1] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
          >
            <svg
              viewBox="0 0 120 144"
              className="h-full w-full"
              role="img"
              aria-label={`${identity.nameZh} 点阵肖像印记`}
            >
              {/* Outer stipple scatter */}
              <g fill="#4C5BE5">
                {PORTRAIT_DATA.scatter.map((d, i) => (
                  <rect
                    key={`s-${i}`}
                    x={d.x}
                    y={d.y}
                    width={d.size}
                    height={d.size}
                    fillOpacity={d.opacity}
                  />
                ))}
              </g>

              {/* Dithered head disc */}
              <g fill="#4C5BE5">
                {PORTRAIT_DATA.head.map((d, i) => (
                  <rect
                    key={`h-${i}`}
                    x={d.x}
                    y={d.y}
                    width={d.size}
                    height={d.size}
                    rx="0.4"
                  />
                ))}
              </g>

              {/* Dithered shoulders */}
              <g fill="#4C5BE5">
                {PORTRAIT_DATA.shoulders.map((d, i) => (
                  <rect
                    key={`b-${i}`}
                    x={d.x}
                    y={d.y}
                    width={d.size}
                    height={d.size}
                    rx="0.4"
                  />
                ))}
              </g>

              {/* Crisp pixel glyph inside head (cycles CY / Geek Glasses / Terminal >_) */}
              <g fill="#F7F6F1">
                {activeGlyphPixels.map((p, i) => (
                  <rect
                    key={`g-${portraitMode}-${i}`}
                    x={p.x}
                    y={p.y}
                    width={3.15}
                    height={3.15}
                  />
                ))}
              </g>

              {/* Tiny 4-point spark lapel pin (homage to Builder Passport avatar) */}
              <g fill="#F7F6F1">
                <path d="M77 118 L78.6 121.4 L82 123 L78.6 124.6 L77 128 L75.4 124.6 L72 123 L75.4 121.4 Z" />
                <circle cx="85" cy="123" r="1.15" />
                <circle cx="69" cy="123" r="1.15" />
              </g>

              {/* Four cobalt corner crop marks */}
              <g
                stroke="#4C5BE5"
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="square"
              >
                <path d="M8 17 V8 H17" />
                <path d="M103 8 H112 V17" />
                <path d="M8 127 V136 H17" />
                <path d="M103 136 H112 V127" />
              </g>
            </svg>

            {/* Camera shutter flash on portrait cycle */}
            {shutterKey > 0 && (
              <span
                key={shutterKey}
                aria-hidden="true"
                className="shutter-flash pointer-events-none absolute inset-0 bg-white/90"
              />
            )}

            {/* Subtle hover micro-hint */}
            <span className="pointer-events-none absolute inset-x-1.5 bottom-1.5 rounded-[3px] bg-[#171717]/78 px-1.5 py-[2px] text-center font-mono text-[clamp(7px,0.58vw,8.5px)] tracking-[0.04em] text-[#F1EFE7] opacity-0 transition-opacity duration-200 group-hover/portrait:opacity-100">
              点击换证件照 {portraitMode + 1}/3
            </span>
          </button>
        </div>

        {/* Right KPI Stack */}
        <div className="flex flex-col pt-1">
          <div className="pb-[11%]">
            <div className="font-mono text-[clamp(8px,0.7vw,10px)] font-medium tracking-[0.12em] text-[#171717]/60 uppercase">
              YEARS IN ENGINEERING
            </div>
            <div
              className="mt-1 font-bold leading-none text-[#4C5BE5] tabular-nums"
              style={{
                fontFamily: "'Oswald', 'Anton', sans-serif",
                fontSize: 'clamp(1.7rem, 2.8vw, 2.5rem)',
              }}
            >
              {yearsDisplay}+
            </div>
          </div>

          <div className="border-t border-[#171717]/15 py-[11%]">
            <div className="font-mono text-[clamp(8px,0.7vw,10px)] font-medium tracking-[0.12em] text-[#171717]/60 uppercase">
              COMPANIES
            </div>
            <div
              className="mt-1 font-bold leading-none text-[#171717] tabular-nums"
              style={{
                fontFamily: "'Oswald', 'Anton', sans-serif",
                fontSize: 'clamp(1.7rem, 2.8vw, 2.5rem)',
              }}
            >
              {companiesDisplay}
            </div>
          </div>

          <div className="border-t border-[#171717]/15 pt-[10%] font-mono text-[clamp(8px,0.68vw,9.5px)] tracking-[0.08em] text-[#171717]/55">
            <div>
              {identity.sinceYear} — {identity.currentYear}
            </div>
            <div className="mt-0.5 text-[#4C5BE5]/85">{displayHandle}</div>
          </div>
        </div>
      </div>

      {/* Hero Offset-Shadow Name + Chinese Subtitle & Positioning Bio */}
      <div className="my-[2%]">
        <h2
          className="leading-[0.94] font-black tracking-[0.02em] text-[#4C5BE5] uppercase"
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: 'clamp(2.15rem, 4.4vw, 3.85rem)',
            textShadow: '2.5px 2.5px 0 #EA7773',
          }}
        >
          {identity.nameEn}
        </h2>
        <div
          className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[clamp(11px,0.98vw,13.5px)] font-semibold text-[#171717]"
          style={{ fontFamily: "'Noto Serif SC', 'Newsreader', serif" }}
        >
          <span>{identity.nameZh}</span>
          <span className="text-[#171717]/35">·</span>
          <span className="font-medium text-[#171717]/85">{identity.title}</span>
        </div>
        {bioSummary && (
          <p
            className="mt-1.5 line-clamp-2 text-[clamp(10px,0.82vw,12px)] leading-[1.55] text-[#171717]/72"
            style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
          >
            {bioSummary}
          </p>
        )}
      </div>

      {/* Bottom Recessed OCR-B 2-Line MRZ Strip (Click to Laser Scan) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleScanMrz();
        }}
        title="点击扫描护照机读码 MRZ"
        aria-label="扫描护照机读码 MRZ"
        className="group/mrz relative w-full cursor-pointer overflow-hidden rounded-[3px] border border-[#171717]/[0.08] bg-[#E5E1D6]/85 px-[3.5%] py-[2.8%] text-left shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:border-[#4C5BE5]/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
      >
        <div
          className={`overflow-hidden font-mono text-[clamp(7.5px,0.7vw,10.5px)] leading-[1.65] tracking-[0.11em] whitespace-nowrap transition-opacity duration-200 ${
            mrzVerified ? 'text-[#4C5BE5]/30' : 'text-[#171717]/75'
          }`}
        >
          <div className="truncate">{identity.mrzLine1}</div>
          <div className="truncate">{identity.mrzLine2}</div>
        </div>

        {/* Horizontal cobalt-cyan laser scan beam */}
        {scanKey > 0 && (
          <span
            key={`beam-${scanKey}`}
            aria-hidden="true"
            className="mrz-scan-beam pointer-events-none absolute inset-0"
          />
        )}

        {/* Inline verified stamp badge */}
        {mrzVerified && (
          <span
            key={`verified-${scanKey}`}
            style={{ '--d': '340ms' } as CSSProperties}
            className="reveal-stamp pointer-events-none absolute inset-0 flex items-center justify-center bg-[#E5E1D6]/88 font-mono text-[clamp(8px,0.72vw,10px)] font-bold tracking-[0.14em] text-[#4C5BE5] uppercase"
          >
            <span className="rounded-[2px] border border-[#4C5BE5]/60 bg-[#F7F6F1]/90 px-2 py-[2px]">
              PASSPORT VERIFIED · READY TO BUILD
            </span>
          </span>
        )}
      </button>
    </div>
  );
}

export function Spread01Right({
  data,
  isActive = true,
}: {
  data: ResumeData;
  isActive?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);

  const selectedIndex = activeIndex ?? pinnedIndex;
  const activeStamp = useMemo(
    () => (selectedIndex !== null ? data.yearStamps[selectedIndex] ?? null : null),
    [data.yearStamps, selectedIndex],
  );

  return (
    <div className="paper-surface relative flex h-full w-full flex-col justify-between bg-[#F1EFE7] py-[7%] pr-[10.5%] pl-[7%] text-[#171717]">
      {/* Headline Block */}
      <div className="pt-[2%]">
        <h2
          className="leading-[0.98] font-black tracking-[0.01em] text-[#171717] uppercase"
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: 'clamp(1.65rem, 3.05vw, 2.7rem)',
          }}
        >
          12 YEARS, STAMPED
        </h2>
        <p
          className="mt-2 text-[clamp(11.5px,1.02vw,14.5px)] leading-[1.45] text-[#171717]/80"
          style={{ fontFamily: "'Newsreader', 'Noto Serif SC', Georgia, serif" }}
        >
          {data.identity.tagline}
        </p>
      </div>

      {/* 4x3 Passport Year Stamps Grid */}
      <div
        className="my-auto grid grid-cols-4 gap-x-[3.5%] gap-y-[6%] py-[2%]"
        onMouseLeave={() => setActiveIndex(null)}
      >
        {data.yearStamps.slice(0, 12).map((stamp, idx) => {
          const tone = STAMP_TONE_STYLES[stamp.tone];
          const rotation = STAMP_ROTATIONS[idx % STAMP_ROTATIONS.length];
          const isSelected = selectedIndex === idx;

          return (
            <div
              key={`${stamp.year}-${idx}`}
              className={isActive ? 'reveal-stamp' : undefined}
              style={{ '--d': `${idx * 32}ms` } as CSSProperties}
            >
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={(e) => {
                  e.stopPropagation();
                  playMicroTick();
                  setPinnedIndex((prev) => (prev === idx ? null : idx));
                }}
                aria-pressed={pinnedIndex === idx}
                aria-label={`${stamp.year} ${stamp.company}: ${stamp.label}`}
                style={{
                  transform: `rotate(${isSelected ? 0 : rotation}deg) scale(${isSelected ? 1.07 : 1})`,
                  color: tone.ink,
                  backgroundColor: isSelected ? tone.activeBg : tone.wash,
                  borderColor: isSelected ? tone.ink : tone.border,
                }}
                className="group relative mx-auto flex aspect-square w-full max-w-[78px] cursor-pointer flex-col items-center justify-center rounded-full border border-dashed p-1 text-center transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4C5BE5]"
              >
                {/* Inner hairline passport ring */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[3.5px] rounded-full border"
                  style={{
                    borderColor: isSelected ? tone.ink : tone.border,
                    opacity: isSelected ? 0.55 : 0.35,
                  }}
                />

                <span
                  className="relative leading-none font-bold tracking-[0.03em]"
                  style={{
                    fontFamily: "'Oswald', 'Anton', sans-serif",
                    fontSize: 'clamp(12px, 1.25vw, 17px)',
                  }}
                >
                  {stamp.year}
                </span>
                <span className="relative mt-[3px] max-w-[92%] truncate font-mono text-[clamp(6.5px,0.56vw,8.5px)] font-medium tracking-[0.02em] opacity-85">
                  {stamp.label}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Bottom-Left Milestone Readout — intentionally constrained to 68% width
          to leave clean breathing room for the tilted HELLO sticker at bottom-right */}
      <div className="min-h-[54px] max-w-[68%] border-t border-[#171717]/12 pt-2.5">
        {activeStamp ? (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 font-mono text-[clamp(8.5px,0.72vw,10.5px)] font-semibold tracking-[0.06em]">
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: STAMP_TONE_STYLES[activeStamp.tone].ink }}
              />
              <span style={{ color: STAMP_TONE_STYLES[activeStamp.tone].ink }}>
                {activeStamp.year}
              </span>
              <span className="text-[#171717]/35">·</span>
              <span className="truncate text-[#171717]/80">{activeStamp.company}</span>
            </div>
            <p
              className="line-clamp-2 text-[clamp(10px,0.82vw,12px)] leading-[1.45] text-[#171717]/80"
              style={{ fontFamily: "'Noto Sans SC', sans-serif" }}
            >
              {activeStamp.detail}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="font-mono text-[clamp(8px,0.68vw,10px)] leading-[1.45] tracking-[0.04em] text-[#171717]/55">
              悬停或点击任意年份印章，查看里程碑
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[clamp(7.5px,0.62vw,9px)] text-[#171717]/60">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2E418C]" />
                PLUS
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C54E49]" />
                红星
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#96721A]" />
                喜马拉雅
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#24755D]" />
                PayerMax
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
