import { type CSSProperties, useEffect, useState } from "react";
import type { LinkRow, ProjectDossier, ResumeData, TopicSlice, YearStamp } from "../data/resume";

export type RevealStyle = CSSProperties & { "--d"?: string };

export const PASSPORT_STAGE_VARS = {
  "--page-h": "clamp(460px, min(76vh, 45.5vw), 760px)",
  "--page-w": "calc(var(--page-h) * 0.715)",
} as CSSProperties;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useRollUp(target: number, isActive: boolean, durationMs: number): number {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (!isActive || prefersReducedMotion()) {
      setValue(target);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    setValue(0);
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      setValue(Math.round((1 - (1 - p) ** 3) * target));
      if (p < 1) rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isActive, target, durationMs]);
  return value;
}

export function hasScrollableAncestor(target: EventTarget | null, boundary: HTMLElement | null): boolean {
  let node = target instanceof Element ? target : null;
  while (node && node !== boundary) {
    const ov = window.getComputedStyle(node).overflowY;
    if ((ov === "auto" || ov === "scroll") && node.scrollHeight > node.clientHeight + 2) return true;
    node = node.parentElement;
  }
  return false;
}

export function findProjectIdForTag(data: ResumeData, tag: string): string | null {
  const tokens = tag.toLowerCase().split(/[\s/·,]+/).map((t) => t.trim()).filter((t) => t.length >= 2);
  const matched = data.visas.projects.find((p) =>
    p.stack.some((item) => {
      const low = item.toLowerCase();
      return tokens.some((tok) => low.includes(tok) || tok.includes(low));
    }),
  );
  return matched?.id ?? data.visas.projects[0]?.id ?? null;
}

export function allocateDialSegments(slices: TopicSlice[], total: number): number[] {
  if (slices.length === 0) return [];
  const weights = slices.map((s) => (s.share > 0 ? s.share : Math.max(s.value, 1)));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const counts = raw.map((v) => Math.max(1, Math.floor(v)));
  let assigned = counts.reduce((a, b) => a + b, 0);
  while (assigned < total) {
    let best = 0;
    for (let i = 1; i < slices.length; i++) if (raw[i] - counts[i] > raw[best] - counts[best]) best = i;
    counts[best]++;
    assigned++;
  }
  while (assigned > total) {
    let max = 0;
    for (let i = 1; i < counts.length; i++) if (counts[i] > counts[max]) max = i;
    if (counts[max] <= 1) break;
    counts[max]--;
    assigned--;
  }
  return counts.flatMap((c, idx) => Array<number>(c).fill(idx));
}

