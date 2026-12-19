import { useEffect, useRef } from "react";
import type { MatTheme } from "./CuttingMat";

const W = 640, H = 360;

type CanopyCfg = {
  farOpacity: number; nearOpacity: number; sunOpacity: number;
  sunBoost: number; sunInner: string; sunMid: string;
};

const CONFIGS: Record<MatTheme, CanopyCfg> = {
  classic: { farOpacity: 0.84, nearOpacity: 0.42, sunOpacity: 0.88, sunBoost: 1.12, sunInner: "255,246,214", sunMid: "255,239,192" },
  pine: { farOpacity: 0.78, nearOpacity: 0.38, sunOpacity: 0.92, sunBoost: 1.2, sunInner: "255,246,212", sunMid: "255,238,190" },
  graphite: { farOpacity: 0.68, nearOpacity: 0.34, sunOpacity: 0.98, sunBoost: 1.46, sunInner: "255,244,210", sunMid: "255,235,184" },
};

const BRANCHES: readonly [number, number, number, number, number, number, number][] = [
  [-24, 34, 78, 52, 168, 128, 7.5],
  [54, -18, 112, 48, 188, 92, 5.2],
  [664, 18, 530, 58, 428, 152, 8.2],
  [596, -20, 502, 74, 412, 116, 4.8],
  [-22, 318, 94, 294, 198, 256, 7.2],
  [662, 304, 548, 286, 448, 224, 6.8],
  [218, -18, 246, 38, 284, 76, 4.2],
];

const FAR_CLUSTERS = [
  [54, 46, 112, 66, 28, 1.15], [166, 22, 92, 52, 20, 1.0], [42, 168, 86, 84, 22, 1.05],
  [78, 308, 128, 68, 26, 1.18], [218, 336, 94, 46, 16, 0.92], [352, 30, 96, 52, 18, 0.94],
  [558, 56, 122, 82, 30, 1.18], [596, 196, 90, 78, 22, 1.08], [546, 312, 126, 68, 28, 1.2],
  [244, 118, 82, 56, 12, 0.88], [408, 222, 86, 56, 12, 0.86],
] as const;

const NEAR_CLUSTERS = [
  [36, 36, 82, 54, 18, 1.18], [604, 44, 92, 62, 20, 1.22],
  [58, 326, 98, 56, 18, 1.2], [588, 318, 96, 58, 18, 1.16],
  [18, 188, 54, 64, 12, 1.05], [622, 178, 58, 66, 12, 1.08],
] as const;

const SUN_POOLS = [
  [292, 146, 134, 0.34], [412, 122, 108, 0.28], [362, 252, 104, 0.26],
  [192, 206, 96, 0.24], [472, 212, 86, 0.2], [252, 74, 82, 0.2],
] as const;

type Leaf = { x: number; y: number; len: number; wid: number; angle: number; alpha: number };

function buildLeaves(clusters: readonly (readonly [number, number, number, number, number, number])[], seed: number, baseA: number, spreadA: number): Leaf[] {
  let s = seed >>> 0;
  const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const out: Leaf[] = [];
  for (const [cx, cy, sx, sy, count, scale] of clusters) {
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, d = Math.pow(rand(), 0.7);
      out.push({
        x: cx + Math.cos(a) * sx * d, y: cy + Math.sin(a) * sy * d,
        len: (26 + rand() * 34) * scale, wid: (10 + rand() * 14) * scale,
        angle: rand() * Math.PI * 2, alpha: baseA + rand() * spreadA,
      });
    }
  }
  return out;
}

const FAR_LEAVES = buildLeaves(FAR_CLUSTERS, 20260808, 0.14, 0.22);
const NEAR_LEAVES = buildLeaves(NEAR_CLUSTERS, 20261219, 0.16, 0.24);

function drawPointedLeaf(ctx: CanvasRenderingContext2D, l: Leaf) {
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(l.angle);
  ctx.fillStyle = `rgba(14,28,22,${l.alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(-l.len * 0.5, 0);
  ctx.quadraticCurveTo(0, -l.wid, l.len * 0.5, 0);
  ctx.quadraticCurveTo(0, l.wid, -l.len * 0.5, 0);
  ctx.fill();
  ctx.restore();
}

function renderFarShadows(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const off = document.createElement("canvas");
  off.width = W; off.height = H;
  const octx = off.getContext("2d");
  if (!octx) return;

  octx.lineCap = "round";
  for (const [x0, y0, cx, cy, x1, y1, lw] of BRANCHES) {
    octx.strokeStyle = "rgba(14,28,22,0.22)";
    octx.lineWidth = lw;
    octx.beginPath();
    octx.moveTo(x0, y0);
    octx.quadraticCurveTo(cx, cy, x1, y1);
    octx.stroke();
  }
  for (const l of FAR_LEAVES) drawPointedLeaf(octx, l);

  ctx.clearRect(0, 0, W, H);
  ctx.save(); ctx.filter = "blur(7.5px)"; ctx.drawImage(off, 0, 0); ctx.restore();
}

function renderNearShadows(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const off = document.createElement("canvas");
  off.width = W; off.height = H;
  const octx = off.getContext("2d");
  if (!octx) return;

  for (const l of NEAR_LEAVES) drawPointedLeaf(octx, l);

  ctx.clearRect(0, 0, W, H);
  ctx.save(); ctx.filter = "blur(3.2px)"; ctx.drawImage(off, 0, 0); ctx.restore();
}

function renderSun(canvas: HTMLCanvasElement, cfg: CanopyCfg): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  for (const [x, y, r, alpha] of SUN_POOLS) {
    const ia = Math.min(0.68, alpha * cfg.sunBoost), ma = Math.min(0.38, ia * 0.48);
    const g = ctx.createRadialGradient(x, y, r * 0.06, x, y, r);
    g.addColorStop(0, `rgba(${cfg.sunInner},${ia.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${cfg.sunMid},${ma.toFixed(3)})`);
    g.addColorStop(1, `rgba(${cfg.sunMid},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

export function CanopyShadows({ enabled = true, theme = "classic" }: { enabled?: boolean; theme?: MatTheme }) {
  const farRef = useRef<HTMLCanvasElement | null>(null);
  const nearRef = useRef<HTMLCanvasElement | null>(null);
  const sunRef = useRef<HTMLCanvasElement | null>(null);
  const paintedRef = useRef(false);
  const cfg = CONFIGS[theme];

  useEffect(() => {
    if (!paintedRef.current && farRef.current && nearRef.current) {
      renderFarShadows(farRef.current);
      renderNearShadows(nearRef.current);
      paintedRef.current = true;
    }
  }, []);
  useEffect(() => {
    if (sunRef.current) renderSun(sunRef.current, CONFIGS[theme]);
  }, [theme]);

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none select-none overflow-hidden transition-opacity duration-500" style={{ zIndex: 30, opacity: enabled ? 1 : 0 }}>
      <canvas ref={farRef} width={W} height={H} className="canopy-layer canopy-drift-shadow transition-opacity duration-300" style={{ mixBlendMode: "multiply", opacity: cfg.farOpacity }} />
      <canvas ref={nearRef} width={W} height={H} className="canopy-layer canopy-drift-near transition-opacity duration-300" style={{ mixBlendMode: "multiply", opacity: cfg.nearOpacity }} />
      <canvas ref={sunRef} width={W} height={H} className="canopy-layer canopy-drift-sun transition-opacity duration-300" style={{ mixBlendMode: "soft-light", opacity: cfg.sunOpacity }} />
    </div>
  );
}
