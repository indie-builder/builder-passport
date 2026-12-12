import * as THREE from "three";
import type {
  CareerChapter,
  LinkRow,
  ProjectDossier,
  ResumeData,
  TopicSlice,
  YearStamp,
} from "../../data/resume";

export type VisitorStamp = {
  u: number;
  v: number;
  variant: number;
  angle: number;
};

export type UvHitRegion = {
  id: string;
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  kind:
    | "year"
    | "portrait"
    | "mrz"
    | "chapter"
    | "flap-back"
    | "flap-reprint"
    | "flap-toggle"
    | "stack"
    | "layer"
    | "visa"
    | "visa-back"
    | "topic"
    | "bar"
    | "link"
    | "stamp-zone";
  url?: string;
  index?: number;
  projectId?: string;
};

export type PassportTextureAtlas = {
  frontCover: THREE.CanvasTexture;
  frontCoverMetalness: THREE.CanvasTexture;
  frontCoverEmissive: THREE.CanvasTexture;
  backCover: THREE.CanvasTexture;
  spreads: {
    s01Left: THREE.CanvasTexture;
    s01Right: THREE.CanvasTexture;
    s02Left: THREE.CanvasTexture;
    s02Right: THREE.CanvasTexture;
    s02FlapFront: THREE.CanvasTexture;
    s02FlapBack: THREE.CanvasTexture;
    s03Left: THREE.CanvasTexture;
    s03Right: THREE.CanvasTexture;
    s04Left: THREE.CanvasTexture;
    s04Right: THREE.CanvasTexture;
    s05Left: THREE.CanvasTexture;
    s05Right: THREE.CanvasTexture;
    s06Left: THREE.CanvasTexture;
    s06Right: THREE.CanvasTexture;
  };
  ephemera: {
    helloFront: THREE.CanvasTexture;
    helloBack: THREE.CanvasTexture;
    mascotFront: THREE.CanvasTexture;
    mascotBack: THREE.CanvasTexture;
    postcardFront: THREE.CanvasTexture;
    postcardBack: THREE.CanvasTexture;
  };
  hitRegions: {
    s01Left: UvHitRegion[];
    s01Right: UvHitRegion[];
    s02Right: UvHitRegion[];
    s02Flap: UvHitRegion[];
    s02FlapBack: UvHitRegion[];
    s03Right: UvHitRegion[];
    s04Left: UvHitRegion[];
    s04Right: UvHitRegion[];
    s05Left: UvHitRegion[];
    s05Right: UvHitRegion[];
    s06Left: UvHitRegion[];
    s06Right: UvHitRegion[];
  };
  redrawS01Left: (portraitMode: number, mrzVerified: boolean) => void;
  redrawS01Right: (activeYearIdx: number | null) => void;
  redrawHelloSticker: (roleIdx: number) => void;
  redrawS02Left: (activeChapterId: string | null) => void;
  redrawS02Right: (activeChapterId: string | null) => void;
  redrawS02Flap: (activeChapterId: string | null, revealRatio?: number) => void;
  redrawS03Right: (hoveredStackIdx: number | null) => void;
  redrawS04Left: (activeLayerIdx: number | null) => void;
  redrawS04Right: (
    hoveredProjectId: string | null,
    activeProjectId: string | null,
    highlightedLayerIdx?: number | null,
  ) => void;
  redrawS05Left: (activeTopicIdx: number | null) => void;
  redrawS05Right: (activeBarIdx: number | null) => void;
  redrawS06Left: (hoveredLinkId: string | null) => void;
  redrawS06Right: (stamps: VisitorStamp[], hoveredZone: boolean) => void;
  updateCoverRipple: (u: number, v: number, strength: number) => void;
  dispose: () => void;
};

const PAGE_W = 1024;
const PAGE_H = 1432;

const FONT_DISPLAY = '"Oswald", "PingFang SC", "Noto Sans SC", sans-serif';
const FONT_SERIF = '"Newsreader", "Songti SC", "Noto Serif SC", Georgia, serif';
const FONT_MONO = '"JetBrains Mono", "PingFang SC", monospace';
const FONT_SANS = '"PingFang SC", "Noto Sans SC", -apple-system, sans-serif';
const FONT_SCRIPT = '"Caveat", "Songti SC", cursive';

const PAPER_BG = "#F1EFE7";
const INK_DARK = "#171717";
const COBALT = "#4C5BE5";
const CORAL = "#EA7773";
const MUSTARD = "#F1D262";
const MINT = "#93DFC3";

const HELLO_SUBLABELS = [
  "@indie-builder",
  "12 YRS · ARCHITECT",
  "AI AGENT BUILDER",
  "FULL-CYCLE DEV",
] as const;

const HELLO_FOOTERS = [
  "BUILDER · CLASS OF 2014",
  "ARCHITECT · 12 YRS",
  "AGENT PLATFORM · 2026",
  "FULL-STACK · MAKER",
] as const;

// 25x20 dot-matrix halftone grid forming bold geometric "CY" + spark monogram (matches FrontCover.tsx)
const EMBLEM_GRID = [
  "..12222221...2221..1..122",
  ".1222222221..2222.121.222",
  ".2222222222..1222..1..222",
  "12222112222...2221...1221",
  "22221..1221...1222...222.",
  "2222...........2221.1221.",
  "2222...........1222.222..",
  "2222............2222221..",
  "2222............122222...",
  "2222.............22221...",
  "2222.............2222....",
  "2222.............2222....",
  "2222.............2222....",
  "2222.............2222....",
  "2222.............2222....",
  "22221..1221......2222....",
  "12222112222......2222....",
  ".2222222222......2222....",
  ".1222222221......2222....",
  "..12222221.......1221....",
] as const;

// 5x7 dot-matrix glyphs for vertical laser-perforated right margin mark "CHEN YUAN"
const DOT_GLYPHS: Record<string, readonly string[]> = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

const CY_PORTRAIT_GLYPHS = [
  ".1111..1...1",
  "11..1..1...1",
  "11......1.1.",
  "11.......1..",
  "11.......1..",
  "11..1....1..",
  ".1111....1..",
] as const;

const GLASSES_PORTRAIT_GLYPHS = [
  "11111..11111",
  "1...1111...1",
  "1.1.1..1.1.1",
  "1...1..1...1",
  "11111..11111",
  "............",
  "...1....1...",
  "....1111....",
] as const;

const TERMINAL_PORTRAIT_GLYPHS = [
  "11..........",
  ".11.........",
  "..11........",
  "...11.......",
  "..11........",
  ".11...111111",
  "11....111111",
] as const;

const LAYER_MATCHING_PROJECTS: readonly (readonly string[])[] = [
  ["agent-platform", "seas", "personal-archive"],
  ["agent-platform", "seas", "enterprise-assistant"],
  ["agent-platform", "seas", "enterprise-assistant"],
  ["agent-platform", "seas"],
];

const COLLECTIBLE_STAMP_VARIANTS = [
  { top: "VISITOR VERIFIED", main: "READ · 2026", color: "#334383", fill: "rgba(51, 67, 131, 0.055)" },
  { top: "BUILDER PASSPORT", main: "NICE CRAFT", color: "#C84B55", fill: "rgba(200, 75, 85, 0.055)" },
  { top: "ARCHIVAL STAMP", main: "VERIFIED · OK", color: "#24755D", fill: "rgba(36, 117, 93, 0.06)" },
  { top: "OPEN TO COLLAB", main: "LET'S TALK", color: "#2D356B", fill: "rgba(45, 53, 107, 0.06)" },
] as const;

const BARCODE_BARS = [
  2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 1, 2, 1, 3, 1, 1,
  2, 2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 1, 2,
] as const;

const STAMP_ROTATIONS = [-4, 3, -2, 5, 2, -5, 4, -3, -2, 4, -4, 3] as const;

const STAMP_TONE_COLORS: Record<
  YearStamp["tone"],
  { ink: string; wash: string; activeBg: string; border: string }
> = {
  navy: {
    ink: "#2E418C",
    wash: "rgba(46, 65, 140, 0.055)",
    activeBg: "rgba(46, 65, 140, 0.14)",
    border: "rgba(46, 65, 140, 0.44)",
  },
  coral: {
    ink: "#C54E49",
    wash: "rgba(197, 78, 73, 0.06)",
    activeBg: "rgba(197, 78, 73, 0.15)",
    border: "rgba(197, 78, 73, 0.46)",
  },
  gold: {
    ink: "#96721A",
    wash: "rgba(150, 114, 26, 0.06)",
    activeBg: "rgba(150, 114, 26, 0.16)",
    border: "rgba(150, 114, 26, 0.46)",
  },
  mint: {
    ink: "#24755D",
    wash: "rgba(36, 117, 93, 0.06)",
    activeBg: "rgba(36, 117, 93, 0.16)",
    border: "rgba(36, 117, 93, 0.46)",
  },
};

const VISA_PALETTE: Record<
  ProjectDossier["visaTone"],
  { bg: string; ink: string; muted: string; ring: string }
> = {
  mint: { bg: "#D7E5DC", ink: "#1A241E", muted: "#445B4D", ring: "rgba(58, 94, 72, 0.3)" },
  rose: { bg: "#E9D1D1", ink: "#261818", muted: "#6B4343", ring: "rgba(125, 68, 68, 0.3)" },
  lavender: { bg: "#DCD8E8", ink: "#1F1C2A", muted: "#544C6E", ring: "rgba(86, 76, 120, 0.3)" },
  yellow: { bg: "#EFE6C6", ink: "#262113", muted: "#695C33", ring: "rgba(122, 104, 48, 0.3)" },
};

const LAYER_FILLS = [
  { top: "#FAF9F5", left: "#DEDBD0", right: "#C9C5B7" },
  { top: "#F2F0E8", left: "#D4D0C3", right: "#BEB9AA" },
  { top: "#E9E6DC", left: "#C9C5B7", right: "#B2AD9D" },
  { top: "#DFDCD0", left: "#BEB9AA", right: "#A5A08F" },
] as const;

const PILL_STYLES: Record<LinkRow["pillTone"], { bg: string; text: string }> = {
  coral: { bg: "#C95B68", text: "#FFF8F7" },
  gold: { bg: "#D1B255", text: "#1E190C" },
  mint: { bg: "#76B89E", text: "#10231B" },
};

function createSurface(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable");
  }
  return { canvas, ctx };
}

function toTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts Canvas2D pixel rect (top-left origin) to Three.js PlaneGeometry UV bounds
 * where u runs 0->1 left-to-right and v runs 0->1 bottom-to-top (flipY = true).
 */
function rectToUv(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: UvHitRegion["kind"],
  extra?: { url?: string; index?: number; projectId?: string },
): UvHitRegion {
  const region: UvHitRegion = {
    id,
    uMin: x / PAGE_W,
    uMax: (x + w) / PAGE_W,
    vMin: 1 - (y + h) / PAGE_H,
    vMax: 1 - y / PAGE_H,
    kind,
  };
  if (extra?.url !== undefined) region.url = extra.url;
  if (extra?.index !== undefined) region.index = extra.index;
  if (extra?.projectId !== undefined) region.projectId = extra.projectId;
  return region;
}

function findProjectIdForTag(data: ResumeData, tag: string): string {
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
  return matched?.id ?? data.visas.projects[0]?.id ?? "agent-platform";
}

function hashQuick(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function createPaperGrainTile(): HTMLCanvasElement {
  const size = 256;
  const { canvas, ctx } = createSurface(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = hashQuick(x, y);
      const fiber = Math.sin(x * 0.24 + y * 0.05) * 6;
      const v = Math.max(0, Math.min(255, Math.round(128 + (n - 0.5) * 44 + fiber)));
      const idx = (y * size + x) * 4;
      d[idx] = v;
      d[idx + 1] = v - 2;
      d[idx + 2] = v - 6;
      d[idx + 3] = 28;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function createLeatherGrainTile(): HTMLCanvasElement {
  const size = 128;
  const { canvas, ctx } = createSurface(size, size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const cells = 28;
  const pxArr = new Float32Array(cells * cells);
  const pyArr = new Float32Array(cells * cells);
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const i = cy * cells + cx;
      pxArr[i] = 0.18 + 0.64 * hashQuick(cx * 3 + 1, cy * 7 + 5);
      pyArr[i] = 0.18 + 0.64 * hashQuick(cx * 11 + 2, cy * 5 + 9);
    }
  }
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells;
    const gy = Math.floor(fy);
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells;
      const gx = Math.floor(fx);
      let d1 = 99;
      let d2 = 99;
      for (let oy = -1; oy <= 1; oy++) {
        const ny = (gy + oy + cells) % cells;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = (gx + ox + cells) % cells;
          const idx = ny * cells + nx;
          const dx = gx + ox + pxArr[idx] - fx;
          const dy = gy + oy + pyArr[idx] - fy;
          const dist = Math.hypot(dx, dy);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }
      const edge = Math.min(1, Math.max(0, (d2 - d1) * 2.5));
      const shade = Math.round((0.46 + 0.54 * edge) * 255);
      const out = (y * size + x) * 4;
      d[out] = shade;
      d[out + 1] = shade;
      d[out + 2] = Math.min(255, shade + 14);
      d[out + 3] = 22;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: "left" | "center" | "right" = "left",
): void {
  const prevAlign = ctx.textAlign;
  if (tracking === 0 || text.length <= 1) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    ctx.textAlign = prevAlign;
    return;
  }
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((sum, w) => sum + w, 0) + tracking * (chars.length - 1);
  let cursor = align === "center" ? x - totalW / 2 : align === "right" ? x - totalW : x;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + tracking;
  }
  ctx.textAlign = prevAlign;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let current = "";
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      const lastSpace = current.lastIndexOf(" ");
      if (lastSpace > current.length * 0.45 && /[A-Za-z0-9]/.test(ch)) {
        lines.push(current.slice(0, lastSpace).trimEnd());
        current = current.slice(lastSpace + 1) + ch;
      } else {
        lines.push(current.trimEnd());
        current = ch === " " ? "" : ch;
      }
      if (lines.length >= maxLines) {
        break;
      }
    } else {
      current = next;
    }
  }

  if (lines.length < maxLines && current.length > 0) {
    lines.push(current.trimEnd());
  } else if (lines.length === maxLines && current.length > 0) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 1 ? `${last.slice(0, -1)}…` : last;
  }
  return lines;
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
): void {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  ctx.fillText(`${cut}…`, x, y);
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  let totalUnits = 0;
  for (let i = 0; i < BARCODE_BARS.length; i++) {
    totalUnits += BARCODE_BARS[i] + 0.9;
  }
  const unitW = width / totalUnits;
  let bx = x;
  ctx.fillStyle = "rgba(27, 25, 23, 0.8)";
  for (let i = 0; i < BARCODE_BARS.length; i++) {
    const w = BARCODE_BARS[i] * unitW;
    if (i % 2 === 0) {
      ctx.fillRect(bx, y, w, height);
    }
    bx += (BARCODE_BARS[i] + 0.9) * unitW;
  }
}

