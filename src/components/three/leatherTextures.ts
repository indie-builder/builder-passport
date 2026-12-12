import * as THREE from "three";

const LEATHER_SIZE = 512;
const PAPER_SIZE = 256;
const GOLD_SEAL_SIZE = 256;
const PEBBLE_GRID = 42;
const TAU = Math.PI * 2;

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function wrapInt(value: number, period: number): number {
  const m = value % period;
  return m < 0 ? m + period : m;
}

function createCanvas(size: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable");
  }
  return { canvas, ctx };
}

function configureRepeatingTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export type LeatherPbrMaps = {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
};

/**
 * Generates seamless 512x512 procedural tumbled indigo calfskin PBR maps:
 * - colorMap (sRGB): deep indigo crevices (#232E61) to lit pebble crowns (#3B4D94)
 * - normalMap (Linear/NoColorSpace): tangent-space Sobel normals from the pebble heightfield
 * - roughnessMap (Linear/NoColorSpace): matte crevices (~0.88) to satin crowns (~0.58)
 */
export function createLeatherPbrMaps(): LeatherPbrMaps {
  const size = LEATHER_SIZE;
  const grid = PEBBLE_GRID;
  const cellCount = grid * grid;

  // Precompute deterministic Voronoi feature points & per-pebble height/tint variation
  const ptX = new Float32Array(cellCount);
  const ptY = new Float32Array(cellCount);
  const cellHeight = new Float32Array(cellCount);
  const cellTint = new Float32Array(cellCount);

  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const idx = gy * grid + gx;
      ptX[idx] = 0.16 + 0.68 * hash2d(gx, gy, 11);
      ptY[idx] = 0.16 + 0.68 * hash2d(gx, gy, 29);
      cellHeight[idx] = 0.86 + 0.14 * hash2d(gx, gy, 53);
      cellTint[idx] = hash2d(gx, gy, 89) - 0.5;
    }
  }

  const heightField = new Float32Array(size * size);
  const tintField = new Float32Array(size * size);

  for (let py = 0; py < size; py++) {
    const v = py / size;
    const vTau3 = v * TAU * 3;
    const vTau5 = v * TAU * 5;
    const vTau2 = v * TAU * 2;

    for (let px = 0; px < size; px++) {
      const u = px / size;
      const uTau3 = u * TAU * 3;
      const uTau5 = u * TAU * 5;

      // Seamless periodic domain warp so pebbles organically tumble across tile borders
      let wu = u + 0.0075 * Math.sin(vTau3) + 0.0045 * Math.cos(uTau5 + vTau2);
      let wv = v + 0.0075 * Math.cos(uTau3) + 0.0045 * Math.sin(vTau5 - u * TAU * 2);
      wu -= Math.floor(wu);
      wv -= Math.floor(wv);

      const fx = wu * grid;
      const fy = wv * grid;
      const baseGx = Math.floor(fx);
      const baseGy = Math.floor(fy);

      let d1Sq = 1e9;
      let d2Sq = 1e9;
      let nearestIdx = 0;

      for (let oy = -1; oy <= 1; oy++) {
        const ny = wrapInt(baseGy + oy, grid);
        const rowOffset = ny * grid;
        const cellOriginY = baseGy + oy;

        for (let ox = -1; ox <= 1; ox++) {
          const nx = wrapInt(baseGx + ox, grid);
          const idx = rowOffset + nx;
          const dx = baseGx + ox + ptX[idx] - fx;
          const dy = cellOriginY + ptY[idx] - fy;
          const distSq = dx * dx + dy * dy;

          if (distSq < d1Sq) {
            d2Sq = d1Sq;
            d1Sq = distSq;
            nearestIdx = idx;
          } else if (distSq < d2Sq) {
            d2Sq = distSq;
          }
        }
      }

      const d1 = Math.sqrt(d1Sq);
      const d2 = Math.sqrt(d2Sq);
      const edge = d2 - d1;

      // Softly rounded fine calfskin pebble dome with shallow crevices + subtle skin micro-pores
      const dome = 0.24 + 0.76 * Math.pow(smoothstep(0.01, 0.42, edge), 0.72);
      const microPore = (hash2d(px, py, 137) - 0.5) * 0.04;
      const secondaryGrain =
        Math.sin(u * TAU * 23 + v * TAU * 13) * Math.cos(v * TAU * 19 - u * TAU * 11) * 0.02;

      const h = Math.max(0, Math.min(1, dome * cellHeight[nearestIdx] + microPore + secondaryGrain));
      const pIdx = py * size + px;
      heightField[pIdx] = h;
      tintField[pIdx] = cellTint[nearestIdx];
    }
  }

  const colorSurface = createCanvas(size);
  const normalSurface = createCanvas(size);
  const roughSurface = createCanvas(size);

  const colorImg = colorSurface.ctx.createImageData(size, size);
  const normalImg = normalSurface.ctx.createImageData(size, size);
  const roughImg = roughSurface.ctx.createImageData(size, size);

  const cData = colorImg.data;
  const nData = normalImg.data;
  const rData = roughImg.data;

  // Indigo calfskin palette: crevice #2B3A75 (43,58,117) -> crown #4457A2 (68,87,162)
  const normalStrength = 1.35;

  for (let y = 0; y < size; y++) {
    const ym = (y === 0 ? size - 1 : y - 1) * size;
    const y0 = y * size;
    const yp = (y === size - 1 ? 0 : y + 1) * size;

    for (let x = 0; x < size; x++) {
      const xm = x === 0 ? size - 1 : x - 1;
      const xp = x === size - 1 ? 0 : x + 1;

      const pIdx = y0 + x;
      const h = heightField[pIdx];
      const tint = tintField[pIdx];
      const out = pIdx * 4;

      // 1. Albedo color map
      const r = Math.max(0, Math.min(255, Math.round(43 + h * 25 + tint * 4)));
      const g = Math.max(0, Math.min(255, Math.round(58 + h * 29 + tint * 5)));
      const b = Math.max(0, Math.min(255, Math.round(117 + h * 45 + tint * 8)));
      cData[out] = r;
      cData[out + 1] = g;
      cData[out + 2] = b;
      cData[out + 3] = 255;

      // 2. Tangent-space Sobel normal map (wrapping edges for seamless tiling)
      const tl = heightField[ym + xm];
      const t = heightField[ym + x];
      const tr = heightField[ym + xp];
      const l = heightField[y0 + xm];
      const rr = heightField[y0 + xp];
      const bl = heightField[yp + xm];
      const bVal = heightField[yp + x];
      const br = heightField[yp + xp];

      const gx = tl + 2 * l + bl - (tr + 2 * rr + br);
      const gy = bl + 2 * bVal + br - (tl + 2 * t + tr);

      let nx = gx * normalStrength;
      let ny = gy * normalStrength;
      let nz = 1;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      nData[out] = Math.round((nx * 0.5 + 0.5) * 255);
      nData[out + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nData[out + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nData[out + 3] = 255;

      // 3. Roughness map: matte crevices (~0.84) -> softly satin pebble tops (~0.62)
      const rough = Math.max(0.58, Math.min(0.88, 0.84 - h * 0.22 - tint * 0.02));
      const roughByte = Math.round(rough * 255);
      rData[out] = roughByte;
      rData[out + 1] = roughByte;
      rData[out + 2] = roughByte;
      rData[out + 3] = 255;
    }
  }

  colorSurface.ctx.putImageData(colorImg, 0, 0);
  normalSurface.ctx.putImageData(normalImg, 0, 0);
  roughSurface.ctx.putImageData(roughImg, 0, 0);

  const colorMap = configureRepeatingTexture(colorSurface.canvas, THREE.SRGBColorSpace);
  const normalMap = configureRepeatingTexture(normalSurface.canvas, THREE.NoColorSpace);
  const roughnessMap = configureRepeatingTexture(roughSurface.canvas, THREE.NoColorSpace);

  return {
    colorMap,
    normalMap,
    roughnessMap,
    dispose: () => {
      colorMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates a subtle 256x256 seamless archival cotton-paper roughness texture.
 */
export function createPaperRoughnessMap(): THREE.CanvasTexture {
  const size = PAPER_SIZE;
  const { canvas, ctx } = createCanvas(size);
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Coarse tileable noise grid for gentle paper tooth
  const coarse = 32;
  const coarseNoise = new Float32Array(coarse * coarse);
  for (let y = 0; y < coarse; y++) {
    for (let x = 0; x < coarse; x++) {
      coarseNoise[y * coarse + x] = hash2d(x, y, 211);
    }
  }

  const sampleCoarse = (u: number, v: number): number => {
    const fx = u * coarse;
    const fy = v * coarse;
    const x0 = Math.floor(fx) % coarse;
    const y0 = Math.floor(fy) % coarse;
    const x1 = (x0 + 1) % coarse;
    const y1 = (y0 + 1) % coarse;
    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = coarseNoise[y0 * coarse + x0];
    const b = coarseNoise[y0 * coarse + x1];
    const c = coarseNoise[y1 * coarse + x0];
    const d = coarseNoise[y1 * coarse + x1];
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const tooth = sampleCoarse(u, v) - 0.5;
      const fine = hash2d(x, y, 307) - 0.5;
      const fiber =
        Math.sin(u * TAU * 14 + v * TAU * 3) * 0.015 +
        Math.cos(v * TAU * 19 - u * TAU * 5) * 0.012;

      // Cotton archival stock stays predominantly matte (0.78..0.94)
      const rough = Math.max(0.76, Math.min(0.95, 0.86 + tooth * 0.1 + fine * 0.065 + fiber));
      const byte = Math.round(rough * 255);
      const out = (y * size + x) * 4;
      data[out] = byte;
      data[out + 1] = byte;
      data[out + 2] = byte;
      data[out + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return configureRepeatingTexture(canvas, THREE.NoColorSpace);
}

export type GoldSealPbrMaps = {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
};

function configureClampedTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates crisp 256x256 PBR maps for the 36-tooth scalloped embossed metallic
 * gold foil notary seal ("ACTIVE" / "12 YRS") with transparent outer alpha.
 */
export function createGoldSealPbrMaps(): GoldSealPbrMaps {
  const size = GOLD_SEAL_SIZE;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const teeth = 36;
  const baseR = 117.5;
  const toothAmp = 6.2;

  const heightField = new Float32Array(size * size);
  const alphaMask = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const dy = y - cy;
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const r = Math.hypot(dx, dy);
      const theta = Math.atan2(dy, dx);
      const rEdge = baseR + toothAmp * Math.cos(teeth * theta);
      const edgeDist = rEdge - r;
      const alpha = smoothstep(-1.1, 1.1, edgeDist);
      const idx = y * size + x;
      alphaMask[idx] = alpha;

      if (alpha <= 0) {
        heightField[idx] = 0;
        continue;
      }

      // Scalloped outer rim dome bevel
      const rimBevel = 0.42 * smoothstep(0, 7.5, edgeDist);
      // Outer embossed ring
      const outerRing = 0.34 * Math.exp(-Math.pow((r - 98) / 2.2, 2));
      // Concentric beaded pearl ring (48 embossed dots)
      const beadWave = 0.5 + 0.5 * Math.cos(48 * theta);
      const beadRing = 0.32 * (0.35 + 0.65 * beadWave) * Math.exp(-Math.pow((r - 89) / 2.5, 2));
      // Inner medallion step ridge
      const innerRing = 0.28 * Math.exp(-Math.pow((r - 79) / 2.0, 2));
      // Brushed radial metallic micro-grain inside medallion
      const brushed =
        r < 78 ? 0.028 * Math.sin(theta * 54 + r * 0.25) + 0.018 * Math.cos(theta * 88 - r * 0.18) : 0;

      heightField[idx] = Math.max(
        0,
        Math.min(1, 0.22 + rimBevel + outerRing + beadRing + innerRing + brushed),
      );
    }
  }

  // 1. Color map (SRGB with transparent outer alpha & dark-bronze embossed text)
  const colorSurface = createCanvas(size);
  const cCtx = colorSurface.ctx;
  cCtx.clearRect(0, 0, size, size);

  cCtx.save();
  cCtx.beginPath();
  const steps = teeth * 8;
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * TAU;
    const rad = baseR + toothAmp * Math.cos(teeth * theta);
    const px = cx + rad * Math.cos(theta);
    const py = cy + rad * Math.sin(theta);
    if (i === 0) cCtx.moveTo(px, py);
    else cCtx.lineTo(px, py);
  }
  cCtx.closePath();
  cCtx.clip();

  const baseGrad = cCtx.createLinearGradient(16, 16, size - 16, size - 16);
  baseGrad.addColorStop(0, "#F9E79F");
  baseGrad.addColorStop(0.26, "#D9AC42");
  baseGrad.addColorStop(0.5, "#FFF5C8");
  baseGrad.addColorStop(0.76, "#B58522");
  baseGrad.addColorStop(1, "#E7C160");
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  const domeGrad = cCtx.createRadialGradient(cx - 26, cy - 30, 8, cx, cy, 134);
  domeGrad.addColorStop(0, "rgba(255, 250, 224, 0.72)");
  domeGrad.addColorStop(0.42, "rgba(235, 198, 98, 0.28)");
  domeGrad.addColorStop(0.82, "rgba(176, 128, 32, 0.45)");
  domeGrad.addColorStop(1, "rgba(118, 82, 16, 0.68)");
  cCtx.fillStyle = domeGrad;
  cCtx.fillRect(0, 0, size, size);

  // Concentric embossed ring tints
  cCtx.strokeStyle = "rgba(116, 80, 16, 0.56)";
  cCtx.lineWidth = 2.4;
  cCtx.beginPath();
  cCtx.arc(cx, cy, 98, 0, TAU);
  cCtx.stroke();

  cCtx.save();
  cCtx.setLineDash([3.6, 5.2]);
  cCtx.strokeStyle = "rgba(255, 248, 212, 0.9)";
  cCtx.lineWidth = 2.2;
  cCtx.beginPath();
  cCtx.arc(cx, cy, 89, 0, TAU);
  cCtx.stroke();
  cCtx.restore();

  cCtx.strokeStyle = "rgba(130, 92, 20, 0.54)";
  cCtx.lineWidth = 2;
  cCtx.beginPath();
  cCtx.arc(cx, cy, 79, 0, TAU);
  cCtx.stroke();

  // Centered dark-bronze embossed typography ("ACTIVE" / "12 YRS")
  cCtx.textAlign = "center";
  cCtx.textBaseline = "middle";

  cCtx.font = '700 20px "JetBrains Mono", monospace';
  cCtx.fillStyle = "rgba(255, 246, 204, 0.78)";
  cCtx.fillText("ACTIVE", cx, cy - 24 + 1.4);
  cCtx.fillStyle = "#3E2B07";
  cCtx.fillText("ACTIVE", cx, cy - 24);

  cCtx.font = '700 49px "Oswald", sans-serif';
  cCtx.fillStyle = "rgba(255, 246, 204, 0.82)";
  cCtx.fillText("12 YRS", cx, cy + 19 + 1.6);
  cCtx.fillStyle = "#3E2B07";
  cCtx.fillText("12 YRS", cx, cy + 19);
  cCtx.restore();

  // 2. Normal map + 3. Roughness map
  const normalSurface = createCanvas(size);
  const roughSurface = createCanvas(size);
  const normalImg = normalSurface.ctx.createImageData(size, size);
  const roughImg = roughSurface.ctx.createImageData(size, size);
  const nData = normalImg.data;
  const rData = roughImg.data;
  const normalStrength = 2.35;

  for (let y = 0; y < size; y++) {
    const ym = Math.max(0, y - 1) * size;
    const y0 = y * size;
    const yp = Math.min(size - 1, y + 1) * size;
    const dy = y - cy;

    for (let x = 0; x < size; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(size - 1, x + 1);
      const pIdx = y0 + x;
      const out = pIdx * 4;
      const alpha = alphaMask[pIdx];

      if (alpha < 0.05) {
        nData[out] = 128;
        nData[out + 1] = 128;
        nData[out + 2] = 255;
        nData[out + 3] = 255;
        rData[out] = 82;
        rData[out + 1] = 82;
        rData[out + 2] = 82;
        rData[out + 3] = 255;
        continue;
      }

      const tl = heightField[ym + xm];
      const t = heightField[ym + x];
      const tr = heightField[ym + xp];
      const l = heightField[y0 + xm];
      const rr = heightField[y0 + xp];
      const bl = heightField[yp + xm];
      const bVal = heightField[yp + x];
      const br = heightField[yp + xp];

      const gx = tl + 2 * l + bl - (tr + 2 * rr + br);
      const gy = bl + 2 * bVal + br - (tl + 2 * t + tr);

      let nx = gx * normalStrength;
      let ny = gy * normalStrength;
      let nz = 1;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      nData[out] = Math.round((nx * 0.5 + 0.5) * 255);
      nData[out + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nData[out + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nData[out + 3] = 255;

      // Glossy toothed rim (~0.20) vs brushed satin medallion face (~0.32)
      const dx = x - cx;
      const r = Math.hypot(dx, dy);
      const theta = Math.atan2(dy, dx);
      const brushNoise = Math.sin(theta * 44 + r * 0.2) * 0.025 + (hash2d(x, y, 419) - 0.5) * 0.03;
      const baseRough = r > 94 ? 0.2 : r > 83 ? 0.24 : 0.32;
      const roughByte = Math.round(Math.max(0.14, Math.min(0.45, baseRough + brushNoise)) * 255);
      rData[out] = roughByte;
      rData[out + 1] = roughByte;
      rData[out + 2] = roughByte;
      rData[out + 3] = 255;
    }
  }

  normalSurface.ctx.putImageData(normalImg, 0, 0);
  roughSurface.ctx.putImageData(roughImg, 0, 0);

  const colorMap = configureClampedTexture(colorSurface.canvas, THREE.SRGBColorSpace);
  const normalMap = configureClampedTexture(normalSurface.canvas, THREE.NoColorSpace);
  const roughnessMap = configureClampedTexture(roughSurface.canvas, THREE.NoColorSpace);

  return {
    colorMap,
    normalMap,
    roughnessMap,
    dispose: () => {
      colorMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}
