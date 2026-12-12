import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";
import type { PassportState, ResumeData } from "../../data/resume";
import { playCardSlide, playMicroTick } from "../../lib/sounds";

type RevealStyle = CSSProperties & { "--d"?: string };

const MAGNETIC_RADIUS = 42;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// 27x13 halftone dot matrix depicting a clean Swiss gift/package-spark emblem matching /tmp/wrapped-s3-8.png
const HALFTONE_COLS = 27;
const HALFTONE_ROWS = 13;

function getHalftoneRadius(col: number, row: number): number {
  const cx = 13;
  const dx = Math.abs(col - cx);

  // Ribbon bow arcs at rows 1..2
  const isLeftBow = row >= 1 && row <= 2 && col >= 9 && col <= 12 && !(row === 1 && col === 9);
  const isRightBow = row >= 1 && row <= 2 && col >= 14 && col <= 17 && !(row === 1 && col === 17);
  const isKnot = row === 2 && col === 13;

  // Lid band at rows 3..4 (with slight center ribbon gap)
  const isLid = row >= 3 && row <= 4 && dx <= 6 && col !== 13;

  // Box body at rows 6..10 (split into crisp left & right halves by vertical ribbon channel at col 12..13? Keep symmetric gap at col 13)
  const isBody = row >= 6 && row <= 10 && dx <= 5 && col !== 13;

  if (isKnot) return 2.9;
  if (isLeftBow || isRightBow) {
    // Taper bow outer corners softly
    if ((col === 10 || col === 16) && row === 2) return 1.5;
    return 2.65;
  }
  if (isLid) return 2.9;
  if (isBody) return 2.85;

  // Background subtle Swiss dot field
  return 0.95;
}

export function BackCover({
  data,
  onReopen,
}: {
  data: ResumeData;
  onReopen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onReopen();
      }}
      aria-label={`重新翻开 ${data.identity.nameEn} 个人工程护照`}
      className="group relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-l-[18px] rounded-r-[3px] bg-[#334383] p-[8%] text-center select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
      style={{
        containerType: "inline-size",
        backgroundImage:
          "var(--leather-texture), linear-gradient(135deg, #3D4F98 0%, #2B3972 62%, #232F60 100%)",
        backgroundSize: "110px 110px, cover",
        boxShadow:
          "inset 1px 1px 0 rgba(255,255,255,0.16), inset -4px 0 12px rgba(10,16,42,0.42)",
      }}
    >
      {/* Subtle leather grazing light sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            "radial-gradient(circle at 22% 18%, rgba(145, 165, 255, 0.25), transparent 54%), linear-gradient(90deg, transparent 84%, rgba(12, 18, 46, 0.35) 100%)",
        }}
      />

      {/* Vertical debossed spine hinge groove on the right (matching /tmp/wrapped-s3-8.png) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-[7.5%] w-[6px]"
        style={{
          background:
            "linear-gradient(90deg, rgba(16, 22, 54, 0.55) 0%, rgba(18, 25, 60, 0.72) 45%, rgba(140, 158, 232, 0.2) 100%)",
        }}
      />

      {/* Top spacer to keep emblem visually dead-center */}
      <div className="relative z-10 h-5" />

      {/* Centered blind-debossed monogram emblem */}
      <div className="relative z-10 flex flex-col items-center justify-center transition-transform duration-300 group-hover:scale-[1.03]">
        <svg
          viewBox="0 0 96 96"
          className="h-[clamp(58px,22cqi,96px)] w-[clamp(58px,22cqi,96px)]"
          aria-hidden="true"
        >
          {/* Subtle lower-right highlight edge for blind-deboss illusion */}
          <g transform="translate(1.1, 1.3)" fill="rgba(162, 178, 245, 0.14)">
            <path d="M24 23 C24 18 28 15 33 15 H68 C73 15 76 20 73 25 L59 45 C57 48 54 49 50 49 H31 C26 49 24 45 24 41 Z" />
            <path d="M72 73 C72 78 68 81 63 81 H28 C23 81 20 76 23 71 L37 51 C39 48 42 47 46 47 H65 C70 47 72 51 72 55 Z" />
          </g>
          {/* Deep blind-debossed indigo fill */}
          <g fill="#222D5E" opacity="0.88">
            <path d="M24 23 C24 18 28 15 33 15 H68 C73 15 76 20 73 25 L59 45 C57 48 54 49 50 49 H31 C26 49 24 45 24 41 Z" />
            <path d="M72 73 C72 78 68 81 63 81 H28 C23 81 20 76 23 71 L37 51 C39 48 42 47 46 47 H65 C70 47 72 51 72 55 Z" />
          </g>
          {/* Subtle top-left inner shadow rim */}
          <g
            fill="none"
            stroke="rgba(13, 19, 46, 0.5)"
            strokeWidth="1"
            transform="translate(-0.5, -0.5)"
          >
            <path d="M25 23 C25 18.5 28.5 16 33 16 H67.5" />
            <path d="M37 51 C39 48.5 42 48 46 48 H65" />
          </g>
        </svg>
      </div>

      {/* Bottom subtle silver foil colophon */}
      <div className="relative z-10 flex flex-col items-center gap-1 pb-[1%]">
        <span
          className="font-mono font-medium tracking-[0.26em] text-[#D0D8F5]/82 uppercase drop-shadow-[0_1px_1px_rgba(12,18,46,0.55)] transition-colors group-hover:text-[#EFF3FF]"
          style={{ fontSize: "clamp(0.48rem, 1.9cqi, 0.66rem)" }}
        >
          CHEN YUAN · BUILDER PASSPORT
        </span>
        <span
          className="font-mono tracking-[0.14em] text-[#C8D2F5]/0 transition-all duration-200 group-hover:text-[#C8D2F5]/55"
          style={{ fontSize: "clamp(0.42rem, 1.55cqi, 0.54rem)" }}
        >
          点击重新翻开护照
        </span>
      </div>
    </button>
  );
}