function drawPaperBase(
  ctx: CanvasRenderingContext2D,
  grainTile: HTMLCanvasElement,
  bgColor: string,
  side: "left" | "right",
  options?: { darkSurface?: boolean; skipPerforation?: boolean },
): void {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const pat = ctx.createPattern(grainTile, "repeat");
  if (pat) {
    ctx.save();
    ctx.globalCompositeOperation = options?.darkSurface ? "soft-light" : "multiply";
    ctx.globalAlpha = options?.darkSurface ? 0.35 : 0.65;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.restore();
  }

  const vig = ctx.createRadialGradient(
    PAGE_W * 0.5,
    PAGE_H * 0.45,
    PAGE_W * 0.3,
    PAGE_W * 0.5,
    PAGE_H * 0.5,
    PAGE_H * 0.72,
  );
  vig.addColorStop(0, "rgba(255, 255, 255, 0)");
  vig.addColorStop(1, "rgba(38, 32, 22, 0.05)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const spineW = Math.round(PAGE_W * 0.068);
  if (side === "left") {
    const grad = ctx.createLinearGradient(PAGE_W - spineW, 0, PAGE_W, 0);
    grad.addColorStop(0, "rgba(18, 16, 12, 0)");
    grad.addColorStop(0.55, "rgba(18, 16, 12, 0.05)");
    grad.addColorStop(0.88, "rgba(18, 16, 12, 0.14)");
    grad.addColorStop(1, "rgba(18, 16, 12, 0.24)");
    ctx.fillStyle = grad;
    ctx.fillRect(PAGE_W - spineW, 0, spineW, PAGE_H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, spineW, 0);
    grad.addColorStop(0, "rgba(18, 16, 12, 0.24)");
    grad.addColorStop(0.14, "rgba(18, 16, 12, 0.13)");
    grad.addColorStop(0.5, "rgba(18, 16, 12, 0.045)");
    grad.addColorStop(1, "rgba(18, 16, 12, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, spineW, PAGE_H);
  }

  if (side === "right" && !options?.skipPerforation) {
    drawPerforatedMarginMark(ctx, "CHEN YUAN", options?.darkSurface ?? false);
  }
}

function drawPerforatedMarginMark(
  ctx: CanvasRenderingContext2D,
  text: string,
  darkSurface: boolean,
): void {
  const chars = text.split("");
  const cell = 6.2;
  const charGap = 9.5;
  const charH = 7 * cell;
  const totalW = 5 * cell;
  const startX = PAGE_W - 22 - totalW;
  const startY = Math.round(PAGE_H * 0.115);

  const highlightColor = darkSurface ? "rgba(255, 255, 255, 0.26)" : "rgba(255, 255, 255, 0.72)";
  const holeColor = darkSurface ? "rgba(22, 16, 16, 0.44)" : "rgba(38, 42, 46, 0.46)";

  for (let ci = 0; ci < chars.length; ci++) {
    const glyph = DOT_GLYPHS[chars[ci]] ?? DOT_GLYPHS[" "];
    const yOff = startY + ci * (charH + charGap);
    for (let ri = 0; ri < glyph.length; ri++) {
      const row = glyph[ri];
      for (let col = 0; col < row.length; col++) {
        if (row[col] !== "1") continue;
        const cx = startX + col * cell + 2.8;
        const cy = yOff + ri * cell + 2.8;
        ctx.fillStyle = highlightColor;
        ctx.beginPath();
        ctx.arc(cx + 0.8, cy + 1.1, 1.75, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = holeColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 1.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawChapterBadge(
  ctx: CanvasRenderingContext2D,
  badgeText: string,
  label: string,
  x: number,
  y: number,
  colors: { pillBg: string; pillText: string; labelText: string },
): void {
  ctx.save();
  ctx.font = `600 22px ${FONT_MONO}`;
  ctx.textBaseline = "middle";
  const badgeW = ctx.measureText(badgeText).width + 38;
  const badgeH = 38;

  roundRectPath(ctx, x, y, badgeW, badgeH, 19);
  ctx.fillStyle = colors.pillBg;
  ctx.fill();

  ctx.fillStyle = colors.pillText;
  drawTrackedText(ctx, badgeText, x + badgeW / 2, y + badgeH / 2 + 1, 1.6, "center");

  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = colors.labelText;
  drawTrackedText(ctx, label.toUpperCase(), x + badgeW + 22, y + badgeH / 2 + 1, 2.8, "left");
  ctx.restore();
}

function drawLeatherCoverBase(
  ctx: CanvasRenderingContext2D,
  leatherTile: HTMLCanvasElement,
  spineSide: "left" | "right",
): void {
  const grad = ctx.createLinearGradient(0, 0, PAGE_W, PAGE_H);
  grad.addColorStop(0, "#4356A1");
  grad.addColorStop(0.54, "#344487");
  grad.addColorStop(1, "#28366F");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const pat = ctx.createPattern(leatherTile, "repeat");
  if (pat) {
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.restore();
  }

  const sheen = ctx.createRadialGradient(
    PAGE_W * 0.24,
    PAGE_H * 0.18,
    30,
    PAGE_W * 0.35,
    PAGE_H * 0.32,
    PAGE_H * 0.88,
  );
  sheen.addColorStop(0, "rgba(136, 160, 250, 0.24)");
  sheen.addColorStop(0.48, "rgba(57, 74, 143, 0.04)");
  sheen.addColorStop(1, "rgba(12, 18, 46, 0.36)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const stripW = Math.round(PAGE_W * 0.08);
  if (spineSide === "left") {
    const strip = ctx.createLinearGradient(0, 0, stripW, 0);
    strip.addColorStop(0, "rgba(14, 21, 52, 0.48)");
    strip.addColorStop(0.48, "rgba(182, 200, 255, 0.12)");
    strip.addColorStop(0.86, "rgba(12, 18, 44, 0.6)");
    strip.addColorStop(1, "rgba(215, 226, 255, 0.24)");
    ctx.fillStyle = strip;
    ctx.fillRect(0, 0, stripW, PAGE_H);

    const grooveX = Math.round(PAGE_W * 0.076);
    const groove = ctx.createLinearGradient(grooveX, 0, grooveX + 10, 0);
    groove.addColorStop(0, "rgba(10, 15, 38, 0.78)");
    groove.addColorStop(0.55, "rgba(16, 24, 58, 0.42)");
    groove.addColorStop(1, "rgba(215, 228, 255, 0.28)");
    ctx.fillStyle = groove;
    ctx.fillRect(grooveX, 0, 10, PAGE_H);
  } else {
    const grooveX = Math.round(PAGE_W * 0.922);
    const groove = ctx.createLinearGradient(grooveX, 0, grooveX + 12, 0);
    groove.addColorStop(0, "rgba(16, 22, 54, 0.56)");
    groove.addColorStop(0.45, "rgba(16, 23, 56, 0.76)");
    groove.addColorStop(1, "rgba(148, 166, 238, 0.22)");
    ctx.fillStyle = groove;
    ctx.fillRect(grooveX, 0, 12, PAGE_H);
  }

  ctx.strokeStyle = "rgba(210, 224, 255, 0.2)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, PAGE_W - 4, PAGE_H - 4);
}

function drawFrontCoverPair(
  data: ResumeData,
  leatherTile: HTMLCanvasElement,
): { colorCanvas: HTMLCanvasElement; metalCanvas: HTMLCanvasElement } {
  const { canvas: colorCanvas, ctx } = createSurface(PAGE_W, PAGE_H);
  const { canvas: metalCanvas, ctx: mCtx } = createSurface(PAGE_W, PAGE_H);

  drawLeatherCoverBase(ctx, leatherTile, "left");

  mCtx.fillStyle = "#000000";
  mCtx.fillRect(0, 0, PAGE_W, PAGE_H);

  const leftPad = Math.round(PAGE_W * 0.128);
  const rightPad = Math.round(PAGE_W * 0.068);
  const topY = Math.round(PAGE_H * 0.072);
  const centerX = leftPad + (PAGE_W - leftPad - rightPad) / 2;

  const drawFoilMicro = (text: string, x: number, y: number, align: "left" | "right" | "center") => {
    ctx.save();
    ctx.font = `600 23px ${FONT_MONO}`;
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(10, 16, 42, 0.72)";
    drawTrackedText(ctx, text, x, y + 2.5, 3.2, align);
    ctx.fillStyle = "#E8EEF8";
    drawTrackedText(ctx, text, x, y, 3.2, align);
    ctx.restore();

    mCtx.save();
    mCtx.font = `600 23px ${FONT_MONO}`;
    mCtx.textBaseline = "top";
    mCtx.fillStyle = "#E6E6E6";
    drawTrackedText(mCtx, text, x, y, 3.2, align);
    mCtx.restore();
  };

  drawFoilMicro(data.identity.nameEn.toUpperCase(), leftPad, topY + 6, "left");
  drawFoilMicro(
    `${data.identity.sinceYear}–${data.identity.currentYear}`,
    PAGE_W - rightPad,
    topY + 6,
    "right",
  );

  const titleSize = 94;
  const titleGrad = ctx.createLinearGradient(centerX - 180, topY, centerX + 180, topY + 200);
  titleGrad.addColorStop(0, "#FFFFFF");
  titleGrad.addColorStop(0.32, "#EDF2FA");
  titleGrad.addColorStop(0.68, "#CBD5E8");
  titleGrad.addColorStop(1, "#F7FAFF");

  const drawFoilTitleLine = (word: string, y: number) => {
    ctx.save();
    ctx.font = `700 ${titleSize}px ${FONT_DISPLAY}`;
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(9, 14, 38, 0.76)";
    drawTrackedText(ctx, word, centerX, y + 3.5, 4, "center");
    ctx.fillStyle = titleGrad;
    drawTrackedText(ctx, word, centerX, y, 4, "center");
    ctx.restore();

    mCtx.save();
    mCtx.font = `700 ${titleSize}px ${FONT_DISPLAY}`;
    mCtx.textBaseline = "top";
    mCtx.fillStyle = "#FFFFFF";
    drawTrackedText(mCtx, word, centerX, y, 4, "center");
    mCtx.restore();
  };

  drawFoilTitleLine("BUILDER", topY - 4);
  drawFoilTitleLine("PASSPORT", topY + 84);

  ctx.save();
  ctx.font = `500 25px ${FONT_SERIF}`;
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(10, 16, 42, 0.65)";
  drawTrackedText(ctx, "个人工程护照", centerX, topY + 194, 8, "center");
  ctx.fillStyle = "rgba(235, 240, 252, 0.9)";
  drawTrackedText(ctx, "个人工程护照", centerX, topY + 192, 8, "center");
  ctx.restore();

  mCtx.save();
  mCtx.font = `500 25px ${FONT_SERIF}`;
  mCtx.textBaseline = "top";
  mCtx.fillStyle = "#D0D0D0";
  drawTrackedText(mCtx, "个人工程护照", centerX, topY + 192, 8, "center");
  mCtx.restore();

  const cols = EMBLEM_GRID[0].length;
  const rows = EMBLEM_GRID.length;
  const cell = 24;
  const emblemW = cols * cell;
  const emblemH = rows * cell;
  const emblemX = centerX - emblemW / 2;
  const emblemY = Math.round(PAGE_H * 0.515 - emblemH / 2);

  const emblemGrad = ctx.createLinearGradient(
    emblemX,
    emblemY,
    emblemX + emblemW,
    emblemY + emblemH,
  );
  emblemGrad.addColorStop(0, "#FFFFFF");
  emblemGrad.addColorStop(0.38, "#DCE4F3");
  emblemGrad.addColorStop(0.68, "#F5F8FF");
  emblemGrad.addColorStop(1, "#BDC8DF");

  for (let r = 0; r < rows; r++) {
    const line = EMBLEM_GRID[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (ch !== "2" && ch !== "1") continue;
      const cx = emblemX + c * cell + cell / 2;
      const cy = emblemY + r * cell + cell / 2;
      const rad = ch === "2" ? 8.6 : 6.4;
      const alpha = ch === "2" ? 0.99 : 0.78;

      ctx.fillStyle = "rgba(10, 16, 46, 0.56)";
      ctx.beginPath();
      ctx.arc(cx, cy + 3.2, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = emblemGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      mCtx.fillStyle = ch === "2" ? "#FFFFFF" : "#D4D4D4";
      mCtx.beginPath();
      mCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      mCtx.fill();
    }
  }

  const cleanHandle = data.identity.handle.replace(/^@/, "").toUpperCase();
  const sigText = `${cleanHandle} · ${data.identity.nameZh}`;
  const bottomY = Math.round(PAGE_H * 0.892);
  ctx.save();
  ctx.font = `600 26px ${FONT_MONO}`;
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(10, 16, 42, 0.72)";
  drawTrackedText(ctx, sigText, centerX, bottomY + 2.5, 4.5, "center");
  ctx.fillStyle = "#EDF2FB";
  drawTrackedText(ctx, sigText, centerX, bottomY, 4.5, "center");

  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(224, 232, 248, 0.72)";
  drawTrackedText(ctx, "CLICK TO OPEN · 点击翻阅", centerX, bottomY + 42, 3.2, "center");
  ctx.restore();

  mCtx.save();
  mCtx.font = `600 26px ${FONT_MONO}`;
  mCtx.textBaseline = "top";
  mCtx.fillStyle = "#F0F0F0";
  drawTrackedText(mCtx, sigText, centerX, bottomY, 4.5, "center");
  mCtx.restore();

  return { colorCanvas, metalCanvas };
}

function drawBackCover(leatherTile: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = createSurface(PAGE_W, PAGE_H);
  drawLeatherCoverBase(ctx, leatherTile, "right");

  const centerX = PAGE_W * 0.47;
  const centerY = PAGE_H * 0.5;
  const scale = 2.55;
  const p1 = new Path2D(
    "M24 23 C24 18 28 15 33 15 H68 C73 15 76 20 73 25 L59 45 C57 48 54 49 50 49 H31 C26 49 24 45 24 41 Z",
  );
  const p2 = new Path2D(
    "M72 73 C72 78 68 81 63 81 H28 C23 81 20 76 23 71 L37 51 C39 48 42 47 46 47 H65 C70 47 72 51 72 55 Z",
  );

  ctx.save();
  ctx.translate(centerX - 48 * scale, centerY - 48 * scale);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.translate(1.2, 1.4);
  ctx.fillStyle = "rgba(168, 184, 248, 0.16)";
  ctx.fill(p1);
  ctx.fill(p2);
  ctx.restore();

  ctx.fillStyle = "rgba(31, 41, 86, 0.9)";
  ctx.fill(p1);
  ctx.fill(p2);

  ctx.save();
  ctx.translate(-0.5, -0.5);
  ctx.strokeStyle = "rgba(12, 18, 44, 0.52)";
  ctx.lineWidth = 1.1;
  ctx.stroke(p1);
  ctx.stroke(p2);
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.font = `600 21px ${FONT_MONO}`;
  ctx.textBaseline = "bottom";
  ctx.fillStyle = "rgba(10, 16, 44, 0.65)";
  drawTrackedText(ctx, "CHEN YUAN · BUILDER PASSPORT", centerX, PAGE_H - 78, 5, "center");
  ctx.fillStyle = "rgba(232, 238, 252, 0.94)";
  drawTrackedText(ctx, "CHEN YUAN · BUILDER PASSPORT", centerX, PAGE_H - 80, 5, "center");
  ctx.restore();

  return canvas;
}

function renderSpread01Left(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  portraitMode: number,
  mrzVerified: boolean,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, PAPER_BG, "left");

  const { identity } = data;
  const pad = 72;
  const mode = ((portraitMode % 3) + 3) % 3;

  drawChapterBadge(ctx, "№ 01", "IDENTITY · 个人档案", pad, pad, {
    pillBg: INK_DARK,
    pillText: PAPER_BG,
    labelText: "rgba(23, 23, 23, 0.8)",
  });

  const upperY = 166;
  const portW = 456;
  const portH = 548;

  ctx.fillStyle = CORAL;
  ctx.fillRect(pad + 16, upperY + 16, portW, portH);
  ctx.fillStyle = "#F7F6F1";
  ctx.fillRect(pad, upperY, portW, portH);

  ctx.save();
  ctx.translate(pad, upperY);
  const sx = portW / 120;
  const sy = portH / 144;
  const headCx = 60;
  const headCy = 52;
  const headR = 25;
  const shoulderCx = 60;
  const shoulderCy = 138;
  const shoulderRx = 46;
  const shoulderRy = 47;

  ctx.fillStyle = COBALT;
  for (let y = 4; y <= 140; y += 3) {
    for (let x = 4; x <= 116; x += 3) {
      const distH = Math.hypot(x - headCx, y - headCy);
      const distS = Math.hypot((x - shoulderCx) / shoulderRx, (y - shoulderCy) / shoulderRy);
      if (distH <= headR) {
        const edgeRatio = distH / headR;
        if (edgeRatio < 0.88 || hashQuick(x, y) > (edgeRatio - 0.88) * 6.5) {
          ctx.globalAlpha = 1;
          ctx.fillRect(x * sx, y * sy, 2.6 * sx, 2.6 * sy);
        }
      } else if (distS <= 1 && y >= 92) {
        if (distS < 0.9 || hashQuick(x, y) > (distS - 0.9) * 7) {
          ctx.globalAlpha = 1;
          ctx.fillRect(x * sx, y * sy, 2.65 * sx, 2.65 * sy);
        }
      } else {
        const minD = Math.min(distH - headR, Math.max(0, (distS - 1) * 46));
        const prob = Math.max(0.03, 0.34 * Math.exp(-minD / 28));
        if (hashQuick(x, y) < prob) {
          const sz = hashQuick(y, x) > 0.7 ? 1.85 : 1.35;
          ctx.globalAlpha = 0.78;
          ctx.fillRect(x * sx, y * sy, sz * sx, sz * sy);
        }
      }
    }
  }

  // Interactive portrait glyph inside head disc: 0 = CY, 1 = Geek Glasses, 2 = Terminal >_
  const glyphSet =
    mode === 1 ? GLASSES_PORTRAIT_GLYPHS : mode === 2 ? TERMINAL_PORTRAIT_GLYPHS : CY_PORTRAIT_GLYPHS;
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#F7F6F1";
  const gCell = 3.1;
  const gStartX = headCx - (glyphSet[0].length * gCell) / 2;
  const gStartY = headCy - (glyphSet.length * gCell) / 2;
  for (let r = 0; r < glyphSet.length; r++) {
    for (let c = 0; c < glyphSet[r].length; c++) {
      if (glyphSet[r][c] === "1") {
        ctx.fillRect((gStartX + c * gCell) * sx, (gStartY + r * gCell) * sy, 3.2 * sx, 3.2 * sy);
      }
    }
  }

  ctx.beginPath();
  ctx.moveTo(77 * sx, 118 * sy);
  ctx.lineTo(78.6 * sx, 121.4 * sy);
  ctx.lineTo(82 * sx, 123 * sy);
  ctx.lineTo(78.6 * sx, 124.6 * sy);
  ctx.lineTo(77 * sx, 128 * sy);
  ctx.lineTo(75.4 * sx, 124.6 * sy);
  ctx.lineTo(72 * sx, 123 * sy);
  ctx.lineTo(75.4 * sx, 121.4 * sy);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(85 * sx, 123 * sy, 1.15 * sx, 0, Math.PI * 2);
  ctx.arc(69 * sx, 123 * sy, 1.15 * sx, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = COBALT;
  ctx.lineWidth = 2.2 * sx;
  ctx.lineCap = "square";
  ctx.beginPath();
  ctx.moveTo(8 * sx, 17 * sy);
  ctx.lineTo(8 * sx, 8 * sy);
  ctx.lineTo(17 * sx, 8 * sy);
  ctx.moveTo(103 * sx, 8 * sy);
  ctx.lineTo(112 * sx, 8 * sy);
  ctx.lineTo(112 * sx, 17 * sy);
  ctx.moveTo(8 * sx, 127 * sy);
  ctx.lineTo(8 * sx, 136 * sy);
  ctx.lineTo(17 * sx, 136 * sy);
  ctx.moveTo(103 * sx, 136 * sy);
  ctx.lineTo(112 * sx, 136 * sy);
  ctx.lineTo(112 * sx, 127 * sy);
  ctx.stroke();

  // Subtle photo booth index chip at bottom-right
  roundRectPath(ctx, portW - 76, portH - 42, 58, 26, 13);
  ctx.fillStyle = "rgba(247, 246, 241, 0.86)";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 15px ${FONT_MONO}`;
  ctx.fillStyle = COBALT;
  ctx.fillText(`${mode + 1}/3`, portW - 47, portH - 28);
  ctx.restore();

  const kpiX = pad + portW + 56;
  const kpiW = PAGE_W - pad - kpiX;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.58)";
  drawTrackedText(ctx, "YEARS IN ENGINEERING", kpiX, upperY + 12, 1.8, "left");

  ctx.font = `700 106px ${FONT_DISPLAY}`;
  ctx.fillStyle = COBALT;
  ctx.fillText(`${identity.yearsCount}+`, kpiX, upperY + 46);

  const div1Y = upperY + 196;
  ctx.strokeStyle = "rgba(23, 23, 23, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(kpiX, div1Y);
  ctx.lineTo(kpiX + kpiW, div1Y);
  ctx.stroke();

  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.58)";
  drawTrackedText(ctx, "COMPANIES", kpiX, div1Y + 34, 1.8, "left");

  ctx.font = `700 106px ${FONT_DISPLAY}`;
  ctx.fillStyle = INK_DARK;
  ctx.fillText(`${identity.companiesCount}`, kpiX, div1Y + 68);

  const div2Y = div1Y + 216;
  ctx.beginPath();
  ctx.moveTo(kpiX, div2Y);
  ctx.lineTo(kpiX + kpiW, div2Y);
  ctx.stroke();

  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.58)";
  drawTrackedText(ctx, `${identity.sinceYear} — ${identity.currentYear}`, kpiX, div2Y + 30, 1.6, "left");

  const displayHandle = identity.handle.startsWith("@") ? identity.handle : `@${identity.handle}`;
  ctx.fillStyle = "rgba(76, 91, 229, 0.88)";
  drawTrackedText(ctx, displayHandle, kpiX, div2Y + 64, 1.2, "left");

  const heroY = 790;
  ctx.font = `700 132px ${FONT_DISPLAY}`;
  ctx.fillStyle = CORAL;
  ctx.fillText(identity.nameEn.toUpperCase(), pad + 6, heroY + 6);
  ctx.fillStyle = COBALT;
  ctx.fillText(identity.nameEn.toUpperCase(), pad, heroY);

  const subY = heroY + 148;
  ctx.font = `600 32px ${FONT_SERIF}`;
  ctx.fillStyle = INK_DARK;
  const nameW = ctx.measureText(identity.nameZh).width;
  ctx.fillText(identity.nameZh, pad, subY);
  ctx.fillStyle = "rgba(23, 23, 23, 0.35)";
  ctx.fillText("·", pad + nameW + 14, subY);
  ctx.font = `500 30px ${FONT_SERIF}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.85)";
  ctx.fillText(identity.title, pad + nameW + 42, subY + 2);

  const bioSummary = identity.bioParagraphs[0] ?? "";
  ctx.font = `400 25px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.72)";
  const bioLines = wrapText(ctx, bioSummary, PAGE_W - pad * 2, 2);
  bioLines.forEach((line, i) => {
    ctx.fillText(line, pad, subY + 56 + i * 40);
  });

  // Bottom recessed OCR-B 2-line MRZ strip (clickable for passport laser scan!)
  const mrzH = 112;
  const mrzY = PAGE_H - pad - mrzH;
  const mrzW = PAGE_W - pad * 2;
  roundRectPath(ctx, pad, mrzY, mrzW, mrzH, 8);
  ctx.fillStyle = mrzVerified ? "rgba(76, 91, 229, 0.12)" : "rgba(229, 225, 214, 0.9)";
  ctx.fill();
  ctx.strokeStyle = mrzVerified ? "rgba(76, 91, 229, 0.65)" : "rgba(23, 23, 23, 0.1)";
  ctx.lineWidth = mrzVerified ? 2.6 : 2;
  ctx.stroke();

  if (mrzVerified) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 24px ${FONT_MONO}`;
    ctx.fillStyle = COBALT;
    drawTrackedText(
      ctx,
      "✓ PASSPORT VERIFIED · READY TO BUILD",
      pad + mrzW / 2,
      mrzY + mrzH / 2 - 10,
      2.6,
      "center",
    );
    ctx.font = `500 17px ${FONT_MONO}`;
    ctx.fillStyle = "rgba(76, 91, 229, 0.78)";
    drawTrackedText(ctx, identity.mrzLine1.slice(0, 38), pad + mrzW / 2, mrzY + mrzH / 2 + 24, 1.8, "center");
  } else {
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `500 22px ${FONT_MONO}`;
    ctx.fillStyle = "rgba(23, 23, 23, 0.76)";
    drawTrackedText(ctx, identity.mrzLine1.slice(0, 40), pad + 26, mrzY + 24, 2.2, "left");
    drawTrackedText(ctx, identity.mrzLine2.slice(0, 40), pad + 26, mrzY + 62, 2.2, "left");
  }

  if (outRegions) {
    outRegions.length = 0;
    outRegions.push(rectToUv("portrait", pad, upperY, portW + 16, portH + 16, "portrait"));
    outRegions.push(rectToUv("mrz", pad, mrzY, mrzW, mrzH, "mrz"));
  }
}

function renderSpread01Right(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  activeYearIdx: number | null,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, PAPER_BG, "right");

  const padL = 72;
  const padR = 112;
  const contentW = PAGE_W - padL - padR;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `700 84px ${FONT_DISPLAY}`;
  ctx.fillStyle = INK_DARK;
  ctx.fillText("12 YEARS, STAMPED", padL, 86);

  ctx.font = `400 32px ${FONT_SERIF}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.82)";
  const tagLines = wrapText(ctx, data.identity.tagline, contentW, 2);
  tagLines.forEach((line, i) => {
    ctx.fillText(line, padL, 194 + i * 46);
  });

  // 4x3 Passport Year Stamps Grid
  const gridTop = 344;
  const cols = 4;
  const colGap = 32;
  const rowGap = 52;
  const cellW = (contentW - colGap * (cols - 1)) / cols;
  const radius = Math.min(cellW * 0.48, 92);

  if (outRegions) outRegions.length = 0;

  data.yearStamps.slice(0, 12).forEach((stamp, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = padL + col * (cellW + colGap) + cellW / 2;
    const cy = gridTop + row * (radius * 2 + rowGap) + radius;
    const tone = STAMP_TONE_COLORS[stamp.tone];
    const isActive = activeYearIdx === idx;
    const rot = isActive ? 0 : (STAMP_ROTATIONS[idx % STAMP_ROTATIONS.length] * Math.PI) / 180;
    const drawRadius = isActive ? radius * 1.07 : radius;

    if (outRegions) {
      outRegions.push(
        rectToUv(stamp.year, cx - radius, cy - radius, radius * 2, radius * 2, "year", {
          index: idx,
        }),
      );
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    ctx.beginPath();
    ctx.arc(0, 0, drawRadius, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? tone.activeBg : tone.wash;
    ctx.fill();

    ctx.setLineDash(isActive ? [9, 4] : [7, 5]);
    ctx.strokeStyle = isActive ? tone.ink : tone.border;
    ctx.lineWidth = isActive ? 3.8 : 2.6;
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(0, 0, drawRadius - 9, 0, Math.PI * 2);
    ctx.strokeStyle = isActive ? tone.ink : tone.border;
    ctx.globalAlpha = isActive ? 0.65 : 0.45;
    ctx.lineWidth = isActive ? 2.2 : 1.6;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.fillStyle = tone.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${isActive ? 42 : 40}px ${FONT_DISPLAY}`;
    ctx.fillText(stamp.year, 0, -10);

    ctx.font = `600 18px ${FONT_MONO}`;
    ctx.globalAlpha = isActive ? 1 : 0.86;
    ctx.fillText(stamp.label, 0, 28);
    ctx.restore();
  });

  // Bottom-left Milestone Readout (constrained to 68% width for peeking Hello sticker)
  const footerY = PAGE_H - 192;
  const footerW = Math.round(contentW * 0.68);
  ctx.strokeStyle = "rgba(23, 23, 23, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padL, footerY);
  ctx.lineTo(padL + footerW, footerY);
  ctx.stroke();

  const activeStamp = activeYearIdx !== null ? data.yearStamps[activeYearIdx] ?? null : null;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  if (activeStamp) {
    const tone = STAMP_TONE_COLORS[activeStamp.tone];
    ctx.fillStyle = tone.ink;
    ctx.beginPath();
    ctx.arc(padL + 8, footerY + 32, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `600 22px ${FONT_MONO}`;
    ctx.fillText(activeStamp.year, padL + 24, footerY + 20);
    const yw = ctx.measureText(activeStamp.year).width;

    ctx.fillStyle = "rgba(23, 23, 23, 0.35)";
    ctx.fillText("·", padL + 24 + yw + 10, footerY + 20);

    ctx.font = `600 22px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(23, 23, 23, 0.86)";
    drawTruncatedText(
      ctx,
      activeStamp.company,
      padL + 24 + yw + 30,
      footerY + 20,
      footerW - yw - 58,
    );

    ctx.font = `400 22px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(23, 23, 23, 0.82)";
    const detailLines = wrapText(ctx, activeStamp.detail, footerW, 2);
    detailLines.forEach((line, i) => {
      ctx.fillText(line, padL, footerY + 58 + i * 34);
    });
  } else {
    ctx.font = `500 20px ${FONT_MONO}`;
    ctx.fillStyle = "rgba(23, 23, 23, 0.56)";
    ctx.fillText("悬停或点击任意年份印章，查看里程碑", padL, footerY + 24);

    const legendItems = [
      { label: "PLUS", color: "#2E418C" },
      { label: "红星", color: "#C54E49" },
      { label: "喜马拉雅", color: "#96721A" },
      { label: "PayerMax", color: "#24755D" },
    ];
    let lx = padL;
    const ly = footerY + 70;
    ctx.font = `500 20px ${FONT_MONO}`;
    for (const item of legendItems) {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(lx + 7, ly + 10, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(23, 23, 23, 0.65)";
      ctx.fillText(item.label, lx + 20, ly);
      lx += ctx.measureText(item.label).width + 44;
    }
  }
}

function renderSpread02Left(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  activeChapterId: string | null,
): void {
  drawPaperBase(ctx, grainTile, CORAL, "left");

  const pad = 72;
  drawChapterBadge(ctx, "№ 02", "CAREER · 十二年四段路", pad, pad, {
    pillBg: "#1B1917",
    pillText: PAPER_BG,
    labelText: "rgba(27, 25, 23, 0.85)",
  });

  const activeChapter =
    activeChapterId !== null
      ? data.career.chapters.find((c) => c.id === activeChapterId) ?? null
      : null;

  let heroNum = String(data.career.totalYears);
  let heroCaption = "years in production.";
  let heroSub = data.career.receiptTagline;
  let heroSize = 470;

  if (activeChapter) {
    const matchDigits = activeChapter.duration.match(/\d+/);
    if (matchDigits) {
      heroNum = matchDigits[0];
      heroCaption = `years at ${activeChapter.company}.`;
      heroSize = 470;
    } else {
      heroNum = "NOW";
      heroCaption = `building at ${activeChapter.company}.`;
      heroSize = 330;
    }
    heroSub = `${activeChapter.period} · ${activeChapter.role}`;
  }

  ctx.save();
  ctx.font = `700 ${heroSize}px ${FONT_DISPLAY}`;
  ctx.fillStyle = "#1B1917";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(heroNum, pad - 12, PAGE_H * 0.49);
  ctx.restore();

  ctx.textBaseline = "bottom";
  ctx.textAlign = "left";
  ctx.font = `400 ${activeChapter ? 58 : 72}px ${FONT_SERIF}`;
  ctx.fillStyle = "#1B1917";
  drawTruncatedText(ctx, heroCaption, pad, PAGE_H - 134, PAGE_W - pad * 2);

  ctx.font = `500 25px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.78)";
  drawTrackedText(ctx, heroSub, pad, PAGE_H - 76, activeChapter ? 2 : 3.8, "left");
}

function renderSpread02Right(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  activeChapterId: string | null,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, CORAL, "right", { darkSurface: true });

  const padL = 72;
  const padR = 114;
  const contentW = PAGE_W - padL - padR;

  const ruleY = 188;
  ctx.strokeStyle = "rgba(27, 25, 23, 0.65)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(padL, ruleY);
  ctx.lineTo(padL + contentW, ruleY);
  ctx.stroke();

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = `300 132px ${FONT_SANS}`;
  ctx.fillStyle = "#1B1917";
  ctx.fillText(String(data.career.totalCompanies), padL, ruleY + 146);

  ctx.textAlign = "right";
  ctx.font = `500 38px ${FONT_SERIF}`;
  ctx.fillText("chapters", padL + contentW, ruleY + 136);

  const listTop = 434;
  const rowH = 192;
  const chapters = data.career.chapters.slice(0, 4);
  if (outRegions) outRegions.length = 0;

  chapters.forEach((chapter, idx) => {
    const ry = listTop + idx * rowH;
    const isActive = activeChapterId === chapter.id;

    if (isActive) {
      roundRectPath(ctx, padL - 14, ry + 8, contentW + 28, rowH - 16, 10);
      ctx.fillStyle = "rgba(27, 25, 23, 0.14)";
      ctx.fill();
      ctx.fillStyle = "#1B1917";
      ctx.fillRect(padL - 14, ry + 8, 6, rowH - 16);
    }

    ctx.strokeStyle = "rgba(27, 25, 23, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, ry);
    ctx.lineTo(padL + contentW, ry);
    ctx.stroke();

    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.font = `500 22px ${FONT_MONO}`;
    ctx.fillStyle = isActive ? "#1B1917" : "rgba(27, 25, 23, 0.58)";
    ctx.fillText(`0${idx + 1}`, padL + 4, ry + 36);

    ctx.font = `600 36px ${FONT_SERIF}`;
    ctx.fillStyle = "#1B1917";
    drawTruncatedText(ctx, chapter.company, padL + 54, ry + 26, contentW - 250);

    ctx.textAlign = "right";
    ctx.font = `500 23px ${FONT_MONO}`;
    ctx.fillStyle = "rgba(27, 25, 23, 0.82)";
    ctx.fillText(chapter.period, padL + contentW - 4, ry + 36);

    ctx.textAlign = "left";
    ctx.font = `400 26px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(27, 25, 23, 0.82)";
    drawTruncatedText(ctx, chapter.role, padL + 54, ry + 84, contentW - 190);

    ctx.textAlign = "right";
    ctx.font = `${isActive ? "700" : "500"} 22px ${FONT_MONO}`;
    ctx.fillStyle = isActive ? "#1B1917" : "rgba(27, 25, 23, 0.68)";
    ctx.fillText(`${chapter.duration} →`, padL + contentW - 4, ry + 88);

    ctx.textAlign = "left";
    ctx.font = `400 20px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(27, 25, 23, 0.62)";
    drawTruncatedText(ctx, chapter.focus, padL + 54, ry + 130, contentW - 60);

    if (outRegions) {
      outRegions.push(rectToUv(chapter.id, padL - 14, ry, contentW + 28, rowH, "chapter", { index: idx }));
    }
  });

  const listBottom = listTop + chapters.length * rowH;
  ctx.strokeStyle = "rgba(27, 25, 23, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padL, listBottom);
  ctx.lineTo(padL + contentW, listBottom);
  ctx.stroke();

  const footY = PAGE_H - 96;
  ctx.textBaseline = "bottom";
  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.72)";
  drawTrackedText(ctx, "2014 → 2026", padL, footY, 2.2, "left");
  drawTrackedText(
    ctx,
    activeChapterId ? "右侧查看明细 →" : "点击查看小票 →",
    padL + contentW,
    footY,
    1.5,
    "right",
  );
}

function drawFlapActionButtons(
  ctx: CanvasRenderingContext2D,
  pad: number,
  contentW: number,
  y: number,
  outRegions: UvHitRegion[],
): void {
  const pillH = 44;
  const foldW = 128;
  const reprintW = 166;
  const gap = 12;

  const foldX = pad + contentW - foldW;
  const reprintX = foldX - gap - reprintW;

  // ↻ 重新打印 pill
  roundRectPath(ctx, reprintX, y, reprintW, pillH, 22);
  ctx.fillStyle = "#F5F3EC";
  ctx.fill();
  ctx.strokeStyle = "rgba(27, 25, 23, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 19px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.84)";
  ctx.fillText("↻ 重新打印", reprintX + reprintW / 2, y + pillH / 2 + 1);
  outRegions.push(rectToUv("flap-reprint", reprintX, y, reprintW, pillH, "flap-reprint"));

  // ◀ 收起 pill
  roundRectPath(ctx, foldX, y, foldW, pillH, 22);
  ctx.fillStyle = "#1B1917";
  ctx.fill();
  ctx.fillStyle = "#F5F3EC";
  ctx.fillText("◀ 收起", foldX + foldW / 2, y + pillH / 2 + 1);
  outRegions.push(rectToUv("flap-close", foldX, y, foldW, pillH, "flap-toggle"));
}

function drawThermalPrintHead(ctx: CanvasRenderingContext2D, pad: number, contentW: number, y: number): void {
  ctx.save();
  ctx.fillStyle = "rgba(27, 25, 23, 0.28)";
  ctx.fillRect(pad - 16, y - 2, contentW + 32, 3);
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.fillRect(pad - 16, y + 1, contentW + 32, 2);
  ctx.restore();
}

function renderFlapDetailView(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  chapter: CareerChapter,
  revealRatio: number,
  outRegions: UvHitRegion[],
): void {
  const pad = 76;
  const contentW = PAGE_W - pad * 2;

  // Top "← 返回总览" pill button + "↻ 重新打印" + "◀ 收起"
  const backW = 196;
  const backH = 44;
  roundRectPath(ctx, pad, pad - 2, backW, backH, 22);
  ctx.fillStyle = "#F5F3EC";
  ctx.fill();
  ctx.strokeStyle = "rgba(27, 25, 23, 0.32)";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 20px ${FONT_MONO}`;
  ctx.fillStyle = "#1B1917";
  ctx.fillText("← 返回总览", pad + backW / 2, pad + backH / 2 - 1);
  outRegions.push(rectToUv("flap-back", pad, pad - 2, backW, backH, "flap-back"));

  drawFlapActionButtons(ctx, pad, contentW, pad - 2, outRegions);

  // Dashed divider
  const div1Y = pad + 64;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(27, 25, 23, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, div1Y);
  ctx.lineTo(pad + contentW, div1Y);
  ctx.stroke();
  ctx.restore();

  const isClipping = revealRatio < 0.999;
  const bodyMaxH = PAGE_H - div1Y - 36;
  const revealY = div1Y + Math.max(16, bodyMaxH * revealRatio);
  if (isClipping) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, div1Y, PAGE_W, revealY - div1Y);
    ctx.clip();
  }

  // Chapter header
  const headY = div1Y + 28;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `700 44px ${FONT_SERIF}`;
  ctx.fillStyle = "#1B1917";
  drawTruncatedText(ctx, chapter.company, pad, headY, contentW - 140);

  ctx.textAlign = "right";
  ctx.font = `700 28px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.8)";
  ctx.fillText(chapter.duration, pad + contentW, headY + 12);

  ctx.textAlign = "left";
  ctx.font = `500 23px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.66)";
  ctx.fillText(`${chapter.period}  ·  ${chapter.role}`, pad, headY + 62);

  // Focus pill box
  const focusY = headY + 106;
  roundRectPath(ctx, pad, focusY, contentW, 54, 10);
  ctx.fillStyle = "rgba(27, 25, 23, 0.055)";
  ctx.fill();
  ctx.textBaseline = "middle";
  ctx.font = `500 23px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.82)";
  drawTruncatedText(ctx, chapter.focus, pad + 18, focusY + 28, contentW - 36);

  // WORK LOG highlights
  const workDivY = focusY + 78;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(27, 25, 23, 0.24)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, workDivY);
  ctx.lineTo(pad + contentW, workDivY);
  ctx.stroke();
  ctx.restore();

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.52)";
  drawTrackedText(ctx, "WORK LOG · 核心履历", pad, workDivY + 20, 2.2, "left");

  let curY = workDivY + 60;
  chapter.highlights.slice(0, 3).forEach((item, idx) => {
    ctx.font = `600 21px ${FONT_MONO}`;
    ctx.fillStyle = "rgba(27, 25, 23, 0.54)";
    ctx.fillText(`0${idx + 1}`, pad, curY + 4);

    ctx.font = `400 24px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(27, 25, 23, 0.86)";
    const lines = wrapText(ctx, item, contentW - 48, 3);
    lines.forEach((line, li) => {
      ctx.fillText(line, pad + 44, curY + li * 36);
    });
    curY += lines.length * 36 + 22;
  });

  // STACK tags
  const stackDivY = Math.max(curY + 8, 868);
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(27, 25, 23, 0.24)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, stackDivY);
  ctx.lineTo(pad + contentW, stackDivY);
  ctx.stroke();
  ctx.restore();

  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.52)";
  drawTrackedText(ctx, "STACK · 技术栈", pad, stackDivY + 20, 2.2, "left");

  let sx = pad;
  let sy = stackDivY + 58;
  ctx.font = `500 20px ${FONT_MONO}`;
  for (const tech of chapter.stack) {
    const tw = ctx.measureText(tech).width + 26;
    if (sx + tw > pad + contentW && sx > pad) {
      sx = pad;
      sy += 46;
    }
    if (sy > 1068) break;
    roundRectPath(ctx, sx, sy, tw, 36, 7);
    ctx.fillStyle = "#F5F3EC";
    ctx.fill();
    ctx.strokeStyle = "rgba(27, 25, 23, 0.2)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "rgba(27, 25, 23, 0.8)";
    ctx.textBaseline = "middle";
    ctx.fillText(tech, sx + 13, sy + 19);
    sx += tw + 12;
  }

  // Bottom 2x2 4-Company Quick Switcher Pills + Barcode
  const swDivY = PAGE_H - 294;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(27, 25, 23, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, swDivY);
  ctx.lineTo(pad + contentW, swDivY);
  ctx.stroke();
  ctx.restore();

  const swGap = 14;
  const swW = (contentW - swGap) / 2;
  const swH = 48;
  const swTop = swDivY + 20;

  data.career.chapters.slice(0, 4).forEach((ch, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = pad + col * (swW + swGap);
    const by = swTop + row * (swH + 12);
    const isCurrent = ch.id === chapter.id;

    roundRectPath(ctx, bx, by, swW, swH, 9);
    ctx.fillStyle = isCurrent ? "#1B1917" : "rgba(245, 243, 236, 0.85)";
    ctx.fill();
    ctx.strokeStyle = isCurrent ? "#1B1917" : "rgba(27, 25, 23, 0.2)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `600 20px ${FONT_MONO}`;
    ctx.fillStyle = isCurrent ? "rgba(245, 243, 236, 0.7)" : "rgba(27, 25, 23, 0.55)";
    ctx.fillText(`0${idx + 1}`, bx + 16, by + swH / 2 + 1);

    ctx.font = `500 22px ${FONT_SANS}`;
    ctx.fillStyle = isCurrent ? "#F5F3EC" : "rgba(27, 25, 23, 0.82)";
    drawTruncatedText(ctx, ch.company, bx + 54, by + swH / 2 + 1, swW - 68);

    outRegions.push(rectToUv(ch.id, bx, by, swW, swH, "chapter", { index: idx }));
  });

  const barY = PAGE_H - 144;
  ctx.strokeStyle = "rgba(27, 25, 23, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, barY - 12);
  ctx.lineTo(pad + contentW, barY - 12);
  ctx.stroke();

  drawBarcode(ctx, pad, barY, contentW, 44);

  ctx.textBaseline = "top";
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.56)";
  drawTrackedText(ctx, `SLIP · ${chapter.id.toUpperCase()}`, pad, barY + 56, 2, "left");
  drawTrackedText(ctx, "CY-1426", pad + contentW, barY + 56, 2, "right");

  if (isClipping) {
    ctx.restore();
    drawThermalPrintHead(ctx, pad, contentW, revealY);
  }
}

