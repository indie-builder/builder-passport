import * as THREE from "three";
import type { CareerChapter, PassportState, ProjectDossier, ResumeData } from "../../data/resume";
import {
  allocateDialSegments, BARCODE_BARS, clamp, COLLECTIBLE_STAMPS, CY_MONOGRAM_PATHS, DOT_GLYPHS, EMBLEM_GRID,
  findProjectIdForTag, HELLO_ROLES, HELLO_SUBLABELS, LAYER_FILLS, LAYER_PROJECTS, PILL_STYLES,
  PORTRAIT_GLYPHS, STAMP_ROTATIONS, STAMP_TONE_STYLES, VISA_PALETTE,
} from "../../lib/visuals";

export type VisitorStamp = { u: number; v: number; variant: number; angle: number };

export type UvHitRegion = {
  id: string; uMin: number; uMax: number; vMin: number; vMax: number;
  kind: "year" | "portrait" | "mrz" | "chapter" | "flap-back" | "flap-reprint" | "flap-toggle"
    | "stack" | "milestone" | "layer" | "visa" | "visa-back" | "topic" | "bar" | "link" | "stamp-zone" | "stamp-clear";
  url?: string; index?: number; projectId?: string;
};

export type PassportTextureAtlas = {
  frontCover: THREE.CanvasTexture; frontCoverMetalness: THREE.CanvasTexture;
  frontCoverEmissive: THREE.CanvasTexture; backCover: THREE.CanvasTexture;
  spreads: Record<
    "s01Left" | "s01Right" | "s02Left" | "s02Right" | "s02FlapFront" | "s02FlapBack" | "s03Left" | "s03Right"
    | "s04Left" | "s04Right" | "s05Left" | "s05Right" | "s06Left" | "s06Right", THREE.CanvasTexture
  >;
  ephemera: Record<"helloFront" | "helloBack" | "mascotFront" | "mascotBack" | "postcardFront" | "postcardBack", THREE.CanvasTexture>;
  hitRegions: Record<
    "s01Left" | "s01Right" | "s02Right" | "s02Flap" | "s02FlapBack" | "s03Left" | "s03Right"
    | "s04Left" | "s04Right" | "s05Left" | "s05Right" | "s06Left" | "s06Right", UvHitRegion[]
  >;
  redrawS01Left: (portraitMode: number, mrzVerified: boolean) => void;
  redrawS01Right: (activeYearIdx: number | null) => void;
  redrawHelloSticker: (roleIdx: number) => void;
  redrawS02Left: (activeChapterId: string | null) => void;
  redrawS02Right: (activeChapterId: string | null) => void;
  redrawS02Flap: (activeChapterId: string | null, revealRatio?: number) => void;
  redrawS03Left: (activeMilestoneIdx: number | null) => void;
  redrawS03Right: (hoveredStackIdx: number | null, activeMilestoneIdx?: number | null) => void;
  redrawS04Left: (activeLayerIdx: number | null) => void;
  redrawS04Right: (hoveredProjectId: string | null, activeProjectId: string | null, highlightedLayerIdx?: number | null) => void;
  redrawS05Left: (activeTopicIdx: number | null) => void;
  redrawS05Right: (activeBarIdx: number | null) => void;
  redrawS06Left: (hoveredLinkId: string | null) => void;
  redrawS06Right: (stamps: VisitorStamp[], hoveredZone: boolean, hoveredClear?: boolean) => void;
  ensureState: (state: PassportState) => void;
  redrawFonts: () => void;
  updateCoverRipple: (u: number, v: number, strength: number) => void;
  dispose: () => void;
};

const W = 1024, H = 1432, TAU = Math.PI * 2;
const FD = '"Oswald", "PingFang SC", "Noto Sans SC", sans-serif';
const FS = '"Newsreader", "Songti SC", "Noto Serif SC", Georgia, serif';
const FM = '"JetBrains Mono", "PingFang SC", monospace';
const FN = '"PingFang SC", "Noto Sans SC", -apple-system, sans-serif';
const FC = '"Caveat", "Songti SC", cursive';
const PAPER = "#F1EFE7", INK = "#171717", COBALT = "#4C5BE5", CORAL = "#EA7773", MUSTARD = "#F1D262", MINT = "#93DFC3";

type C2D = CanvasRenderingContext2D;
const surf = (w = W, h = H) => {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return { canvas, ctx };
};
const toTex = (c: HTMLCanvasElement, aniso: number, cs: THREE.ColorSpace = THREE.SRGBColorSpace) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = cs; t.anisotropy = Math.max(1, aniso); t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
};
const uvRect = (id: string, x: number, y: number, w: number, h: number, kind: UvHitRegion["kind"], extra?: Partial<UvHitRegion>): UvHitRegion =>
  ({ id, uMin: x / W, uMax: (x + w) / W, vMin: 1 - (y + h) / H, vMax: 1 - y / H, kind, ...extra });
const hashQ = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

// Concise Canvas2D drawing primitives
function rrPath(ctx: C2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath();
}
function rBox(ctx: C2D, x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient, stroke?: string, lw = 2, dash?: number[]) {
  ctx.save(); if (dash) ctx.setLineDash(dash); rrPath(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}
function ln(ctx: C2D, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2, dash?: number[]) {
  ctx.save(); if (dash) ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}
function circ(ctx: C2D, x: number, y: number, r: number, fill?: string | CanvasGradient, stroke?: string, lw = 2, dash?: number[]) {
  ctx.save(); if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}
function lGrad(ctx: C2D, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c)); return g;
}
function rGrad(ctx: C2D, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, stops: [number, string][]) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c)); return g;
}
function txt(
  ctx: C2D, text: string, x: number, y: number, font: string, color: string | CanvasGradient,
  align: CanvasTextAlign = "left", base: CanvasTextBaseline = "top", tracking = 0, maxW?: number,
) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
  let out = text;
  if (maxW !== undefined && ctx.measureText(out).width > maxW) {
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
    out = `${out}…`;
  }
  if (!tracking || out.length <= 1) { ctx.fillText(out, x, y); return; }
  const chars = Array.from(out), ws = chars.map((c) => ctx.measureText(c).width);
  const tot = ws.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1);
  let cx = align === "center" ? x - tot / 2 : align === "right" ? x - tot : x;
  ctx.textAlign = "left";
  chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += ws[i] + tracking; });
  ctx.textAlign = align;
}
function wrapLines(ctx: C2D, text: string, maxW: number, maxLines: number): string[] {
  const lines: string[] = []; let cur = "";
  for (const ch of Array.from(text)) {
    const next = cur + ch;
    if (ctx.measureText(next).width > maxW && cur.length > 0) {
      const sp = cur.lastIndexOf(" ");
      if (sp > cur.length * 0.45 && /[A-Za-z0-9]/.test(ch)) { lines.push(cur.slice(0, sp).trimEnd()); cur = cur.slice(sp + 1) + ch; }
      else { lines.push(cur.trimEnd()); cur = ch === " " ? "" : ch; }
      if (lines.length >= maxLines) break;
    } else cur = next;
  }
  if (lines.length < maxLines && cur) lines.push(cur.trimEnd());
  else if (lines.length === maxLines && cur) lines[maxLines - 1] = lines[maxLines - 1].length > 1 ? `${lines[maxLines - 1].slice(0, -1)}…` : lines[maxLines - 1];
  return lines;
}
function drawBarcode(ctx: C2D, x: number, y: number, w: number, h: number) {
  const unit = w / BARCODE_BARS.reduce((s, b) => s + b + 0.9, 0);
  let bx = x; ctx.fillStyle = "rgba(27,25,23,0.8)";
  BARCODE_BARS.forEach((b, i) => { if (i % 2 === 0) ctx.fillRect(bx, y, b * unit, h); bx += (b + 0.9) * unit; });
}

function makePaperGrain(): HTMLCanvasElement {
  const s = 256, { canvas, ctx } = surf(s, s), img = ctx.createImageData(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const v = clamp(Math.round(128 + (hashQ(x, y) - 0.5) * 44 + Math.sin(x * 0.24 + y * 0.05) * 6), 0, 255);
    const o = (y * s + x) * 4; img.data[o] = v; img.data[o + 1] = v - 2; img.data[o + 2] = v - 6; img.data[o + 3] = 28;
  }
  ctx.putImageData(img, 0, 0); return canvas;
}

function makeLeatherGrain(): HTMLCanvasElement {
  const s = 128, cells = 28, { canvas, ctx } = surf(s, s), img = ctx.createImageData(s, s);
  const px = new Float32Array(cells * cells), py = new Float32Array(cells * cells);
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    const i = cy * cells + cx; px[i] = 0.18 + 0.64 * hashQ(cx * 3 + 1, cy * 7 + 5); py[i] = 0.18 + 0.64 * hashQ(cx * 11 + 2, cy * 5 + 9);
  }
  for (let y = 0; y < s; y++) {
    const fy = (y / s) * cells, gy = Math.floor(fy);
    for (let x = 0; x < s; x++) {
      const fx = (x / s) * cells, gx = Math.floor(fx);
      let d1 = 99, d2 = 99;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const i = ((gy + oy + cells) % cells) * cells + ((gx + ox + cells) % cells);
        const dist = Math.hypot(gx + ox + px[i] - fx, gy + oy + py[i] - fy);
        if (dist < d1) { d2 = d1; d1 = dist; } else if (dist < d2) d2 = dist;
      }
      const sh = Math.round((0.46 + 0.54 * clamp((d2 - d1) * 2.5, 0, 1)) * 255), o = (y * s + x) * 4;
      img.data[o] = sh; img.data[o + 1] = sh; img.data[o + 2] = Math.min(255, sh + 14); img.data[o + 3] = 22;
    }
  }
  ctx.putImageData(img, 0, 0); return canvas;
}

