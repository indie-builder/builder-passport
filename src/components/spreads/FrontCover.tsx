import { useRef } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import type { ResumeData } from '../../data/resume';

// 25x21 dot-matrix halftone grid forming a bold geometric "CY" + spark monogram
// '2' = full silver foil dot, '1' = subtle edge-taper halftone dot, '.' = empty
const EMBLEM_GRID = [
  '..12222221...2221..1..122',
  '.1222222221..2222.121.222',
  '.2222222222..1222..1..222',
  '12222112222...2221...1221',
  '22221..1221...1222...222.',
  '2222...........2221.1221.',
  '2222...........1222.222..',
  '2222............2222221..',
  '2222............122222...',
  '2222.............22221...',
  '2222.............2222....',
  '2222.............2222....',
  '2222.............2222....',
  '2222.............2222....',
  '2222.............2222....',
  '22221..1221......2222....',
  '12222112222......2222....',
  '.2222222222......2222....',
  '.1222222221......2222....',
  '..12222221.......1221....',
] as const;

type EmblemDot = {
  cx: number;
  cy: number;
  r: number;
  opacity: number;
};

const EMBLEM_DOTS: EmblemDot[] = [];
const GRID_COLS = EMBLEM_GRID[0].length;
const GRID_ROWS = EMBLEM_GRID.length;
const CELL = 10;

for (let row = 0; row < GRID_ROWS; row++) {
  const line = EMBLEM_GRID[row];
  for (let col = 0; col < GRID_COLS; col++) {
    const ch = line[col];
    if (ch === '2' || ch === '1') {
      EMBLEM_DOTS.push({
        cx: col * CELL + CELL / 2,
        cy: row * CELL + CELL / 2,
        r: ch === '2' ? 3.55 : 2.65,
        opacity: ch === '2' ? 0.96 : 0.68,
      });
    }
  }
}

