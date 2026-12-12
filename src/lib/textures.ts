export const LEATHER_BASE_COLOR = "#334383";
export const PAPER_BASE_COLOR = "#F1EFE7";

let cachedLeatherUrl: string | null = null;
let cachedPaperUrl: string | null = null;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a seamlessly tileable fine tumbled calfskin indigo leather texture (#394A8F -> #273368)
 * using domain-warped toroidal Worley pebble cells with soft beveled specular shading.
 */
export function getLeatherTextureUrl(): string {
  if (cachedLeatherUrl !== null) return cachedLeatherUrl;
  if (typeof document === "undefined") return "";

  const size = 192;
  const grid = 24;
  const cellSize = size / grid;
  const rand = createSeededRandom(20260412);

  const pointsX = new Float32Array(grid * grid);
  const pointsY = new Float32Array(grid * grid);
  const cellHeight = new Float32Array(grid * grid);
  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const idx = gy * grid + gx;
      pointsX[idx] = (gx + 0.14 + rand() * 0.72) * cellSize;
      pointsY[idx] = (gy + 0.14 + rand() * 0.72) * cellSize;
      // Slight per-pebble elevation variance breaks up geometric uniformity
      cellHeight[idx] = 0.88 + rand() * 0.24;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const tau = (Math.PI * 2) / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Seamless toroidal domain warp turns straight Voronoi edges into organic leather creases
      const warpX =
        Math.sin(y * tau * 3 + x * tau * 1) * 1.45 +
        Math.cos(y * tau * 6 - x * tau * 4) * 0.65;
      const warpY =
        Math.cos(x * tau * 3 - y * tau * 2) * 1.45 +
        Math.sin(x * tau * 5 + y * tau * 6) * 0.65;

      const sx = ((x + warpX) % size + size) % size;
      const sy = ((y + warpY) % size + size) % size;
      const gx = Math.floor(sx / cellSize);
      const gy = Math.floor(sy / cellSize);

      let d1 = 1e9;
      let d2 = 1e9;
      let bestDx = 0;
      let bestDy = 0;
      let bestH = 1;

      for (let oy = -1; oy <= 1; oy++) {
        const ny = (gy + oy + grid) % grid;
        const wrapY = gy + oy < 0 ? -size : gy + oy >= grid ? size : 0;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = (gx + ox + grid) % grid;
          const wrapX = gx + ox < 0 ? -size : gx + ox >= grid ? size : 0;
          const idx = ny * grid + nx;
          // Mild horizontal stretch gives authentic natural calfskin grain direction
          const dx = (pointsX[idx] + wrapX - sx) * 1.08;
          const dy = (pointsY[idx] + wrapY - sy) * 0.94;
          const dist = Math.hypot(dx, dy);

          if (dist < d1) {
            d2 = d1;
            d1 = dist;
            bestDx = dx;
            bestDy = dy;
            bestH = cellHeight[idx];
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }

      // Soft rounded pebble valley rather than sharp dark cracks
      const rawEdge = Math.min(1, (d2 - d1) / (cellSize * 0.48));
      const dome = Math.pow(rawEdge, 0.45) * bestH;
      const norm = d1 > 0.001 ? 1 / d1 : 0;
      const bevel = (bestDx * -0.66 + bestDy * -0.75) * norm * (0.28 + rawEdge * 0.42);
      const poreGrain = (rand() - 0.5) * 0.055;

      // Subtle, luxurious calfskin contrast range matching Google Builder Passport
      const shade = Math.max(0, Math.min(1, 0.3 + dome * 0.46 + bevel * 0.16 + poreGrain));

      // Deep indigo crevice (#263266) -> royal midtone (#394A8F) -> soft lit pebble (#5064B3)
      const r = Math.round(37 + shade * 41);
      const g = Math.round(49 + shade * 49);
      const b = Math.round(101 + shade * 77);

      const offset = (y * size + x) * 4;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
      data[offset + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  cachedLeatherUrl = canvas.toDataURL("image/png");
  return cachedLeatherUrl;
}

/**
 * Generates a seamlessly tileable archival cream paper fiber & speckle texture (#F1EFE7).
 */
export function getPaperTextureUrl(): string {
  if (cachedPaperUrl !== null) return cachedPaperUrl;
  if (typeof document === "undefined") return "";

  const size = 240;
  const rand = createSeededRandom(20142026);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = PAPER_BASE_COLOR;
  ctx.fillRect(0, 0, size, size);

  // Subtle pixel tooth
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const delta = (rand() - 0.5) * 7;
    data[i] = Math.min(255, Math.max(0, data[i] + delta));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + delta));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + delta * 0.9));
  }
  ctx.putImageData(img, 0, 0);

  // Cotton fibers wrapped toroidally so tiles join cleanly
  ctx.lineWidth = 0.65;
  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 11;
    const angle = rand() * Math.PI * 2;
    const dx = Math.cos(angle) * len;
    const dy = Math.sin(angle) * len;
    ctx.strokeStyle =
      rand() > 0.5
        ? `rgba(168, 160, 142, ${0.06 + rand() * 0.08})`
        : `rgba(255, 253, 248, ${0.14 + rand() * 0.14})`;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const sx = x + ox;
        const sy = y + oy;
        if (sx + len < 0 || sx - len > size || sy + len < 0 || sy - len > size) continue;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + dx, sy + dy);
        ctx.stroke();
      }
    }
  }

  // Archival organic speckles (warm mineral pulp flecks)
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const radius = 0.4 + rand() * 0.95;
    ctx.fillStyle =
      rand() > 0.25
        ? `rgba(148, 138, 120, ${0.08 + rand() * 0.12})`
        : `rgba(105, 96, 82, ${0.09 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedPaperUrl = canvas.toDataURL("image/png");
  return cachedPaperUrl;
}

/**
 * Registers generated canvas texture URLs as CSS custom properties on :root
 * so pure CSS classes (.leather-cover, .paper-surface) automatically receive them.
 */
export function initPassportTextures(): void {
  if (typeof document === "undefined") return;
  const leather = getLeatherTextureUrl();
  const paper = getPaperTextureUrl();
  const root = document.documentElement.style;
  if (leather) {
    root.setProperty("--leather-texture", `url("${leather}")`);
  }
  if (paper) {
    root.setProperty("--paper-texture", `url("${paper}")`);
  }
}