export function buildScallopedSealPath(cx: number, cy: number, teeth: number, rOut: number, rIn: number): string {
  const pts: string[] = [];
  const total = teeth * 2;
  for (let i = 0; i < total; i++) {
    const a = (i * Math.PI * 2) / total - Math.PI / 2;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push(`${i === 0 ? "M" : "L"} ${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `${pts.join(" ")} Z`;
}

export const EMBLEM_GRID = [
  "..12222221...2221..1..122", ".1222222221..2222.121.222", ".2222222222..1222..1..222",
  "12222112222...2221...1221", "22221..1221...1222...222.", "2222...........2221.1221.",
  "2222...........1222.222..", "2222............2222221..", "2222............122222...",
  "2222.............22221...", "2222.............2222....", "2222.............2222....",
  "2222.............2222....", "2222.............2222....", "2222.............2222....",
  "22221..1221......2222....", "12222112222......2222....", ".2222222222......2222....",
  ".1222222221......2222....", "..12222221.......1221....",
] as const;

// Shared bespoke CY blind-deboss monogram paths (96x96 viewBox) for CSS & WebGL back covers
export const CY_MONOGRAM_PATHS = [
  "M44 38.5 C41.6 33.8 36.8 31 30.8 31 C22.2 31 16 38.2 16 48 C16 57.8 22.2 65 30.8 65 C36.8 65 41.6 62.2 44 57.5 L37.2 54.1 C35.9 56.6 33.6 58 30.8 58 C26.1 58 23.4 54.1 23.4 48 C23.4 41.9 26.1 38 30.8 38 C33.6 38 35.9 39.4 37.2 41.9 Z",
  "M49 32 L57.4 32 L64.5 45.2 L71.6 32 L80 32 L68.4 51.8 L68.4 64 L60.6 64 L60.6 51.8 Z",
] as const;

export const DOT_GLYPHS: Record<string, readonly string[]> = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

export const PORTRAIT_GLYPHS = [
  [".1111..1...1", "11..1..1...1", "11......1.1.", "11.......1..", "11.......1..", "11..1....1..", ".1111....1.."],
  ["............", ".1111..1111.", "11..1111..11", "1.1.1..1.1.1", "11..1..1..11", ".1111..1111.", "............"],
  ["11..........", ".11.........", "..11........", "...11.......", "..11........", ".11...11111.", "11....11111."],
] as const;

export const PORTRAIT_LABELS = ["CY 印记", "极客眼镜", "终端 >_"] as const;

export const HELLO_ROLES = [
  "BUILDER · CLASS OF 2014",
  "ARCHITECT · 12 YRS",
  "AGENT PLATFORM · 2026",
  "FULL-STACK · MAKER",
] as const;

export const HELLO_SUBLABELS = [
  "@indie-builder",
  "12 YRS · ARCHITECT",
  "AI AGENT BUILDER",
  "FULL-CYCLE DEV",
] as const;

export const LAYER_PROJECTS: readonly (readonly string[])[] = [
  ["agent-platform", "seas", "personal-archive"],
  ["agent-platform", "seas", "enterprise-assistant"],
  ["agent-platform", "seas", "enterprise-assistant"],
  ["agent-platform", "seas"],
];

export const BARCODE_BARS = [
  2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 1, 2, 1, 3, 1, 1,
  2, 2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 1, 2,
] as const;

export const STAMP_ROTATIONS = [-4, 3, -2, 5, 2, -5, 4, -3, -2, 4, -4, 3] as const;
export const VISITOR_STAMP_ANGLES = [-6.5, 4.5, -3.5, 6, -7, 3, -5, 5.5] as const;

export const STAMP_TONE_STYLES: Record<
  YearStamp["tone"],
  { ink: string; wash: string; border: string; activeBg: string }
> = {
  navy: { ink: "#2E418C", wash: "rgba(46, 65, 140, 0.055)", border: "rgba(46, 65, 140, 0.44)", activeBg: "rgba(46, 65, 140, 0.14)" },
  coral: { ink: "#C54E49", wash: "rgba(197, 78, 73, 0.06)", border: "rgba(197, 78, 73, 0.46)", activeBg: "rgba(197, 78, 73, 0.15)" },
  gold: { ink: "#96721A", wash: "rgba(150, 114, 26, 0.06)", border: "rgba(150, 114, 26, 0.46)", activeBg: "rgba(150, 114, 26, 0.16)" },
  mint: { ink: "#24755D", wash: "rgba(36, 117, 93, 0.06)", border: "rgba(36, 117, 93, 0.46)", activeBg: "rgba(36, 117, 93, 0.16)" },
};

export const VISA_PALETTE: Record<
  ProjectDossier["visaTone"],
  { bg: string; ink: string; muted: string; ring: string }
> = {
  mint: { bg: "#D7E5DC", ink: "#1A241E", muted: "#445B4D", ring: "rgba(58, 94, 72, 0.3)" },
  rose: { bg: "#E9D1D1", ink: "#261818", muted: "#6B4343", ring: "rgba(125, 68, 68, 0.3)" },
  lavender: { bg: "#DCD8E8", ink: "#1F1C2A", muted: "#544C6E", ring: "rgba(86, 76, 120, 0.3)" },
  yellow: { bg: "#EFE6C6", ink: "#262113", muted: "#695C33", ring: "rgba(122, 104, 48, 0.3)" },
};

export const LAYER_FILLS = [
  { top: "#FAF9F5", left: "#DEDBD0", right: "#C9C5B7" },
  { top: "#F2F0E8", left: "#D4D0C3", right: "#BEB9AA" },
  { top: "#E9E6DC", left: "#C9C5B7", right: "#B2AD9D" },
  { top: "#DFDCD0", left: "#BEB9AA", right: "#A5A08F" },
] as const;

export const PILL_STYLES: Record<LinkRow["pillTone"], { bg: string; text: string }> = {
  coral: { bg: "#C95B68", text: "#FFF8F7" },
  gold: { bg: "#D1B255", text: "#1E190C" },
  mint: { bg: "#76B89E", text: "#10231B" },
};

export const COLLECTIBLE_STAMPS = [
  { top: "VISITOR VERIFIED", main: "READ · 2026", color: "#334383", ring: "rgba(51, 67, 131, 0.35)", bg: "rgba(51, 67, 131, 0.055)" },
  { top: "APPROVED BY READER", main: "NICE CRAFT", color: "#B8424D", ring: "rgba(184, 66, 77, 0.35)", bg: "rgba(184, 66, 77, 0.055)" },
  { top: "INSPECTION PASSED", main: "VERIFIED · OK", color: "#24755D", ring: "rgba(36, 117, 93, 0.35)", bg: "rgba(36, 117, 93, 0.06)" },
  { top: "OPEN TO CONNECT", main: "LET'S TALK", color: "#263270", ring: "rgba(38, 50, 112, 0.36)", bg: "rgba(38, 50, 112, 0.06)" },
] as const;