export function FrontCover({
  data,
  onOpen,
  cornerLift = false,
  onCornerHover,
}: {
  data: ResumeData;
  onOpen: () => void;
  cornerLift?: boolean;
  onCornerHover?: (lifting: boolean) => void;
}) {
  const coverRef = useRef<HTMLButtonElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const cornerLiftRef = useRef(false);

  const setCornerHover = (lifting: boolean) => {
    if (lifting === cornerLiftRef.current) return;
    cornerLiftRef.current = lifting;
    onCornerHover?.(lifting);
  };

  const handlePointerEnter = () => {
    const el = coverRef.current;
    if (!el) return;
    rectRef.current = el.getBoundingClientRect();
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const el = coverRef.current;
    if (!el) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--foil-x', `${x.toFixed(1)}%`);
    el.style.setProperty('--foil-y', `${y.toFixed(1)}%`);
    setCornerHover(x >= 64);
  };

  const handlePointerLeave = () => {
    rectRef.current = null;
    setCornerHover(false);
    const el = coverRef.current;
    if (!el) return;
    el.style.setProperty('--foil-x', '38%');
    el.style.setProperty('--foil-y', '28%');
  };

  const handleClick = () => {
    setCornerHover(false);
    onOpen();
  };

  const cleanHandle = data.identity.handle.replace(/^@/, '').toUpperCase();

  return (
    <button
      ref={coverRef}
      type="button"
      onClick={handleClick}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={`打开 ${data.identity.nameZh} 的工程护照`}
      style={
        {
          '--foil-x': '38%',
          '--foil-y': '28%',
        } as CSSProperties
      }
      className="leather-cover leather-cover-front group relative h-full w-full overflow-hidden text-left select-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      {/* Subtle grazing calfskin light sheen matching BackCover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(115% 88% at 24% 18%, rgba(128, 152, 245, 0.24) 0%, rgba(57, 74, 143, 0.04) 48%, rgba(14, 20, 50, 0.36) 100%)',
        }}
      />

      {/* Interactive metallic sheen across cover leather */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(62% 52% at var(--foil-x) var(--foil-y), rgba(226, 236, 255, 0.16) 0%, rgba(164, 186, 255, 0.04) 48%, transparent 72%)',
        }}
      />

      {/* Beveled cover rim & inner vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-r-[18px] rounded-l-[3px]"
        style={{
          boxShadow:
            'inset -2px 0 4px rgba(10, 15, 38, 0.5), inset 0 1px 1px rgba(210, 224, 255, 0.28), inset 0 -2px 5px rgba(10, 15, 38, 0.45)',
        }}
      />

      {/* Spine strip highlight + vertical debossed hinge groove on left */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[8%]"
        style={{
          background:
            'linear-gradient(90deg, rgba(16, 23, 56, 0.45) 0%, rgba(182, 200, 255, 0.12) 48%, rgba(14, 20, 48, 0.55) 86%, rgba(215, 226, 255, 0.22) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[7.6%] w-[3px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(11, 16, 40, 0.72) 0%, rgba(16, 24, 58, 0.4) 55%, rgba(210, 224, 255, 0.28) 100%)',
        }}
      />

      {/* Foil-stamped cover content */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between py-[6.5%] pl-[12.5%] pr-[6.5%]">
        {/* Top Row: micro-caps + stacked foil title */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <span
            className="pt-1 font-mono text-[clamp(8px,0.72vw,10.5px)] font-medium tracking-[0.16em] uppercase"
            style={{
              color: '#CDD5E6',
              textShadow: '0 1px 1px rgba(12, 18, 46, 0.65)',
            }}
          >
            {data.identity.nameEn}
          </span>

          <div className="flex flex-col items-center text-center">
            <div className="relative">
              {/* Zero-filter embossed shadow layer behind gradient-clipped foil title */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 translate-y-[1.2px] leading-[0.94] font-black tracking-[0.04em] text-[#0B112C]/65 uppercase select-none"
                style={{
                  fontFamily: "'Oswald', 'Anton', 'Noto Sans SC', sans-serif",
                  fontSize: 'clamp(1.35rem, 2.55vw, 2.35rem)',
                }}
              >
                <span className="block">BUILDER</span>
                <span className="block">PASSPORT</span>
              </div>
              <h1
                className="relative leading-[0.94] font-black tracking-[0.04em] uppercase"
                style={{
                  fontFamily: "'Oswald', 'Anton', 'Noto Sans SC', sans-serif",
                  fontSize: 'clamp(1.35rem, 2.55vw, 2.35rem)',
                  backgroundImage: cornerLift
                    ? 'linear-gradient(120deg, #E8F3FF 0%, #FFFFFF 36%, #B4E5FF 64%, #DCE8FF 100%)'
                    : 'radial-gradient(circle at var(--foil-x) var(--foil-y), #FFFFFF 0%, #DCE3F0 32%, #ABB6CE 68%, #E6ECF7 100%)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                <span className="block">BUILDER</span>
                <span className="block">PASSPORT</span>
              </h1>
            </div>
            <span
              className="mt-1.5 text-[clamp(8.5px,0.75vw,11px)] tracking-[0.32em]"
              style={{
                fontFamily: "'Noto Serif SC', 'Newsreader', serif",
                color: 'rgba(214, 223, 240, 0.72)',
                textShadow: '0 1px 1px rgba(11, 17, 44, 0.6)',
              }}
            >
              个人工程护照
            </span>
          </div>

          <span
            className="pt-1 text-right font-mono text-[clamp(8px,0.72vw,10.5px)] font-medium tracking-[0.14em]"
            style={{
              color: '#CDD5E6',
              textShadow: '0 1px 1px rgba(12, 18, 46, 0.65)',
            }}
          >
            {data.identity.sinceYear}–{data.identity.currentYear}
          </span>
        </div>

        {/* Center: Dot-matrix halftone monogram emblem */}
        <div className="my-auto flex items-center justify-center py-[4%]">
          <div className="relative w-[68%] max-w-[260px] aspect-[25/20] transition-transform duration-500 ease-out group-hover:scale-[1.02]">
            <svg
              viewBox={`0 0 ${GRID_COLS * CELL} ${GRID_ROWS * CELL}`}
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="cy-silver-foil"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#EFF4FC" />
                  <stop offset="38%" stopColor="#BCC7DC" />
                  <stop offset="68%" stopColor="#E6EDF8" />
                  <stop offset="100%" stopColor="#93A0BD" />
                </linearGradient>
                <linearGradient
                  id="cy-holo-foil"
                  x1="0%"
                  y1="12%"
                  x2="100%"
                  y2="88%"
                >
                  <stop offset="0%" stopColor="#6E8EFF" />
                  <stop offset="28%" stopColor="#8CE8FF" />
                  <stop offset="52%" stopColor="#F4F9FF" />
                  <stop offset="76%" stopColor="#7C9BFF" />
                  <stop offset="100%" stopColor="#A5F0FF" />
                </linearGradient>
              </defs>
              {/* Lightweight offset shadow layer replacing expensive SVG feDropShadow */}
              <g transform="translate(0, 1.3)" fill="#0D1438" fillOpacity="0.48">
                {EMBLEM_DOTS.map((dot, idx) => (
                  <circle
                    key={`sh-${idx}`}
                    cx={dot.cx}
                    cy={dot.cy}
                    r={dot.r}
                  />
                ))}
              </g>
              <g>
                {EMBLEM_DOTS.map((dot, idx) => (
                  <circle
                    key={idx}
                    cx={dot.cx}
                    cy={dot.cy}
                    r={dot.r}
                    fill="url(#cy-silver-foil)"
                    fillOpacity={dot.opacity}
                  />
                ))}
              </g>
              {/* Iridescent holographic sapphire-cyan-silver foil layer on corner lift */}
              <g
                className={`transition-opacity duration-350 ease-out ${
                  cornerLift ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {EMBLEM_DOTS.map((dot, idx) => (
                  <circle
                    key={`holo-${idx}`}
                    cx={dot.cx}
                    cy={dot.cy}
                    r={dot.r}
                    fill="url(#cy-holo-foil)"
                    fillOpacity={dot.opacity}
                  />
                ))}
              </g>
            </svg>

            {/* Subtle hover foil glint sweep over halftone emblem */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-10 opacity-0 mix-blend-screen transition-opacity duration-500 group-hover:opacity-65"
              style={{
                background:
                  'radial-gradient(46% 46% at var(--foil-x) var(--foil-y), rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.1) 26%, transparent 50%)',
              }}
            />
          </div>
        </div>

        {/* Bottom: Silver foil holder signature */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <div
            className="font-mono text-[clamp(9px,0.82vw,11.5px)] font-medium tracking-[0.2em] uppercase"
            style={{
              color: '#D7DFEE',
              textShadow: '0 1px 1px rgba(11, 17, 44, 0.65)',
            }}
          >
            {cleanHandle} · {data.identity.nameZh}
          </div>
          <span className="font-mono text-[clamp(7.5px,0.65vw,9px)] tracking-[0.18em] uppercase text-[#C9D3EA]/50 transition-colors duration-300 group-hover:text-[#E5ECF9]/85">
            CLICK TO OPEN · 点击翻阅
          </span>
        </div>
      </div>
    </button>
  );
}