export function CompanionCard({
  data,
  onJump,
  isActive = true,
}: {
  data: ResumeData;
  onJump: (s: PassportState) => void;
  isActive?: boolean;
}) {
  const [activeQaIndex, setActiveQaIndex] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const quickQAs = data.contact.quickQAs.slice(0, 3);
  const activeQa = activeQaIndex !== null ? quickQAs[activeQaIndex] : null;

  // Magnetic ripple refs: zero React re-renders per pointermove frame
  const svgRef = useRef<SVGSVGElement | null>(null);
  const circleRefs = useRef<(SVGCircleElement | null)[]>([]);
  const activeDotIndicesRef = useRef<Set<number>>(new Set());
  const rectRef = useRef<DOMRect | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef(0);

  const resetMagneticDots = () => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    pointerRef.current = null;
    for (const idx of activeDotIndicesRef.current) {
      const el = circleRefs.current[idx];
      if (el) {
        el.style.transform = "";
        el.style.fill = "";
      }
    }
    activeDotIndicesRef.current.clear();
  };

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopySiteLink = () => {
    playMicroTick();
    if (typeof window === "undefined") return;
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(cleanUrl).catch(() => {});
    }
    setCopiedLink(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedLink(false);
      copyTimerRef.current = null;
    }, 1800);
  };

  const flushMagneticRipple = () => {
    rafRef.current = 0;
    const pt = pointerRef.current;
    if (!pt) return;

    const nextActive = new Set<number>();
    const prevActive = activeDotIndicesRef.current;

    for (let col = 0; col < HALFTONE_COLS; col++) {
      const cx = 5 + col * 10;
      const dx = cx - pt.x;
      if (Math.abs(dx) > MAGNETIC_RADIUS) continue;

      for (let row = 0; row < HALFTONE_ROWS; row++) {
        const cy = 5 + row * 10;
        const dy = cy - pt.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= MAGNETIC_RADIUS) continue;

        const idx = col * HALFTONE_ROWS + row;
        const el = circleRefs.current[idx];
        if (!el) continue;

        const influence = Math.cos((dist / MAGNETIC_RADIUS) * (Math.PI / 2));
        const scale = 1 + 0.45 * influence;
        el.style.transform = `scale(${scale.toFixed(3)})`;
        el.style.fill = influence > 0.18 ? "#394A8F" : "";
        nextActive.add(idx);
      }
    }

    for (const idx of prevActive) {
      if (!nextActive.has(idx)) {
        const el = circleRefs.current[idx];
        if (el) {
          el.style.transform = "";
          el.style.fill = "";
        }
      }
    }
    activeDotIndicesRef.current = nextActive;
  };

  const handleHalftoneEnter = () => {
    if (prefersReducedMotion()) return;
    rectRef.current = svgRef.current?.getBoundingClientRect() ?? null;
  };

  const handleHalftoneMove = (e: PointerEvent<SVGSVGElement>) => {
    if (prefersReducedMotion()) return;
    const rect = rectRef.current ?? svgRef.current?.getBoundingClientRect() ?? null;
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    rectRef.current = rect;
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 270,
      y: ((e.clientY - rect.top) / rect.height) * 130,
    };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(flushMagneticRipple);
    }
  };

  const handleHalftoneLeave = () => {
    rectRef.current = null;
    resetMagneticDots();
  };

  const githubUrl =
    data.links.rows.find((r) => r.url.toLowerCase().includes("github"))?.url ??
    `https://github.com/${data.identity.handle.replace(/^@/, "")}`;
  const portfolioUrl = data.links.rows.find(
    (r) => r.id === "portfolio" || r.url.toLowerCase().includes("portfolio"),
  )?.url;
  const yuqueUrl =
    data.links.rows.find(
      (r) => r.url.toLowerCase().includes("yuque") || r.title.includes("语雀"),
    )?.url ?? "https://www.yuque.com";

  return (
    <aside
      className="relative flex h-full w-full flex-col justify-between bg-[#EFE3CE] p-[7.5%] text-[#171614]"
      style={{ containerType: "inline-size" }}
      aria-label="联系与快速问答卡片"
    >
      {/* Top split header matching /tmp/wrapped-s3-8.png */}
      <div className="flex items-start justify-between gap-3">
        <h2
          className="max-w-[60%] font-semibold tracking-[-0.02em] text-[#171614]"
          style={{
            fontFamily: "'Noto Sans SC', 'Newsreader', sans-serif",
            fontSize: "clamp(1.02rem, 4.7cqi, 1.52rem)",
            lineHeight: 1.16,
          }}
        >
          {data.contact.cardTitle}
        </h2>

        <div className="shrink-0 text-right">
          <div
            className="font-semibold tracking-[-0.015em] text-[#171614]"
            style={{
              fontFamily: "'Noto Sans SC', sans-serif",
              fontSize: "clamp(0.84rem, 3.6cqi, 1.18rem)",
              lineHeight: 1.16,
            }}
          >
            {data.contact.cardRightTop}
          </div>
          <div
            className="font-mono font-medium text-[#171614]/80"
            style={{
              fontSize: "clamp(0.8rem, 3.4cqi, 1.12rem)",
              lineHeight: 1.18,
            }}
          >
            {data.contact.cardRightBottom}
          </div>
        </div>
      </div>

      {/* Fixed-height center stage: swaps cleanly between Dot-Matrix Halftone and Archival Note Card with zero layout jump */}
      <div className="relative my-[3%] flex-1 min-h-0">
        {/* Default view: Swiss Dot-Matrix Halftone Illustration */}
        <div
          aria-hidden={activeQa !== null}
          className={`absolute inset-0 flex items-center justify-center transition-all duration-200 ${
            activeQa === null
              ? "opacity-100 scale-100"
              : "pointer-events-none opacity-0 scale-[0.97]"
          }`}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 270 130"
            className="h-auto max-h-full w-full max-w-[94%] cursor-crosshair"
            role="img"
            aria-label="点阵半调图形插画"
            onPointerEnter={handleHalftoneEnter}
            onPointerMove={handleHalftoneMove}
            onPointerLeave={handleHalftoneLeave}
          >
            {Array.from({ length: HALFTONE_COLS }, (_, col) => (
              <g
                key={col}
                className={isActive ? "reveal-rise" : undefined}
                style={{ "--d": `${col * 16}ms` } as RevealStyle}
              >
                {Array.from({ length: HALFTONE_ROWS }, (_, row) => {
                  const r = getHalftoneRadius(col, row);
                  const isBold = r > 1.3;
                  const flatIdx = col * HALFTONE_ROWS + row;
                  return (
                    <circle
                      key={row}
                      ref={(node) => {
                        circleRefs.current[flatIdx] = node;
                      }}
                      cx={5 + col * 10}
                      cy={5 + row * 10}
                      r={r}
                      fill="#171614"
                      opacity={isBold ? 0.96 : 0.62}
                      style={{
                        transformBox: "fill-box",
                        transformOrigin: "center",
                        transition: "transform 160ms ease-out, fill 160ms ease-out",
                      }}
                    />
                  );
                })}
              </g>
            ))}
          </svg>
        </div>

        {/* Active Q&A view: Archival Note Card in-place */}
        <div
          aria-live="polite"
          className={`absolute inset-0 flex flex-col justify-between rounded-[3px] border border-dashed border-[#171614]/25 bg-[#F6EFE1] p-[5.5%] transition-all duration-200 ${
            activeQa !== null
              ? "opacity-100 translate-y-0"
              : "pointer-events-none opacity-0 translate-y-1.5"
          }`}
        >
          {activeQa && activeQaIndex !== null ? (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-[#171614]/12 pb-2">
                <span
                  className="inline-flex items-center rounded-[2px] bg-[#171614] px-1.5 py-0.5 font-mono font-semibold tracking-[0.08em] text-[#F5EFE2]"
                  style={{ fontSize: "clamp(0.48rem, 1.8cqi, 0.62rem)" }}
                >
                  Q{activeQaIndex + 1}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playCardSlide(false);
                    setActiveQaIndex(null);
                  }}
                  className="font-mono text-[#524B3E] transition-colors hover:text-[#171614] cursor-pointer"
                  style={{ fontSize: "clamp(0.5rem, 1.85cqi, 0.64rem)" }}
                >
                  ← 返回插画
                </button>
              </div>

              <div className="my-auto overflow-y-auto py-2">
                <h3
                  className="font-semibold text-[#171614]"
                  style={{
                    fontFamily: "'Noto Sans SC', 'Newsreader', sans-serif",
                    fontSize: "clamp(0.68rem, 2.55cqi, 0.86rem)",
                    lineHeight: 1.32,
                  }}
                >
                  {activeQa.question}
                </h3>
                <p
                  className="mt-2 text-[#2D2922]"
                  style={{
                    fontFamily: "'Noto Sans SC', sans-serif",
                    fontSize: "clamp(0.58rem, 2.15cqi, 0.74rem)",
                    lineHeight: 1.56,
                  }}
                >
                  {activeQa.answer}
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* 3 clickable Quick-Q&A chips */}
      <div className="mb-[3.5%] flex flex-wrap gap-1.5">
        {quickQAs.map((qa, idx) => {
          const isSelected = activeQaIndex === idx;
          return (
            <button
              key={qa.question}
              type="button"
              aria-pressed={isSelected}
              onClick={(e) => {
                e.stopPropagation();
                const next = activeQaIndex === idx ? null : idx;
                playCardSlide(next !== null);
                setActiveQaIndex(next);
              }}
              className="rounded-full border px-2.5 py-1 text-left transition-colors cursor-pointer"
              style={{
                fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)",
                borderColor: isSelected ? "#171614" : "rgba(23, 22, 20, 0.22)",
                backgroundColor: isSelected ? "#171614" : "rgba(255, 252, 245, 0.45)",
                color: isSelected ? "#F5EFE2" : "#1D1B17",
              }}
            >
              {qa.question}
            </button>
          );
        })}
      </div>

      {/* Full-width solid black CTA button + bottom quick links */}
      <div>
        <a
          href={data.contact.ctaUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="group flex w-full items-center justify-between bg-[#151513] px-4 py-[clamp(9px,2.8cqi,14px)] text-[#F5EFE2] transition-colors hover:bg-[#272621]"
          style={{ fontSize: "clamp(0.7rem, 2.65cqi, 0.88rem)" }}
        >
          <span className="font-medium tracking-[0.01em]">{data.contact.ctaLabel}</span>
          <span
            aria-hidden="true"
            className="font-mono transition-transform duration-200 group-hover:translate-x-1"
          >
            →
          </span>
        </a>

        {/* Subtle bottom quick navigation links */}
        <div
          className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono text-[#524B3E]"
          style={{ fontSize: "clamp(0.52rem, 1.95cqi, 0.66rem)" }}
        >
          <div className="flex items-center gap-2">
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="hover:text-[#171614] hover:underline underline-offset-2"
            >
              GitHub
            </a>
            <span aria-hidden="true" className="opacity-35">
              ·
            </span>
            {portfolioUrl ? (
              <a
                href={portfolioUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="hover:text-[#171614] hover:underline underline-offset-2"
              >
                作品集
              </a>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJump(4);
                }}
                className="hover:text-[#171614] hover:underline underline-offset-2 cursor-pointer"
              >
                作品集
              </button>
            )}
            <span aria-hidden="true" className="opacity-35">
              ·
            </span>
            <a
              href={yuqueUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="hover:text-[#171614] hover:underline underline-offset-2"
            >
              语雀
            </a>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playMicroTick();
                window.print();
              }}
              className="hover:text-[#171614] hover:underline underline-offset-2 cursor-pointer"
            >
              保存 PDF
            </button>
            <span aria-hidden="true" className="opacity-35">
              ·
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCopySiteLink();
              }}
              className="hover:text-[#171614] hover:underline underline-offset-2 cursor-pointer"
            >
              {copiedLink ? "已复制 ✓" : "复制链接"}
            </button>
            <span aria-hidden="true" className="opacity-35">
              ·
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJump(0);
              }}
              className="hover:text-[#171614] hover:underline underline-offset-2 cursor-pointer"
            >
              重翻护照 ↺
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