function renderSpread02FlapFront(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  activeChapterId: string | null,
  revealRatio: number,
  outRegions: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, "#ECEAE2", "right", { skipPerforation: true });
  outRegions.length = 0;

  const clampedRatio = Math.max(0.05, Math.min(1, revealRatio));
  const activeChapter =
    activeChapterId !== null
      ? data.career.chapters.find((c) => c.id === activeChapterId) ?? null
      : null;

  if (activeChapter) {
    renderFlapDetailView(ctx, data, activeChapter, clampedRatio, outRegions);
    return;
  }

  const pad = 76;
  const contentW = PAGE_W - pad * 2;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  ctx.font = `700 32px ${FONT_MONO}`;
  ctx.fillStyle = "#1B1917";
  ctx.fillText(`${data.identity.sinceYear}–${data.identity.currentYear}`, pad, pad + 4);

  drawFlapActionButtons(ctx, pad, contentW, pad - 2, outRegions);

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.6)";
  drawTrackedText(ctx, "CAREER RECEIPT · 履历小票", pad, pad + 56, 2.2, "left");

  const headerBottomY = pad + 102;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(27, 25, 23, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, headerBottomY);
  ctx.lineTo(pad + contentW, headerBottomY);
  ctx.stroke();
  ctx.restore();

  const isClipping = clampedRatio < 0.999;
  const bodyMaxH = PAGE_H - headerBottomY - 36;
  const revealY = headerBottomY + Math.max(16, bodyMaxH * clampedRatio);
  if (isClipping) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, headerBottomY, PAGE_W, revealY - headerBottomY);
    ctx.clip();
  }

  let curY = pad + 134;
  const chapters = data.career.chapters.slice(0, 4);
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const blockH = 212;

    roundRectPath(ctx, pad - 12, curY - 8, contentW + 24, blockH - 14, 12);
    ctx.fillStyle = "rgba(27, 25, 23, 0.036)";
    ctx.fill();

    ctx.textAlign = "left";
    ctx.font = `600 32px ${FONT_SANS}`;
    ctx.fillStyle = "#1B1917";
    drawTruncatedText(ctx, ch.company, pad + 4, curY + 8, contentW - 140);

    ctx.textAlign = "right";
    ctx.font = `600 25px ${FONT_MONO}`;
    ctx.fillText(ch.duration, pad + contentW - 4, curY + 12);

    ctx.textAlign = "left";
    ctx.font = `500 22px ${FONT_MONO}`;
    ctx.fillStyle = "rgba(27, 25, 23, 0.64)";
    drawTruncatedText(ctx, ch.role, pad + 4, curY + 56, contentW - 220);

    ctx.textAlign = "right";
    ctx.fillText(ch.period, pad + contentW - 4, curY + 56);

    ctx.textAlign = "left";
    ctx.font = `400 23px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(27, 25, 23, 0.74)";
    drawTruncatedText(ctx, ch.focus, pad + 4, curY + 96, contentW - 110);

    ctx.textAlign = "right";
    ctx.font = `600 20px ${FONT_MONO}`;
    ctx.fillStyle = COBALT;
    ctx.fillText("明细 →", pad + contentW - 4, curY + 99);

    ctx.textAlign = "left";
    let tx = pad + 4;
    const ty = curY + 140;
    ctx.font = `500 18px ${FONT_MONO}`;
    for (const tech of ch.stack.slice(0, 4)) {
      const tw = ctx.measureText(tech).width + 22;
      if (tx + tw > pad + contentW) break;
      roundRectPath(ctx, tx, ty, tw, 32, 6);
      ctx.fillStyle = "#F5F3EC";
      ctx.fill();
      ctx.strokeStyle = "rgba(27, 25, 23, 0.18)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(27, 25, 23, 0.76)";
      ctx.fillText(tech, tx + 11, ty + 7);
      tx += tw + 10;
    }

    outRegions.push(
      rectToUv(ch.id, pad - 12, curY - 8, contentW + 24, blockH - 14, "chapter", { index: i }),
    );
    curY += blockH;
  }

  const totalY = PAGE_H - 284;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(27, 25, 23, 0.34)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, totalY);
  ctx.lineTo(pad + contentW, totalY);
  ctx.stroke();
  ctx.restore();

  ctx.font = `700 28px ${FONT_MONO}`;
  ctx.fillStyle = "#1B1917";
  ctx.textAlign = "left";
  ctx.fillText("合计 TOTAL", pad, totalY + 24);
  ctx.textAlign = "right";
  ctx.fillText(`${data.career.totalYears} 年`, pad + contentW, totalY + 24);

  ctx.textAlign = "left";
  ctx.font = `400 22px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.62)";
  ctx.fillText(data.career.receiptTagline, pad, totalY + 66);

  const barY = totalY + 124;
  ctx.strokeStyle = "rgba(27, 25, 23, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, barY - 14);
  ctx.lineTo(pad + contentW, barY - 14);
  ctx.stroke();

  drawBarcode(ctx, pad, barY, contentW, 54);

  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(27, 25, 23, 0.56)";
  drawTrackedText(ctx, "CLICK ROW · 展开小票明细", pad, barY + 68, 2, "left");
  drawTrackedText(ctx, "CY-1426", pad + contentW, barY + 68, 2, "right");

  if (isClipping) {
    ctx.restore();
    drawThermalPrintHead(ctx, pad, contentW, revealY);
  }
}

