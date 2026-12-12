import * as THREE from "three";
import { clamp } from "../../lib/visuals";

const TAU = Math.PI * 2;

export type LeatherPbrMaps = { colorMap: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; dispose: () => void };
export type GoldSealPbrMaps = LeatherPbrMaps;

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul((n ^ (n >>> 13)) | 0, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function makeSurface(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return { canvas, ctx };
}

function makeTex(canvas: HTMLCanvasElement, colorSpace: THREE.ColorSpace, repeat: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function writeSobelNormal(
  out: Uint8ClampedArray, offset: number, h: Float32Array,
  size: number, x: number, y: number, strength: number, wrap: boolean,
): void {
  const ym = (wrap ? (y === 0 ? size - 1 : y - 1) : Math.max(0, y - 1)) * size;
  const y0 = y * size;
  const yp = (wrap ? (y === size - 1 ? 0 : y + 1) : Math.min(size - 1, y + 1)) * size;
  const xm = wrap ? (x === 0 ? size - 1 : x - 1) : Math.max(0, x - 1);
  const xp = wrap ? (x === size - 1 ? 0 : x + 1) : Math.min(size - 1, x + 1);
  const gx = (h[ym + xm] + 2 * h[y0 + xm] + h[yp + xm] - (h[ym + xp] + 2 * h[y0 + xp] + h[yp + xp])) * strength;
  const gy = (h[yp + xm] + 2 * h[yp + x] + h[yp + xp] - (h[ym + xm] + 2 * h[ym + x] + h[ym + xp])) * strength;
  const inv = 1 / Math.hypot(gx, gy, 1);
  out[offset] = Math.round((gx * inv * 0.5 + 0.5) * 255);
  out[offset + 1] = Math.round((gy * inv * 0.5 + 0.5) * 255);
  out[offset + 2] = Math.round((inv * 0.5 + 0.5) * 255);
  out[offset + 3] = 255;
}

export function createLeatherPbrMaps(): LeatherPbrMaps {
  const size = 512, grid = 42, cellCount = grid * grid;
  const ptX = new Float32Array(cellCount), ptY = new Float32Array(cellCount);
  const cellH = new Float32Array(cellCount), cellT = new Float32Array(cellCount);
  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const i = gy * grid + gx;
      ptX[i] = 0.16 + 0.68 * hash2d(gx, gy, 11);
      ptY[i] = 0.16 + 0.68 * hash2d(gx, gy, 29);
      cellH[i] = 0.86 + 0.14 * hash2d(gx, gy, 53);
      cellT[i] = hash2d(gx, gy, 89) - 0.5;
    }
  }

  const height = new Float32Array(size * size), tint = new Float32Array(size * size);
  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      let wu = u + 0.0075 * Math.sin(v * TAU * 3) + 0.0045 * Math.cos(u * TAU * 5 + v * TAU * 2);
      let wv = v + 0.0075 * Math.cos(u * TAU * 3) + 0.0045 * Math.sin(v * TAU * 5 - u * TAU * 2);
      wu -= Math.floor(wu);
      wv -= Math.floor(wv);
      const fx = wu * grid, fy = wv * grid, bgx = Math.floor(fx), bgy = Math.floor(fy);
      let d1Sq = 1e9, d2Sq = 1e9, near = 0;
      for (let oy = -1; oy <= 1; oy++) {
        const row = (((bgy + oy) % grid) + grid) % grid * grid;
        for (let ox = -1; ox <= 1; ox++) {
          const idx = row + ((((bgx + ox) % grid) + grid) % grid);
          const dx = bgx + ox + ptX[idx] - fx, dy = bgy + oy + ptY[idx] - fy;
          const dSq = dx * dx + dy * dy;
          if (dSq < d1Sq) { d2Sq = d1Sq; d1Sq = dSq; near = idx; }
          else if (dSq < d2Sq) d2Sq = dSq;
        }
      }
      const dome = 0.24 + 0.76 * Math.pow(smoothstep(0.01, 0.42, Math.sqrt(d2Sq) - Math.sqrt(d1Sq)), 0.72);
      const pore = (hash2d(px, py, 137) - 0.5) * 0.04;
      const grain = Math.sin(u * TAU * 23 + v * TAU * 13) * Math.cos(v * TAU * 19 - u * TAU * 11) * 0.02;
      const pIdx = py * size + px;
      height[pIdx] = clamp(dome * cellH[near] + pore + grain, 0, 1);
      tint[pIdx] = cellT[near];
    }
  }

  const cS = makeSurface(size), nS = makeSurface(size), rS = makeSurface(size);
  const cImg = cS.ctx.createImageData(size, size), nImg = nS.ctx.createImageData(size, size), rImg = rS.ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x, o = i * 4, h = height[i], t = tint[i];
      cImg.data[o] = clamp(Math.round(43 + h * 25 + t * 4), 0, 255);
      cImg.data[o + 1] = clamp(Math.round(58 + h * 29 + t * 5), 0, 255);
      cImg.data[o + 2] = clamp(Math.round(117 + h * 45 + t * 8), 0, 255);
      cImg.data[o + 3] = 255;
      writeSobelNormal(nImg.data, o, height, size, x, y, 1.35, true);
      const rb = Math.round(clamp(0.84 - h * 0.22 - t * 0.02, 0.58, 0.88) * 255);
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rb;
      rImg.data[o + 3] = 255;
    }
  }
  cS.ctx.putImageData(cImg, 0, 0); nS.ctx.putImageData(nImg, 0, 0); rS.ctx.putImageData(rImg, 0, 0);
  const colorMap = makeTex(cS.canvas, THREE.SRGBColorSpace, true);
  const normalMap = makeTex(nS.canvas, THREE.NoColorSpace, true);
  const roughnessMap = makeTex(rS.canvas, THREE.NoColorSpace, true);
  return { colorMap, normalMap, roughnessMap, dispose: () => { colorMap.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
}

export function createPaperRoughnessMap(): THREE.CanvasTexture {
  const size = 256, coarse = 32;
  const { canvas, ctx } = makeSurface(size);
  const img = ctx.createImageData(size, size);
  const cn = new Float32Array(coarse * coarse);
  for (let y = 0; y < coarse; y++) for (let x = 0; x < coarse; x++) cn[y * coarse + x] = hash2d(x, y, 211);

  for (let y = 0; y < size; y++) {
    const v = y / size, fy = v * coarse, y0 = Math.floor(fy) % coarse, y1 = (y0 + 1) % coarse;
    const ty = fy - Math.floor(fy), sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < size; x++) {
      const u = x / size, fx = u * coarse, x0 = Math.floor(fx) % coarse, x1 = (x0 + 1) % coarse;
      const tx = fx - Math.floor(fx), sx = tx * tx * (3 - 2 * tx);
      const a = cn[y0 * coarse + x0], b = cn[y0 * coarse + x1], c = cn[y1 * coarse + x0], d = cn[y1 * coarse + x1];
      const tooth = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy - 0.5;
      const fiber = Math.sin(u * TAU * 14 + v * TAU * 3) * 0.015 + Math.cos(v * TAU * 19 - u * TAU * 5) * 0.012;
      const byte = Math.round(clamp(0.86 + tooth * 0.1 + (hash2d(x, y, 307) - 0.5) * 0.065 + fiber, 0.76, 0.95) * 255);
      const o = (y * size + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = byte;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return makeTex(canvas, THREE.NoColorSpace, true);
}

export function createGoldSealPbrMaps(): GoldSealPbrMaps {
  const size = 256, c = size * 0.5, teeth = 36, baseR = 117.5, amp = 6.2;
  const height = new Float32Array(size * size), alpha = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const dy = y - c;
    for (let x = 0; x < size; x++) {
      const dx = x - c, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      const ed = baseR + amp * Math.cos(teeth * th) - r;
      const a = smoothstep(-1.1, 1.1, ed), idx = y * size + x;
      alpha[idx] = a;
      if (a <= 0) continue;
      const rim = 0.42 * smoothstep(0, 7.5, ed);
      const outR = 0.34 * Math.exp(-(((r - 98) / 2.2) ** 2));
      const bead = 0.32 * (0.35 + 0.65 * (0.5 + 0.5 * Math.cos(48 * th))) * Math.exp(-(((r - 89) / 2.5) ** 2));
      const inR = 0.28 * Math.exp(-(((r - 79) / 2.0) ** 2));
      const brush = r < 78 ? 0.028 * Math.sin(th * 54 + r * 0.25) + 0.018 * Math.cos(th * 88 - r * 0.18) : 0;
      height[idx] = clamp(0.22 + rim + outR + bead + inR + brush, 0, 1);
    }
  }

  const cS = makeSurface(size), ctx = cS.ctx;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= teeth * 8; i++) {
    const th = (i / (teeth * 8)) * TAU, rad = baseR + amp * Math.cos(teeth * th);
    const px = c + rad * Math.cos(th), py = c + rad * Math.sin(th);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.clip();
  const bg = ctx.createLinearGradient(16, 16, size - 16, size - 16);
  [[0, "#F9E79F"], [0.26, "#D9AC42"], [0.5, "#FFF5C8"], [0.76, "#B58522"], [1, "#E7C160"]].forEach(([s, col]) => bg.addColorStop(s as number, col as string));
  ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
  const dg = ctx.createRadialGradient(c - 26, c - 30, 8, c, c, 134);
  [[0, "rgba(255,250,224,0.72)"], [0.42, "rgba(235,198,98,0.28)"], [0.82, "rgba(176,128,32,0.45)"], [1, "rgba(118,82,16,0.68)"]].forEach(([s, col]) => dg.addColorStop(s as number, col as string));
  ctx.fillStyle = dg; ctx.fillRect(0, 0, size, size);

  const ring = (r: number, color: string, lw: number, dash: number[] = []) => {
    ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(c, c, r, 0, TAU); ctx.stroke(); ctx.restore();
  };
  ring(98, "rgba(116,80,16,0.56)", 2.4);
  ring(89, "rgba(255,248,212,0.9)", 2.2, [3.6, 5.2]);
  ring(79, "rgba(130,92,20,0.54)", 2);

  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const [text, font, y, dy, hi] of [
    ["ACTIVE", '700 20px "JetBrains Mono", monospace', c - 24, 1.4, "rgba(255,246,204,0.78)"],
    ["12 YRS", '700 49px "Oswald", sans-serif', c + 19, 1.6, "rgba(255,246,204,0.82)"],
  ] as const) {
    ctx.font = font; ctx.fillStyle = hi; ctx.fillText(text, c, y + dy);
    ctx.fillStyle = "#3E2B07"; ctx.fillText(text, c, y);
  }
  ctx.restore();

  const nS = makeSurface(size), rS = makeSurface(size);
  const nImg = nS.ctx.createImageData(size, size), rImg = rS.ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const dy = y - c;
    for (let x = 0; x < size; x++) {
      const i = y * size + x, o = i * 4;
      if (alpha[i] < 0.05) {
        nImg.data[o] = 128; nImg.data[o + 1] = 128; nImg.data[o + 2] = 255; nImg.data[o + 3] = 255;
        rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = 82; rImg.data[o + 3] = 255;
        continue;
      }
      writeSobelNormal(nImg.data, o, height, size, x, y, 2.35, false);
      const dx = x - c, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      const bn = Math.sin(th * 44 + r * 0.2) * 0.025 + (hash2d(x, y, 419) - 0.5) * 0.03;
      const rb = Math.round(clamp((r > 94 ? 0.2 : r > 83 ? 0.24 : 0.32) + bn, 0.14, 0.45) * 255);
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rb; rImg.data[o + 3] = 255;
    }
  }
  nS.ctx.putImageData(nImg, 0, 0); rS.ctx.putImageData(rImg, 0, 0);
  const colorMap = makeTex(cS.canvas, THREE.SRGBColorSpace, false);
  const normalMap = makeTex(nS.canvas, THREE.NoColorSpace, false);
  const roughnessMap = makeTex(rS.canvas, THREE.NoColorSpace, false);
  return { colorMap, normalMap, roughnessMap, dispose: () => { colorMap.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
}