function clipRoundedOuter(ctx: C2D, side: "left" | "right", radius = 44) {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  if (side === "left") {
    ctx.moveTo(radius, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(radius, H);
    ctx.arcTo(0, H, 0, H - radius, radius);
    ctx.lineTo(0, radius);
    ctx.arcTo(0, 0, radius, 0, radius);
  } else {
    ctx.moveTo(0, 0);
    ctx.lineTo(W - radius, 0);
    ctx.arcTo(W, 0, W, radius, radius);
    ctx.lineTo(W, H - radius);
    ctx.arcTo(W, H, W - radius, H, radius);
    ctx.lineTo(0, H);
  }
  ctx.closePath();
  ctx.clip();
}

function drawPaperBase(ctx: C2D, grain: HTMLCanvasElement, bg: string, side: "left" | "right", opts?: { dark?: boolean; noPerf?: boolean }) {
  clipRoundedOuter(ctx, side);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const pat = ctx.createPattern(grain, "repeat");
  if (pat) { ctx.save(); ctx.globalCompositeOperation = opts?.dark ? "soft-light" : "multiply"; ctx.globalAlpha = opts?.dark ? 0.35 : 0.65; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  ctx.fillStyle = rGrad(ctx, W * 0.5, H * 0.45, W * 0.3, W * 0.5, H * 0.5, H * 0.72, [[0, "rgba(255,255,255,0)"], [1, "rgba(38,32,22,0.05)"]]);
  ctx.fillRect(0, 0, W, H);
  const sw = Math.round(W * 0.068);
  ctx.fillStyle = side === "left"
    ? lGrad(ctx, W - sw, 0, W, 0, [[0, "rgba(18,16,12,0)"], [0.55, "rgba(18,16,12,0.05)"], [0.88, "rgba(18,16,12,0.14)"], [1, "rgba(18,16,12,0.24)"]])
    : lGrad(ctx, 0, 0, sw, 0, [[0, "rgba(18,16,12,0.24)"], [0.14, "rgba(18,16,12,0.13)"], [0.5, "rgba(18,16,12,0.045)"], [1, "rgba(18,16,12,0)"]]);
  ctx.fillRect(side === "left" ? W - sw : 0, 0, sw, H);

  if (side === "right" && !opts?.noPerf) {
    const cell = 6.2, gap = 9.5, sx = W - 22 - 5 * cell, sy = Math.round(H * 0.115);
    const hi = opts?.dark ? "rgba(255,255,255,0.26)" : "rgba(255,255,255,0.72)";
    const lo = opts?.dark ? "rgba(22,16,16,0.44)" : "rgba(38,42,46,0.46)";
    "CHEN YUAN".split("").forEach((ch, ci) => (DOT_GLYPHS[ch] ?? DOT_GLYPHS[" "]).forEach((row, ri) => Array.from(row).forEach((b, col) => {
      if (b !== "1") return;
      const cx = sx + col * cell + 2.8, cy = sy + ci * (7 * cell + gap) + ri * cell + 2.8;
      circ(ctx, cx + 0.8, cy + 1.1, 1.75, hi); circ(ctx, cx, cy, 1.65, lo);
    })));
  }
  ctx.restore();
}

function drawBadge(ctx: C2D, code: string, label: string, x: number, y: number, pillBg: string, pillTxt: string, lblTxt: string) {
  ctx.font = `600 22px ${FM}`;
  const bw = ctx.measureText(code).width + 38;
  rBox(ctx, x, y, bw, 38, 19, pillBg);
  txt(ctx, code, x + bw / 2, y + 20, `600 22px ${FM}`, pillTxt, "center", "middle", 1.6);
  txt(ctx, label.toUpperCase(), x + bw + 22, y + 20, `500 22px ${FM}`, lblTxt, "left", "middle", 2.8);
}

function drawLeatherBase(ctx: C2D, tile: HTMLCanvasElement, side: "left" | "right") {
  ctx.fillStyle = lGrad(ctx, 0, 0, W, H, [[0, "#4356A1"], [0.54, "#344487"], [1, "#28366F"]]); ctx.fillRect(0, 0, W, H);
  const pat = ctx.createPattern(tile, "repeat");
  if (pat) { ctx.save(); ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.28; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  ctx.fillStyle = rGrad(ctx, W * 0.24, H * 0.18, 30, W * 0.35, H * 0.32, H * 0.88, [[0, "rgba(136,160,250,0.24)"], [0.48, "rgba(57,74,143,0.04)"], [1, "rgba(12,18,46,0.36)"]]);
  ctx.fillRect(0, 0, W, H);
  if (side === "left") {
    const sw = Math.round(W * 0.08), gx = Math.round(W * 0.076);
    ctx.fillStyle = lGrad(ctx, 0, 0, sw, 0, [[0, "rgba(14,21,52,0.48)"], [0.48, "rgba(182,200,255,0.12)"], [0.86, "rgba(12,18,44,0.6)"], [1, "rgba(215,226,255,0.24)"]]);
    ctx.fillRect(0, 0, sw, H);
    ctx.fillStyle = lGrad(ctx, gx, 0, gx + 10, 0, [[0, "rgba(10,15,38,0.78)"], [0.55, "rgba(16,24,58,0.42)"], [1, "rgba(215,228,255,0.28)"]]);
    ctx.fillRect(gx, 0, 10, H);
  } else {
    const gx = Math.round(W * 0.922);
    ctx.fillStyle = lGrad(ctx, gx, 0, gx + 12, 0, [[0, "rgba(16,22,54,0.56)"], [0.45, "rgba(16,23,56,0.76)"], [1, "rgba(148,166,238,0.22)"]]);
    ctx.fillRect(gx, 0, 12, H);
  }
  ctx.strokeStyle = "rgba(210,224,255,0.2)"; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
}

function drawFrontCoverPair(data: ResumeData, tile: HTMLCanvasElement) {
  const cS = surf(), mS = surf(), ctx = cS.ctx, mCtx = mS.ctx;
  drawLeatherBase(ctx, tile, "left");
  mCtx.fillStyle = "#000000"; mCtx.fillRect(0, 0, W, H);
  const padL = Math.round(W * 0.128), padR = Math.round(W * 0.068), topY = Math.round(H * 0.072), cx = padL + (W - padL - padR) / 2;

  const foilTxt = (text: string, x: number, y: number, font: string, color: string | CanvasGradient, mCol: string, align: CanvasTextAlign, tr: number, sy = 2.5) => {
    txt(ctx, text, x, y + sy, font, "rgba(10,16,42,0.72)", align, "top", tr);
    txt(ctx, text, x, y, font, color, align, "top", tr);
    txt(mCtx, text, x, y, font, mCol, align, "top", tr);
  };
  foilTxt(data.identity.nameEn.toUpperCase(), padL, topY + 6, `600 23px ${FM}`, "#E8EEF8", "#E6E6E6", "left", 3.2);
  foilTxt(`${data.identity.sinceYear}–${data.identity.currentYear}`, W - padR, topY + 6, `600 23px ${FM}`, "#E8EEF8", "#E6E6E6", "right", 3.2);
  const tGrad = lGrad(ctx, cx - 180, topY, cx + 180, topY + 200, [[0, "#FFFFFF"], [0.32, "#EDF2FA"], [0.68, "#CBD5E8"], [1, "#F7FAFF"]]);
  foilTxt("BUILDER", cx, topY - 4, `700 94px ${FD}`, tGrad, "#FFFFFF", "center", 4, 3.5);
  foilTxt("PASSPORT", cx, topY + 84, `700 94px ${FD}`, tGrad, "#FFFFFF", "center", 4, 3.5);
  foilTxt("个人工程护照", cx, topY + 192, `500 25px ${FS}`, "rgba(235,240,252,0.9)", "#D0D0D0", "center", 8, 2);

  const cell = 24, ew = EMBLEM_GRID[0].length * cell, eh = EMBLEM_GRID.length * cell;
  const ex = cx - ew / 2, ey = Math.round(H * 0.515 - eh / 2);
  const eGrad = lGrad(ctx, ex, ey, ex + ew, ey + eh, [[0, "#FFFFFF"], [0.38, "#DCE4F3"], [0.68, "#F5F8FF"], [1, "#BDC8DF"]]);
  EMBLEM_GRID.forEach((line, r) => Array.from(line).forEach((ch, c) => {
    if (ch !== "2" && ch !== "1") return;
    const dx = ex + c * cell + cell / 2, dy = ey + r * cell + cell / 2, rad = ch === "2" ? 8.6 : 6.4;
    circ(ctx, dx, dy + 3.2, rad, "rgba(10,16,46,0.56)");
    ctx.save(); ctx.globalAlpha = ch === "2" ? 0.99 : 0.78; circ(ctx, dx, dy, rad, eGrad); ctx.restore();
    circ(mCtx, dx, dy, rad, ch === "2" ? "#FFFFFF" : "#D4D4D4");
  }));

  const botY = Math.round(H * 0.892), sig = `${data.identity.handle.replace(/^@/, "").toUpperCase()} · ${data.identity.nameZh}`;
  foilTxt(sig, cx, botY, `600 26px ${FM}`, "#EDF2FB", "#F0F0F0", "center", 4.5);
  txt(ctx, "CLICK TO OPEN · 点击翻阅", cx, botY + 42, `500 18px ${FM}`, "rgba(224,232,248,0.72)", "center", "top", 3.2);
  return { colorCanvas: cS.canvas, metalCanvas: mS.canvas };
}

function drawBackCover(ctx: C2D, tile: HTMLCanvasElement) {
  drawLeatherBase(ctx, tile, "right");
  const cx = W * 0.47, cy = H * 0.5, sc = 2.95;
  const monogram = CY_MONOGRAM_PATHS.map((d) => new Path2D(d));
  ctx.save(); ctx.translate(cx - 48 * sc, cy - 48 * sc); ctx.scale(sc, sc);
  ctx.save(); ctx.translate(0.9, 1.1); circ(ctx, 48, 48, 41, undefined, "rgba(162,178,245,0.16)", 1.3); ctx.restore();
  circ(ctx, 48, 48, 41, undefined, "rgba(14,20,48,0.52)", 1.4);
  ctx.save(); ctx.translate(1.2, 1.4); ctx.fillStyle = "rgba(168,184,248,0.18)"; monogram.forEach((p) => ctx.fill(p)); ctx.restore();
  ctx.fillStyle = "rgba(31,41,86,0.92)"; monogram.forEach((p) => ctx.fill(p));
  ctx.translate(-0.5, -0.5); ctx.strokeStyle = "rgba(12,18,44,0.54)"; ctx.lineWidth = 1; monogram.forEach((p) => ctx.stroke(p));
  ctx.restore();
  txt(ctx, "CHEN YUAN · BUILDER PASSPORT", cx, H - 78, `600 21px ${FM}`, "rgba(10,16,44,0.65)", "center", "bottom", 5);
  txt(ctx, "CHEN YUAN · BUILDER PASSPORT", cx, H - 80, `600 21px ${FM}`, "rgba(232,238,252,0.94)", "center", "bottom", 5);
}

function renderS01Left(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, portraitMode: number, mrzVerified: boolean, out?: UvHitRegion[]) {
  drawPaperBase(ctx, grain, PAPER, "left");
  const { identity } = data, pad = 72, mode = ((portraitMode % 3) + 3) % 3, upY = 166, pW = 456, pH = 548;
  drawBadge(ctx, "№ 01", "IDENTITY · 个人档案", pad, pad, INK, PAPER, "rgba(23,23,23,0.8)");
  ctx.fillStyle = CORAL; ctx.fillRect(pad + 16, upY + 16, pW, pH);
  ctx.fillStyle = "#F7F6F1"; ctx.fillRect(pad, upY, pW, pH);

  ctx.save(); ctx.translate(pad, upY);
  const sx = pW / 120, sy = pH / 144;
  ctx.fillStyle = COBALT;
  for (let y = 4; y <= 140; y += 3) for (let x = 4; x <= 116; x += 3) {
    const dh = Math.hypot(x - 60, y - 52), ds = Math.hypot((x - 60) / 46, (y - 138) / 47);
    if (dh <= 25) { if (dh / 25 < 0.88 || hashQ(x, y) > (dh / 25 - 0.88) * 6.5) { ctx.globalAlpha = 1; ctx.fillRect(x * sx, y * sy, 2.6 * sx, 2.6 * sy); } }
    else if (ds <= 1 && y >= 92) { if (ds < 0.9 || hashQ(x, y) > (ds - 0.9) * 7) { ctx.globalAlpha = 1; ctx.fillRect(x * sx, y * sy, 2.65 * sx, 2.65 * sy); } }
    else if (hashQ(x, y) < Math.max(0.03, 0.34 * Math.exp(-Math.min(dh - 25, Math.max(0, (ds - 1) * 46)) / 28))) {
      const sz = hashQ(y, x) > 0.7 ? 1.85 : 1.35; ctx.globalAlpha = 0.78; ctx.fillRect(x * sx, y * sy, sz * sx, sz * sy);
    }
  }
  const bm = PORTRAIT_GLYPHS[mode], gx = 60 - (bm[0].length * 3.1) / 2, gy = 52 - (bm.length * 3.1) / 2;
  ctx.globalAlpha = 1; ctx.fillStyle = "#F7F6F1";
  bm.forEach((row, r) => Array.from(row).forEach((ch, c) => { if (ch === "1") ctx.fillRect((gx + c * 3.1) * sx, (gy + r * 3.1) * sy, 3.2 * sx, 3.2 * sy); }));
  ctx.save(); ctx.scale(sx, sy);
  ctx.fill(new Path2D("M77 118 L78.6 121.4 L82 123 L78.6 124.6 L77 128 L75.4 124.6 L72 123 L75.4 121.4 Z"));
  circ(ctx, 85, 123, 1.15, "#F7F6F1"); circ(ctx, 69, 123, 1.15, "#F7F6F1");
  ctx.strokeStyle = COBALT; ctx.lineWidth = 2.2; ctx.lineCap = "square";
  ctx.stroke(new Path2D("M8 17 V8 H17 M103 8 H112 V17 M8 127 V136 H17 M103 136 H112 V127"));
  ctx.restore();
  rBox(ctx, pW - 76, pH - 42, 58, 26, 13, "rgba(247,246,241,0.86)");
  txt(ctx, `${mode + 1}/3`, pW - 47, pH - 28, `600 15px ${FM}`, COBALT, "center", "middle");
  ctx.restore();

  const kX = pad + pW + 56, kW = W - pad - kX;
  txt(ctx, "YEARS IN ENGINEERING", kX, upY + 12, `500 20px ${FM}`, "rgba(23,23,23,0.58)", "left", "top", 1.8);
  txt(ctx, `${identity.yearsCount}+`, kX, upY + 46, `700 106px ${FD}`, COBALT);
  ln(ctx, kX, upY + 196, kX + kW, upY + 196, "rgba(23,23,23,0.16)", 2);
  txt(ctx, "COMPANIES", kX, upY + 230, `500 20px ${FM}`, "rgba(23,23,23,0.58)", "left", "top", 1.8);
  txt(ctx, String(identity.companiesCount), kX, upY + 264, `700 106px ${FD}`, INK);
  ln(ctx, kX, upY + 412, kX + kW, upY + 412, "rgba(23,23,23,0.16)", 2);
  txt(ctx, `${identity.sinceYear} — ${identity.currentYear}`, kX, upY + 442, `500 22px ${FM}`, "rgba(23,23,23,0.58)", "left", "top", 1.6);
  txt(ctx, identity.handle.startsWith("@") ? identity.handle : `@${identity.handle}`, kX, upY + 476, `500 22px ${FM}`, "rgba(76,91,229,0.88)", "left", "top", 1.2);

  txt(ctx, identity.nameEn.toUpperCase(), pad + 6, 796, `700 132px ${FD}`, CORAL);
  txt(ctx, identity.nameEn.toUpperCase(), pad, 790, `700 132px ${FD}`, COBALT);
  txt(ctx, identity.nameZh, pad, 938, `600 32px ${FS}`, INK);
  const nw = ctx.measureText(identity.nameZh).width;
  txt(ctx, "·", pad + nw + 14, 938, `600 32px ${FS}`, "rgba(23,23,23,0.35)");
  txt(ctx, identity.title, pad + nw + 42, 940, `500 30px ${FS}`, "rgba(23,23,23,0.85)");
  ctx.font = `400 25px ${FN}`;
  wrapLines(ctx, identity.bioParagraphs[0] ?? "", W - pad * 2, 2).forEach((l, i) => txt(ctx, l, pad, 994 + i * 40, `400 25px ${FN}`, "rgba(23,23,23,0.72)"));

  const mrzH = 112, mrzY = H - pad - mrzH, mrzW = W - pad * 2;
  rBox(ctx, pad, mrzY, mrzW, mrzH, 8, mrzVerified ? "rgba(76,91,229,0.12)" : "rgba(229,225,214,0.9)", mrzVerified ? "rgba(76,91,229,0.65)" : "rgba(23,23,23,0.1)", mrzVerified ? 2.6 : 2);
  if (mrzVerified) {
    txt(ctx, "✓ PASSPORT VERIFIED · READY TO BUILD", pad + mrzW / 2, mrzY + mrzH / 2 - 10, `700 24px ${FM}`, COBALT, "center", "middle", 2.6);
    txt(ctx, identity.mrzLine1.slice(0, 38), pad + mrzW / 2, mrzY + mrzH / 2 + 24, `500 17px ${FM}`, "rgba(76,91,229,0.78)", "center", "middle", 1.8);
  } else {
    txt(ctx, identity.mrzLine1.slice(0, 40), pad + 26, mrzY + 24, `500 22px ${FM}`, "rgba(23,23,23,0.76)", "left", "top", 2.2);
    txt(ctx, identity.mrzLine2.slice(0, 40), pad + 26, mrzY + 62, `500 22px ${FM}`, "rgba(23,23,23,0.76)", "left", "top", 2.2);
  }
  if (out) { out.length = 0; out.push(uvRect("portrait", pad, upY, pW + 16, pH + 16, "portrait"), uvRect("mrz", pad, mrzY, mrzW, mrzH, "mrz")); }
}

function renderS01Right(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, activeYear: number | null, out?: UvHitRegion[]) {
  drawPaperBase(ctx, grain, PAPER, "right");
  const padL = 72, cW = W - padL - 112;
  txt(ctx, "12 YEARS, STAMPED", padL, 86, `700 84px ${FD}`, INK);
  ctx.font = `400 32px ${FS}`;
  wrapLines(ctx, data.identity.tagline, cW, 2).forEach((l, i) => txt(ctx, l, padL, 194 + i * 46, `400 32px ${FS}`, "rgba(23,23,23,0.82)"));

  const cols = 4, cellW = (cW - 96) / cols, rad = Math.min(cellW * 0.48, 92);
  if (out) out.length = 0;
  data.yearStamps.slice(0, 12).forEach((st, idx) => {
    const cx = padL + (idx % cols) * (cellW + 32) + cellW / 2, cy = 344 + Math.floor(idx / cols) * (rad * 2 + 52) + rad;
    const tone = STAMP_TONE_STYLES[st.tone], act = activeYear === idx, dr = act ? rad * 1.07 : rad;
    if (out) out.push(uvRect(st.year, cx - rad, cy - rad, rad * 2, rad * 2, "year", { index: idx }));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(act ? 0 : (STAMP_ROTATIONS[idx % STAMP_ROTATIONS.length] * Math.PI) / 180);
    circ(ctx, 0, 0, dr, act ? tone.activeBg : tone.wash, act ? tone.ink : tone.border, act ? 3.8 : 2.6, act ? [9, 4] : [7, 5]);
    ctx.globalAlpha = act ? 0.65 : 0.45; circ(ctx, 0, 0, dr - 9, undefined, act ? tone.ink : tone.border, act ? 2.2 : 1.6);
    ctx.globalAlpha = 1; txt(ctx, st.year, 0, -10, `700 ${act ? 42 : 40}px ${FD}`, tone.ink, "center", "middle");
    ctx.globalAlpha = act ? 1 : 0.86; txt(ctx, st.label, 0, 28, `600 18px ${FM}`, tone.ink, "center", "middle");
    ctx.restore();
  });

  const fY = H - 192, fW = Math.round(cW * 0.68);
  ln(ctx, padL, fY, padL + fW, fY, "rgba(23,23,23,0.14)", 2);
  const st = activeYear !== null ? data.yearStamps[activeYear] ?? null : null;
  if (st) {
    const tone = STAMP_TONE_STYLES[st.tone];
    circ(ctx, padL + 8, fY + 32, 7, tone.ink);
    txt(ctx, st.year, padL + 24, fY + 20, `600 22px ${FM}`, tone.ink);
    const yw = ctx.measureText(st.year).width;
    txt(ctx, "·", padL + 34 + yw, fY + 20, `600 22px ${FM}`, "rgba(23,23,23,0.35)");
    txt(ctx, st.company, padL + 54 + yw, fY + 20, `600 22px ${FN}`, "rgba(23,23,23,0.86)", "left", "top", 0, fW - yw - 58);
    ctx.font = `400 22px ${FN}`;
    wrapLines(ctx, st.detail, fW, 2).forEach((l, i) => txt(ctx, l, padL, fY + 58 + i * 34, `400 22px ${FN}`, "rgba(23,23,23,0.82)"));
  } else {
    txt(ctx, "悬停或点击任意年份印章，查看里程碑", padL, fY + 24, `500 20px ${FM}`, "rgba(23,23,23,0.56)");
    let lx = padL;
    for (const [label, color] of [["PLUS", "#2E418C"], ["红星", "#C54E49"], ["喜马拉雅", "#96721A"], ["PayerMax", "#24755D"]] as const) {
      circ(ctx, lx + 7, fY + 80, 6, color);
      txt(ctx, label, lx + 20, fY + 70, `500 20px ${FM}`, "rgba(23,23,23,0.65)");
      lx += ctx.measureText(label).width + 44;
    }
  }
}

function renderS02Left(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, chId: string | null) {
  drawPaperBase(ctx, grain, CORAL, "left");
  const pad = 72;
  drawBadge(ctx, "№ 02", "CAREER · 十二年四段路", pad, pad, "#1B1917", PAPER, "rgba(27,25,23,0.85)");
  const ch = chId !== null ? data.career.chapters.find((c) => c.id === chId) ?? null : null;
  const digits = ch?.duration.match(/\d+/)?.[0];
  const hero = ch ? (digits ?? "NOW") : String(data.career.totalYears);
  const cap = ch ? (digits ? `years at ${ch.company}.` : `building at ${ch.company}.`) : "years in production.";
  txt(ctx, hero, pad - 12, H * 0.49, `700 ${ch && !digits ? 330 : 470}px ${FD}`, "#1B1917", "left", "middle");
  txt(ctx, cap, pad, H - 134, `400 ${ch ? 58 : 72}px ${FS}`, "#1B1917", "left", "bottom", 0, W - pad * 2);
  txt(ctx, ch ? `${ch.period} · ${ch.role}` : data.career.receiptTagline, pad, H - 76, `500 25px ${FN}`, "rgba(27,25,23,0.78)", "left", "bottom", ch ? 2 : 3.8);
}

function renderS02Right(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, chId: string | null, out?: UvHitRegion[]) {
  drawPaperBase(ctx, grain, CORAL, "right", { dark: true });
  const padL = 72, cW = W - padL - 114;
  ln(ctx, padL, 188, padL + cW, 188, "rgba(27,25,23,0.65)", 2.2);
  txt(ctx, String(data.career.totalCompanies), padL, 334, `300 132px ${FN}`, "#1B1917", "left", "alphabetic");
  txt(ctx, "chapters", padL + cW, 324, `500 38px ${FS}`, "#1B1917", "right", "alphabetic");
  if (out) out.length = 0;
  const chapters = data.career.chapters.slice(0, 4);
  chapters.forEach((ch, idx) => {
    const ry = 434 + idx * 192, act = chId === ch.id;
    if (act) { rBox(ctx, padL - 14, ry + 8, cW + 28, 176, 10, "rgba(27,25,23,0.14)"); ctx.fillStyle = "#1B1917"; ctx.fillRect(padL - 14, ry + 8, 6, 176); }
    ln(ctx, padL, ry, padL + cW, ry, "rgba(27,25,23,0.22)", 2);
    txt(ctx, `0${idx + 1}`, padL + 4, ry + 36, `500 22px ${FM}`, act ? "#1B1917" : "rgba(27,25,23,0.58)");
    txt(ctx, ch.company, padL + 54, ry + 26, `600 36px ${FS}`, "#1B1917", "left", "top", 0, cW - 250);
    txt(ctx, ch.period, padL + cW - 4, ry + 36, `500 23px ${FM}`, "rgba(27,25,23,0.82)", "right");
    txt(ctx, ch.role, padL + 54, ry + 84, `400 26px ${FN}`, "rgba(27,25,23,0.82)", "left", "top", 0, cW - 190);
    txt(ctx, `${ch.duration} →`, padL + cW - 4, ry + 88, `${act ? 700 : 500} 22px ${FM}`, act ? "#1B1917" : "rgba(27,25,23,0.68)", "right");
    txt(ctx, ch.focus, padL + 54, ry + 130, `400 20px ${FN}`, "rgba(27,25,23,0.62)", "left", "top", 0, cW - 60);
    if (out) out.push(uvRect(ch.id, padL - 14, ry, cW + 28, 192, "chapter", { index: idx }));
  });
  ln(ctx, padL, 434 + chapters.length * 192, padL + cW, 434 + chapters.length * 192, "rgba(27,25,23,0.22)", 2);
  txt(ctx, "2014 → 2026", padL, H - 96, `500 22px ${FM}`, "rgba(27,25,23,0.72)", "left", "bottom", 2.2);
  txt(ctx, chId ? "右侧查看明细 →" : "点击查看小票 →", padL + cW, H - 96, `500 22px ${FM}`, "rgba(27,25,23,0.72)", "right", "bottom", 1.5);
}

function drawFlapBtns(ctx: C2D, pad: number, cW: number, y: number, out: UvHitRegion[]) {
  const fW = 128, rW = 166, fX = pad + cW - fW, rX = fX - 12 - rW;
  rBox(ctx, rX, y, rW, 44, 22, "#F5F3EC", "rgba(27,25,23,0.28)", 2);
  txt(ctx, "↻ 重新打印", rX + rW / 2, y + 23, `600 19px ${FM}`, "rgba(27,25,23,0.84)", "center", "middle");
  rBox(ctx, fX, y, fW, 44, 22, "#1B1917");
  txt(ctx, "◀ 收起", fX + fW / 2, y + 23, `600 19px ${FM}`, "#F5F3EC", "center", "middle");
  out.push(uvRect("flap-reprint", rX, y, rW, 44, "flap-reprint"), uvRect("flap-close", fX, y, fW, 44, "flap-toggle"));
}

function renderS02FlapFront(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, chId: string | null, reveal: number, out: UvHitRegion[]) {
  drawPaperBase(ctx, grain, "#ECEAE2", "right", { noPerf: true });
  out.length = 0;
  const pad = 76, cW = W - pad * 2, ratio = clamp(reveal, 0.05, 1), clipping = ratio < 0.999;
  const ch: CareerChapter | null = chId !== null ? data.career.chapters.find((c) => c.id === chId) ?? null : null;

  const startClip = (divY: number) => {
    const ry = divY + Math.max(16, (H - divY - 36) * ratio);
    if (clipping) { ctx.save(); ctx.beginPath(); ctx.rect(0, divY, W, ry - divY); ctx.clip(); }
    return ry;
  };
  const endClip = (ry: number) => {
    if (!clipping) return;
    ctx.restore();
    ctx.fillStyle = "rgba(27,25,23,0.28)"; ctx.fillRect(pad - 16, ry - 2, cW + 32, 3);
    ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.fillRect(pad - 16, ry + 1, cW + 32, 2);
  };

  if (ch) {
    rBox(ctx, pad, pad - 2, 196, 44, 22, "#F5F3EC", "rgba(27,25,23,0.32)", 2.2);
    txt(ctx, "← 返回总览", pad + 98, pad + 21, `600 20px ${FM}`, "#1B1917", "center", "middle");
    out.push(uvRect("flap-back", pad, pad - 2, 196, 44, "flap-back"));
    drawFlapBtns(ctx, pad, cW, pad - 2, out);
    const d1 = pad + 64; ln(ctx, pad, d1, pad + cW, d1, "rgba(27,25,23,0.28)", 2, [8, 6]);
    const ry = startClip(d1);

    const hY = d1 + 28;
    txt(ctx, ch.company, pad, hY, `700 44px ${FS}`, "#1B1917", "left", "top", 0, cW - 140);
    txt(ctx, ch.duration, pad + cW, hY + 12, `700 28px ${FM}`, "rgba(27,25,23,0.8)", "right");
    txt(ctx, `${ch.period}  ·  ${ch.role}`, pad, hY + 62, `500 23px ${FM}`, "rgba(27,25,23,0.66)");
    rBox(ctx, pad, hY + 106, cW, 54, 10, "rgba(27,25,23,0.055)");
    txt(ctx, ch.focus, pad + 18, hY + 134, `500 23px ${FN}`, "rgba(27,25,23,0.82)", "left", "middle", 0, cW - 36);

    const wY = hY + 184; ln(ctx, pad, wY, pad + cW, wY, "rgba(27,25,23,0.24)", 2, [8, 6]);
    txt(ctx, "WORK LOG · 核心履历", pad, wY + 20, `500 20px ${FM}`, "rgba(27,25,23,0.52)", "left", "top", 2.2);
    let cy = wY + 60;
    ch.highlights.slice(0, 3).forEach((item, i) => {
      txt(ctx, `0${i + 1}`, pad, cy + 4, `600 21px ${FM}`, "rgba(27,25,23,0.54)");
      ctx.font = `400 24px ${FN}`;
      const ls = wrapLines(ctx, item, cW - 48, 3);
      ls.forEach((l, li) => txt(ctx, l, pad + 44, cy + li * 36, `400 24px ${FN}`, "rgba(27,25,23,0.86)"));
      cy += ls.length * 36 + 22;
    });

    const sY = Math.max(cy + 8, 868); ln(ctx, pad, sY, pad + cW, sY, "rgba(27,25,23,0.24)", 2, [8, 6]);
    txt(ctx, "STACK · 技术栈", pad, sY + 20, `500 20px ${FM}`, "rgba(27,25,23,0.52)", "left", "top", 2.2);
    let sx = pad, sy = sY + 58; ctx.font = `500 20px ${FM}`;
    for (const tech of ch.stack) {
      const tw = ctx.measureText(tech).width + 26;
      if (sx + tw > pad + cW && sx > pad) { sx = pad; sy += 46; }
      if (sy > 1068) break;
      rBox(ctx, sx, sy, tw, 36, 7, "#F5F3EC", "rgba(27,25,23,0.2)", 1.6);
      txt(ctx, tech, sx + 13, sy + 19, `500 20px ${FM}`, "rgba(27,25,23,0.8)", "left", "middle");
      sx += tw + 12;
    }

    const swD = H - 294; ln(ctx, pad, swD, pad + cW, swD, "rgba(27,25,23,0.28)", 2, [8, 6]);
    const swW = (cW - 14) / 2;
    data.career.chapters.slice(0, 4).forEach((c, idx) => {
      const bx = pad + (idx % 2) * (swW + 14), by = swD + 20 + Math.floor(idx / 2) * 60, cur = c.id === ch.id;
      rBox(ctx, bx, by, swW, 48, 9, cur ? "#1B1917" : "rgba(245,243,236,0.85)", cur ? "#1B1917" : "rgba(27,25,23,0.2)", 1.8);
      txt(ctx, `0${idx + 1}`, bx + 16, by + 25, `600 20px ${FM}`, cur ? "rgba(245,243,236,0.7)" : "rgba(27,25,23,0.55)", "left", "middle");
      txt(ctx, c.company, bx + 54, by + 25, `500 22px ${FN}`, cur ? "#F5F3EC" : "rgba(27,25,23,0.82)", "left", "middle", 0, swW - 68);
      out.push(uvRect(c.id, bx, by, swW, 48, "chapter", { index: idx }));
    });
    const bY = H - 144; ln(ctx, pad, bY - 12, pad + cW, bY - 12, "rgba(27,25,23,0.14)", 2);
    drawBarcode(ctx, pad, bY, cW, 44);
    txt(ctx, `SLIP · ${ch.id.toUpperCase()}`, pad, bY + 56, `500 18px ${FM}`, "rgba(27,25,23,0.56)", "left", "top", 2);
    txt(ctx, "CY-1426", pad + cW, bY + 56, `500 18px ${FM}`, "rgba(27,25,23,0.56)", "right", "top", 2);
    endClip(ry); return;
  }

  txt(ctx, `${data.identity.sinceYear}–${data.identity.currentYear}`, pad, pad + 4, `700 32px ${FM}`, "#1B1917");
  drawFlapBtns(ctx, pad, cW, pad - 2, out);
  txt(ctx, "CAREER RECEIPT · 履历小票", pad, pad + 56, `500 22px ${FM}`, "rgba(27,25,23,0.6)", "left", "top", 2.2);
  const hB = pad + 102; ln(ctx, pad, hB, pad + cW, hB, "rgba(27,25,23,0.28)", 2, [8, 6]);
  const ry = startClip(hB);

  let curY = pad + 134;
  data.career.chapters.slice(0, 4).forEach((c, i) => {
    rBox(ctx, pad - 12, curY - 8, cW + 24, 198, 12, "rgba(27,25,23,0.036)");
    txt(ctx, c.company, pad + 4, curY + 8, `600 32px ${FN}`, "#1B1917", "left", "top", 0, cW - 140);
    txt(ctx, c.duration, pad + cW - 4, curY + 12, `600 25px ${FM}`, "#1B1917", "right");
    txt(ctx, c.role, pad + 4, curY + 56, `500 22px ${FM}`, "rgba(27,25,23,0.64)", "left", "top", 0, cW - 220);
    txt(ctx, c.period, pad + cW - 4, curY + 56, `500 22px ${FM}`, "rgba(27,25,23,0.64)", "right");
    txt(ctx, c.focus, pad + 4, curY + 96, `400 23px ${FN}`, "rgba(27,25,23,0.74)", "left", "top", 0, cW - 110);
    txt(ctx, "明细 →", pad + cW - 4, curY + 99, `600 20px ${FM}`, COBALT, "right");
    let tx = pad + 4; ctx.font = `500 18px ${FM}`;
    for (const tech of c.stack.slice(0, 4)) {
      const tw = ctx.measureText(tech).width + 22;
      if (tx + tw > pad + cW) break;
      rBox(ctx, tx, curY + 140, tw, 32, 6, "#F5F3EC", "rgba(27,25,23,0.18)", 1.5);
      txt(ctx, tech, tx + 11, curY + 147, `500 18px ${FM}`, "rgba(27,25,23,0.76)");
      tx += tw + 10;
    }
    out.push(uvRect(c.id, pad - 12, curY - 8, cW + 24, 198, "chapter", { index: i }));
    curY += 212;
  });

  const tY = H - 284; ln(ctx, pad, tY, pad + cW, tY, "rgba(27,25,23,0.34)", 2, [8, 6]);
  txt(ctx, "合计 TOTAL", pad, tY + 24, `700 28px ${FM}`, "#1B1917");
  txt(ctx, `${data.career.totalYears} 年`, pad + cW, tY + 24, `700 28px ${FM}`, "#1B1917", "right");
  txt(ctx, data.career.receiptTagline, pad, tY + 66, `400 22px ${FN}`, "rgba(27,25,23,0.62)");
  const bY = tY + 124; ln(ctx, pad, bY - 14, pad + cW, bY - 14, "rgba(27,25,23,0.14)", 2);
  drawBarcode(ctx, pad, bY, cW, 54);
  txt(ctx, "CLICK ROW · 展开小票明细", pad, bY + 68, `500 18px ${FM}`, "rgba(27,25,23,0.56)", "left", "top", 2);
  txt(ctx, "CY-1426", pad + cW, bY + 68, `500 18px ${FM}`, "rgba(27,25,23,0.56)", "right", "top", 2);
  endClip(ry);
}

function renderS02FlapBack(ctx: C2D) {
  clipRoundedOuter(ctx, "left");
  ctx.fillStyle = "#17191C"; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 650; i++) {
    circ(ctx, hashQ(i * 1.3, 17.7) * W, hashQ(i * 2.1, 41.3) * H, 1.1 + hashQ(i * 5.3, 23.9) * 1.6, hashQ(i * 3.7, 9.1) > 0.72 ? "rgba(234,119,115,0.24)" : "rgba(241,239,231,0.22)");
  }
  ctx.fillStyle = lGrad(ctx, 0, 0, W, H, [[0, "rgba(255,255,255,0.05)"], [0.45, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,0.3)"]]); ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = lGrad(ctx, W - 44, 0, W, 0, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.55)"]]); ctx.fillRect(W - 44, 0, 44, H);
  txt(ctx, "CAREER", 112, 236, `700 148px ${FD}`, CORAL);
  txt(ctx, "RECEIPT", 112, 374, `700 148px ${FD}`, CORAL);
  txt(ctx, "十二年 · 四段路 · 完整履历", 112, 564, `500 34px ${FS}`, "rgba(241,239,231,0.92)");
  txt(ctx, "2014 — 2026", 112, 630, `500 24px ${FM}`, "rgba(241,239,231,0.46)", "left", "top", 4);
  ctx.save(); ctx.translate(124, H - 178); ctx.rotate((-12 * Math.PI) / 180);
  txt(ctx, "OPENING →", 0, 0, `700 54px ${FC}`, CORAL); ctx.restore();
  ctx.restore();
}

function renderS03Left(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, activeMs: number | null, out?: UvHitRegion[]) {
  const { engineering: eng } = data, pad = 72, cW = W - pad * 2;
  drawPaperBase(ctx, grain, PAPER, "left");
  drawBadge(ctx, "№ 03", "CRAFT · 工程方法", pad, pad, INK, PAPER, "rgba(23,23,23,0.8)");
  txt(ctx, String(eng.flagshipCount), pad - 6, 174, `200 176px ${FN}`, COBALT);
  txt(ctx, "flagship systems shipped.", pad, 366, `400 48px ${FS}`, INK);
  txt(ctx, String(eng.pillarsCount), pad, 492, `700 132px ${FD}`, COBALT);
  txt(ctx, "long-term", pad + 92, 510, `400 38px ${FS}`, INK);
  txt(ctx, "engineering beliefs.", pad + 92, 558, `400 38px ${FS}`, INK);
  ln(ctx, pad + 6, 654, pad + 6, 1078, "rgba(76,91,229,0.34)", 3);

  eng.pillars.slice(0, 3).forEach((p, idx) => {
    const py = 660 + idx * 146;
    txt(ctx, `0${idx + 1}`, pad + 26, py + 4, `600 22px ${FM}`, COBALT);
    txt(ctx, p.title, pad + 68, py, `600 26px ${FN}`, INK);
    ctx.font = `400 23px ${FN}`;
    wrapLines(ctx, p.desc, cW - 36, 2).forEach((l, li) => txt(ctx, l, pad + 26, py + 42 + li * 34, `400 23px ${FN}`, "rgba(23,23,23,0.7)"));
  });

  const tY = H - 246, tH = 112;
  ln(ctx, pad, tY, W, tY, "rgba(23,23,23,0.45)", 2.5, [10, 8]);
  ln(ctx, pad, tY + tH, W, tY + tH, "rgba(23,23,23,0.45)", 2.5, [10, 8]);
  const shown = activeMs !== null && activeMs < 2 ? eng.trackMilestones[activeMs] : null;
  if (shown) {
    txt(ctx, `${shown.year} ${shown.label} · ${shown.sub}`, pad + 14, tY + tH / 2, `500 26px ${FN}`, COBALT, "left", "middle", 0, W - pad - 36);
  } else {
    txt(ctx, "From ops & commerce infrastructure to agent platforms...", pad + 14, tY + tH / 2, `400 28px ${FS}`, "rgba(23,23,23,0.84)", "left", "middle", 0, W - pad - 36);
  }
  if (out) out.length = 0;
  eng.trackMilestones.slice(0, 2).forEach((m, i) => {
    const mx = i === 0 ? pad : pad + Math.round((W - pad) * 0.54), sel = activeMs === i;
    if (sel) circ(ctx, mx, tY + tH, 9, COBALT);
    else ln(ctx, mx, tY + tH, mx, tY + tH + 16, "rgba(23,23,23,0.55)", 2);
    txt(ctx, m.year, mx, tY + tH + 24, `700 23px ${FM}`, sel ? COBALT : INK);
    const yw = ctx.measureText(m.year).width;
    txt(ctx, m.label, mx + yw + 10, tY + tH + 24, `400 22px ${FN}`, sel ? COBALT : "rgba(23,23,23,0.7)");
    if (out) out.push(uvRect(`ms-${i}`, mx - 12, tY + tH - 12, 230, 68, "milestone", { index: i }));
  });
}

function renderS03Right(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, hovStack: number | null, activeMs: number | null, out?: UvHitRegion[]) {
  drawPaperBase(ctx, grain, PAPER, "right");
  const { engineering: eng } = data, padL = 72, padR = 114, cx = padL + (W - padL - padR) / 2, bW = 680, bH = 496;

  ctx.save(); ctx.translate(cx, 442); ctx.rotate((-2.5 * Math.PI) / 180);
  ctx.save(); ctx.shadowColor = "rgba(18,22,38,0.2)"; ctx.shadowBlur = 42; ctx.shadowOffsetY = 22;
  rBox(ctx, -bW / 2, -bH / 2, bW, bH, 18, "#FAF9F4"); ctx.restore();
  rBox(ctx, -bW / 2, -bH / 2, bW, bH, 18, undefined, "rgba(23,23,23,0.12)", 2);
  ctx.save(); rrPath(ctx, -bW / 2, -bH / 2, bW, bH, 18); ctx.clip(); ctx.fillStyle = MINT; ctx.fillRect(-bW / 2, -bH / 2, bW, 96); ctx.restore();
  for (const [px, py] of [[-bW / 2 + 24, -bH / 2 + 24], [bW / 2 - 24, -bH / 2 + 24], [-bW / 2 + 24, bH / 2 - 24], [bW / 2 - 24, bH / 2 - 24]]) circ(ctx, px, py, 7, "rgba(20,32,27,0.22)");
  txt(ctx, eng.bibTitle.toUpperCase(), 0, -bH / 2 + 49, `700 34px ${FD}`, "#14201B", "center", "middle", 2.4);
  txt(ctx, eng.bibMetric, 0, -14, `700 132px ${FD}`, INK, "center", "middle");
  txt(ctx, eng.bibSubtitle.toUpperCase(), 0, 74, `500 22px ${FM}`, "rgba(23,23,23,0.65)", "center", "middle", 2.4);
  ln(ctx, -bW / 2 + 12, 128, bW / 2 - 12, 128, "rgba(23,23,23,0.24)", 2.2, [9, 7]);
  circ(ctx, -bW / 2, 128, 13, PAPER); circ(ctx, bW / 2, 128, 13, PAPER);
  txt(ctx, eng.bibFooter.toUpperCase(), 0, 188, `700 27px ${FM}`, COBALT, "center", "middle", 2.8);
  ctx.restore();

  ctx.font = `500 22px ${FM}`;
  const rows: { tag: string; idx: number; w: number }[][] = [];
  let row: { tag: string; idx: number; w: number }[] = [], rw = 0;
  eng.coreStack.forEach((tag, idx) => {
    const w = ctx.measureText(tag).width + 38;
    if (row.length > 0 && rw + w + 14 > 740) { rows.push(row); row = [{ tag, idx, w }]; rw = w; }
    else { row.push({ tag, idx, w }); rw += (row.length > 1 ? 14 : 0) + w; }
  });
  if (row.length) rows.push(row);
  if (out) out.length = 0;
  rows.forEach((r, ri) => {
    let x = cx - (r.reduce((a, b) => a + b.w, 0) + (r.length - 1) * 14) / 2;
    const y = 768 + ri * 54;
    r.forEach((it) => {
      const h = hovStack === it.idx;
      rBox(ctx, x, y, it.w, 40, 20, h ? COBALT : "rgba(250,249,244,0.92)", h ? COBALT : "rgba(23,23,23,0.2)", 2);
      txt(ctx, it.tag, x + it.w / 2, y + 21, `500 22px ${FM}`, h ? PAPER : "rgba(23,23,23,0.84)", "center", "middle");
      if (out) out.push(uvRect(it.tag, x, y, it.w, 40, "stack", { index: it.idx, projectId: findProjectIdForTag(data, it.tag) ?? "agent-platform" }));
      x += it.w + 14;
    });
  });
  txt(ctx, "CLICK STACK TAG · 翻至对应项目签证 →", cx, 768 + rows.length * 54 + 14, `500 19px ${FM}`, "rgba(23,23,23,0.52)", "center", "top", 1.8);

  const tY = H - 246, tH = 112, tEnd = W - padR - tH / 2;
  ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = "rgba(23,23,23,0.45)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, tY); ctx.lineTo(tEnd, tY); ctx.arc(tEnd, tY + tH / 2, tH / 2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(0, tY + tH); ctx.stroke(); ctx.restore();
  const fX = tEnd - 18, fY = tY - 52;
  ln(ctx, fX + 38, fY, fX + 38, tY + 2, INK, 3);
  ctx.fillStyle = "#FAF9F4"; ctx.fillRect(fX, fY + 2, 36, 26); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(fX, fY + 2, 36, 26);
  ctx.fillStyle = INK;
  for (let fr = 0; fr < 3; fr++) for (let fc = 0; fc < 4; fc++) if ((fr + fc) % 2 === 0) ctx.fillRect(fX + fc * 9, fY + 2 + fr * 8.6, 9, 8.6);
  const shownMs = activeMs !== null && activeMs >= 2 ? eng.trackMilestones[activeMs] : null;
  if (shownMs) {
    txt(ctx, `${shownMs.year} ${shownMs.label} · ${shownMs.sub}`, 52, tY + tH / 2, `500 26px ${FN}`, COBALT, "left", "middle", 0, tEnd - 44);
  } else {
    txt(ctx, "Still shipping production agent systems.", 52, tY + tH / 2, `400 28px ${FS}`, "rgba(23,23,23,0.84)", "left", "middle", 0, tEnd - 44);
  }
  eng.trackMilestones.slice(2, 4).forEach((m, i) => {
    const gi = 2 + i, last = i === 1, mx = last ? W - padR - 14 : 148, sel = activeMs === gi;
    if (sel) circ(ctx, mx, tY + tH, 9, COBALT);
    else ln(ctx, mx, tY + tH, mx, tY + tH + 16, "rgba(23,23,23,0.55)", 2);
    if (last) {
      txt(ctx, m.label, mx, tY + tH + 24, `400 22px ${FN}`, sel ? COBALT : "rgba(23,23,23,0.7)", "right");
      txt(ctx, m.year, mx - ctx.measureText(m.label).width - 10, tY + tH + 24, `700 23px ${FM}`, sel ? COBALT : INK, "right");
      if (out) out.push(uvRect(`ms-${gi}`, mx - 230, tY + tH - 12, 244, 68, "milestone", { index: gi }));
    } else {
      txt(ctx, m.year, mx, tY + tH + 24, `700 23px ${FM}`, sel ? COBALT : INK);
      txt(ctx, m.label, mx + ctx.measureText(m.year).width + 10, tY + tH + 24, `400 22px ${FN}`, sel ? COBALT : "rgba(23,23,23,0.7)");
      if (out) out.push(uvRect(`ms-${gi}`, mx - 12, tY + tH - 12, 230, 68, "milestone", { index: gi }));
    }
  });
}

function renderS04Left(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, activeLayer: number | null, out?: UvHitRegion[]) {
  drawPaperBase(ctx, grain, MUSTARD, "left");
  const pad = 72;
  drawBadge(ctx, "№ 04", "BUILDS · 作品与能力", pad, pad, "#1B1A16", PAPER, "rgba(29,27,22,0.85)");
  txt(ctx, String(data.visas.platformsCount), pad - 6, 138, `700 296px ${FD}`, "#1B1A16");
  txt(ctx, "platforms & domains.", pad, 444, `400 46px ${FS}`, "#1E1C17");
  txt(ctx, "全链路系统交付", pad, 504, `400 46px ${FS}`, "rgba(30,28,23,0.9)");

  const layers = data.visas.platformLayers.slice(0, 4), isoY = 620, sc = (W - pad * 2) / 384;
  if (out) out.length = 0;
  const poly = (pts: [number, number][], fill: string, stroke: string, lw: number) => {
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
  };
  ctx.save(); ctx.translate(pad, isoY); ctx.scale(sc, sc);
  for (let rev = 0; rev < layers.length; rev++) {
    const i = layers.length - 1 - rev, l = layers[i], act = activeLayer === i;
    const y = 36 + i * 29 + (activeLayer === null ? 0 : act ? -10 : i < activeLayer ? -4 : 9);
    const f = LAYER_FILLS[i % LAYER_FILLS.length];
    if (i === layers.length - 1 || act) { ctx.save(); ctx.shadowColor = act ? "rgba(76,91,229,0.28)" : "rgba(110,90,20,0.24)"; ctx.shadowBlur = act ? 10 : 7; ctx.shadowOffsetY = act ? 6 : 4; }
    poly([[10, y + 22], [106, y + 22], [106, y + 28], [10, y + 28]], f.left, act ? COBALT : "#3B3629", act ? 1.15 : 0.8);
    poly([[106, y + 22], [162, y], [162, y + 6], [106, y + 28]], f.right, act ? COBALT : "#3B3629", act ? 1.15 : 0.8);
    poly([[10, y + 22], [66, y], [162, y], [106, y + 22]], act ? "#FFFFFF" : f.top, act ? COBALT : "#2E2A20", act ? 1.35 : 0.9);
    if (i === layers.length - 1 || act) ctx.restore();
    txt(ctx, `0${i + 1}`, 60, y + 14, `600 7.5px ${FM}`, act ? COBALT : "rgba(75,70,57,0.72)", "left", "alphabetic");
    ln(ctx, 164, y + 4, 178, y + 4, act ? COBALT : "rgba(30,28,23,0.48)", act ? 1.25 : 0.8);
    circ(ctx, 178, y + 4, act ? 2.2 : 1.6, act ? COBALT : "rgba(27,26,22,0.65)");
    txt(ctx, l.label, 185, y + 4, `700 9.4px ${FM}`, act ? "#11100C" : "#1B1A16", "left", "alphabetic");
    txt(ctx, l.sub, 185, y + 15.5, `400 7.5px ${FN}`, act ? "#1B1A16" : "rgba(59,53,36,0.88)", "left", "alphabetic");
    if (out) out.push(uvRect(l.label, pad + 8 * sc, isoY + (36 + i * 29 - 4) * sc, 370 * sc, 28 * sc, "layer", { index: i }));
  }
  ctx.restore();
  txt(ctx, data.visas.footnoteMetric, pad, H - 168, `700 92px ${FD}`, "#1B1A16");
  ctx.font = `400 28px ${FS}`;
  wrapLines(ctx, data.visas.footnoteText, W - pad * 2 - 96, 2).forEach((l, i) => txt(ctx, l, pad + 92, H - 154 + i * 40, `400 28px ${FS}`, "#1F1D17"));
}

function drawScallopedStamp(ctx: C2D, p: ProjectDossier, x: number, y: number, w: number, h: number, st: { hov: boolean; lHi: boolean; lDim: boolean }) {
  const pal = VISA_PALETTE[p.visaTone], hi = st.hov || st.lHi;
  ctx.save();
  if (st.lDim) ctx.globalAlpha = 0.56;
  if (hi) { ctx.save(); ctx.shadowColor = st.lHi ? "rgba(76,91,229,0.28)" : "rgba(27,26,22,0.22)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; ctx.fillStyle = pal.bg; ctx.fillRect(x, y, w, h); ctx.restore(); }
  else { ctx.fillStyle = pal.bg; ctx.fillRect(x, y, w, h); }
  for (let px = x + 12; px < x + w; px += 24) { circ(ctx, px, y, 7.2, PAPER); circ(ctx, px, y + h, 7.2, PAPER); }
  for (let py = y + 12; py < y + h; py += 24) { circ(ctx, x, py, 7.2, PAPER); circ(ctx, x + w, py, 7.2, PAPER); }
  ctx.strokeStyle = st.lHi ? COBALT : hi ? pal.ink : pal.ring; ctx.lineWidth = st.lHi ? 4.2 : hi ? 3.6 : 2.2;
  ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);

  const ix = x + 30, iw = w - 60;
  txt(ctx, `VISA · ${p.visaCode}`, ix, y + 30, `500 18px ${FM}`, pal.muted, "left", "top", 1.5);
  ctx.globalAlpha = st.lDim ? 0.5 : hi ? 1 : 0.55;
  txt(ctx, "↗", x + w - 28, y + 26, `700 24px ${FM}`, st.lHi ? COBALT : pal.ink, "right");
  ctx.globalAlpha = st.lDim ? 0.56 : 1;

  const title = p.visaTitle.toUpperCase(); let sz = 44;
  ctx.font = `700 ${sz}px ${FD}`;
  while (sz > 30 && ctx.measureText(title).width > iw) { sz -= 2; ctx.font = `700 ${sz}px ${FD}`; }
  const tLines = ctx.measureText(title).width <= iw ? [title] : wrapLines(ctx, title, iw, 2), lh = Math.round(sz * 1.1);
  const tY = y + h * 0.44 - (tLines.length * lh) / 2;
  tLines.forEach((l, i) => txt(ctx, l, ix, tY + i * lh, `700 ${sz}px ${FD}`, pal.ink));
  txt(ctx, `${p.org} · ${p.period}`, ix, tY + tLines.length * lh + 10, `500 17px ${FM}`, pal.muted, "left", "top", 0, iw);
  ctx.font = `500 18px ${FM}`;
  const sLines = wrapLines(ctx, p.visaSubtitle, iw, 2);
  sLines.forEach((l, i) => txt(ctx, l, ix, y + h - 32 - sLines.length * 25 + i * 25, `500 18px ${FM}`, pal.muted));
  ctx.restore();
}

function renderS04Right(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, hovId: string | null, actId: string | null, hlLayer: number | null, out: UvHitRegion[]) {
  drawPaperBase(ctx, grain, PAPER, "right"); out.length = 0;
  const active = actId !== null ? data.visas.projects.find((p) => p.id === actId) ?? null : null;
  if (active) {
    const padL = 72, cW = W - padL - 118, pal = VISA_PALETTE[active.visaTone];
    ctx.font = `600 19px ${FM}`;
    const bLabel = `VISA · ${active.visaCode}`, bW = ctx.measureText(bLabel).width + 36;
    rBox(ctx, padL, 74, bW, 44, 22, pal.bg, pal.ring, 2);
    txt(ctx, bLabel, padL + bW / 2, 97, `600 19px ${FM}`, pal.ink, "center", "middle", 1.4);
    const bkX = padL + cW - 186, bkH = hovId === "visa-back";
    rBox(ctx, bkX, 74, 186, 44, 22, bkH ? "#1A1D21" : "#FAF7F0", bkH ? "#1A1D21" : "rgba(26,29,33,0.28)", 2);
    txt(ctx, "← 全部签证", bkX + 93, 97, `600 19px ${FM}`, bkH ? PAPER : "#1A1D21", "center", "middle");
    out.push(uvRect("visa-back", bkX, 74, 186, 44, "visa-back"));

    txt(ctx, `${active.org.toUpperCase()} · ${active.period}`, padL, 142, `500 20px ${FM}`, "#5E5B52", "left", "top", 1.6);
    txt(ctx, active.name, padL, 178, `600 44px ${FS}`, INK, "left", "top", 0, cW);
    ctx.font = `400 23px ${FN}`;
    const tLines = wrapLines(ctx, active.tagline, cW, 2);
    tLines.forEach((l, i) => txt(ctx, l, padL, 240 + i * 33, `400 23px ${FN}`, "#48453D"));

    const sumTop = 258 + tLines.length * 33;
    ctx.font = `400 22px ${FN}`;
    const sLines = wrapLines(ctx, active.summary, cW - 44, 4), sumH = sLines.length * 33 + 34;
    rBox(ctx, padL, sumTop, cW, sumH, 12, "#FAF7F0", "#DFD9CB", 2);
    sLines.forEach((l, i) => txt(ctx, l, padL + 22, sumTop + 17 + i * 33, `400 22px ${FN}`, "#2B2924"));

    const hlY = sumTop + sumH + 28;
    txt(ctx, "KEY HIGHLIGHTS · 架构与交付亮点", padL, hlY, `600 18px ${FM}`, "#68645A", "left", "top", 2);
    let cy = hlY + 38;
    active.highlights.slice(0, 3).forEach((item) => {
      circ(ctx, padL + 13, cy + 15, 13, pal.bg, pal.ring, 1.6);
      txt(ctx, "✓", padL + 13, cy + 16, `700 16px ${FM}`, pal.ink, "center", "middle");
      ctx.font = `400 22px ${FN}`;
      const ls = wrapLines(ctx, item, cW - 42, 3);
      ls.forEach((l, li) => txt(ctx, l, padL + 40, cy + li * 33, `400 22px ${FN}`, "#25231F"));
      cy += ls.length * 33 + 18;
    });

    txt(ctx, "TECH STACK · 技术栈", padL, cy + 10, `600 18px ${FM}`, "#68645A", "left", "top", 2);
    let sx = padL, sy = cy + 44; ctx.font = `500 19px ${FM}`;
    for (const tech of active.stack) {
      const tw = ctx.measureText(tech).width + 28;
      if (sx + tw > padL + cW - 60 && sx > padL) { sx = padL; sy += 44; }
      if (sy > 1165) break;
      rBox(ctx, sx, sy, tw, 35, 8, "#FAF7F0", "#D5CFC0", 1.6);
      txt(ctx, tech, sx + 14, sy + 18, `500 19px ${FM}`, "#2A2823", "left", "middle");
      sx += tw + 10;
    }
    if (active.link) {
      const lTxt = `${active.link.label} ↗`, lId = `link-${active.id}`;
      ctx.font = `600 20px ${FM}`;
      const lW = Math.min(cW, ctx.measureText(lTxt).width + 48);
      rBox(ctx, padL, sy + 54, lW, 46, 23, hovId === lId ? COBALT : "#1A1D21");
      txt(ctx, lTxt, padL + lW / 2, sy + 78, `600 20px ${FM}`, PAPER, "center", "middle");
      out.push(uvRect(lId, padL, sy + 54, lW, 46, "link", { url: active.link.url }));
    }

    ln(ctx, padL, H - 166, padL + cW, H - 166, "rgba(26,29,33,0.14)", 2);
    const projs = data.visas.projects.slice(0, 4), pW = (cW - 12 * (projs.length - 1)) / projs.length;
    projs.forEach((p, idx) => {
      const px = padL + idx * (pW + 12), pp = VISA_PALETTE[p.visaTone], cur = p.id === active.id, hov = hovId === p.id && !cur;
      rBox(ctx, px, H - 142, pW, 66, 10, cur ? "#1A1D21" : hov ? pp.bg : "#FAF7F0", cur ? "#1A1D21" : hov ? pp.ink : "#D4CEC0", cur || hov ? 2.2 : 1.6);
      txt(ctx, p.visaCode, px + pW / 2, H - 121, `500 14px ${FM}`, cur ? "rgba(241,239,231,0.72)" : pp.muted, "center", "middle");
      txt(ctx, p.visaTitle.toUpperCase(), px + pW / 2, H - 96, `700 18px ${FD}`, cur ? PAPER : pp.ink, "center", "middle", 0, pW - 14);
      out.push(uvRect(p.id, px, H - 142, pW, 66, "visa", { index: idx, projectId: p.id }));
    });
    return;
  }

  const padL = 72, cW = W - padL - 110, fY = 248, fH = H - fY - 82;
  txt(ctx, "Project Visas Collected", padL, 84, `400 62px ${FS}`, "#1A1916");
  txt(ctx, "核心代表项目签证 · 点击展开项目档案", padL, 166, `500 20px ${FM}`, "#4E4C44", "left", "top", 2.2);
  rBox(ctx, padL, fY, cW, fH, 10, undefined, "#C7C2B5", 2.4, [10, 8]);
  const sW = (cW - 116) / 2, sH = (fH - 206) / 2;
  const matchIds = hlLayer !== null ? LAYER_PROJECTS[hlLayer] ?? null : null;
  data.visas.projects.slice(0, 4).forEach((p, i) => {
    const sx = padL + 42 + (i % 2) * (sW + 32), sy = fY + 48 + Math.floor(i / 2) * (sH + 32);
    const lHi = matchIds !== null && matchIds.includes(p.id);
    drawScallopedStamp(ctx, p, sx, sy, sW, sH, { hov: hovId === p.id, lHi, lDim: matchIds !== null && !lHi });
    out.push(uvRect(p.id, sx, sy, sW, sH, "visa", { index: i, projectId: p.id }));
  });
  txt(ctx, "点击任意签证章，在当前页展开完整项目档案。", padL + cW / 2, fY + fH - 36, `400 25px ${FS}`, "#3A3832", "center", "bottom");
}

function renderS05Left(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, actTopic: number | null, out?: UvHitRegion[]) {
  clipRoundedOuter(ctx, "left");
  ctx.fillStyle = lGrad(ctx, 0, 0, W * 0.3, H, [[0, "#4F5EE8"], [1, "#4452D6"]]); ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rGrad(ctx, W * 0.28, H * 0.18, 20, W * 0.28, H * 0.18, W * 0.65, [[0, "rgba(116,132,255,0.3)"], [1, "rgba(76,91,229,0)"]]); ctx.fillRect(0, 0, W, H);
  const pat = ctx.createPattern(grain, "repeat");
  if (pat) { ctx.save(); ctx.globalCompositeOperation = "soft-light"; ctx.globalAlpha = 0.28; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  const sw = Math.round(W * 0.068);
  ctx.fillStyle = lGrad(ctx, W - sw, 0, W, 0, [[0, "rgba(12,16,46,0)"], [1, "rgba(12,16,46,0.26)"]]); ctx.fillRect(W - sw, 0, sw, H);

  const pad = 72, cx = W * 0.5, dialCy = 844;
  drawBadge(ctx, "№ 05", "SIGNAL · 持续输入与开源", pad, pad, PAPER, COBALT, "rgba(255,255,255,0.9)");
  txt(ctx, "Signal concentrated in", pad, 162, `400 32px ${FS}`, "rgba(255,255,255,0.86)");
  txt(ctx, data.signal.headlineTop, pad, 212, `400 112px ${FS}`, "#FFFFFF");
  txt(ctx, data.signal.headlineAccent, pad, 326, `400 112px ${FS}`, MUSTARD);

  const slices = data.signal.topicSlices, owners = allocateDialSegments(slices, 24), step = 15;
  const toRad = (d: number) => ((d - 90) * Math.PI) / 180;
  if (out) out.length = 0;
  for (let i = 0; i < 24; i++) {
    const si = owners[i] ?? 0, pri = si === 0, sec = si === 1, foc = actTopic === si;
    const sA = toRad(128 + i * step + 1.4), eA = toRad(128 + (i + 1) * step - 1.4);
    const rO = foc ? 264 : pri ? 252 : sec ? 224 : 192;
    ctx.save(); ctx.globalAlpha = actTopic !== null && !foc ? 0.35 : 1;
    ctx.beginPath(); ctx.arc(cx, dialCy, rO, sA, eA, false); ctx.arc(cx, dialCy, 152, eA, sA, true); ctx.closePath();
    ctx.fillStyle = pri ? MUSTARD : foc ? "#FFFFFF" : sec ? "rgba(218,224,255,0.48)" : "rgba(218,224,255,0.24)";
    ctx.fill(); ctx.restore();
    if (out && slices[si]) {
      const mA = (sA + eA) * 0.5, mR = (152 + Math.max(rO, 210)) * 0.5;
      out.push(uvRect(`dial-${i}-${slices[si].label}`, cx + Math.cos(mA) * mR - 24, dialCy + Math.sin(mA) * mR - 24, 48, 48, "topic", { index: si }));
    }
  }
  ln(ctx, cx, dialCy - 294, cx, dialCy - 268, "rgba(255,255,255,0.58)", 3);
  ln(ctx, cx, dialCy + 268, cx, dialCy + 294, "rgba(255,255,255,0.58)", 3);
  ln(ctx, cx - 294, dialCy, cx - 268, dialCy, "rgba(255,255,255,0.58)", 3);
  ln(ctx, cx + 268, dialCy, cx + 294, dialCy, "rgba(255,255,255,0.58)", 3);
  txt(ctx, "0°", cx, dialCy - 314, `500 20px ${FM}`, "rgba(255,255,255,0.66)", "center", "middle", 1.2);
  txt(ctx, "180°", cx, dialCy + 318, `500 20px ${FM}`, "rgba(255,255,255,0.66)", "center", "middle", 1.2);
  txt(ctx, "270°", cx - 332, dialCy, `500 20px ${FM}`, "rgba(255,255,255,0.66)", "center", "middle", 1.2);
  txt(ctx, "90°", cx + 330, dialCy, `500 20px ${FM}`, "rgba(255,255,255,0.66)", "center", "middle", 1.2);
  circ(ctx, cx, dialCy, 134, undefined, "rgba(255,255,255,0.2)", 2.4, [6, 9]);

  const aS = actTopic !== null ? slices[actTopic] ?? null : null, tot = Math.max(data.signal.totalCurations, 1);
  txt(ctx, (aS ? aS.label : data.signal.peakLabel).toUpperCase(), cx, dialCy - 52, `500 26px ${FM}`, "rgba(255,255,255,0.9)", "center", "middle", 2.2);
  txt(ctx, aS ? `${Math.round((aS.value / tot) * 100)}%` : data.signal.peakValue, cx, dialCy + 8, `700 84px ${FD}`, MUSTARD, "center", "middle");
  txt(ctx, aS ? `${aS.value.toLocaleString()} / ${tot.toLocaleString()} 篇` : `占 ${tot.toLocaleString()} 篇（多标签）`, cx, dialCy + 64, `400 20px ${FM}`, "rgba(255,255,255,0.74)", "center", "middle");

  ctx.font = `500 20px ${FN}`;
  const pills = slices.map((s, idx) => {
    const pct = `${Math.round((s.value / tot) * 100)}%`;
    return { idx, label: s.label, pct, dot: idx === 0 ? MUSTARD : s.color || "#C7CEFF", w: ctx.measureText(`${s.label} ${pct}`).width + 56 };
  });
  [pills.slice(0, 3), pills.slice(3)].forEach((row, ri) => {
    let x = cx - (row.reduce((a, b) => a + b.w, 0) + (row.length - 1) * 16) / 2;
    const y = H - 196 + ri * 52;
    row.forEach((it) => {
      const f = actTopic === it.idx;
      rBox(ctx, x, y, it.w, 40, 20, f ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.08)", f ? "rgba(255,255,255,0.65)" : undefined, 2);
      circ(ctx, x + 18, y + 20, 5.5, it.dot);
      txt(ctx, it.label, x + 31, y + 21, `500 20px ${FN}`, "#FFFFFF", "left", "middle");
      txt(ctx, it.pct, x + 40 + ctx.measureText(it.label).width, y + 21, `600 19px ${FM}`, MUSTARD, "left", "middle");
      if (out) out.push(uvRect(it.label, x, y, it.w, 40, "topic", { index: it.idx }));
      x += it.w + 16;
    });
  });
  txt(ctx, "MULTI-TAG COVERAGE · 标签可重叠", cx, H - 72, `500 16px ${FM}`, "rgba(255,255,255,0.56)", "center", "middle", 2.2);
  ctx.restore();
}

function renderS05Right(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, actBar: number | null, out?: UvHitRegion[]) {
  drawPaperBase(ctx, grain, PAPER, "right");
  const padL = 72, cW = W - padL - 104, { signal } = data;
  txt(ctx, "Curated engineering", padL, 96, `400 42px ${FS}`, "#1D1C18");
  txt(ctx, "signal", padL, 146, `400 42px ${FS}`, "#1D1C18");
  txt(ctx, signal.totalCurations.toLocaleString(), padL - 4, 212, `700 166px ${FD}`, COBALT);
  txt(ctx, "items archived.", padL, 396, `400 42px ${FS}`, "#1D1C18");

  txt(ctx, `ARCHIVE LEDGER · ${signal.newsSources} SOURCES`, padL, 556, `500 20px ${FM}`, "#4E4C44", "left", "top", 2.2);
  ctx.fillStyle = "rgba(234,230,218,0.7)"; ctx.fillRect(padL, 594, cW, 112);
  ctx.strokeStyle = "rgba(44,42,37,0.4)"; ctx.lineWidth = 2; ctx.strokeRect(padL, 594, cW, 112);
  const nStr = String(signal.featuredNews);
  txt(ctx, nStr, padL + 22, 616, `600 23px ${FM}`, COBALT);
  txt(ctx, ` / ${signal.totalNewsScanned.toLocaleString()} 精选 AI 资讯`, padL + 22 + ctx.measureText(nStr).width, 616, `400 22px ${FM}`, "#23211C");
  txt(ctx, `${signal.designSaves} 设计收藏  ·  ${signal.ossReposCount} 开源精读`, padL + 22, 658, `400 22px ${FM}`, "#23211C");

  if (out) out.length = 0;
  const ossY = 730;
  txt(ctx, "OSS PICKS", padL, ossY + 20, `600 17px ${FM}`, "#5E5B52", "left", "middle", 1.4);
  let rx = padL + 118; ctx.font = `500 17px ${FM}`;
  for (const repo of signal.featuredRepos.slice(0, 4)) {
    const cw = Math.ceil(ctx.measureText(`${repo.name} ↗`).width) + 26;
    if (rx + cw > padL + cW) break;
    rBox(ctx, rx, ossY, cw, 38, 7, "#FAF7F0", "rgba(44,42,37,0.3)", 1.6);
    txt(ctx, repo.name, rx + 13, ossY + 20, `500 17px ${FM}`, "#1F1D18", "left", "middle");
    txt(ctx, "↗", rx + 13 + ctx.measureText(`${repo.name} `).width, ossY + 20, `500 17px ${FM}`, COBALT, "left", "middle");
    if (out) out.push(uvRect(repo.name, rx, ossY, cw, 38, "link", { url: repo.url }));
    rx += cw + 11;
  }

  txt(ctx, "TOP ENGINEERING DOMAINS", padL, 824, `500 20px ${FM}`, "#4E4C44", "left", "top", 2.2);
  const bars = signal.bars.slice(0, 7), maxC = Math.max(...bars.map((b) => b.count), 1);
  const peakIdx = Math.max(0, bars.findIndex((b) => b.highlight));
  const shown = (actBar !== null ? bars[actBar] : bars[peakIdx]) ?? null;
  if (shown) txt(ctx, `${shown.label} · ${shown.count.toLocaleString()} 篇`, padL + cW, 824, `500 20px ${FM}`, COBALT, "right", "top", 1.2);

  const baseY = H - 148, maxH = 384, bGap = 24, bW = (cW - bGap * (bars.length - 1)) / bars.length;
  bars.forEach((bar, i) => {
    const ratio = bar.count / maxC, bh = Math.max(54, Math.round(ratio * maxH)), bx = padL + i * (bW + bGap), by = baseY - bh;
    const hov = actBar === i, act = hov || (actBar === null && i === peakIdx);
    ctx.fillStyle = hov ? "#3B4CE0" : act ? COBALT : ratio > 0.45 ? "#C8CDF0" : "#B9BEDF";
    ctx.fillRect(bx, by, bW, bh);
    if (hov) { ctx.strokeStyle = "#2A38B8"; ctx.lineWidth = 3; ctx.strokeRect(bx + 1.5, by + 1.5, bW - 3, bh - 3); }
    txt(ctx, String(bar.count), bx + bW / 2, by - 12, `${act ? 700 : 500} ${hov ? 22 : 19}px ${FM}`, act ? COBALT : "rgba(78,76,68,0.72)", "center", "bottom");
    txt(ctx, bar.shortLabel.toUpperCase(), bx + bW / 2, baseY + 18, `${act ? 700 : 500} 21px ${FM}`, act ? COBALT : "#4E4C44", "center");
    if (out) out.push(uvRect(bar.shortLabel, bx - bGap * 0.35, baseY - maxH - 36, bW + bGap * 0.7, maxH + 90, "bar", { index: i }));
  });
  ln(ctx, padL, baseY, padL + cW, baseY, "rgba(43,41,36,0.48)", 2.4);
}

function renderS06Left(ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, hovId: string | null, out?: UvHitRegion[]) {
  drawPaperBase(ctx, grain, PAPER, "left");
  const pad = 72, cW = W - pad * 2;
  drawBadge(ctx, "№ 06", "EXIT 2026 · 入口与戳记", pad, pad, "#1B1A16", PAPER, "#4E4C44");
  txt(ctx, "Explore my work,", pad, 166, `400 62px ${FS}`, "#1A1916");
  txt(ctx, "across the web.", pad, 238, `400 62px ${FS}`, "#1A1916");
  if (out) out.length = 0;
  data.links.rows.forEach((row, i) => {
    const ry = 376 + i * 232, pill = PILL_STYLES[row.pillTone], hov = hovId === row.id;
    if (hov) rBox(ctx, pad - 14, ry + 6, cW + 28, 220, 10, "rgba(231,227,215,0.65)");
    ln(ctx, pad, ry, pad + cW, ry, "#C9C4B7", 2.2);
    const pTxt = `${row.pillLabel} ↗`; ctx.font = `600 22px ${FM}`;
    const pW = ctx.measureText(pTxt).width + 44, pX = pad + cW - pW + (hov ? 6 : 0);
    rBox(ctx, pX, ry + 48, pW, 48, 24, pill.bg, hov ? "rgba(26,25,22,0.35)" : undefined, 2.5);
    txt(ctx, pTxt, pX + pW / 2, ry + 73, `600 22px ${FM}`, pill.text, "center", "middle");
    txt(ctx, row.metric, pad, ry + 114, `500 94px ${FD}`, "#1B1A17", "left", "alphabetic");
    const mw = ctx.measureText(row.metric).width;
    txt(ctx, row.title, pad + mw + 26, ry + 98, `600 29px ${FN}`, hov ? "#11100E" : "#2A2823", "left", "alphabetic", 0, pX - (pad + mw + 44));
    txt(ctx, row.subtitle, pad, ry + 148, `400 22px ${FM}`, "#5D5A52", "left", "top", 0, cW);
    if (out) out.push(uvRect(row.id, pad - 14, ry, cW + 28, 232, "link", { url: row.url, index: i }));
  });
}

function renderS06Right(
  ctx: C2D, data: ResumeData, grain: HTMLCanvasElement, stamps: VisitorStamp[],
  hovZone: boolean, hovClear: boolean, out?: UvHitRegion[],
) {
  drawPaperBase(ctx, grain, PAPER, "right");
  const padL = 72, cW = W - padL - 110;
  txt(ctx, data.links.closingTop.toUpperCase(), padL, 74, `700 144px ${FD}`, "#C84B55");
  txt(ctx, data.links.closingBottom.toUpperCase(), padL, 214, `700 144px ${FD}`, "#C84B55");
  ln(ctx, padL, 408, padL + cW, 408, "#C4BFB2", 2.4);
  ctx.font = `400 30px ${FS}`;
  wrapLines(ctx, data.links.nowNote, cW, 5).forEach((l, i) => txt(ctx, l, padL, 450 + i * 50, `400 30px ${FS}`, "#2F2D27"));

  const zTop = 650, zH = 410;
  if (out) { out.length = 0; }
  if (stamps.length > 0) {
    const d = new Date(), dateStr = `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
    for (const s of stamps) {
      const def = COLLECTIBLE_STAMPS[((s.variant % 4) + 4) % 4];
      const dx = clamp(s.u * W, padL + 165, padL + cW - 165), dy = clamp((1 - s.v) * H, zTop + 58, zTop + zH - 58);
      ctx.save(); ctx.translate(dx, dy); ctx.rotate((s.angle * Math.PI) / 180);
      rBox(ctx, -168, -50, 336, 100, 10, def.bg, def.color, 3.8);
      ctx.save(); ctx.globalAlpha = 0.45; rBox(ctx, -159, -41, 318, 82, 6, undefined, def.color, 1.8); ctx.restore();
      txt(ctx, s.variant % 4 === 0 ? `${def.top} · ${dateStr}` : def.top, 0, -18, `500 16px ${FM}`, def.color, "center", "middle", 2.6);
      txt(ctx, def.main, 0, 18, `700 40px ${FD}`, def.color, "center", "middle", 2.4);
      ctx.restore();
    }
    if (stamps.length >= 2) {
      const cw = 136, ch = 36, cx = padL + cW - cw, cy = zTop - 44;
      rBox(ctx, cx, cy, cw, ch, 8, hovClear ? "#1B1A16" : "#E7E2D5", hovClear ? "#1B1A16" : "rgba(26,25,23,0.22)", 1.6);
      txt(ctx, `清除 (${stamps.length})`, cx + cw / 2, cy + ch / 2 + 1, `500 18px ${FM}`, hovClear ? "#F1EFE7" : "#4A463C", "center", "middle");
      if (out) out.push(uvRect("stamp-clear", cx, cy, cw, ch, "stamp-clear"));
    }
  } else {
    rBox(ctx, padL + cW / 2 - 270, zTop + zH / 2 - 34, 540, 68, 34, hovZone ? "rgba(51,67,131,0.06)" : "rgba(255,255,255,0.25)", hovZone ? "rgba(51,67,131,0.72)" : "#B7B2A3", 2.4, [8, 6]);
    txt(ctx, "+ 点击此处盖章留念 · STAMP PASS", padL + cW / 2, zTop + zH / 2 + 1, `500 22px ${FM}`, hovZone ? "#334383" : "#7D786C", "center", "middle", 2.2);
  }
  if (out) out.push(uvRect("visitor-stamp", padL, zTop, cW, zH, "stamp-zone"));

  ctx.save(); ctx.translate(padL + 230, H - 196); ctx.rotate((-5.5 * Math.PI) / 180);
  rBox(ctx, -223, -93, 446, 186, 10, undefined, "rgba(26,25,23,0.92)", 4.5);
  rBox(ctx, -215, -85, 430, 170, 5, undefined, "rgba(26,25,23,0.76)", 2.2);
  txt(ctx, data.links.stampTop.toUpperCase(), 0, -52, `500 18px ${FM}`, "rgba(26,25,23,0.92)", "center", "middle", 2.2);
  txt(ctx, data.links.stampMain.toUpperCase(), 0, 2, `700 62px ${FD}`, "rgba(26,25,23,0.92)", "center", "middle");
  txt(ctx, data.links.stampSub.toUpperCase(), 0, 56, `500 17px ${FM}`, "rgba(26,25,23,0.92)", "center", "middle", 1.8);
  ctx.restore();
}

function renderHelloFront(ctx: C2D, roleIdx: number) {
  const w = 640, h = 410, r = Math.round(h * 0.12), i = ((roleIdx % HELLO_SUBLABELS.length) + HELLO_SUBLABELS.length) % HELLO_SUBLABELS.length;
  ctx.clearRect(0, 0, w, h);
  rBox(ctx, 4, 4, w - 8, h - 8, r, "#FCFBF7", "rgba(130,126,114,0.22)", 2);
  rBox(ctx, 18, 18, w - 36, h - 36, Math.round(r * 0.75), "#D95D60", "#C84D51", 3);
  txt(ctx, "HELLO", w / 2, 28, `700 72px ${FD}`, "#FDFBF7", "center", "top", 4);
  txt(ctx, "my name is", w / 2, 106, `400 26px ${FS}`, "rgba(253,251,247,0.95)", "center");
  rBox(ctx, 42, 148, w - 84, 186, 16, "#FBF9F4");
  ctx.save(); ctx.translate(w / 2, 234); ctx.rotate((-2 * Math.PI) / 180);
  txt(ctx, "陈远", 0, 0, `700 84px ${FC}`, "#1A1C1E", "center", "middle"); ctx.restore();
  txt(ctx, HELLO_SUBLABELS[i], w / 2, 316, `500 22px ${FM}`, "#5B6066", "center", "bottom", 1.4);
  txt(ctx, HELLO_ROLES[i], w / 2, h - 42, `500 18px ${FM}`, "rgba(253,236,235,0.92)", "center", "middle", 2.2);
}

function renderHelloBack(ctx: C2D) {
  const w = 640, h = 410;
  ctx.clearRect(0, 0, w, h);
  rBox(ctx, 4, 4, w - 8, h - 8, Math.round(h * 0.12), lGrad(ctx, 0, 0, w, h, [[0, "#F5F3EC"], [1, "#EAE7DE"]]), "rgba(130,126,114,0.28)", 3);
}

const MASCOT_SHAPES = [
  "M 24 24 L 156 16 L 160 48 L 28 56 Z", "M 142 74 L 166 64 L 152 94 Z",
  "M 34 86 L 14 98 L 34 112 Z", "M 24 150 L 154 160 L 148 190 L 18 180 Z",
].map((d) => new Path2D(d));

function drawMascotSil(ctx: C2D, fill: string) {
  ctx.fillStyle = ctx.strokeStyle = fill; ctx.lineWidth = 16; ctx.lineJoin = ctx.lineCap = "round";
  MASCOT_SHAPES.forEach((p) => { ctx.stroke(p); ctx.fill(p); });
  ctx.beginPath(); ctx.arc(90, 102, 56, 0, TAU); ctx.stroke(); ctx.fill();
}

function drawMascotPair() {
  const w = 512, h = 586, sx = w / 180, sy = h / 206;
  const f = surf(w, h), ctx = f.ctx;
  ctx.save(); ctx.scale(sx, sy);
  drawMascotSil(ctx, "#FAF8F3");
  circ(ctx, 90, 102, 63, undefined, "rgba(40,46,56,0.14)", 1.2);

  ctx.save(); ctx.translate(90, 36); ctx.rotate((-4 * Math.PI) / 180); ctx.translate(-90, -36);
  rBox(ctx, 24, 18, 132, 30, 6, "#1E2430"); rBox(ctx, 28, 22, 124, 22, 4, MUSTARD);
  txt(ctx, "12 YRS · CRAFT", 90, 33.5, `700 12.5px ${FD}`, "#1B1F26", "center", "middle", 0.9); ctx.restore();

  circ(ctx, 90, 102, 52, "#2A3778"); circ(ctx, 90, 102, 46, undefined, MUSTARD, 2, [3, 4]);
  const cloud = new Path2D("M 48 122 C 48 111, 61 108, 67 115 C 73 105, 92 104, 98 113 C 106 106, 124 110, 128 122 C 132 134, 118 143, 90 143 C 62 143, 48 134, 48 122 Z");
  ctx.fillStyle = "#F6F2E8"; ctx.fill(cloud); ctx.strokeStyle = "#1E2430"; ctx.lineWidth = 3; ctx.stroke(cloud);
  rBox(ctx, 64, 69, 52, 42, 10, CORAL, "#1E2430", 3.5);
  ln(ctx, 90, 69, 90, 57, "#1E2430", 3.5); circ(ctx, 90, 54, 5, MUSTARD, "#1E2430", 2.5);
  rBox(ctx, 71, 77, 38, 24, 5, "#192038"); rBox(ctx, 78, 84, 6, 6, 1.5, MINT); rBox(ctx, 96, 84, 6, 6, 1.5, MINT);
  ctx.strokeStyle = MUSTARD; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(85, 95); ctx.quadraticCurveTo(90, 99, 95, 95); ctx.stroke();
  const star = new Path2D("M 149 69 L 153 79 L 163 81 L 154 86 L 156 96 L 147 89 L 138 94 L 142 84 L 134 77 L 145 78 Z");
  ctx.fillStyle = MUSTARD; ctx.fill(star); ctx.strokeStyle = "#1E2430"; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.stroke(star);
  ctx.strokeStyle = MINT; ctx.lineWidth = 4; ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(32, 91); ctx.lineTo(22, 98); ctx.lineTo(32, 105); ctx.stroke();

  ctx.save(); ctx.translate(90, 170); ctx.rotate((4 * Math.PI) / 180); ctx.translate(-90, -170);
  rBox(ctx, 22, 153, 136, 31, 6, "#1E2430"); rBox(ctx, 26, 157, 128, 23, 4, "#F6F2E8");
  txt(ctx, "INDIE BUILDER", 90, 169.5, `700 12.2px ${FM}`, "#1B1F26", "center", "middle", 0.7); ctx.restore();
  ctx.restore();

  const b = surf(w, h);
  b.ctx.save(); b.ctx.translate(w, 0); b.ctx.scale(-sx, sy); drawMascotSil(b.ctx, "#F3F1EA"); b.ctx.restore();
  return { front: f.canvas, back: b.canvas };
}

function drawPostcardPair(data: ResumeData) {
  const w = 512, h = 656, rad = Math.round(w * 0.04), pad = 22, iw = w - 44, ih = h - 44;
  const f = surf(w, h), ctx = f.ctx;
  rBox(ctx, 2, 2, w - 4, h - 4, rad, "#F5F2E9", "rgba(90,96,92,0.24)", 2);
  ctx.save(); rrPath(ctx, pad, pad, iw, ih, Math.round(rad * 0.5)); ctx.clip();
  ctx.save(); ctx.translate(pad, pad); ctx.scale(iw / 200, ih / 250);
  ctx.fillStyle = lGrad(ctx, 0, 0, 0, 250, [[0, "#CEDBD6"], [0.42, "#EFE3C6"], [0.68, "#E9C79B"], [1, "#263B48"]]); ctx.fillRect(0, 0, 200, 250);
  circ(ctx, 136, 112, 54, rGrad(ctx, 136, 112, 4, 136, 112, 54, [[0, "#FFF7DC"], [0.55, "#F5CA7A"], [1, "rgba(245,202,122,0)"]]));
  circ(ctx, 136, 112, 20, "rgba(248,216,140,0.94)");
  ctx.fillStyle = "rgba(109,138,145,0.74)"; ctx.fill(new Path2D("M 0 144 Q 36 106 72 126 T 144 118 T 200 132 L 200 250 L 0 250 Z"));
  ctx.fillStyle = "#3A5965"; ctx.fill(new Path2D("M 0 162 Q 46 122 92 148 T 174 134 L 200 146 L 200 250 L 0 250 Z"));
  ctx.fillStyle = "rgba(42,68,82,0.65)"; ctx.fillRect(0, 164, 200, 32);
  ln(ctx, 110, 173, 158, 173, "rgba(248,216,140,0.65)", 2); ln(ctx, 120, 179, 148, 179, "rgba(248,216,140,0.65)", 1.5);
  ctx.fillStyle = "#192832"; ctx.fill(new Path2D("M 0 182 Q 42 164 88 186 T 200 176 L 200 250 L 0 250 Z"));
  ctx.fillStyle = "#132029";
  ctx.fill(new Path2D("M22 186L29 158L36 186ZM35 189L40 168L45 189ZM164 182L172 150L180 182ZM178 184L184 162L190 184Z"));
  ctx.fillStyle = "#18232C"; ctx.fillRect(0, 192, 200, 58); ctx.restore();
  txt(ctx, "Greetings from", pad + 28, pad + 26, `600 38px ${FS}`, "#1F272B");
  txt(ctx, data.signal.postcardTitle, w / 2, h - 66, `700 44px ${FD}`, "#F4D27A", "center", "bottom", 2.2);
  txt(ctx, `EST. ${data.identity.sinceYear} · ${data.signal.totalCurations.toLocaleString()}+ NOTES`, w / 2, h - 36, `500 19px ${FM}`, "rgba(215,226,222,0.92)", "center", "bottom", 1.2);
  ctx.restore();

  const b = surf(w, h), bCtx = b.ctx, bTop = 148;
  rBox(bCtx, 2, 2, w - 4, h - 4, rad, lGrad(bCtx, 0, 0, 0, h, [[0, "#F5F2E8"], [1, "#EBE7DA"]]), "rgba(118,114,102,0.28)", 2.5);
  rBox(bCtx, 30, bTop, w - 60, h - bTop - 32, 8, undefined, "rgba(182,176,160,0.68)", 1.8, [7, 5]);
  const stX = w - 146, stY = bTop + 20, stW = 96, stH = 112;
  bCtx.fillStyle = "#E6EAF6"; bCtx.fillRect(stX, stY, stW, stH);
  bCtx.strokeStyle = "#394A8F"; bCtx.lineWidth = 2; bCtx.strokeRect(stX + 6, stY + 6, stW - 12, stH - 12);
  for (let px = stX + 8; px < stX + stW; px += 16) { circ(bCtx, px, stY, 3.6, "#F0EDE2"); circ(bCtx, px, stY + stH, 3.6, "#F0EDE2"); }
  for (let py = stY + 8; py < stY + stH; py += 16) { circ(bCtx, stX, py, 3.6, "#F0EDE2"); circ(bCtx, stX + stW, py, 3.6, "#F0EDE2"); }
  txt(bCtx, "AIR MAIL", stX + stW / 2, stY + 28, `600 13px ${FM}`, "#394A8F", "center", "middle");
  txt(bCtx, "POST", stX + stW / 2, stY + 58, `700 26px ${FD}`, "#394A8F", "center", "middle");
  txt(bCtx, "2026", stX + stW / 2, stY + 86, `600 15px ${FM}`, "#394A8F", "center", "middle");

  const pmX = stX - 38, pmY = stY + 56;
  circ(bCtx, pmX, pmY, 44, undefined, "rgba(57,74,143,0.52)", 1.8);
  circ(bCtx, pmX, pmY, 35, undefined, "rgba(57,74,143,0.52)", 1.8);
  txt(bCtx, "SHANGHAI", pmX, pmY - 12, `600 11px ${FM}`, "rgba(57,74,143,0.72)", "center", "middle");
  txt(bCtx, "EST. 2014", pmX, pmY + 8, `700 12px ${FM}`, "rgba(57,74,143,0.72)", "center", "middle");
  bCtx.strokeStyle = "rgba(57,74,143,0.52)"; bCtx.lineWidth = 1.8; bCtx.beginPath();
  for (let row = -1; row <= 1; row++) {
    const wy = pmY + row * 11;
    bCtx.moveTo(pmX + 38, wy); bCtx.quadraticCurveTo(pmX + 54, wy - 4, pmX + 68, wy); bCtx.quadraticCurveTo(pmX + 82, wy + 4, pmX + 98, wy);
  }
  bCtx.stroke();

  txt(bCtx, "POST CARD", 50, bTop + 26, `700 22px ${FD}`, "rgba(42,40,35,0.78)", "left", "top", 3);
  txt(bCtx, "ARCHIVE EDITION", 50, bTop + 56, `500 12px ${FM}`, "rgba(92,88,78,0.75)");
  const midX = Math.round(w * 0.52);
  ln(bCtx, midX, bTop + 150, midX, h - 62, "rgba(145,140,126,0.45)", 1.6);
  bCtx.font = `500 20px ${FS}`;
  const mLines = wrapLines(bCtx, "把真实工程做成经得起长期使用的作品。", midX - 66, 4);
  mLines.forEach((l, i) => txt(bCtx, l, 48, bTop + 162 + i * 34, `500 20px ${FS}`, "#24221E"));
  txt(bCtx, "— 陈远", 48, bTop + 180 + mLines.length * 34, `600 26px ${FC}`, "#394A8F");
  ["INDIE-BUILDER", "default-coder.lovemyrmb.cn", "2014 — 2026 · SHANGHAI"].forEach((t, idx) => {
    const ly = bTop + 196 + idx * 62;
    txt(bCtx, t, midX + 22, ly - 22, `${idx === 1 ? 600 : 500} 13px ${FM}`, idx === 1 ? "#394A8F" : "rgba(58,55,48,0.8)", "left", "top", 0, w - midX - 68);
    ln(bCtx, midX + 22, ly, w - 46, ly, "rgba(145,140,126,0.42)", 1.5);
  });
  return { front: f.canvas, back: b.canvas };
}

const RIPPLE_W = 256, RIPPLE_H = 358;
const RIPPLE_DOTS = (() => {
  const sx = RIPPLE_W / W, sy = RIPPLE_H / H, padL = Math.round(W * 0.128), padR = Math.round(W * 0.068);
  const cell = 24, ex = padL + (W - padL - padR) / 2 - (EMBLEM_GRID[0].length * cell) / 2, ey = Math.round(H * 0.515 - (EMBLEM_GRID.length * cell) / 2);
  const out: { x: number; y: number; r: number; w: number }[] = [];
  EMBLEM_GRID.forEach((line, r) => Array.from(line).forEach((ch, c) => {
    if (ch === "2" || ch === "1") out.push({ x: (ex + c * cell + cell / 2) * sx, y: (ey + r * cell + cell / 2) * sy, r: (ch === "2" ? 8.8 : 6.6) * sx, w: ch === "2" ? 1 : 0.78 });
  }));
  return out;
})();

export function createPassportTextureAtlas(
  data: ResumeData,
  maxAnisotropy: number,
  initialState: PassportState = 0,
  onTextureReady?: () => void,
): PassportTextureAtlas {
  const grain = makePaperGrain(), leather = makeLeatherGrain(), textures: THREE.CanvasTexture[] = [];
  const reg = (c: HTMLCanvasElement, cs: THREE.ColorSpace = THREE.SRGBColorSpace) => { const t = toTex(c, maxAnisotropy, cs); textures.push(t); return t; };

  let fPair = drawFrontCoverPair(data, leather);
  const frontCover = reg(fPair.colorCanvas), frontCoverMetalness = reg(fPair.metalCanvas, THREE.NoColorSpace);
  const backS = surf(); drawBackCover(backS.ctx, leather); const backCover = reg(backS.canvas);
  const rippleS = surf(RIPPLE_W, RIPPLE_H);
  rippleS.ctx.fillStyle = "#000000"; rippleS.ctx.fillRect(0, 0, RIPPLE_W, RIPPLE_H);
  const frontCoverEmissive = reg(rippleS.canvas);
  frontCoverEmissive.wrapS = frontCoverEmissive.wrapT = THREE.ClampToEdgeWrapping;
  let rippleCleared = true;

  const hitRegions: PassportTextureAtlas["hitRegions"] = {
    s01Left: [], s01Right: [], s02Right: [], s02Flap: [], s02FlapBack: [uvRect("flap-open", 0, 0, W, H, "flap-toggle")],
    s03Left: [], s03Right: [], s04Left: [], s04Right: [], s05Left: [], s05Right: [], s06Left: [], s06Right: [],
  };

  type LiveSlot<A extends unknown[]> = {
    tex: THREE.CanvasTexture;
    hydrated: boolean;
    lastArgs: A;
    hydrate: () => void;
    redraw: (...args: A) => void;
    reprint: () => void;
  };
  const makeLive = <A extends unknown[]>(draw: (ctx: C2D, ...args: A) => void, initArgs: A, w = W, h = H): LiveSlot<A> => {
    const s = surf(w, h);
    const tex = reg(s.canvas);
    const slot: LiveSlot<A> = {
      tex,
      hydrated: false,
      lastArgs: initArgs,
      hydrate: () => {
        if (slot.hydrated) return;
        draw(s.ctx, ...slot.lastArgs);
        slot.hydrated = true;
        tex.needsUpdate = true;
      },
      redraw: (...args: A) => {
        slot.lastArgs = args;
        draw(s.ctx, ...args);
        slot.hydrated = true;
        tex.needsUpdate = true;
      },
      reprint: () => {
        if (!slot.hydrated) return;
        draw(s.ctx, ...slot.lastArgs);
        tex.needsUpdate = true;
      },
    };
    return slot;
  };

  const s01L = makeLive((c, m: number, v: boolean) => renderS01Left(c, data, grain, m, v, hitRegions.s01Left), [0, false]);
  const s01R = makeLive((c, y: number | null) => renderS01Right(c, data, grain, y, hitRegions.s01Right), [null]);
  const s02L = makeLive((c, id: string | null) => renderS02Left(c, data, grain, id), [null]);
  const s02R = makeLive((c, id: string | null) => renderS02Right(c, data, grain, id, hitRegions.s02Right), [null]);
  const s02F = makeLive((c, id: string | null, r: number) => renderS02FlapFront(c, data, grain, id, r, hitRegions.s02Flap), [null, 1]);
  const s02FB = makeLive((c) => renderS02FlapBack(c), []);
  const s03L = makeLive((c, ms: number | null) => renderS03Left(c, data, grain, ms, hitRegions.s03Left), [null]);
  const s03R = makeLive((c, h: number | null, ms: number | null) => renderS03Right(c, data, grain, h, ms, hitRegions.s03Right), [null, null]);
  const s04L = makeLive((c, l: number | null) => renderS04Left(c, data, grain, l, hitRegions.s04Left), [null]);
  const s04R = makeLive((c, h: string | null, a: string | null, l: number | null) => renderS04Right(c, data, grain, h, a, l, hitRegions.s04Right), [null, null, null]);
  const s05L = makeLive((c, t: number | null) => renderS05Left(c, data, grain, t, hitRegions.s05Left), [null]);
  const s05R = makeLive((c, b: number | null) => renderS05Right(c, data, grain, b, hitRegions.s05Right), [null]);
  const s06L = makeLive((c, h: string | null) => renderS06Left(c, data, grain, h, hitRegions.s06Left), [null]);
  const s06R = makeLive((c, st: VisitorStamp[], h: boolean, hc: boolean) => renderS06Right(c, data, grain, st, h, hc, hitRegions.s06Right), [[], false, false]);
  const helloF = makeLive((c, r: number) => renderHelloFront(c, r), [0], 640, 410);
  const helloB = makeLive((c) => renderHelloBack(c), [], 640, 410);

  const mascot = drawMascotPair(), postcard = drawPostcardPair(data);
  const mascotFront = reg(mascot.front), mascotBack = reg(mascot.back);
  const postcardFront = reg(postcard.front), postcardBack = reg(postcard.back);

  const allSlots: { hydrated: boolean; hydrate: () => void; reprint: () => void }[] = [
    s01L, s01R, s02L, s02R, s02F, s02FB, s03L, s03R, s04L, s04R, s05L, s05R, s06L, s06R, helloF, helloB,
  ];
  const eagerByState: Record<PassportState, { hydrate: () => void }[]> = {
    0: [s01L, s01R, helloF, helloB],
    1: [s01L, s01R, s02L, s02R, helloF, helloB],
    2: [s02L, s02R, s02F, s02FB, s01R, s03L],
    3: [s03L, s03R, s02R, s04L],
    4: [s04L, s04R, s03R, s05L],
    5: [s05L, s05R, s04R, s06L],
    6: [s06L, s06R, s05R],
    7: [s06L, s06R],
  };
  for (const s of eagerByState[initialState]) s.hydrate();
  helloF.hydrate();
  helloB.hydrate();

  let disposed = false;
  let idleId = 0;
  let timerId = 0;
  const idleQueue = allSlots.filter((s) => !s.hydrated);
  const pumpIdle = () => {
    idleId = 0;
    timerId = 0;
    if (disposed) return;
    let built = 0;
    while (idleQueue.length > 0 && built < 2) {
      const next = idleQueue.shift();
      if (!next || next.hydrated) continue;
      next.hydrate();
      built++;
    }
    if (built > 0) onTextureReady?.();
    if (idleQueue.length > 0) scheduleIdle();
  };
  const scheduleIdle = () => {
    if (disposed || idleQueue.length === 0) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (win.requestIdleCallback) idleId = win.requestIdleCallback(pumpIdle, { timeout: 120 });
    else timerId = window.setTimeout(pumpIdle, 16);
  };
  scheduleIdle();

  return {
    frontCover, frontCoverMetalness, frontCoverEmissive, backCover,
    spreads: {
      s01Left: s01L.tex, s01Right: s01R.tex, s02Left: s02L.tex, s02Right: s02R.tex,
      s02FlapFront: s02F.tex, s02FlapBack: s02FB.tex, s03Left: s03L.tex,
      s03Right: s03R.tex, s04Left: s04L.tex, s04Right: s04R.tex, s05Left: s05L.tex, s05Right: s05R.tex,
      s06Left: s06L.tex, s06Right: s06R.tex,
    },
    ephemera: {
      helloFront: helloF.tex, helloBack: helloB.tex,
      mascotFront, mascotBack, postcardFront, postcardBack,
    },
    hitRegions,
    redrawS01Left: s01L.redraw, redrawS01Right: s01R.redraw, redrawHelloSticker: helloF.redraw,
    redrawS02Left: s02L.redraw, redrawS02Right: s02R.redraw,
    redrawS02Flap: (id, r = 1) => s02F.redraw(id, r),
    redrawS03Left: s03L.redraw,
    redrawS03Right: (h, ms = null) => s03R.redraw(h, ms),
    redrawS04Left: s04L.redraw,
    redrawS04Right: (h, a, l = null) => s04R.redraw(h, a, l),
    redrawS05Left: s05L.redraw, redrawS05Right: s05R.redraw, redrawS06Left: s06L.redraw,
    redrawS06Right: (st, h, hc = false) => s06R.redraw(st, h, hc),
    ensureState: (st: PassportState) => { for (const slot of eagerByState[st]) slot.hydrate(); },
    redrawFonts: () => {
      if (disposed) return;
      fPair = drawFrontCoverPair(data, leather);
      (frontCover.image as HTMLCanvasElement).getContext("2d")?.drawImage(fPair.colorCanvas, 0, 0);
      (frontCoverMetalness.image as HTMLCanvasElement).getContext("2d")?.drawImage(fPair.metalCanvas, 0, 0);
      frontCover.needsUpdate = true; frontCoverMetalness.needsUpdate = true;
      drawBackCover(backS.ctx, leather); backCover.needsUpdate = true;
      for (const s of allSlots) s.reprint();
      const m2 = drawMascotPair(), p2 = drawPostcardPair(data);
      (mascotFront.image as HTMLCanvasElement).getContext("2d")?.clearRect(0, 0, 512, 586);
      (mascotFront.image as HTMLCanvasElement).getContext("2d")?.drawImage(m2.front, 0, 0);
      mascotFront.needsUpdate = true;
      (postcardFront.image as HTMLCanvasElement).getContext("2d")?.clearRect(0, 0, 512, 656);
      (postcardFront.image as HTMLCanvasElement).getContext("2d")?.drawImage(p2.front, 0, 0);
      (postcardBack.image as HTMLCanvasElement).getContext("2d")?.clearRect(0, 0, 512, 656);
      (postcardBack.image as HTMLCanvasElement).getContext("2d")?.drawImage(p2.back, 0, 0);
      postcardFront.needsUpdate = true; postcardBack.needsUpdate = true;
      onTextureReady?.();
    },
    updateCoverRipple: (u, v, strength) => {
      const rCtx = rippleS.ctx;
      if (strength <= 0.01) {
        if (rippleCleared) return;
        rCtx.fillStyle = "#000000"; rCtx.fillRect(0, 0, RIPPLE_W, RIPPLE_H);
        frontCoverEmissive.needsUpdate = true; rippleCleared = true; return;
      }
      rippleCleared = false; rCtx.fillStyle = "#000000"; rCtx.fillRect(0, 0, RIPPLE_W, RIPPLE_H);
      const px = u * RIPPLE_W, py = (1 - v) * RIPPLE_H, cs = Math.min(1, strength);
      for (const dot of RIPPLE_DOTS) {
        const dist = Math.hypot(dot.x - px, dot.y - py);
        if (dist > 112) continue;
        const norm = 1 - dist / 112, inten = Math.min(1, norm * norm * (0.78 + 0.22 * Math.cos(dist * 0.14)) * cs * dot.w);
        if (inten <= 0.02) continue;
        const cr = norm < 0.55 ? 110 + (norm / 0.55) * 30 : 140 + ((norm - 0.55) / 0.45) * 115;
        const cg = norm < 0.55 ? 142 + (norm / 0.55) * 90 : 232 + ((norm - 0.55) / 0.45) * 23;
        circ(rCtx, dot.x, dot.y, dot.r, `rgb(${Math.round(cr * inten)},${Math.round(cg * inten)},${Math.round(255 * inten)})`);
      }
      frontCoverEmissive.needsUpdate = true;
    },
    dispose: () => {
      disposed = true;
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId && win.cancelIdleCallback) win.cancelIdleCallback(idleId);
      if (timerId) window.clearTimeout(timerId);
      textures.forEach((t) => t.dispose());
    },
  };
}