function drawSpread02FlapBack(): HTMLCanvasElement {
  const { canvas, ctx } = createSurface(PAGE_W, PAGE_H);

  ctx.fillStyle = "#17191C";
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  for (let i = 0; i < 650; i++) {
    const x = hashQuick(i * 1.3, 17.7) * PAGE_W;
    const y = hashQuick(i * 2.1, 41.3) * PAGE_H;
    const isCoral = hashQuick(i * 3.7, 9.1) > 0.72;
    const r = 1.1 + hashQuick(i * 5.3, 23.9) * 1.6;
    ctx.fillStyle = isCoral ? "rgba(234, 119, 115, 0.24)" : "rgba(241, 239, 231, 0.22)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const sheen = ctx.createLinearGradient(0, 0, PAGE_W, PAGE_H);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.05)");
  sheen.addColorStop(0.45, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(1, "rgba(0, 0, 0, 0.3)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const hinge = ctx.createLinearGradient(PAGE_W - 44, 0, PAGE_W, 0);
  hinge.addColorStop(0, "rgba(0, 0, 0, 0)");
  hinge.addColorStop(1, "rgba(0, 0, 0, 0.55)");
  ctx.fillStyle = hinge;
  ctx.fillRect(PAGE_W - 44, 0, 44, PAGE_H);

  const padX = 112;
  const topY = 236;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `700 148px ${FONT_DISPLAY}`;
  ctx.fillStyle = CORAL;
  ctx.fillText("CAREER", padX, topY);
  ctx.fillText("RECEIPT", padX, topY + 138);

  ctx.font = `500 34px ${FONT_SERIF}`;
  ctx.fillStyle = "rgba(241, 239, 231, 0.92)";
  ctx.fillText("十二年 · 四段路 · 完整履历", padX, topY + 328);

  ctx.font = `500 24px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(241, 239, 231, 0.46)";
  drawTrackedText(ctx, "2014 — 2026", padX, topY + 394, 4, "left");

  ctx.save();
  ctx.translate(padX + 12, PAGE_H - 178);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.font = `700 54px ${FONT_SCRIPT}`;
  ctx.fillStyle = CORAL;
  ctx.fillText("OPENING →", 0, 0);
  ctx.restore();

  return canvas;
}

function drawSpread03Left(data: ResumeData, grainTile: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = createSurface(PAGE_W, PAGE_H);
  drawPaperBase(ctx, grainTile, PAPER_BG, "left");

  const { engineering } = data;
  const pad = 72;
  const contentW = PAGE_W - pad * 2;

  drawChapterBadge(ctx, "№ 03", "CRAFT · 工程方法", pad, pad, {
    pillBg: INK_DARK,
    pillText: PAPER_BG,
    labelText: "rgba(23, 23, 23, 0.8)",
  });

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `200 176px ${FONT_SANS}`;
  ctx.fillStyle = COBALT;
  ctx.fillText(String(engineering.flagshipCount), pad - 6, 174);

  ctx.font = `400 48px ${FONT_SERIF}`;
  ctx.fillStyle = INK_DARK;
  ctx.fillText("flagship systems shipped.", pad, 366);

  const m2Y = 492;
  ctx.font = `700 132px ${FONT_DISPLAY}`;
  ctx.fillStyle = COBALT;
  ctx.fillText(String(engineering.pillarsCount), pad, m2Y);

  ctx.font = `400 38px ${FONT_SERIF}`;
  ctx.fillStyle = INK_DARK;
  ctx.fillText("long-term", pad + 92, m2Y + 18);
  ctx.fillText("engineering beliefs.", pad + 92, m2Y + 66);

  const listTop = m2Y + 162;
  ctx.strokeStyle = "rgba(76, 91, 229, 0.34)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad + 6, listTop);
  ctx.lineTo(pad + 6, listTop + 424);
  ctx.stroke();

  let py = listTop + 6;
  engineering.pillars.slice(0, 3).forEach((pillar, idx) => {
    ctx.font = `600 22px ${FONT_MONO}`;
    ctx.fillStyle = COBALT;
    ctx.fillText(`0${idx + 1}`, pad + 26, py + 4);

    ctx.font = `600 26px ${FONT_SANS}`;
    ctx.fillStyle = INK_DARK;
    ctx.fillText(pillar.title, pad + 68, py);

    ctx.font = `400 23px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(23, 23, 23, 0.7)";
    const lines = wrapText(ctx, pillar.desc, contentW - 36, 2);
    lines.forEach((line, li) => {
      ctx.fillText(line, pad + 26, py + 42 + li * 34);
    });
    py += 146;
  });

  const trackY = PAGE_H - 246;
  const trackH = 112;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = "rgba(23, 23, 23, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pad, trackY);
  ctx.lineTo(PAGE_W, trackY);
  ctx.moveTo(pad, trackY + trackH);
  ctx.lineTo(PAGE_W, trackY + trackH);
  ctx.stroke();
  ctx.restore();

  ctx.textBaseline = "middle";
  ctx.font = `400 28px ${FONT_SERIF}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.84)";
  drawTruncatedText(
    ctx,
    "From ops & commerce infrastructure to agent platforms...",
    pad + 14,
    trackY + trackH / 2,
    PAGE_W - pad - 36,
  );

  const leftMilestones = engineering.trackMilestones.slice(0, 2);
  const tickY = trackY + trackH;
  leftMilestones.forEach((m, idx) => {
    const mx = idx === 0 ? pad : pad + Math.round((PAGE_W - pad) * 0.54);
    ctx.strokeStyle = "rgba(23, 23, 23, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx, tickY);
    ctx.lineTo(mx, tickY + 16);
    ctx.stroke();

    ctx.textBaseline = "top";
    ctx.font = `700 23px ${FONT_MONO}`;
    ctx.fillStyle = INK_DARK;
    ctx.fillText(m.year, mx, tickY + 24);
    const yw = ctx.measureText(m.year).width;
    ctx.font = `400 22px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(23, 23, 23, 0.7)";
    ctx.fillText(m.label, mx + yw + 10, tickY + 24);
  });

  return canvas;
}

