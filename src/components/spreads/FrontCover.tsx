import { useRef, type CSSProperties, type PointerEvent } from "react";
import type { ResumeData } from "../../data/resume";
import { EMBLEM_GRID } from "../../lib/visuals";

const CELL = 10, GRID_COLS = EMBLEM_GRID[0].length, GRID_ROWS = EMBLEM_GRID.length;
const EMBLEM_DOTS = EMBLEM_GRID.flatMap((line, row) =>
  Array.from(line, (ch, col) =>
    ch === "2" || ch === "1"
      ? { cx: col * CELL + CELL / 2, cy: row * CELL + CELL / 2, r: ch === "2" ? 3.55 : 2.65, o: ch === "2" ? 0.96 : 0.68 }
      : null,
  ).filter((d): d is NonNullable<typeof d> => d !== null),
);

export function FrontCover({
  data, onOpen, cornerLift = false, onCornerHover,
}: { data: ResumeData; onOpen: () => void; cornerLift?: boolean; onCornerHover?: (lifting: boolean) => void }) {
  const coverRef = useRef<HTMLButtonElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const liftRef = useRef(false);
  const setLift = (v: boolean) => { if (v !== liftRef.current) { liftRef.current = v; onCornerHover?.(v); } };

  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const el = coverRef.current;
    if (!el) return;
    const r = (rectRef.current ??= el.getBoundingClientRect());
    if (r.width <= 0 || r.height <= 0) return;
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100;
    el.style.setProperty("--foil-x", `${x.toFixed(1)}%`);
    el.style.setProperty("--foil-y", `${y.toFixed(1)}%`);
    setLift(x >= 64 && x <= 96);
  };

  const onLeave = () => {
    rectRef.current = null; setLift(false);
    coverRef.current?.style.setProperty("--foil-x", "38%");
    coverRef.current?.style.setProperty("--foil-y", "28%");
  };

  const handle = data.identity.handle.replace(/^@/, "").toUpperCase();
  const foilShadow = { color: "#CDD5E6", textShadow: "0 1px 1px rgba(12,18,46,0.65)" };

  return (
    <button
      ref={coverRef} type="button"
      onClick={() => { setLift(false); onOpen(); }}
      onPointerEnter={() => { if (coverRef.current) rectRef.current = coverRef.current.getBoundingClientRect(); }}
      onPointerMove={onMove} onPointerLeave={onLeave}
      aria-label={`打开 ${data.identity.nameZh} 的工程护照`}
      style={{ "--foil-x": "38%", "--foil-y": "28%" } as CSSProperties}
      className="leather-cover leather-cover-front group relative h-full w-full overflow-hidden text-left select-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(115% 88% at 24% 18%, rgba(128,152,245,0.24) 0%, rgba(57,74,143,0.04) 48%, rgba(14,20,50,0.36) 100%)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: "radial-gradient(62% 52% at var(--foil-x) var(--foil-y), rgba(226,236,255,0.16) 0%, rgba(164,186,255,0.04) 48%, transparent 72%)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-r-[18px] rounded-l-[3px]" style={{ boxShadow: "inset -2px 0 4px rgba(10,15,38,0.5), inset 0 1px 1px rgba(210,224,255,0.28), inset 0 -2px 5px rgba(10,15,38,0.45)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[8%]" style={{ background: "linear-gradient(90deg, rgba(16,23,56,0.45) 0%, rgba(182,200,255,0.12) 48%, rgba(14,20,48,0.55) 86%, rgba(215,226,255,0.22) 100%)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[7.6%] w-[3px]" style={{ background: "linear-gradient(90deg, rgba(11,16,40,0.72) 0%, rgba(16,24,58,0.4) 55%, rgba(210,224,255,0.28) 100%)" }} />

      <div className="relative z-10 flex h-full w-full flex-col justify-between py-[6.5%] pl-[12.5%] pr-[6.5%]">
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <span className="font-mono-mrz pt-1 text-[clamp(8px,0.72vw,10.5px)] font-medium tracking-[0.16em] uppercase" style={foilShadow}>{data.identity.nameEn}</span>
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <div aria-hidden="true" className="font-display pointer-events-none absolute inset-0 translate-y-[1.2px] leading-[0.94] font-black tracking-[0.04em] text-[#0B112C]/65 uppercase select-none" style={{ fontSize: "clamp(1.35rem, 2.55vw, 2.35rem)" }}>
                <span className="block">BUILDER</span><span className="block">PASSPORT</span>
              </div>
              <h1
                className="font-display relative leading-[0.94] font-black tracking-[0.04em] uppercase"
                style={{
                  fontSize: "clamp(1.35rem, 2.55vw, 2.35rem)",
                  backgroundImage: cornerLift
                    ? "linear-gradient(120deg, #E8F3FF 0%, #FFFFFF 36%, #B4E5FF 64%, #DCE8FF 100%)"
                    : "radial-gradient(circle at var(--foil-x) var(--foil-y), #FFFFFF 0%, #DCE3F0 32%, #ABB6CE 68%, #E6ECF7 100%)",
                  WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
                }}
              >
                <span className="block">BUILDER</span><span className="block">PASSPORT</span>
              </h1>
            </div>
            <span className="font-editorial mt-1.5 text-[clamp(8.5px,0.75vw,11px)] tracking-[0.32em]" style={{ color: "rgba(214,223,240,0.72)", textShadow: "0 1px 1px rgba(11,17,44,0.6)" }}>个人工程护照</span>
          </div>
          <span className="font-mono-mrz pt-1 text-right text-[clamp(8px,0.72vw,10.5px)] font-medium tracking-[0.14em]" style={foilShadow}>{data.identity.sinceYear}–{data.identity.currentYear}</span>
        </div>

        <div className="my-auto flex items-center justify-center py-[4%]">
          <div className="relative w-[68%] max-w-[260px] aspect-[25/20] transition-transform duration-500 ease-out group-hover:scale-[1.02]">
            <svg viewBox={`0 0 ${GRID_COLS * CELL} ${GRID_ROWS * CELL}`} className="h-full w-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="cy-silver-foil" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#EFF4FC" /><stop offset="38%" stopColor="#BCC7DC" /><stop offset="68%" stopColor="#E6EDF8" /><stop offset="100%" stopColor="#93A0BD" />
                </linearGradient>
                <linearGradient id="cy-holo-foil" x1="0%" y1="12%" x2="100%" y2="88%">
                  <stop offset="0%" stopColor="#6E8EFF" /><stop offset="28%" stopColor="#8CE8FF" /><stop offset="52%" stopColor="#F4F9FF" /><stop offset="76%" stopColor="#7C9BFF" /><stop offset="100%" stopColor="#A5F0FF" />
                </linearGradient>
                <g id="cy-emblem-dots">
                  {EMBLEM_DOTS.map((d, i) => <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fillOpacity={d.o} />)}
                </g>
              </defs>
              <use href="#cy-emblem-dots" transform="translate(0, 1.3)" fill="#0D1438" opacity={0.48} />
              <use href="#cy-emblem-dots" fill="url(#cy-silver-foil)" />
              <use href="#cy-emblem-dots" fill="url(#cy-holo-foil)" className={`transition-opacity duration-350 ease-out ${cornerLift ? "opacity-100" : "opacity-0"}`} />
            </svg>
            <div aria-hidden="true" className="pointer-events-none absolute -inset-10 opacity-0 mix-blend-screen transition-opacity duration-500 group-hover:opacity-65" style={{ background: "radial-gradient(46% 46% at var(--foil-x) var(--foil-y), rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.1) 26%, transparent 50%)" }} />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 text-center">
          <div className="font-mono-mrz text-[clamp(9px,0.82vw,11.5px)] font-medium tracking-[0.2em] uppercase" style={{ color: "#D7DFEE", textShadow: "0 1px 1px rgba(11,17,44,0.65)" }}>
            {handle} · {data.identity.nameZh}
          </div>
          <span className="font-mono-mrz text-[clamp(7.5px,0.65vw,9px)] tracking-[0.18em] uppercase text-[#C9D3EA]/50 transition-colors duration-300 group-hover:text-[#E5ECF9]/85">
            CLICK TO OPEN · 点击翻阅
          </span>
        </div>
      </div>
    </button>
  );
}
