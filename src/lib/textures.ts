import { clamp } from "./visuals";

export const LEATHER_BASE_COLOR = "#334383";
export const PAPER_BASE_COLOR = "#F1EFE7";

let cachedLeatherUrl: string | null = null;
let cachedPaperUrl: string | null = null;

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return { canvas, ctx: canvas.getContext("2d") };
}

export function getLeatherTextureUrl(): string {
  if (cachedLeatherUrl !== null) return cachedLeatherUrl;
  if (typeof document === "undefined") return "";
  const size = 192, grid = 24, cellSize = size / grid;
  const rand = createSeededRandom(20260412);
  const px = new Float32Array(grid * grid), py = new Float32Array(grid * grid), ch = new Float32Array(grid * grid);
  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const i = gy * grid + gx;
      px[i] = (gx + 0.14 + rand() * 0.72) * cellSize;
      py[i] = (gy + 0.14 + rand() * 0.72) * cellSize;
      ch[i] = 0.88 + rand() * 0.24;
    }
  }
  const { canvas, ctx } = makeCanvas(size);
  if (!ctx) return "";
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const tau = (Math.PI * 2) / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const wx = Math.sin(y * tau * 3 + x * tau) * 1.45 + Math.cos(y * tau * 6 - x * tau * 4) * 0.65;
      const wy = Math.cos(x * tau * 3 - y * tau * 2) * 1.45 + Math.sin(x * tau * 5 + y * tau * 6) * 0.65;
      const sx = (((x + wx) % size) + size) % size;
      const sy = (((y + wy) % size) + size) % size;
      const gx = Math.floor(sx / cellSize), gy = Math.floor(sy / cellSize);
      let d1 = 1e9, d2 = 1e9, bestDx = 0, bestDy = 0, bestH = 1;
      for (let oy = -1; oy <= 1; oy++) {
        const ny = (gy + oy + grid) % grid;
        const wrapY = gy + oy < 0 ? -size : gy + oy >= grid ? size : 0;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = (gx + ox + grid) % grid;
          const wrapX = gx + ox < 0 ? -size : gx + ox >= grid ? size : 0;
          const idx = ny * grid + nx;
          const dx = (px[idx] + wrapX - sx) * 1.08;
          const dy = (py[idx] + wrapY - sy) * 0.94;
          const dist = Math.hypot(dx, dy);
          if (dist < d1) { d2 = d1; d1 = dist; bestDx = dx; bestDy = dy; bestH = ch[idx]; }
          else if (dist < d2) d2 = dist;
        }
      }
      const rawEdge = Math.min(1, (d2 - d1) / (cellSize * 0.48));
      const dome = Math.pow(rawEdge, 0.45) * bestH;
      const bevel = (d1 > 0.001 ? 1 / d1 : 0) * (bestDx * -0.66 + bestDy * -0.75) * (0.28 + rawEdge * 0.42);
      const shade = clamp(0.3 + dome * 0.46 + bevel * 0.16 + (rand() - 0.5) * 0.055, 0, 1);
      const o = (y * size + x) * 4;
      data[o] = Math.round(37 + shade * 41);
      data[o + 1] = Math.round(49 + shade * 49);
      data[o + 2] = Math.round(101 + shade * 77);
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return (cachedLeatherUrl = canvas.toDataURL("image/png"));
}

export function getPaperTextureUrl(): string {
  if (cachedPaperUrl !== null) return cachedPaperUrl;
  if (typeof document === "undefined") return "";
  const size = 240;
  const rand = createSeededRandom(20142026);
  const { canvas, ctx } = makeCanvas(size);
  if (!ctx) return "";
  ctx.fillStyle = PAPER_BASE_COLOR;
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const d = (rand() - 0.5) * 7;
    img.data[i] = clamp(img.data[i] + d, 0, 255);
    img.data[i + 1] = clamp(img.data[i + 1] + d, 0, 255);
    img.data[i + 2] = clamp(img.data[i + 2] + d * 0.9, 0, 255);
  }
  ctx.putImageData(img, 0, 0);

  ctx.lineWidth = 0.65;
  for (let i = 0; i < 140; i++) {
    const x = rand() * size, y = rand() * size, len = 4 + rand() * 11, a = rand() * Math.PI * 2;
    const dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    ctx.strokeStyle = rand() > 0.5
      ? `rgba(168, 160, 142, ${0.06 + rand() * 0.08})`
      : `rgba(255, 253, 248, ${0.14 + rand() * 0.14})`;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const sx = x + ox, sy = y + oy;
        if (sx + len < 0 || sx - len > size || sy + len < 0 || sy - len > size) continue;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
      }
    }
  }
  for (let i = 0; i < 110; i++) {
    ctx.fillStyle = rand() > 0.25
      ? `rgba(148, 138, 120, ${0.08 + rand() * 0.12})`
      : `rgba(105, 96, 82, ${0.09 + rand() * 0.1})`;
    ctx.beginPath(); ctx.arc(rand() * size, rand() * size, 0.4 + rand() * 0.95, 0, Math.PI * 2); ctx.fill();
  }
  return (cachedPaperUrl = canvas.toDataURL("image/png"));
}

export function initPassportTextures(): void {
  if (typeof document === "undefined") return;
  const leather = getLeatherTextureUrl();
  const paper = getPaperTextureUrl();
  const root = document.documentElement.style;
  if (leather) root.setProperty("--leather-texture", `url("${leather}")`);
  if (paper) root.setProperty("--paper-texture", `url("${paper}")`);
}