function renderSpread03Right(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  hoveredStackIdx: number | null,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, PAPER_BG, "right");

  const { engineering } = data;
  const padL = 72;
  const padR = 114;
  const centerX = padL + (PAGE_W - padL - padR) / 2;

  const bibW = 680;
  const bibH = 496;
  const bibCenterY = 442;

  ctx.save();
  ctx.translate(centerX, bibCenterY);
  ctx.rotate((-2.5 * Math.PI) / 180);

  ctx.save();
  ctx.shadowColor = "rgba(18, 22, 38, 0.2)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 22;
  roundRectPath(ctx, -bibW / 2, -bibH / 2, bibW, bibH, 18);
  ctx.fillStyle = "#FAF9F4";
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, -bibW / 2, -bibH / 2, bibW, bibH, 18);
  ctx.strokeStyle = "rgba(23, 23, 23, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  roundRectPath(ctx, -bibW / 2, -bibH / 2, bibW, bibH, 18);
  ctx.clip();
  ctx.fillStyle = MINT;
  ctx.fillRect(-bibW / 2, -bibH / 2, bibW, 96);
  ctx.restore();

  const pinCoords: [number, number][] = [
    [-bibW / 2 + 24, -bibH / 2 + 24],
    [bibW / 2 - 24, -bibH / 2 + 24],
    [-bibW / 2 + 24, bibH / 2 - 24],
    [bibW / 2 - 24, bibH / 2 - 24],
  ];
  for (const [px, py] of pinCoords) {
    ctx.fillStyle = "rgba(20, 32, 27, 0.22)";
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.font = `700 34px ${FONT_DISPLAY}`;
  ctx.fillStyle = "#14201B";
  drawTrackedText(ctx, engineering.bibTitle.toUpperCase(), 0, -bibH / 2 + 49, 2.4, "center");

  ctx.font = `700 132px ${FONT_DISPLAY}`;
  ctx.fillStyle = INK_DARK;
  ctx.textAlign = "center";
  ctx.fillText(engineering.bibMetric, 0, -14);

  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.65)";
  drawTrackedText(ctx, engineering.bibSubtitle.toUpperCase(), 0, 74, 2.4, "center");

  const tearY = 128;
  ctx.save();
  ctx.setLineDash([9, 7]);
  ctx.strokeStyle = "rgba(23, 23, 23, 0.24)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-bibW / 2 + 12, tearY);
  ctx.lineTo(bibW / 2 - 12, tearY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = PAPER_BG;
  ctx.beginPath();
  ctx.arc(-bibW / 2, tearY, 13, 0, Math.PI * 2);
  ctx.arc(bibW / 2, tearY, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `700 27px ${FONT_MONO}`;
  ctx.fillStyle = COBALT;
  drawTrackedText(ctx, engineering.bibFooter.toUpperCase(), 0, tearY + 60, 2.8, "center");
  ctx.restore();

  // Clickable Core Tech-Stack Pills below bib
  const pillsTop = 768;
  const maxPillRowW = 740;
  ctx.font = `500 22px ${FONT_MONO}`;
  const pillRows: { tag: string; flatIdx: number }[][] = [];
  let curRow: { tag: string; flatIdx: number }[] = [];
  let curRowW = 0;

  engineering.coreStack.forEach((tag, flatIdx) => {
    const tw = ctx.measureText(tag).width + 38;
    if (curRow.length > 0 && curRowW + tw + 14 > maxPillRowW) {
      pillRows.push(curRow);
      curRow = [{ tag, flatIdx }];
      curRowW = tw;
    } else {
      curRow.push({ tag, flatIdx });
      curRowW += (curRow.length > 1 ? 14 : 0) + tw;
    }
  });
  if (curRow.length > 0) pillRows.push(curRow);

  if (outRegions) outRegions.length = 0;

  pillRows.forEach((row, rIdx) => {
    const widths = row.map((item) => ctx.measureText(item.tag).width + 38);
    const totalW = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * 14;
    let x = centerX - totalW / 2;
    const y = pillsTop + rIdx * 54;
    row.forEach((item, tIdx) => {
      const w = widths[tIdx];
      const isHovered = hoveredStackIdx === item.flatIdx;

      roundRectPath(ctx, x, y, w, 40, 20);
      ctx.fillStyle = isHovered ? COBALT : "rgba(250, 249, 244, 0.92)";
      ctx.fill();
      ctx.strokeStyle = isHovered ? COBALT : "rgba(23, 23, 23, 0.2)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isHovered ? PAPER_BG : "rgba(23, 23, 23, 0.84)";
      ctx.fillText(item.tag, x + w / 2, y + 21);

      if (outRegions) {
        outRegions.push(
          rectToUv(item.tag, x, y, w, 40, "stack", {
            index: item.flatIdx,
            projectId: findProjectIdForTag(data, item.tag),
          }),
        );
      }
      x += w + 14;
    });
  });

  ctx.textBaseline = "top";
  ctx.font = `500 19px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.52)";
  drawTrackedText(
    ctx,
    "CLICK STACK TAG · 翻至对应项目签证 →",
    centerX,
    pillsTop + pillRows.length * 54 + 14,
    1.8,
    "center",
  );

  // Bottom dotted running track
  const trackY = PAGE_H - 246;
  const trackH = 112;
  const trackEndX = PAGE_W - padR - trackH / 2;
  const arcCenterY = trackY + trackH / 2;

  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = "rgba(23, 23, 23, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, trackY);
  ctx.lineTo(trackEndX, trackY);
  ctx.arc(trackEndX, arcCenterY, trackH / 2, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(0, trackY + trackH);
  ctx.stroke();
  ctx.restore();

  const flagX = trackEndX - 18;
  const flagY = trackY - 52;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(flagX + 38, flagY);
  ctx.lineTo(flagX + 38, trackY + 2);
  ctx.stroke();

  ctx.fillStyle = "#FAF9F4";
  ctx.fillRect(flagX, flagY + 2, 36, 26);
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 2;
  ctx.strokeRect(flagX, flagY + 2, 36, 26);
  ctx.fillStyle = INK_DARK;
  for (let fr = 0; fr < 3; fr++) {
    for (let fc = 0; fc < 4; fc++) {
      if ((fr + fc) % 2 === 0) {
        ctx.fillRect(flagX + fc * 9, flagY + 2 + fr * 8.6, 9, 8.6);
      }
    }
  }

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `400 28px ${FONT_SERIF}`;
  ctx.fillStyle = "rgba(23, 23, 23, 0.84)";
  drawTruncatedText(
    ctx,
    "Still shipping production agent systems.",
    52,
    trackY + trackH / 2,
    trackEndX - 44,
  );

  const rightMilestones = engineering.trackMilestones.slice(2, 4);
  const tickY = trackY + trackH;
  rightMilestones.forEach((m, idx) => {
    const isLast = idx === 1;
    const mx = isLast ? PAGE_W - padR - 14 : 148;
    ctx.strokeStyle = "rgba(23, 23, 23, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx, tickY);
    ctx.lineTo(mx, tickY + 16);
    ctx.stroke();

    ctx.textBaseline = "top";
    if (isLast) {
      ctx.textAlign = "right";
      ctx.font = `400 22px ${FONT_SANS}`;
      ctx.fillStyle = "rgba(23, 23, 23, 0.7)";
      const lw = ctx.measureText(m.label).width;
      ctx.fillText(m.label, mx, tickY + 24);
      ctx.font = `700 23px ${FONT_MONO}`;
      ctx.fillStyle = INK_DARK;
      ctx.fillText(m.year, mx - lw - 10, tickY + 24);
    } else {
      ctx.textAlign = "left";
      ctx.font = `700 23px ${FONT_MONO}`;
      ctx.fillStyle = INK_DARK;
      ctx.fillText(m.year, mx, tickY + 24);
      const yw = ctx.measureText(m.year).width;
      ctx.font = `400 22px ${FONT_SANS}`;
      ctx.fillStyle = "rgba(23, 23, 23, 0.7)";
      ctx.fillText(m.label, mx + yw + 10, tickY + 24);
    }
  });
}

function renderSpread04Left(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  activeLayerIdx: number | null,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, MUSTARD, "left");

  const pad = 72;
  drawChapterBadge(ctx, "№ 04", "BUILDS · 作品与能力", pad, pad, {
    pillBg: "#1B1A16",
    pillText: PAPER_BG,
    labelText: "rgba(29, 27, 22, 0.85)",
  });

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `700 296px ${FONT_DISPLAY}`;
  ctx.fillStyle = "#1B1A16";
  ctx.fillText(String(data.visas.platformsCount), pad - 6, 138);

  ctx.font = `400 46px ${FONT_SERIF}`;
  ctx.fillStyle = "#1E1C17";
  ctx.fillText("platforms & domains.", pad, 444);
  ctx.fillStyle = "rgba(30, 28, 23, 0.9)";
  ctx.fillText("全链路系统交付", pad, 504);

  const layers = data.visas.platformLayers.slice(0, 4);
  const isoX = pad;
  const isoY = 620;
  const scale = (PAGE_W - pad * 2) / 384;

  if (outRegions) outRegions.length = 0;

  ctx.save();
  ctx.translate(isoX, isoY);
  ctx.scale(scale, scale);

  for (let revIdx = 0; revIdx < layers.length; revIdx++) {
    const idx = layers.length - 1 - revIdx;
    const layer = layers[idx];
    const isActive = activeLayerIdx === idx;
    const explodeOffset =
      activeLayerIdx === null ? 0 : isActive ? -10 : idx < activeLayerIdx ? -4 : 9;
    const yBase = 36 + idx * 29 + explodeOffset;
    const fills = LAYER_FILLS[idx % LAYER_FILLS.length];

    if (idx === layers.length - 1 || isActive) {
      ctx.save();
      ctx.shadowColor = isActive ? "rgba(76, 91, 229, 0.28)" : "rgba(110, 90, 20, 0.24)";
      ctx.shadowBlur = isActive ? 10 : 7;
      ctx.shadowOffsetY = isActive ? 6 : 4;
    }

    ctx.beginPath();
    ctx.moveTo(10, yBase + 22);
    ctx.lineTo(106, yBase + 22);
    ctx.lineTo(106, yBase + 28);
    ctx.lineTo(10, yBase + 28);
    ctx.closePath();
    ctx.fillStyle = fills.left;
    ctx.fill();
    ctx.strokeStyle = isActive ? COBALT : "#3B3629";
    ctx.lineWidth = isActive ? 1.15 : 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(106, yBase + 22);
    ctx.lineTo(162, yBase);
    ctx.lineTo(162, yBase + 6);
    ctx.lineTo(106, yBase + 28);
    ctx.closePath();
    ctx.fillStyle = fills.right;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, yBase + 22);
    ctx.lineTo(66, yBase);
    ctx.lineTo(162, yBase);
    ctx.lineTo(106, yBase + 22);
    ctx.closePath();
    ctx.fillStyle = isActive ? "#FFFFFF" : fills.top;
    ctx.fill();
    ctx.strokeStyle = isActive ? COBALT : "#2E2A20";
    ctx.lineWidth = isActive ? 1.35 : 0.9;
    ctx.stroke();

    if (idx === layers.length - 1 || isActive) {
      ctx.restore();
    }

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.font = `600 7.5px ${FONT_MONO}`;
    ctx.fillStyle = isActive ? COBALT : "rgba(75, 70, 57, 0.72)";
    ctx.fillText(`0${idx + 1}`, 60, yBase + 14);

    ctx.strokeStyle = isActive ? COBALT : "rgba(30, 28, 23, 0.48)";
    ctx.lineWidth = isActive ? 1.25 : 0.8;
    ctx.beginPath();
    ctx.moveTo(164, yBase + 4);
    ctx.lineTo(178, yBase + 4);
    ctx.stroke();

    ctx.fillStyle = isActive ? COBALT : "rgba(27, 26, 22, 0.65)";
    ctx.beginPath();
    ctx.arc(178, yBase + 4, isActive ? 2.2 : 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `700 9.4px ${FONT_MONO}`;
    ctx.fillStyle = isActive ? "#11100C" : "#1B1A16";
    ctx.fillText(layer.label, 185, yBase + 4);

    ctx.font = `400 7.5px ${FONT_SANS}`;
    ctx.fillStyle = isActive ? "#1B1A16" : "rgba(59, 53, 36, 0.88)";
    ctx.fillText(layer.sub, 185, yBase + 15.5);

    if (outRegions) {
      const staticY = 36 + idx * 29;
      outRegions.push(
        rectToUv(
          layer.label,
          isoX + 8 * scale,
          isoY + (staticY - 4) * scale,
          370 * scale,
          28 * scale,
          "layer",
          { index: idx },
        ),
      );
    }
  }
  ctx.restore();

  const footY = PAGE_H - 168;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `700 92px ${FONT_DISPLAY}`;
  ctx.fillStyle = "#1B1A16";
  ctx.fillText(data.visas.footnoteMetric, pad, footY);

  ctx.font = `400 28px ${FONT_SERIF}`;
  ctx.fillStyle = "#1F1D17";
  const fnLines = wrapText(ctx, data.visas.footnoteText, PAGE_W - pad * 2 - 96, 2);
  fnLines.forEach((line, i) => {
    ctx.fillText(line, pad + 92, footY + 14 + i * 40);
  });
}

function drawScallopedStamp(
  ctx: CanvasRenderingContext2D,
  project: ProjectDossier,
  x: number,
  y: number,
  w: number,
  h: number,
  state: { hovered: boolean; active: boolean; layerHighlighted: boolean; layerDimmed: boolean },
): void {
  const palette = VISA_PALETTE[project.visaTone];
  const isHighlighted = state.hovered || state.active || state.layerHighlighted;

  ctx.save();
  if (state.layerDimmed) {
    ctx.globalAlpha = 0.56;
  }

  if (isHighlighted) {
    ctx.save();
    ctx.shadowColor = state.layerHighlighted
      ? "rgba(76, 91, 229, 0.28)"
      : "rgba(27, 26, 22, 0.22)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(x, y, w, h);
  }

  ctx.fillStyle = PAPER_BG;
  const toothPitch = 24;
  const toothR = 7.2;

  for (let px = x + toothPitch / 2; px < x + w; px += toothPitch) {
    ctx.beginPath();
    ctx.arc(px, y, toothR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y + h, toothR, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let py = y + toothPitch / 2; py < y + h; py += toothPitch) {
    ctx.beginPath();
    ctx.arc(x, py, toothR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + w, py, toothR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = state.layerHighlighted ? COBALT : isHighlighted ? palette.ink : palette.ring;
  ctx.lineWidth = state.layerHighlighted ? 4.2 : isHighlighted ? 3.6 : 2.2;
  ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);

  const innerX = x + 30;
  const innerW = w - 60;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = palette.muted;
  drawTrackedText(ctx, `VISA · ${project.visaCode}`, innerX, y + 30, 1.5, "left");

  ctx.textAlign = "right";
  ctx.font = `700 24px ${FONT_MONO}`;
  ctx.fillStyle = state.layerHighlighted ? COBALT : palette.ink;
  ctx.globalAlpha = state.layerDimmed ? 0.5 : isHighlighted ? 1 : 0.55;
  ctx.fillText(state.active ? "●" : "↗", x + w - 28, y + 26);
  ctx.globalAlpha = state.layerDimmed ? 0.56 : 1;

  // Auto-fit condensed title so "AGENT PLATFORM" stays cleanly on 1 line
  const titleText = project.visaTitle.toUpperCase();
  let titleFontSize = 44;
  ctx.textAlign = "left";
  ctx.font = `700 ${titleFontSize}px ${FONT_DISPLAY}`;
  while (titleFontSize > 30 && ctx.measureText(titleText).width > innerW) {
    titleFontSize -= 2;
    ctx.font = `700 ${titleFontSize}px ${FONT_DISPLAY}`;
  }
  const titleLines =
    ctx.measureText(titleText).width <= innerW ? [titleText] : wrapText(ctx, titleText, innerW, 2);
  const lineH = Math.round(titleFontSize * 1.1);
  const titleStartY = y + h * 0.44 - (titleLines.length * lineH) / 2;
  ctx.fillStyle = palette.ink;
  titleLines.forEach((line, i) => {
    ctx.fillText(line, innerX, titleStartY + i * lineH);
  });

  ctx.font = `500 17px ${FONT_MONO}`;
  ctx.fillStyle = palette.muted;
  drawTruncatedText(
    ctx,
    `${project.org} · ${project.period}`,
    innerX,
    titleStartY + titleLines.length * lineH + 10,
    innerW,
  );

  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = palette.muted;
  const subLines = wrapText(ctx, project.visaSubtitle, innerW, 2);
  const subBaseY = y + h - 32 - subLines.length * 25;
  subLines.forEach((line, i) => {
    ctx.fillText(line, innerX, subBaseY + i * 25);
  });
  ctx.restore();
}

function renderSpread04Dossier(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  project: ProjectDossier,
  hoveredProjectId: string | null,
  outRegions: UvHitRegion[],
): void {
  const padL = 72;
  const padR = 118;
  const contentW = PAGE_W - padL - padR;
  const palette = VISA_PALETTE[project.visaTone];

  // Top bar: pastel VISA badge + clickable "← 全部签证" button
  const topY = 74;
  const badgeH = 44;
  ctx.font = `600 19px ${FONT_MONO}`;
  const badgeLabel = `VISA · ${project.visaCode}`;
  const badgeW = ctx.measureText(badgeLabel).width + 36;

  roundRectPath(ctx, padL, topY, badgeW, badgeH, 22);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.strokeStyle = palette.ring;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.ink;
  drawTrackedText(ctx, badgeLabel, padL + badgeW / 2, topY + badgeH / 2 + 1, 1.4, "center");

  const backW = 186;
  const backX = padL + contentW - backW;
  const isBackHovered = hoveredProjectId === "visa-back";
  roundRectPath(ctx, backX, topY, backW, badgeH, 22);
  ctx.fillStyle = isBackHovered ? "#1A1D21" : "#FAF7F0";
  ctx.fill();
  ctx.strokeStyle = isBackHovered ? "#1A1D21" : "rgba(26, 29, 33, 0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 19px ${FONT_MONO}`;
  ctx.fillStyle = isBackHovered ? PAPER_BG : "#1A1D21";
  ctx.fillText("← 全部签证", backX + backW / 2, topY + badgeH / 2 + 1);
  outRegions.push(rectToUv("visa-back", backX, topY, backW, badgeH, "visa-back"));

  // Header: org · period, serif title, tagline
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "#5E5B52";
  drawTrackedText(ctx, `${project.org.toUpperCase()} · ${project.period}`, padL, 142, 1.6, "left");

  ctx.font = `600 44px ${FONT_SERIF}`;
  ctx.fillStyle = "#171717";
  drawTruncatedText(ctx, project.name, padL, 178, contentW);

  ctx.font = `400 23px ${FONT_SANS}`;
  ctx.fillStyle = "#48453D";
  const tagLines = wrapText(ctx, project.tagline, contentW, 2);
  tagLines.forEach((line, i) => {
    ctx.fillText(line, padL, 240 + i * 33);
  });

  // Summary card (#FAF7F0 rounded box)
  const sumTop = 240 + tagLines.length * 33 + 18;
  ctx.font = `400 22px ${FONT_SANS}`;
  const sumLines = wrapText(ctx, project.summary, contentW - 44, 4);
  const sumH = sumLines.length * 33 + 34;

  roundRectPath(ctx, padL, sumTop, contentW, sumH, 12);
  ctx.fillStyle = "#FAF7F0";
  ctx.fill();
  ctx.strokeStyle = "#DFD9CB";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#2B2924";
  sumLines.forEach((line, i) => {
    ctx.fillText(line, padL + 22, sumTop + 17 + i * 33);
  });

  // KEY HIGHLIGHTS section
  const hlHeaderY = sumTop + sumH + 28;
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillStyle = "#68645A";
  drawTrackedText(ctx, "KEY HIGHLIGHTS · 架构与交付亮点", padL, hlHeaderY, 2, "left");

  let curY = hlHeaderY + 38;
  project.highlights.slice(0, 3).forEach((item) => {
    // Check circle icon
    ctx.fillStyle = palette.bg;
    ctx.beginPath();
    ctx.arc(padL + 13, curY + 15, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.ring;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.fillStyle = palette.ink;
    ctx.fillText("✓", padL + 13, curY + 16);

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `400 22px ${FONT_SANS}`;
    ctx.fillStyle = "#25231F";
    const lines = wrapText(ctx, item, contentW - 42, 3);
    lines.forEach((line, li) => {
      ctx.fillText(line, padL + 40, curY + li * 33);
    });
    curY += lines.length * 33 + 18;
  });

  // TECH STACK section
  const stackHeaderY = curY + 10;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillStyle = "#68645A";
  drawTrackedText(ctx, "TECH STACK · 技术栈", padL, stackHeaderY, 2, "left");

  let sx = padL;
  let sy = stackHeaderY + 34;
  const stackMaxRight = padL + contentW - 60;
  ctx.font = `500 19px ${FONT_MONO}`;
  for (const tech of project.stack) {
    const tw = ctx.measureText(tech).width + 28;
    if (sx + tw > stackMaxRight && sx > padL) {
      sx = padL;
      sy += 44;
    }
    if (sy > 1165) break;
    roundRectPath(ctx, sx, sy, tw, 35, 8);
    ctx.fillStyle = "#FAF7F0";
    ctx.fill();
    ctx.strokeStyle = "#D5CFC0";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#2A2823";
    ctx.fillText(tech, sx + 14, sy + 18);
    sx += tw + 10;
  }

  // Optional clickable external link pill
  if (project.link) {
    const linkY = sy + 54;
    const linkText = `${project.link.label} ↗`;
    ctx.font = `600 20px ${FONT_MONO}`;
    const linkW = Math.min(contentW, ctx.measureText(linkText).width + 48);
    const linkH = 46;
    const linkId = `link-${project.id}`;
    const isLinkHovered = hoveredProjectId === linkId;

    roundRectPath(ctx, padL, linkY, linkW, linkH, 23);
    ctx.fillStyle = isLinkHovered ? COBALT : "#1A1D21";
    ctx.fill();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PAPER_BG;
    ctx.fillText(linkText, padL + linkW / 2, linkY + linkH / 2 + 1);
    outRegions.push(rectToUv(linkId, padL, linkY, linkW, linkH, "link", { url: project.link.url }));
  }

  // Bottom bar: hairline divider + 4 compact horizontal project switcher pills
  const ruleY = PAGE_H - 166;
  ctx.strokeStyle = "rgba(26, 29, 33, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padL, ruleY);
  ctx.lineTo(padL + contentW, ruleY);
  ctx.stroke();

  const switchY = PAGE_H - 142;
  const switchH = 66;
  const switchGap = 12;
  const projects = data.visas.projects.slice(0, 4);
  const pillW = (contentW - switchGap * (projects.length - 1)) / projects.length;

  projects.forEach((p, idx) => {
    const px = padL + idx * (pillW + switchGap);
    const pPalette = VISA_PALETTE[p.visaTone];
    const isCurrent = p.id === project.id;
    const isHovered = hoveredProjectId === p.id && !isCurrent;

    roundRectPath(ctx, px, switchY, pillW, switchH, 10);
    ctx.fillStyle = isCurrent ? "#1A1D21" : isHovered ? pPalette.bg : "#FAF7F0";
    ctx.fill();
    ctx.strokeStyle = isCurrent ? "#1A1D21" : isHovered ? pPalette.ink : "#D4CEC0";
    ctx.lineWidth = isCurrent || isHovered ? 2.2 : 1.6;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 14px ${FONT_MONO}`;
    ctx.fillStyle = isCurrent ? "rgba(241, 239, 231, 0.72)" : pPalette.muted;
    ctx.fillText(p.visaCode, px + pillW / 2, switchY + 21);

    ctx.font = `700 18px ${FONT_DISPLAY}`;
    ctx.fillStyle = isCurrent ? PAPER_BG : pPalette.ink;
    drawTruncatedText(ctx, p.visaTitle.toUpperCase(), px + pillW / 2, switchY + 46, pillW - 14);

    outRegions.push(
      rectToUv(p.id, px, switchY, pillW, switchH, "visa", {
        index: idx,
        projectId: p.id,
      }),
    );
  });
}

function renderSpread04Right(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  hoveredProjectId: string | null,
  activeProjectId: string | null,
  highlightedLayerIdx: number | null,
  outRegions: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, PAPER_BG, "right");
  outRegions.length = 0;

  const activeProject =
    activeProjectId !== null
      ? data.visas.projects.find((p) => p.id === activeProjectId) ?? null
      : null;

  if (activeProject) {
    renderSpread04Dossier(ctx, data, activeProject, hoveredProjectId, outRegions);
    return;
  }

  const padL = 72;
  const padR = 110;
  const contentW = PAGE_W - padL - padR;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `400 62px ${FONT_SERIF}`;
  ctx.fillStyle = "#1A1916";
  ctx.fillText("Project Visas Collected", padL, 84);

  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "#4E4C44";
  drawTrackedText(ctx, "核心代表项目签证 · 点击展开项目档案", padL, 166, 2.2, "left");

  const frameY = 248;
  const frameH = PAGE_H - frameY - 82;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = "#C7C2B5";
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, padL, frameY, contentW, frameH, 10);
  ctx.stroke();
  ctx.restore();

  const gridPadX = 42;
  const gridPadTop = 48;
  const gap = 32;
  const stampW = (contentW - gridPadX * 2 - gap) / 2;
  const stampH = (frameH - gridPadTop - 126 - gap) / 2;

  const matchedIds =
    highlightedLayerIdx !== null ? LAYER_MATCHING_PROJECTS[highlightedLayerIdx] ?? null : null;

  const projects = data.visas.projects.slice(0, 4);
  projects.forEach((project, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = padL + gridPadX + col * (stampW + gap);
    const sy = frameY + gridPadTop + row * (stampH + gap);
    const layerHighlighted = matchedIds !== null && matchedIds.includes(project.id);
    const layerDimmed = matchedIds !== null && !layerHighlighted;

    drawScallopedStamp(ctx, project, sx, sy, stampW, stampH, {
      hovered: hoveredProjectId === project.id,
      active: false,
      layerHighlighted,
      layerDimmed,
    });
    outRegions.push(
      rectToUv(project.id, sx, sy, stampW, stampH, "visa", {
        index: idx,
        projectId: project.id,
      }),
    );
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.font = `400 25px ${FONT_SERIF}`;
  ctx.fillStyle = "#3A3832";
  ctx.fillText("点击任意签证章，在当前页展开完整项目档案。", padL + contentW / 2, frameY + frameH - 36);
}

function allocateDialSegments(slices: TopicSlice[], total: number): number[] {
  if (slices.length === 0) return [];
  const weights = slices.map((s) => (s.share > 0 ? s.share : Math.max(s.value, 1)));
  const sum = weights.reduce((acc, v) => acc + v, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const counts = raw.map((v) => Math.max(1, Math.floor(v)));
  let assigned = counts.reduce((acc, v) => acc + v, 0);

  while (assigned < total) {
    let bestIdx = 0;
    let bestRem = -1;
    for (let i = 0; i < slices.length; i++) {
      const rem = raw[i] - counts[i];
      if (rem > bestRem) {
        bestRem = rem;
        bestIdx = i;
      }
    }
    counts[bestIdx] += 1;
    assigned += 1;
  }

  while (assigned > total) {
    let maxIdx = 0;
    for (let i = 1; i < counts.length; i++) {
      if (counts[i] > counts[maxIdx]) maxIdx = i;
    }
    if (counts[maxIdx] <= 1) break;
    counts[maxIdx] -= 1;
    assigned -= 1;
  }

  const out: number[] = [];
  counts.forEach((count, idx) => {
    for (let i = 0; i < count; i++) out.push(idx);
  });
  return out;
}

function renderSpread05Left(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  activeTopicIdx: number | null,
  outRegions?: UvHitRegion[],
): void {
  const bg = ctx.createLinearGradient(0, 0, PAGE_W * 0.3, PAGE_H);
  bg.addColorStop(0, "#4F5EE8");
  bg.addColorStop(1, "#4452D6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const glow = ctx.createRadialGradient(
    PAGE_W * 0.28,
    PAGE_H * 0.18,
    20,
    PAGE_W * 0.28,
    PAGE_H * 0.18,
    PAGE_W * 0.65,
  );
  glow.addColorStop(0, "rgba(116, 132, 255, 0.3)");
  glow.addColorStop(1, "rgba(76, 91, 229, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const pat = ctx.createPattern(grainTile, "repeat");
  if (pat) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.restore();
  }
  const spineW = Math.round(PAGE_W * 0.068);
  const crease = ctx.createLinearGradient(PAGE_W - spineW, 0, PAGE_W, 0);
  crease.addColorStop(0, "rgba(12, 16, 46, 0)");
  crease.addColorStop(1, "rgba(12, 16, 46, 0.26)");
  ctx.fillStyle = crease;
  ctx.fillRect(PAGE_W - spineW, 0, spineW, PAGE_H);

  const pad = 72;
  drawChapterBadge(ctx, "№ 05", "SIGNAL · 持续输入与开源", pad, pad, {
    pillBg: PAPER_BG,
    pillText: COBALT,
    labelText: "rgba(255, 255, 255, 0.9)",
  });

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `400 32px ${FONT_SERIF}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
  ctx.fillText("Your focus sparked on", pad, 162);

  ctx.font = `400 112px ${FONT_SERIF}`;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(data.signal.headlineTop, pad, 212);
  ctx.fillStyle = MUSTARD;
  ctx.fillText(data.signal.headlineAccent, pad, 326);

  const cx = PAGE_W * 0.5;
  ctx.save();
  ctx.translate(cx - 18, 466);
  ctx.scale(1.55, 1.55);
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.fill(new Path2D("M19.5 14.5A8 8 0 0 1 9.5 4.5a8.5 8.5 0 1 0 10 10Z"));
  ctx.restore();

  const dialCy = 844;
  const dialSegments = 24;
  const slices = data.signal.topicSlices;
  const segmentOwner = allocateDialSegments(slices, dialSegments);
  const startOffsetDeg = 128;
  const stepDeg = 360 / dialSegments;
  const gapDeg = 2.8;
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;

  if (outRegions) outRegions.length = 0;

  for (let i = 0; i < dialSegments; i++) {
    const sliceIdx = segmentOwner[i] ?? 0;
    const isPrimary = sliceIdx === 0;
    const isSecondary = sliceIdx === 1;
    const isFocused = activeTopicIdx === sliceIdx;
    const isDimmed = activeTopicIdx !== null && activeTopicIdx !== sliceIdx;

    const start = toRad(startOffsetDeg + i * stepDeg + gapDeg / 2);
    const end = toRad(startOffsetDeg + (i + 1) * stepDeg - gapDeg / 2);
    const rInner = 152;
    const rOuter = isFocused ? 264 : isPrimary ? 252 : isSecondary ? 224 : 192;

    ctx.save();
    ctx.globalAlpha = isDimmed ? 0.35 : 1;
    ctx.beginPath();
    ctx.arc(cx, dialCy, rOuter, start, end, false);
    ctx.arc(cx, dialCy, rInner, end, start, true);
    ctx.closePath();
    ctx.fillStyle = isPrimary
      ? MUSTARD
      : isFocused
        ? "#FFFFFF"
        : isSecondary
          ? "rgba(218, 224, 255, 0.48)"
          : "rgba(218, 224, 255, 0.24)";
    ctx.fill();
    ctx.restore();

    if (outRegions) {
      const midAngle = (start + end) * 0.5;
      const midR = (rInner + Math.max(rOuter, 210)) * 0.5;
      const wx = cx + Math.cos(midAngle) * midR;
      const wy = dialCy + Math.sin(midAngle) * midR;
      const box = 48;
      const slice = slices[sliceIdx];
      if (slice) {
        outRegions.push(
          rectToUv(`dial-${i}-${slice.label}`, wx - box / 2, wy - box / 2, box, box, "topic", {
            index: sliceIdx,
          }),
        );
      }
    }
  }

  // Cardinal horizon/sun glyphs
  ctx.strokeStyle = "rgba(255, 255, 255, 0.56)";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx - 356, dialCy + 10);
  ctx.lineTo(cx - 302, dialCy + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - 329, dialCy + 10, 14, Math.PI, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + 302, dialCy + 10);
  ctx.lineTo(cx + 356, dialCy + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 329, dialCy + 10, 14, Math.PI, 0);
  ctx.stroke();

  const sunY = dialCy + 306;
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.arc(cx, sunY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let a = 0; a < 360; a += 45) {
    const r = (a * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(r) * 15, sunY + Math.sin(r) * 15);
    ctx.lineTo(cx + Math.cos(r) * 23, sunY + Math.sin(r) * 23);
    ctx.stroke();
  }

  // Inner dashed ring
  ctx.save();
  ctx.setLineDash([6, 9]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, dialCy, 134, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Dead-center readout inside radar dial
  const activeSlice = activeTopicIdx !== null ? slices[activeTopicIdx] ?? null : null;
  const centerLabel = (activeSlice ? activeSlice.label : data.signal.peakLabel).toUpperCase();
  const centerPct = activeSlice
    ? `${Math.round((activeSlice.value / Math.max(data.signal.totalCurations, 1)) * 100)}%`
    : data.signal.peakValue;
  const centerSub = activeSlice
    ? `${activeSlice.value.toLocaleString()} / ${data.signal.totalCurations.toLocaleString()} 篇`
    : `占 ${data.signal.totalCurations.toLocaleString()} 篇策展`;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `500 26px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  drawTrackedText(ctx, centerLabel, cx, dialCy - 52, 2.2, "center");

  ctx.textAlign = "center";
  ctx.font = `700 84px ${FONT_DISPLAY}`;
  ctx.fillStyle = MUSTARD;
  ctx.fillText(centerPct, cx, dialCy + 8);

  ctx.textAlign = "center";
  ctx.font = `400 22px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.74)";
  ctx.fillText(centerSub, cx, dialCy + 64);
  ctx.restore();

  // Bottom domain legend pills (interactive hit targets!)
  const legendTop = PAGE_H - 178;
  ctx.font = `500 20px ${FONT_SANS}`;
  const pillMeta = slices.map((slice, idx) => {
    const pct = `${Math.round((slice.value / Math.max(data.signal.totalCurations, 1)) * 100)}%`;
    const dotColor = idx === 0 ? MUSTARD : slice.color || "#C7CEFF";
    const textW = ctx.measureText(`${slice.label} ${pct}`).width;
    return { idx, label: slice.label, pct, dotColor, w: textW + 56 };
  });

  const row1 = pillMeta.slice(0, 3);
  const row2 = pillMeta.slice(3);
  [row1, row2].forEach((row, rIdx) => {
    const totalW = row.reduce((s, p) => s + p.w, 0) + (row.length - 1) * 16;
    let x = cx - totalW / 2;
    const y = legendTop + rIdx * 52;
    for (const item of row) {
      const isFocused = activeTopicIdx === item.idx;
      roundRectPath(ctx, x, y, item.w, 40, 20);
      ctx.fillStyle = isFocused ? "rgba(255, 255, 255, 0.24)" : "rgba(255, 255, 255, 0.08)";
      ctx.fill();
      if (isFocused) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = item.dotColor;
      ctx.beginPath();
      ctx.arc(x + 18, y + 20, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = `500 20px ${FONT_SANS}`;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(item.label, x + 31, y + 21);

      const lw = ctx.measureText(item.label).width;
      ctx.font = `600 19px ${FONT_MONO}`;
      ctx.fillStyle = MUSTARD;
      ctx.fillText(item.pct, x + 40 + lw, y + 21);

      if (outRegions) {
        outRegions.push(
          rectToUv(item.label, x, y, item.w, 40, "topic", {
            index: item.idx,
          }),
        );
      }

      x += item.w + 16;
    }
  });
}

function renderSpread05Right(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  activeBarIdx: number | null,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, PAPER_BG, "right");

  const padL = 72;
  const padR = 104;
  const contentW = PAGE_W - padL - padR;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `400 42px ${FONT_SERIF}`;
  ctx.fillStyle = "#1D1C18";
  ctx.fillText("Curated engineering", padL, 96);
  ctx.fillText("signal", padL, 146);

  ctx.font = `700 166px ${FONT_DISPLAY}`;
  ctx.fillStyle = COBALT;
  ctx.fillText(data.signal.totalCurations.toLocaleString(), padL - 4, 212);

  ctx.font = `400 42px ${FONT_SERIF}`;
  ctx.fillStyle = "#1D1C18";
  ctx.fillText("items archived.", padL, 396);

  const ledgerY = 556;
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "#4E4C44";
  drawTrackedText(
    ctx,
    `ARCHIVE LEDGER · ${data.signal.newsSources} SOURCES`,
    padL,
    ledgerY,
    2.2,
    "left",
  );

  const boxY = ledgerY + 38;
  const boxH = 112;
  ctx.fillStyle = "rgba(234, 230, 218, 0.7)";
  ctx.fillRect(padL, boxY, contentW, boxH);
  ctx.strokeStyle = "rgba(44, 42, 37, 0.4)";
  ctx.lineWidth = 2;
  ctx.strokeRect(padL, boxY, contentW, boxH);

  ctx.font = `600 23px ${FONT_MONO}`;
  ctx.fillStyle = COBALT;
  const newsStr = `${data.signal.featuredNews}`;
  ctx.fillText(newsStr, padL + 22, boxY + 22);
  const nw = ctx.measureText(newsStr).width;
  ctx.font = `400 22px ${FONT_MONO}`;
  ctx.fillStyle = "#23211C";
  ctx.fillText(
    ` / ${data.signal.totalNewsScanned.toLocaleString()} 精选 AI 资讯`,
    padL + 22 + nw,
    boxY + 22,
  );
  ctx.fillText(
    `${data.signal.designSaves} 设计收藏  ·  ${data.signal.ossReposCount} 开源精读`,
    padL + 22,
    boxY + 64,
  );

  // Compact row of 4 curated open-source repo link chips beneath ARCHIVE LEDGER
  if (outRegions) outRegions.length = 0;

  const ossY = boxY + boxH + 24;
  const chipH = 38;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `600 17px ${FONT_MONO}`;
  ctx.fillStyle = "#5E5B52";
  drawTrackedText(ctx, "OSS PICKS", padL, ossY + chipH / 2 + 1, 1.4, "left");

  let rx = padL + 118;
  const chipGap = 11;
  ctx.font = `500 17px ${FONT_MONO}`;
  for (const repo of data.signal.featuredRepos.slice(0, 4)) {
    const label = `${repo.name} ↗`;
    const cw = Math.ceil(ctx.measureText(label).width) + 26;
    if (rx + cw > padL + contentW) break;

    roundRectPath(ctx, rx, ossY, cw, chipH, 7);
    ctx.fillStyle = "#FAF7F0";
    ctx.fill();
    ctx.strokeStyle = "rgba(44, 42, 37, 0.3)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#1F1D18";
    ctx.fillText(repo.name, rx + 13, ossY + chipH / 2 + 1);
    const nameW = ctx.measureText(`${repo.name} `).width;
    ctx.fillStyle = COBALT;
    ctx.fillText("↗", rx + 13 + nameW, ossY + chipH / 2 + 1);

    if (outRegions) {
      outRegions.push(rectToUv(repo.name, rx, ossY, cw, chipH, "link", { url: repo.url }));
    }
    rx += cw + chipGap;
  }

  // Bottom 7-column real Domain Bar Chart
  const chartHeaderY = 824;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = "#4E4C44";
  drawTrackedText(ctx, "TOP ENGINEERING DOMAINS", padL, chartHeaderY, 2.2, "left");

  const bars = data.signal.bars.slice(0, 7);
  const maxCount = Math.max(...bars.map((b) => b.count), 1);
  const defaultPeakIdx = Math.max(
    0,
    bars.findIndex((b) => b.highlight),
  );
  const focusedBar = activeBarIdx !== null ? bars[activeBarIdx] ?? null : null;

  ctx.fillStyle = COBALT;
  if (focusedBar) {
    drawTrackedText(
      ctx,
      `${focusedBar.label} · ${focusedBar.count.toLocaleString()} 篇`,
      padL + contentW,
      chartHeaderY,
      1.2,
      "right",
    );
  } else {
    const peakBar = bars[defaultPeakIdx];
    if (peakBar) {
      drawTrackedText(
        ctx,
        `${peakBar.label} · ${peakBar.count.toLocaleString()} 篇`,
        padL + contentW,
        chartHeaderY,
        1.2,
        "right",
      );
    }
  }

  const baseY = PAGE_H - 148;
  const maxBarH = 384;
  const barGap = 24;
  const barW = (contentW - barGap * (bars.length - 1)) / bars.length;

  bars.forEach((bar, idx) => {
    const ratio = bar.count / maxCount;
    const barH = Math.max(54, Math.round(ratio * maxBarH));
    const bx = padL + idx * (barW + barGap);
    const by = baseY - barH;
    const isHovered = activeBarIdx === idx;
    const isActive = isHovered || (activeBarIdx === null && idx === defaultPeakIdx);

    ctx.fillStyle = isHovered
      ? "#3B4CE0"
      : isActive
        ? COBALT
        : ratio > 0.45
          ? "#C8CDF0"
          : "#B9BEDF";
    ctx.fillRect(bx, by, barW, barH);

    if (isHovered) {
      ctx.strokeStyle = "#2A38B8";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 1.5, by + 1.5, barW - 3, barH - 3);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = `${isActive ? "700" : "500"} ${isHovered ? 22 : 19}px ${FONT_MONO}`;
    ctx.fillStyle = isActive ? COBALT : "rgba(78, 76, 68, 0.72)";
    ctx.fillText(String(bar.count), bx + barW / 2, by - 12);

    ctx.textBaseline = "top";
    ctx.font = `${isActive ? "700" : "500"} 21px ${FONT_MONO}`;
    ctx.fillStyle = isActive ? COBALT : "#4E4C44";
    ctx.fillText(bar.shortLabel.toUpperCase(), bx + barW / 2, baseY + 18);

    if (outRegions) {
      outRegions.push(
        rectToUv(bar.shortLabel, bx - barGap * 0.35, baseY - maxBarH - 36, barW + barGap * 0.7, maxBarH + 90, "bar", {
          index: idx,
        }),
      );
    }
  });

  ctx.strokeStyle = "rgba(43, 41, 36, 0.48)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(padL, baseY);
  ctx.lineTo(padL + contentW, baseY);
  ctx.stroke();
}

function renderSpread06Left(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  hoveredLinkId: string | null,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, PAPER_BG, "left");

  const pad = 72;
  const contentW = PAGE_W - pad * 2;

  drawChapterBadge(ctx, "№ 06", "EXIT 2026 · 入口与戳记", pad, pad, {
    pillBg: "#1B1A16",
    pillText: PAPER_BG,
    labelText: "#4E4C44",
  });

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `400 62px ${FONT_SERIF}`;
  ctx.fillStyle = "#1A1916";
  ctx.fillText("Explore my work,", pad, 166);
  ctx.fillText("across the web.", pad, 238);

  const rowsTop = 376;
  const rowH = 232;
  if (outRegions) outRegions.length = 0;

  data.links.rows.forEach((row, idx) => {
    const ry = rowsTop + idx * rowH;
    const pill = PILL_STYLES[row.pillTone];
    const isHovered = hoveredLinkId === row.id;

    if (isHovered) {
      roundRectPath(ctx, pad - 14, ry + 6, contentW + 28, rowH - 12, 10);
      ctx.fillStyle = "rgba(231, 227, 215, 0.65)";
      ctx.fill();
    }

    ctx.strokeStyle = "#C9C4B7";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pad, ry);
    ctx.lineTo(pad + contentW, ry);
    ctx.stroke();

    const pillText = `${row.pillLabel} ↗`;
    ctx.font = `600 22px ${FONT_MONO}`;
    const pillW = ctx.measureText(pillText).width + 44;
    const pillH = 48;
    const pillX = pad + contentW - pillW + (isHovered ? 6 : 0);
    const pillY = ry + 48;

    roundRectPath(ctx, pillX, pillY, pillW, pillH, 24);
    ctx.fillStyle = pill.bg;
    ctx.fill();
    if (isHovered) {
      ctx.strokeStyle = "rgba(26, 25, 22, 0.35)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = pill.text;
    ctx.fillText(pillText, pillX + pillW / 2, pillY + pillH / 2 + 1);

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.font = `500 94px ${FONT_DISPLAY}`;
    ctx.fillStyle = "#1B1A17";
    ctx.fillText(row.metric, pad, ry + 114);
    const mw = ctx.measureText(row.metric).width;

    ctx.font = `600 29px ${FONT_SANS}`;
    ctx.fillStyle = isHovered ? "#11100E" : "#2A2823";
    drawTruncatedText(ctx, row.title, pad + mw + 26, ry + 98, pillX - (pad + mw + 44));

    ctx.textBaseline = "top";
    ctx.font = `400 22px ${FONT_MONO}`;
    ctx.fillStyle = "#5D5A52";
    drawTruncatedText(ctx, row.subtitle, pad, ry + 148, contentW);

    if (outRegions) {
      outRegions.push(
        rectToUv(row.id, pad - 14, ry, contentW + 28, rowH, "link", {
          url: row.url,
          index: idx,
        }),
      );
    }
  });
}

function renderSpread06Right(
  ctx: CanvasRenderingContext2D,
  data: ResumeData,
  grainTile: HTMLCanvasElement,
  stamps: VisitorStamp[],
  hoveredZone: boolean,
  outRegions?: UvHitRegion[],
): void {
  drawPaperBase(ctx, grainTile, PAPER_BG, "right");

  const padL = 72;
  const padR = 110;
  const contentW = PAGE_W - padL - padR;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `700 144px ${FONT_DISPLAY}`;
  ctx.fillStyle = "#C84B55";
  ctx.fillText(data.links.closingTop.toUpperCase(), padL, 74);
  ctx.fillText(data.links.closingBottom.toUpperCase(), padL, 214);

  const divY = 408;
  ctx.strokeStyle = "#C4BFB2";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(padL, divY);
  ctx.lineTo(padL + contentW, divY);
  ctx.stroke();

  ctx.font = `400 30px ${FONT_SERIF}`;
  ctx.fillStyle = "#2F2D27";
  const noteLines = wrapText(ctx, data.links.nowNote, contentW, 5);
  noteLines.forEach((line, i) => {
    ctx.fillText(line, padL, divY + 42 + i * 50);
  });

  // Generous "Click Anywhere to Stamp" open middle paper zone
  const zoneTop = 650;
  const zoneH = 410;
  const zoneCenterX = padL + contentW * 0.5;
  const zoneCenterY = zoneTop + zoneH * 0.5;

  if (outRegions) {
    outRegions.length = 0;
    outRegions.push(rectToUv("visitor-stamp", padL, zoneTop, contentW, zoneH, "stamp-zone"));
  }

  if (stamps.length > 0) {
    const today = new Date();
    const stampDate = `${String(today.getMonth() + 1).padStart(2, "0")}.${String(
      today.getDate(),
    ).padStart(2, "0")}`;

    for (const stamp of stamps) {
      const style =
        COLLECTIBLE_STAMP_VARIANTS[
          ((stamp.variant % COLLECTIBLE_STAMP_VARIANTS.length) + COLLECTIBLE_STAMP_VARIANTS.length) %
            COLLECTIBLE_STAMP_VARIANTS.length
        ];
      const rawX = stamp.u * PAGE_W;
      const rawY = (1 - stamp.v) * PAGE_H;
      const drawX = Math.max(padL + 165, Math.min(padL + contentW - 165, rawX));
      const drawY = Math.max(zoneTop + 58, Math.min(zoneTop + zoneH - 58, rawY));
      const topLabel = stamp.variant % 4 === 0 ? `${style.top} · ${stampDate}` : style.top;

      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate((stamp.angle * Math.PI) / 180);
      roundRectPath(ctx, -168, -50, 336, 100, 10);
      ctx.fillStyle = style.fill;
      ctx.fill();
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 3.8;
      ctx.stroke();

      roundRectPath(ctx, -159, -41, 318, 82, 6);
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = style.color;
      ctx.font = `500 16px ${FONT_MONO}`;
      drawTrackedText(ctx, topLabel, 0, -18, 2.6, "center");

      ctx.textAlign = "center";
      ctx.font = `700 40px ${FONT_DISPLAY}`;
      drawTrackedText(ctx, style.main, 0, 18, 2.4, "center");
      ctx.restore();
    }
  } else {
    const pillW = 540;
    const pillH = 68;
    ctx.save();
    ctx.setLineDash([8, 6]);
    roundRectPath(ctx, zoneCenterX - pillW / 2, zoneCenterY - pillH / 2, pillW, pillH, 34);
    ctx.fillStyle = hoveredZone ? "rgba(51, 67, 131, 0.06)" : "rgba(255, 255, 255, 0.25)";
    ctx.fill();
    ctx.strokeStyle = hoveredZone ? "rgba(51, 67, 131, 0.72)" : "#B7B2A3";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 22px ${FONT_MONO}`;
    ctx.fillStyle = hoveredZone ? "#334383" : "#7D786C";
    drawTrackedText(ctx, "+ 点击此处盖章留念 · STAMP PASS", zoneCenterX, zoneCenterY + 1, 2.2, "center");
    ctx.restore();
  }

  // Bottom-left tilted black rectangular Customs Rubber Stamp (dead-center text!)
  // Bottom-right stays clean paper so ThreePassportBook's independent 3D embossed goldSealMesh sits flush at u=0.76, v=0.19.
  ctx.save();
  ctx.translate(padL + 230, PAGE_H - 196);
  ctx.rotate((-5.5 * Math.PI) / 180);
  const sw = 446;
  const sh = 186;
  roundRectPath(ctx, -sw / 2, -sh / 2, sw, sh, 10);
  ctx.strokeStyle = "rgba(26, 25, 23, 0.92)";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  roundRectPath(ctx, -sw / 2 + 8, -sh / 2 + 8, sw - 16, sh - 16, 5);
  ctx.strokeStyle = "rgba(26, 25, 23, 0.76)";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(26, 25, 23, 0.92)";
  ctx.font = `500 18px ${FONT_MONO}`;
  drawTrackedText(ctx, data.links.stampTop.toUpperCase(), 0, -52, 2.2, "center");
  ctx.textAlign = "center";
  ctx.font = `700 62px ${FONT_DISPLAY}`;
  ctx.fillText(data.links.stampMain.toUpperCase(), 0, 2);
  ctx.font = `500 17px ${FONT_MONO}`;
  drawTrackedText(ctx, data.links.stampSub.toUpperCase(), 0, 56, 1.8, "center");
  ctx.restore();
}

function renderHelloStickerFront(ctx: CanvasRenderingContext2D, roleIdx: number): void {
  const w = 640;
  const h = 410;
  const radius = Math.round(h * 0.12);
  const safeIdx = ((roleIdx % HELLO_SUBLABELS.length) + HELLO_SUBLABELS.length) % HELLO_SUBLABELS.length;
  const subLabel = HELLO_SUBLABELS[safeIdx];
  const footerLabel = HELLO_FOOTERS[safeIdx];

  ctx.clearRect(0, 0, w, h);

  roundRectPath(ctx, 4, 4, w - 8, h - 8, radius);
  ctx.fillStyle = "#FCFBF7";
  ctx.fill();
  ctx.strokeStyle = "rgba(130, 126, 114, 0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const inset = 18;
  roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, Math.round(radius * 0.75));
  ctx.fillStyle = "#D95D60";
  ctx.fill();
  ctx.strokeStyle = "#C84D51";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#FDFBF7";
  ctx.font = `700 72px ${FONT_DISPLAY}`;
  drawTrackedText(ctx, "HELLO", w / 2, 28, 4, "center");

  ctx.textAlign = "center";
  ctx.font = `400 26px ${FONT_SERIF}`;
  ctx.fillStyle = "rgba(253, 251, 247, 0.95)";
  ctx.fillText("my name is", w / 2, 106);

  const boxX = 42;
  const boxY = 148;
  const boxW = w - 84;
  const boxH = 186;
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 16);
  ctx.fillStyle = "#FBF9F4";
  ctx.fill();

  ctx.save();
  ctx.translate(w / 2, boxY + 86);
  ctx.rotate((-2 * Math.PI) / 180);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 84px ${FONT_SCRIPT}`;
  ctx.fillStyle = "#1A1C1E";
  ctx.fillText("陈远", 0, 0);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = "#5B6066";
  drawTrackedText(ctx, subLabel, w / 2, boxY + boxH - 18, 1.4, "center");

  ctx.textBaseline = "middle";
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(253, 236, 235, 0.92)";
  drawTrackedText(ctx, footerLabel, w / 2, h - 42, 2.2, "center");
}

function drawHelloStickerBack(): HTMLCanvasElement {
  const w = 640;
  const h = 410;
  const radius = Math.round(h * 0.12);
  const { canvas: back, ctx: bCtx } = createSurface(w, h);
  bCtx.clearRect(0, 0, w, h);
  roundRectPath(bCtx, 4, 4, w - 8, h - 8, radius);
  const bg = bCtx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#F5F3EC");
  bg.addColorStop(1, "#EAE7DE");
  bCtx.fillStyle = bg;
  bCtx.fill();
  bCtx.strokeStyle = "rgba(130, 126, 114, 0.28)";
  bCtx.lineWidth = 3;
  bCtx.stroke();
  return back;
}

function drawMascotSilhouette(ctx: CanvasRenderingContext2D, fillColor: string): void {
  const shapes = [
    new Path2D("M 24 24 L 156 16 L 160 48 L 28 56 Z"),
    new Path2D("M 142 74 L 166 64 L 152 94 Z"),
    new Path2D("M 34 86 L 14 98 L 34 112 Z"),
    new Path2D("M 24 150 L 154 160 L 148 190 L 18 180 Z"),
  ];
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = fillColor;
  ctx.lineWidth = 16;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const p of shapes) {
    ctx.stroke(p);
    ctx.fill(p);
  }
  ctx.beginPath();
  ctx.arc(90, 102, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fill();
}

function drawMascotStickerPair(): { front: HTMLCanvasElement; back: HTMLCanvasElement } {
  const w = 512;
  const h = 586;
  const sx = w / 180;
  const sy = h / 206;

  const { canvas: front, ctx } = createSurface(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.scale(sx, sy);

  drawMascotSilhouette(ctx, "#FAF8F3");

  ctx.strokeStyle = "rgba(40, 46, 56, 0.14)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(90, 102, 63, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(90, 36);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.translate(-90, -36);
  roundRectPath(ctx, 24, 18, 132, 30, 6);
  ctx.fillStyle = "#1E2430";
  ctx.fill();
  roundRectPath(ctx, 28, 22, 124, 22, 4);
  ctx.fillStyle = MUSTARD;
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 12.5px ${FONT_DISPLAY}`;
  ctx.fillStyle = "#1B1F26";
  drawTrackedText(ctx, "12 YRS · CRAFT", 90, 33.5, 0.9, "center");
  ctx.restore();

  ctx.fillStyle = "#2A3778";
  ctx.beginPath();
  ctx.arc(90, 102, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = MUSTARD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(90, 102, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const cloud = new Path2D(
    "M 48 122 C 48 111, 61 108, 67 115 C 73 105, 92 104, 98 113 C 106 106, 124 110, 128 122 C 132 134, 118 143, 90 143 C 62 143, 48 134, 48 122 Z",
  );
  ctx.fillStyle = "#F6F2E8";
  ctx.fill(cloud);
  ctx.strokeStyle = "#1E2430";
  ctx.lineWidth = 3;
  ctx.stroke(cloud);

  roundRectPath(ctx, 64, 69, 52, 42, 10);
  ctx.fillStyle = CORAL;
  ctx.fill();
  ctx.strokeStyle = "#1E2430";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(90, 69);
  ctx.lineTo(90, 57);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(90, 54, 5, 0, Math.PI * 2);
  ctx.fillStyle = MUSTARD;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();

  roundRectPath(ctx, 71, 77, 38, 24, 5);
  ctx.fillStyle = "#192038";
  ctx.fill();
  roundRectPath(ctx, 78, 84, 6, 6, 1.5);
  ctx.fillStyle = MINT;
  ctx.fill();
  roundRectPath(ctx, 96, 84, 6, 6, 1.5);
  ctx.fill();

  ctx.strokeStyle = MUSTARD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(85, 95);
  ctx.quadraticCurveTo(90, 99, 95, 95);
  ctx.stroke();

  const star = new Path2D(
    "M 149 69 L 153 79 L 163 81 L 154 86 L 156 96 L 147 89 L 138 94 L 142 84 L 134 77 L 145 78 Z",
  );
  ctx.fillStyle = MUSTARD;
  ctx.fill(star);
  ctx.strokeStyle = "#1E2430";
  ctx.lineWidth = 2.4;
  ctx.lineJoin = "round";
  ctx.stroke(star);

  ctx.strokeStyle = MINT;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(32, 91);
  ctx.lineTo(22, 98);
  ctx.lineTo(32, 105);
  ctx.stroke();

  ctx.save();
  ctx.translate(90, 170);
  ctx.rotate((4 * Math.PI) / 180);
  ctx.translate(-90, -170);
  roundRectPath(ctx, 22, 153, 136, 31, 6);
  ctx.fillStyle = "#1E2430";
  ctx.fill();
  roundRectPath(ctx, 26, 157, 128, 23, 4);
  ctx.fillStyle = "#F6F2E8";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 12.2px ${FONT_MONO}`;
  ctx.fillStyle = "#1B1F26";
  drawTrackedText(ctx, "INDIE BUILDER", 90, 169.5, 0.7, "center");
  ctx.restore();

  ctx.restore();

  const { canvas: back, ctx: bCtx } = createSurface(w, h);
  bCtx.clearRect(0, 0, w, h);
  bCtx.save();
  bCtx.translate(w, 0);
  bCtx.scale(-sx, sy);
  drawMascotSilhouette(bCtx, "#F3F1EA");
  bCtx.restore();

  return { front, back };
}

function drawPostcardPair(data: ResumeData): { front: HTMLCanvasElement; back: HTMLCanvasElement } {
  const w = 512;
  const h = 656;
  const radius = Math.round(w * 0.04);

  const { canvas: front, ctx } = createSurface(w, h);
  ctx.clearRect(0, 0, w, h);

  roundRectPath(ctx, 2, 2, w - 4, h - 4, radius);
  ctx.fillStyle = "#F5F2E9";
  ctx.fill();
  ctx.strokeStyle = "rgba(90, 96, 92, 0.24)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const pad = 22;
  const ix = pad;
  const iy = pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2;

  ctx.save();
  roundRectPath(ctx, ix, iy, iw, ih, Math.round(radius * 0.5));
  ctx.clip();

  ctx.save();
  ctx.translate(ix, iy);
  ctx.scale(iw / 200, ih / 250);

  const sky = ctx.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, "#CEDBD6");
  sky.addColorStop(0.42, "#EFE3C6");
  sky.addColorStop(0.68, "#E9C79B");
  sky.addColorStop(1, "#263B48");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 200, 250);

  const sunGlow = ctx.createRadialGradient(136, 112, 4, 136, 112, 54);
  sunGlow.addColorStop(0, "#FFF7DC");
  sunGlow.addColorStop(0.55, "#F5CA7A");
  sunGlow.addColorStop(1, "rgba(245, 202, 122, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(136, 112, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(248, 216, 140, 0.94)";
  ctx.beginPath();
  ctx.arc(136, 112, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(109, 138, 145, 0.74)";
  ctx.fill(new Path2D("M 0 144 Q 36 106 72 126 T 144 118 T 200 132 L 200 250 L 0 250 Z"));

  ctx.fillStyle = "#3A5965";
  ctx.fill(new Path2D("M 0 162 Q 46 122 92 148 T 174 134 L 200 146 L 200 250 L 0 250 Z"));

  ctx.fillStyle = "rgba(42, 68, 82, 0.65)";
  ctx.fillRect(0, 164, 200, 32);
  ctx.strokeStyle = "rgba(248, 216, 140, 0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 173);
  ctx.lineTo(158, 173);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, 179);
  ctx.lineTo(148, 179);
  ctx.stroke();

  ctx.fillStyle = "#192832";
  ctx.fill(new Path2D("M 0 182 Q 42 164 88 186 T 200 176 L 200 250 L 0 250 Z"));
  ctx.fillStyle = "#132029";
  ctx.fill(new Path2D("M 22 186 L 29 158 L 36 186 Z"));
  ctx.fill(new Path2D("M 35 189 L 40 168 L 45 189 Z"));
  ctx.fill(new Path2D("M 164 182 L 172 150 L 180 182 Z"));
  ctx.fill(new Path2D("M 178 184 L 184 162 L 190 184 Z"));

  ctx.fillStyle = "#18232C";
  ctx.fillRect(0, 192, 200, 58);
  ctx.restore();

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `600 38px ${FONT_SERIF}`;
  ctx.fillStyle = "#1F272B";
  ctx.fillText("Greetings from", ix + 28, iy + 26);

  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.font = `700 44px ${FONT_DISPLAY}`;
  ctx.fillStyle = "#F4D27A";
  drawTrackedText(ctx, data.signal.postcardTitle, w / 2, h - 66, 2.2, "center");

  ctx.font = `500 19px ${FONT_MONO}`;
  ctx.fillStyle = "rgba(215, 226, 222, 0.92)";
  drawTrackedText(
    ctx,
    `EST. ${data.identity.sinceYear} · ${data.signal.totalCurations.toLocaleString()}+ NOTES`,
    w / 2,
    h - 36,
    1.2,
    "center",
  );
  ctx.restore();

  // Back face: genuine vintage Postcard Back (top ~22% kept clean cream for peeking behind other leaves!)
  const { canvas: back, ctx: bCtx } = createSurface(w, h);
  bCtx.clearRect(0, 0, w, h);
  roundRectPath(bCtx, 2, 2, w - 4, h - 4, radius);
  const bg = bCtx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#F5F2E8");
  bg.addColorStop(1, "#EBE7DA");
  bCtx.fillStyle = bg;
  bCtx.fill();
  bCtx.strokeStyle = "rgba(118, 114, 102, 0.28)";
  bCtx.lineWidth = 2.5;
  bCtx.stroke();

  // Inner archival layout starts below top ~22% (y = 148) so peeking top tab stays clean cream stock
  const bodyTop = 148;
  bCtx.save();
  bCtx.setLineDash([7, 5]);
  bCtx.strokeStyle = "rgba(182, 176, 160, 0.68)";
  bCtx.lineWidth = 1.8;
  roundRectPath(bCtx, 30, bodyTop, w - 60, h - bodyTop - 32, 8);
  bCtx.stroke();
  bCtx.restore();

  // Top-right postage stamp ("POST 2026")
  const stX = w - 146;
  const stY = bodyTop + 20;
  const stW = 96;
  const stH = 112;
  bCtx.fillStyle = "#E6EAF6";
  bCtx.fillRect(stX, stY, stW, stH);
  bCtx.strokeStyle = "#394A8F";
  bCtx.lineWidth = 2;
  bCtx.strokeRect(stX + 6, stY + 6, stW - 12, stH - 12);

  bCtx.fillStyle = "#F0EDE2";
  for (let px = stX + 8; px < stX + stW; px += 16) {
    bCtx.beginPath();
    bCtx.arc(px, stY, 3.6, 0, Math.PI * 2);
    bCtx.arc(px, stY + stH, 3.6, 0, Math.PI * 2);
    bCtx.fill();
  }
  for (let py = stY + 8; py < stY + stH; py += 16) {
    bCtx.beginPath();
    bCtx.arc(stX, py, 3.6, 0, Math.PI * 2);
    bCtx.arc(stX + stW, py, 3.6, 0, Math.PI * 2);
    bCtx.fill();
  }

  bCtx.textAlign = "center";
  bCtx.textBaseline = "middle";
  bCtx.fillStyle = "#394A8F";
  bCtx.font = `600 13px ${FONT_MONO}`;
  bCtx.fillText("AIR MAIL", stX + stW / 2, stY + 28);
  bCtx.font = `700 26px ${FONT_DISPLAY}`;
  bCtx.fillText("POST", stX + stW / 2, stY + 58);
  bCtx.font = `600 15px ${FONT_MONO}`;
  bCtx.fillText("2026", stX + stW / 2, stY + 86);

  // Circular postmark ("SHANGHAI · EST. 2014") overlapping left of postage stamp
  const pmX = stX - 38;
  const pmY = stY + 56;
  bCtx.save();
  bCtx.strokeStyle = "rgba(57, 74, 143, 0.52)";
  bCtx.lineWidth = 1.8;
  bCtx.beginPath();
  bCtx.arc(pmX, pmY, 44, 0, Math.PI * 2);
  bCtx.stroke();
  bCtx.beginPath();
  bCtx.arc(pmX, pmY, 35, 0, Math.PI * 2);
  bCtx.stroke();
  bCtx.fillStyle = "rgba(57, 74, 143, 0.72)";
  bCtx.font = `600 11px ${FONT_MONO}`;
  bCtx.fillText("SHANGHAI", pmX, pmY - 12);
  bCtx.font = `700 12px ${FONT_MONO}`;
  bCtx.fillText("EST. 2014", pmX, pmY + 8);
  // Wavy cancellation lines
  bCtx.beginPath();
  for (let row = -1; row <= 1; row++) {
    const wy = pmY + row * 11;
    bCtx.moveTo(pmX + 38, wy);
    bCtx.quadraticCurveTo(pmX + 54, wy - 4, pmX + 68, wy);
    bCtx.quadraticCurveTo(pmX + 82, wy + 4, pmX + 98, wy);
  }
  bCtx.stroke();
  bCtx.restore();

  // Left-side heading "POST CARD"
  bCtx.textAlign = "left";
  bCtx.textBaseline = "top";
  bCtx.font = `700 22px ${FONT_DISPLAY}`;
  bCtx.fillStyle = "rgba(42, 40, 35, 0.78)";
  drawTrackedText(bCtx, "POST CARD", 50, bodyTop + 26, 3, "left");
  bCtx.font = `500 12px ${FONT_MONO}`;
  bCtx.fillStyle = "rgba(92, 88, 78, 0.75)";
  bCtx.fillText("ARCHIVE EDITION", 50, bodyTop + 56);

  // Vertical center divider
  const midX = Math.round(w * 0.52);
  bCtx.strokeStyle = "rgba(145, 140, 126, 0.45)";
  bCtx.lineWidth = 1.6;
  bCtx.beginPath();
  bCtx.moveTo(midX, bodyTop + 150);
  bCtx.lineTo(midX, h - 62);
  bCtx.stroke();

  // Left column: handwritten-style message
  bCtx.textAlign = "left";
  bCtx.textBaseline = "top";
  bCtx.font = `500 20px ${FONT_SERIF}`;
  bCtx.fillStyle = "#24221E";
  const msgLines = wrapText(bCtx, "把真实工程做成经得起长期使用的作品。", midX - 66, 4);
  msgLines.forEach((line, i) => {
    bCtx.fillText(line, 48, bodyTop + 162 + i * 34);
  });

  bCtx.font = `600 26px ${FONT_SCRIPT}`;
  bCtx.fillStyle = "#394A8F";
  bCtx.fillText("— 陈远", 48, bodyTop + 162 + msgLines.length * 34 + 18);

  // Right column: address lines + personal archive URL
  const addrX = midX + 22;
  const addrW = w - addrX - 46;
  bCtx.strokeStyle = "rgba(145, 140, 126, 0.42)";
  bCtx.lineWidth = 1.5;
  const addrLines = ["INDIE-BUILDER", "default-coder.lovemyrmb.cn", "2014 — 2026 · SHANGHAI"];
  addrLines.forEach((text, idx) => {
    const ly = bodyTop + 196 + idx * 62;
    bCtx.font = `${idx === 1 ? "600" : "500"} 13px ${FONT_MONO}`;
    bCtx.fillStyle = idx === 1 ? "#394A8F" : "rgba(58, 55, 48, 0.8)";
    drawTruncatedText(bCtx, text, addrX, ly - 22, addrW);
    bCtx.beginPath();
    bCtx.moveTo(addrX, ly);
    bCtx.lineTo(addrX + addrW, ly);
    bCtx.stroke();
  });

  return { front, back };
}

type RippleDot = {
  x: number;
  y: number;
  r: number;
  weight: number;
};

const RIPPLE_W = 256;
const RIPPLE_H = 358;

function buildCoverRippleDots(): RippleDot[] {
  const dots: RippleDot[] = [];
  const scaleX = RIPPLE_W / PAGE_W;
  const scaleY = RIPPLE_H / PAGE_H;
  const leftPad = Math.round(PAGE_W * 0.128);
  const rightPad = Math.round(PAGE_W * 0.068);
  const centerX = leftPad + (PAGE_W - leftPad - rightPad) / 2;
  const cols = EMBLEM_GRID[0].length;
  const rows = EMBLEM_GRID.length;
  const cell = 24;
  const emblemW = cols * cell;
  const emblemH = rows * cell;
  const emblemX = centerX - emblemW / 2;
  const emblemY = Math.round(PAGE_H * 0.515 - emblemH / 2);

  for (let r = 0; r < rows; r++) {
    const line = EMBLEM_GRID[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (ch !== "2" && ch !== "1") continue;
      const cx = (emblemX + c * cell + cell / 2) * scaleX;
      const cy = (emblemY + r * cell + cell / 2) * scaleY;
      const rad = (ch === "2" ? 8.8 : 6.6) * scaleX;
      dots.push({ x: cx, y: cy, r: rad, weight: ch === "2" ? 1 : 0.78 });
    }
  }
  return dots;
}

const COVER_RIPPLE_DOTS = buildCoverRippleDots();

export function createPassportTextureAtlas(
  data: ResumeData,
  maxAnisotropy: number,
): PassportTextureAtlas {
  const grainTile = createPaperGrainTile();
  const leatherTile = createLeatherGrainTile();
  const textures: THREE.CanvasTexture[] = [];

  const register = (
    canvas: HTMLCanvasElement,
    colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  ): THREE.CanvasTexture => {
    const tex = toTexture(canvas, maxAnisotropy, colorSpace);
    textures.push(tex);
    return tex;
  };

  // Static leather & non-interactive pages
  const frontPair = drawFrontCoverPair(data, leatherTile);
  const frontCover = register(frontPair.colorCanvas, THREE.SRGBColorSpace);
  const frontCoverMetalness = register(frontPair.metalCanvas, THREE.NoColorSpace);
  const backCover = register(drawBackCover(leatherTile));

  // Lightweight 256x358 emissive map for interactive FrontCover CY halftone ripple
  const rippleSurf = createSurface(RIPPLE_W, RIPPLE_H);
  rippleSurf.ctx.fillStyle = "#000000";
  rippleSurf.ctx.fillRect(0, 0, RIPPLE_W, RIPPLE_H);
  const frontCoverEmissive = register(rippleSurf.canvas, THREE.SRGBColorSpace);
  frontCoverEmissive.wrapS = THREE.ClampToEdgeWrapping;
  frontCoverEmissive.wrapT = THREE.ClampToEdgeWrapping;
  let rippleCleared = true;

  const s02FlapBack = register(drawSpread02FlapBack());
  const s03Left = register(drawSpread03Left(data, grainTile));

  // Interactive pages backed by reusable persistent canvases (0ms/frame at idle)
  const hitRegions: PassportTextureAtlas["hitRegions"] = {
    s01Left: [],
    s01Right: [],
    s02Right: [],
    s02Flap: [],
    s02FlapBack: [rectToUv("flap-open", 0, 0, PAGE_W, PAGE_H, "flap-toggle")],
    s03Right: [],
    s04Left: [],
    s04Right: [],
    s05Left: [],
    s05Right: [],
    s06Left: [],
    s06Right: [],
  };

  const s01LeftSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread01Left(s01LeftSurf.ctx, data, grainTile, 0, false, hitRegions.s01Left);
  const s01Left = register(s01LeftSurf.canvas);

  const s01RightSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread01Right(s01RightSurf.ctx, data, grainTile, null, hitRegions.s01Right);
  const s01Right = register(s01RightSurf.canvas);

  const s02LeftSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread02Left(s02LeftSurf.ctx, data, grainTile, null);
  const s02Left = register(s02LeftSurf.canvas);

  const s02RightSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread02Right(s02RightSurf.ctx, data, grainTile, null, hitRegions.s02Right);
  const s02Right = register(s02RightSurf.canvas);

  const s02FlapSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread02FlapFront(s02FlapSurf.ctx, data, grainTile, null, 1, hitRegions.s02Flap);
  const s02FlapFront = register(s02FlapSurf.canvas);

  const s03RightSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread03Right(s03RightSurf.ctx, data, grainTile, null, hitRegions.s03Right);
  const s03Right = register(s03RightSurf.canvas);

  const s04LeftSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread04Left(s04LeftSurf.ctx, data, grainTile, null, hitRegions.s04Left);
  const s04Left = register(s04LeftSurf.canvas);

  const s04RightSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread04Right(s04RightSurf.ctx, data, grainTile, null, null, null, hitRegions.s04Right);
  const s04Right = register(s04RightSurf.canvas);

  const s05LeftSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread05Left(s05LeftSurf.ctx, data, grainTile, null, hitRegions.s05Left);
  const s05Left = register(s05LeftSurf.canvas);

  const s05RightSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread05Right(s05RightSurf.ctx, data, grainTile, null, hitRegions.s05Right);
  const s05Right = register(s05RightSurf.canvas);

  const s06LeftSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread06Left(s06LeftSurf.ctx, data, grainTile, null, hitRegions.s06Left);
  const s06Left = register(s06LeftSurf.canvas);

  const s06RightSurf = createSurface(PAGE_W, PAGE_H);
  renderSpread06Right(s06RightSurf.ctx, data, grainTile, [], false, hitRegions.s06Right);
  const s06Right = register(s06RightSurf.canvas);

  // Ephemera (Hello front supports live role cycling!)
  const helloFrontSurf = createSurface(640, 410);
  renderHelloStickerFront(helloFrontSurf.ctx, 0);
  const helloFront = register(helloFrontSurf.canvas);
  const helloBack = register(drawHelloStickerBack());

  const mascotPair = drawMascotStickerPair();
  const postcardPair = drawPostcardPair(data);
  const mascotFront = register(mascotPair.front);
  const mascotBack = register(mascotPair.back);
  const postcardFront = register(postcardPair.front);
  const postcardBack = register(postcardPair.back);

  return {
    frontCover,
    frontCoverMetalness,
    frontCoverEmissive,
    backCover,
    spreads: {
      s01Left,
      s01Right,
      s02Left,
      s02Right,
      s02FlapFront,
      s02FlapBack,
      s03Left,
      s03Right,
      s04Left,
      s04Right,
      s05Left,
      s05Right,
      s06Left,
      s06Right,
    },
    ephemera: {
      helloFront,
      helloBack,
      mascotFront,
      mascotBack,
      postcardFront,
      postcardBack,
    },
    hitRegions,
    redrawS01Left: (portraitMode, mrzVerified) => {
      renderSpread01Left(s01LeftSurf.ctx, data, grainTile, portraitMode, mrzVerified);
      s01Left.needsUpdate = true;
    },
    redrawS01Right: (activeYearIdx) => {
      renderSpread01Right(s01RightSurf.ctx, data, grainTile, activeYearIdx);
      s01Right.needsUpdate = true;
    },
    redrawHelloSticker: (roleIdx) => {
      renderHelloStickerFront(helloFrontSurf.ctx, roleIdx);
      helloFront.needsUpdate = true;
    },
    redrawS02Left: (activeChapterId) => {
      renderSpread02Left(s02LeftSurf.ctx, data, grainTile, activeChapterId);
      s02Left.needsUpdate = true;
    },
    redrawS02Right: (activeChapterId) => {
      renderSpread02Right(s02RightSurf.ctx, data, grainTile, activeChapterId);
      s02Right.needsUpdate = true;
    },
    redrawS02Flap: (activeChapterId, revealRatio = 1) => {
      renderSpread02FlapFront(
        s02FlapSurf.ctx,
        data,
        grainTile,
        activeChapterId,
        revealRatio,
        hitRegions.s02Flap,
      );
      s02FlapFront.needsUpdate = true;
    },
    redrawS03Right: (hoveredStackIdx) => {
      renderSpread03Right(s03RightSurf.ctx, data, grainTile, hoveredStackIdx);
      s03Right.needsUpdate = true;
    },
    redrawS04Left: (activeLayerIdx) => {
      renderSpread04Left(s04LeftSurf.ctx, data, grainTile, activeLayerIdx);
      s04Left.needsUpdate = true;
    },
    redrawS04Right: (hoveredProjectId, activeProjectId, highlightedLayerIdx = null) => {
      renderSpread04Right(
        s04RightSurf.ctx,
        data,
        grainTile,
        hoveredProjectId,
        activeProjectId,
        highlightedLayerIdx,
        hitRegions.s04Right,
      );
      s04Right.needsUpdate = true;
    },
    redrawS05Left: (activeTopicIdx) => {
      renderSpread05Left(s05LeftSurf.ctx, data, grainTile, activeTopicIdx);
      s05Left.needsUpdate = true;
    },
    redrawS05Right: (activeBarIdx) => {
      renderSpread05Right(s05RightSurf.ctx, data, grainTile, activeBarIdx);
      s05Right.needsUpdate = true;
    },
    redrawS06Left: (hoveredLinkId) => {
      renderSpread06Left(s06LeftSurf.ctx, data, grainTile, hoveredLinkId);
      s06Left.needsUpdate = true;
    },
    redrawS06Right: (stamps, hoveredZone) => {
      renderSpread06Right(s06RightSurf.ctx, data, grainTile, stamps, hoveredZone);
      s06Right.needsUpdate = true;
    },
    updateCoverRipple: (u, v, strength) => {
      const rCtx = rippleSurf.ctx;
      if (strength <= 0.01) {
        if (rippleCleared) return;
        rCtx.fillStyle = "#000000";
        rCtx.fillRect(0, 0, RIPPLE_W, RIPPLE_H);
        frontCoverEmissive.needsUpdate = true;
        rippleCleared = true;
        return;
      }

      rippleCleared = false;
      rCtx.fillStyle = "#000000";
      rCtx.fillRect(0, 0, RIPPLE_W, RIPPLE_H);

      const px = u * RIPPLE_W;
      const py = (1 - v) * RIPPLE_H;
      const maxDist = 112;
      const clampedStrength = Math.min(1, strength);

      for (let i = 0; i < COVER_RIPPLE_DOTS.length; i++) {
        const dot = COVER_RIPPLE_DOTS[i];
        const dist = Math.hypot(dot.x - px, dot.y - py);
        if (dist > maxDist) continue;

        const norm = 1 - dist / maxDist;
        const falloff = norm * norm;
        const wave = 0.78 + 0.22 * Math.cos(dist * 0.14);
        const intensity = Math.min(1, falloff * wave * clampedStrength * dot.weight);
        if (intensity <= 0.02) continue;

        // Concentric sapphire (#6E8EFF) -> cyan (#8CE8FF) -> white core (#FFFFFF)
        let cr: number;
        let cg: number;
        let cb: number;
        if (norm < 0.55) {
          const k = norm / 0.55;
          cr = 110 + k * 30;
          cg = 142 + k * 90;
          cb = 255;
        } else {
          const k = (norm - 0.55) / 0.45;
          cr = 140 + k * 115;
          cg = 232 + k * 23;
          cb = 255;
        }

        rCtx.fillStyle = `rgb(${Math.round(cr * intensity)}, ${Math.round(cg * intensity)}, ${Math.round(cb * intensity)})`;
        rCtx.beginPath();
        rCtx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        rCtx.fill();
      }

      frontCoverEmissive.needsUpdate = true;
    },
    dispose: () => {
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
