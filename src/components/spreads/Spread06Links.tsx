import { type CSSProperties, useState } from "react";
import type { LinkRow, ResumeData } from "../../data/resume";
import { playStampThunk } from "../../lib/sounds";

type RevealStyle = CSSProperties & { "--d"?: string };

const PILL_STYLES: Record<LinkRow["pillTone"], { bg: string; text: string }> = {
  coral: { bg: "#C95B68", text: "#FFF8F7" },
  gold: { bg: "#D1B255", text: "#1E190C" },
  mint: { bg: "#76B89E", text: "#10231B" },
};

function buildScallopedSealPath(cx: number, cy: number, teeth: number, rOuter: number, rInner: number): string {
  const points: string[] = [];
  const total = teeth * 2;
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI * 2) / total - Math.PI / 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    points.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${points.join(" ")} Z`;
}

const GOLD_SEAL_OUTER_PATH = buildScallopedSealPath(64, 64, 38, 60, 54.5);
const STAMP_ANGLES = [-6.5, 4.5, -3.5, 6, -7, 3, -5, 5.5] as const;
const MAX_VISITOR_STAMPS = 8;

const COLLECTIBLE_STAMPS = [
  {
    top: "VISITOR VERIFIED",
    main: "READ · 2026",
    color: "#334383",
    ring: "rgba(51, 67, 131, 0.35)",
    bg: "rgba(51, 67, 131, 0.05)",
  },
  {
    top: "APPROVED BY READER",
    main: "NICE CRAFT",
    color: "#B8424D",
    ring: "rgba(184, 66, 77, 0.35)",
    bg: "rgba(184, 66, 77, 0.05)",
  },
  {
    top: "INSPECTION PASSED",
    main: "VERIFIED · OK",
    color: "#2D6A4F",
    ring: "rgba(45, 106, 79, 0.35)",
    bg: "rgba(45, 106, 79, 0.05)",
  },
  {
    top: "OPEN TO CONNECT",
    main: "LET'S TALK",
    color: "#263270",
    ring: "rgba(38, 50, 112, 0.36)",
    bg: "rgba(38, 50, 112, 0.06)",
  },
] as const;

type PlacedVisitorStamp = {
  id: number;
  xPct: number;
  yPct: number;
  variant: number;
  angle: number;
};

export function Spread06Left({
  data,
  isActive = true,
}: {
  data: ResumeData;
  isActive?: boolean;
}) {
  const rows = data.links.rows;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] text-[#1C1B18]"
      style={{
        containerType: "inline-size",
        backgroundImage: "var(--paper-texture)",
        backgroundSize: "240px 240px",
      }}
    >
      {/* Top chapter badge */}
      <div className="relative z-10 flex items-center gap-2.5">
        <span
          className="inline-flex items-center rounded-full bg-[#1B1A16] px-2.5 py-[3px] font-mono font-semibold tracking-[0.08em] text-[#F1EFE7]"
          style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}
        >
          № 06
        </span>
        <span
          className="font-mono font-medium tracking-[0.14em] text-[#4E4C44] uppercase"
          style={{ fontSize: "clamp(0.54rem, 2.05cqi, 0.68rem)" }}
        >
          EXIT 2026 · 入口与戳记
        </span>
      </div>

      {/* Editorial serif heading */}
      <h2
        className="relative z-10 mt-[3%] font-normal tracking-[-0.015em] text-[#1A1916]"
        style={{
          fontFamily: "'Newsreader', 'Noto Serif SC', serif",
          fontSize: "clamp(1.25rem, 5.2cqi, 1.95rem)",
          lineHeight: 1.15,
        }}
      >
        <span className="block">Explore my work,</span>
        <span className="block">across the web.</span>
      </h2>

      {/* Full-width hairline-separated ledger rows */}
      <div className="relative z-10 mt-[5%] flex flex-1 flex-col justify-center">
        {rows.map((row, idx) => {
          const pill = PILL_STYLES[row.pillTone];
          return (
            <a
              key={row.id}
              href={row.url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={`group flex flex-col justify-center border-t border-[#C9C4B7] py-[clamp(9px,3.2cqi,17px)] transition-colors hover:bg-[#E7E3D7]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383] ${
                isActive ? "reveal-rise" : ""
              }`}
              style={{ "--d": `${idx * 55}ms` } as RevealStyle}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <span
                    className="shrink-0 font-light tracking-[-0.03em] text-[#1B1A17]"
                    style={{
                      fontFamily: "'Oswald', 'Newsreader', sans-serif",
                      fontSize: "clamp(1.7rem, 8.2cqi, 3.1rem)",
                      lineHeight: 0.92,
                    }}
                  >
                    {row.metric}
                  </span>
                  <span
                    className="truncate font-medium text-[#2A2823]"
                    style={{
                      fontFamily: "'Noto Sans SC', sans-serif",
                      fontSize: "clamp(0.68rem, 2.5cqi, 0.88rem)",
                    }}
                  >
                    {row.title}
                  </span>
                </div>

                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-[clamp(9px,3cqi,14px)] py-[clamp(3px,1.1cqi,5px)] font-medium whitespace-nowrap transition-transform duration-200 group-hover:translate-x-0.5"
                  style={{
                    backgroundColor: pill.bg,
                    color: pill.text,
                    fontSize: "clamp(0.56rem, 2.05cqi, 0.74rem)",
                  }}
                >
                  <span>{row.pillLabel}</span>
                  <span aria-hidden="true" className="text-[0.85em] opacity-80">
                    ↗
                  </span>
                </span>
              </div>

              <p
                className="mt-1 truncate text-[#5D5A52]"
                style={{
                  fontFamily: "'JetBrains Mono', 'Noto Sans SC', monospace",
                  fontSize: "clamp(0.5rem, 1.85cqi, 0.65rem)",
                }}
              >
                {row.subtitle}
              </p>
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function Spread06Right({
  data,
  isActive = true,
}: {
  data: ResumeData;
  isActive?: boolean;
}) {
  const [stamps, setStamps] = useState<PlacedVisitorStamp[]>([]);
  const [stampCounter, setStampCounter] = useState(0);

  const today = new Date();
  const stampDate = `${String(today.getMonth() + 1).padStart(2, "0")}.${String(
    today.getDate(),
  ).padStart(2, "0")}`;

  const placeStampAt = (xPct: number, yPct: number) => {
    playStampThunk();
    const nextCount = stampCounter + 1;
    setStampCounter(nextCount);
    const variant = stampCounter % COLLECTIBLE_STAMPS.length;
    const angle = STAMP_ANGLES[stampCounter % STAMP_ANGLES.length] ?? -6;
    const nextStamp: PlacedVisitorStamp = {
      id: nextCount,
      xPct: Math.max(18, Math.min(82, xPct)),
      yPct: Math.max(22, Math.min(78, yPct)),
      variant,
      angle,
    };
    setStamps((prev) => [...prev.slice(-(MAX_VISITOR_STAMPS - 1)), nextStamp]);
  };

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F1EFE7] p-[7%] pr-[10.5%] text-[#1C1B18]"
      style={{
        containerType: "inline-size",
        backgroundImage: "var(--paper-texture)",
        backgroundSize: "240px 240px",
      }}
    >
      {/* Huge condensed brick-red display headline */}
      <div className="relative z-10 pt-[1%]">
        <h2
          className="font-black tracking-[-0.015em] text-[#C84B55] uppercase"
          style={{
            fontFamily: "'Anton', 'Oswald', sans-serif",
            fontSize: "clamp(2.3rem, 12.2cqi, 4.65rem)",
            lineHeight: 0.91,
          }}
        >
          <span className="block">{data.links.closingTop}</span>
          <span className="block">{data.links.closingBottom}</span>
        </h2>

        {/* Crisp archival hairline divider */}
        <div className="my-[6%] border-t border-[#C4BFB2]" />

        {/* Concise current focus note */}
        <p
          className="text-[#2F2D27]"
          style={{
            fontFamily: "'Newsreader', 'Noto Serif SC', serif",
            fontSize: "clamp(0.74rem, 2.75cqi, 0.96rem)",
            lineHeight: 1.55,
          }}
        >
          {data.links.nowNote}
        </p>
      </div>

      {/* Interactive "Click Anywhere to Stamp" Multi-Stamp Paper Zone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="点击空白处任意盖下访客收藏印章"
        onClick={(e) => {
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          const xPct = rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * 100 : 50;
          const yPct = rect.height > 0 ? ((e.clientY - rect.top) / rect.height) * 100 : 50;
          placeStampAt(xPct, yPct);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            const offset = ((stampCounter % 3) - 1) * 14;
            placeStampAt(50 + offset, 50 + (stampCounter % 2 === 0 ? -8 : 8));
          }
        }}
        className="group relative z-10 my-[2%] flex min-h-[clamp(78px,21cqi,132px)] flex-1 w-full cursor-crosshair items-center justify-center rounded-[4px] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#334383]"
      >
        {stamps.length === 0 ? (
          <span
            className="pointer-events-none rounded-full border border-dashed border-[#B7B2A3] px-3.5 py-1.5 font-mono tracking-[0.12em] text-[#7D786C] uppercase transition-all duration-200 group-hover:border-[#334383]/60 group-hover:text-[#334383]"
            style={{ fontSize: "clamp(0.46rem, 1.7cqi, 0.6rem)" }}
          >
            + 点击空白处任意盖章 · STAMP ANYWHERE
          </span>
        ) : null}

        {stamps.map((stamp) => {
          const styleDef = COLLECTIBLE_STAMPS[stamp.variant] ?? COLLECTIBLE_STAMPS[0];
          return (
            <div
              key={stamp.id}
              className="pointer-events-none absolute"
              style={{
                left: `${stamp.xPct}%`,
                top: `${stamp.yPct}%`,
                transform: `translate(-50%, -50%) rotate(${stamp.angle}deg)`,
              }}
            >
              <div
                className="reveal-stamp inline-flex flex-col items-center rounded-[5px] border-[1.7px] px-3 py-1 whitespace-nowrap"
                style={
                  {
                    color: styleDef.color,
                    borderColor: styleDef.color,
                    boxShadow: `inset 0 0 0 1.4px ${styleDef.ring}`,
                    backgroundColor: styleDef.bg,
                    "--d": "0ms",
                  } as RevealStyle
                }
              >
                <span
                  className="font-mono tracking-[0.16em] uppercase opacity-80"
                  style={{ fontSize: "clamp(0.4rem, 1.35cqi, 0.5rem)" }}
                >
                  {styleDef.top} · {stampDate}
                </span>
                <span
                  className="font-black tracking-[0.07em] uppercase"
                  style={{
                    fontFamily: "'Anton', 'Oswald', sans-serif",
                    fontSize: "clamp(0.84rem, 3.3cqi, 1.2rem)",
                    lineHeight: 1.08,
                  }}
                >
                  {styleDef.main}
                </span>
              </div>
            </div>
          );
        })}

        {stamps.length >= 2 ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setStamps([]);
            }}
            className="absolute top-0.5 right-0.5 rounded px-1.5 py-0.5 font-mono text-[#7D786C] transition-colors hover:bg-[#E4DFD2] hover:text-[#1A1917] cursor-pointer"
            style={{ fontSize: "clamp(0.44rem, 1.55cqi, 0.56rem)" }}
          >
            清除 ({stamps.length})
          </button>
        ) : null}
      </div>

      {/* Bottom customs rubber stamp + 3D scalloped metallic gold foil seal */}
      <div className="relative z-10 flex items-end justify-between gap-3 pb-[2%]">
        {/* Tilted black rectangular Customs Rubber Stamp */}
        <div
          className={`max-w-[64%] ${isActive ? "reveal-stamp" : ""}`}
          style={{ "--d": "240ms" } as RevealStyle}
        >
          <div
            className="inline-block rounded-[4px] border-[1.8px] border-[#1A1917] p-[2.5px] text-[#1A1917] opacity-92 select-none"
            style={{ transform: "rotate(-5.5deg)" }}
          >
            <div className="flex flex-col items-center rounded-[2px] border border-[#1A1917]/75 px-[clamp(8px,2.8cqi,14px)] py-[clamp(4px,1.4cqi,8px)] text-center">
              <span
                className="font-mono font-medium tracking-[0.11em] uppercase"
                style={{ fontSize: "clamp(0.4rem, 1.45cqi, 0.52rem)" }}
              >
                {data.links.stampTop}
              </span>
              <span
                className="my-0.5 font-black tracking-[0.02em] uppercase"
                style={{
                  fontFamily: "'Anton', 'Oswald', sans-serif",
                  fontSize: "clamp(1rem, 4.6cqi, 1.68rem)",
                  lineHeight: 0.94,
                }}
              >
                {data.links.stampMain}
              </span>
              <span
                className="font-mono font-medium tracking-[0.09em] uppercase"
                style={{ fontSize: "clamp(0.38rem, 1.35cqi, 0.48rem)" }}
              >
                {data.links.stampSub}
              </span>
            </div>
          </div>
        </div>

        {/* 3D Scalloped Metallic Gold Foil Seal */}
        <div
          className="relative shrink-0 select-none"
          style={{
            width: "clamp(66px, 24cqi, 108px)",
            height: "clamp(66px, 24cqi, 108px)",
          }}
          aria-label={`${data.links.sealTop} ${data.links.sealMain}`}
        >
          {/* Scalloped gold starburst SVG with layered metallic conic sheen */}
          <svg
            viewBox="0 0 128 128"
            className="h-full w-full drop-shadow-[0_4px_7px_rgba(94,70,18,0.34)]"
          >
            <defs>
              <linearGradient id="goldFoilBase" x1="12%" y1="8%" x2="88%" y2="92%">
                <stop offset="0%" stopColor="#F9E9A7" />
                <stop offset="22%" stopColor="#D4A642" />
                <stop offset="48%" stopColor="#FFF5C8" />
                <stop offset="72%" stopColor="#B68526" />
                <stop offset="100%" stopColor="#E6BE5E" />
              </linearGradient>
              <radialGradient id="goldFoilDome" cx="38%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#FFF9DA" stopOpacity="0.88" />
                <stop offset="35%" stopColor="#E9C767" stopOpacity="0.45" />
                <stop offset="75%" stopColor="#B88827" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#7A5612" stopOpacity="0.82" />
              </radialGradient>
            </defs>

            {/* Outer scalloped foil body */}
            <path d={GOLD_SEAL_OUTER_PATH} fill="url(#goldFoilBase)" />
            <path d={GOLD_SEAL_OUTER_PATH} fill="url(#goldFoilDome)" />

            {/* Embossed concentric gold rings */}
            <circle
              cx="64"
              cy="64"
              r="47"
              fill="none"
              stroke="#7A5513"
              strokeWidth="1.2"
              strokeOpacity="0.55"
            />
            <circle
              cx="64"
              cy="64"
              r="43"
              fill="none"
              stroke="#FFF6CB"
              strokeWidth="1.1"
              strokeDasharray="1.8 2.6"
              strokeOpacity="0.85"
            />
            <circle
              cx="64"
              cy="64"
              r="38"
              fill="none"
              stroke="#8B6319"
              strokeWidth="0.9"
              strokeOpacity="0.5"
            />
          </svg>

          {/* Conic metallic foil shimmer mask + arrival glint inside the medallion */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[10%] overflow-hidden rounded-full"
          >
            <div
              className={`h-full w-full rounded-full ${isActive ? "reveal-glint" : ""}`}
              style={{ "--d": "300ms" } as RevealStyle}
            >
              <div
                className="h-full w-full opacity-45 mix-blend-overlay"
                style={{
                  background:
                    "conic-gradient(from 35deg, #fff8d6, #9f7019, #fff0ae, #845910, #f5d87d, #9f7019, #fff8d6)",
                }}
              />
            </div>
          </div>

          {/* Embossed dark-bronze foil text */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center text-[#3F2C08]">
            <span
              className="font-mono font-bold tracking-[0.14em] uppercase"
              style={{
                fontSize: "clamp(0.38rem, 1.35cqi, 0.48rem)",
                textShadow: "0 0.6px 0 rgba(255, 246, 200, 0.7)",
              }}
            >
              {data.links.sealTop}
            </span>
            <span
              className="mt-0.5 font-black tracking-[0.02em]"
              style={{
                fontFamily: "'Oswald', 'Newsreader', sans-serif",
                fontSize: "clamp(0.8rem, 3.2cqi, 1.18rem)",
                lineHeight: 0.95,
                textShadow: "0 0.8px 0 rgba(255, 246, 200, 0.75)",
              }}
            >
              {data.links.sealMain}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
