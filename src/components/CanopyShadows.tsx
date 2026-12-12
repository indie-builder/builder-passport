import { useEffect, useRef } from "react";
import type { MatTheme } from "./CuttingMat";

const W = 480, H = 270;

type CanopyCfg = { shadowOpacity: number; sunOpacity: number; sunBoost: number; sunInner: string; sunMid: string };
const CONFIGS: Record<MatTheme, CanopyCfg> = {
  classic: { shadowOpacity: 0.72, sunOpacity: 0.75, sunBoost: 1, sunInner: "255,246,218", sunMid: "255,240,200" },
  pine: { shadowOpacity: 0.66, sunOpacity: 0.82, sunBoost: 1.08, sunInner: "255,246,216", sunMid: "255,239,198" },
  graphite: { shadowOpacity: 0.58, sunOpacity: 0.95, sunBoost: 1.38, sunInner: "255,245,214", sunMid: "255,236,190" },
};

const CLUSTERS = [
  [52, 36, 95, 56, 22, 1.1], [140, 14, 80, 44, 16, 0.95], [36, 132, 68, 72, 18, 1.0],
  [64, 238, 110, 58, 22, 1.12], [170, 256, 72, 42, 14, 0.92], [266, 26, 76, 46, 14, 0.9],
  [416, 48, 96, 68, 24, 1.12], [448, 148, 74, 66, 18, 1.05], [412, 238, 108, 56, 24, 1.15], [205, 196, 76, 52, 12, 0.85],
] as const;

const SUN_POOLS = [
  [220, 112, 92, 0.28], [312, 94, 80, 0.24], [282, 186, 76, 0.22],
  [146, 146, 68, 0.2], [356, 158, 62, 0.18], [196, 54, 58, 0.17],
] as const;

const LEAVES = (() => {
  let s = 20260808 >>> 0;
  const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const out: { x: number; y: number; rx: number; ry: number; angle: number; alpha: number }[] = [];
  for (const [cx, cy, sx, sy, count, scale] of CLUSTERS) {
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, d = Math.pow(rand(), 0.72);
      out.push({
        x: cx + Math.cos(a) * sx * d, y: cy + Math.sin(a) * sy * d,
        rx: (11 + rand() * 19) * scale, ry: (6 + rand() * 11) * scale,
        angle: rand() * Math.PI, alpha: 0.14 + rand() * 0.2,
      });
    }
  }
  return out;
})();

function renderShadows(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const off = document.createElement("canvas");
  off.width = W; off.height = H;
  const octx = off.getContext("2d");
  if (!octx) return;
  for (const l of LEAVES) {
    octx.save(); octx.translate(l.x, l.y); octx.rotate(l.angle);
    octx.fillStyle = `rgba(18,34,28,${l.alpha.toFixed(3)})`;
    octx.beginPath(); octx.ellipse(0, 0, l.rx, l.ry, 0, 0, Math.PI * 2); octx.fill();
    octx.restore();
  }
  ctx.clearRect(0, 0, W, H);
  ctx.save(); ctx.filter = "blur(6.5px)"; ctx.drawImage(off, 0, 0); ctx.restore();
}

function renderSun(canvas: HTMLCanvasElement, cfg: CanopyCfg): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  for (const [x, y, r, alpha] of SUN_POOLS) {
    const ia = Math.min(0.65, alpha * cfg.sunBoost), ma = Math.min(0.35, ia * 0.45);
    const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    g.addColorStop(0, `rgba(${cfg.sunInner},${ia.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${cfg.sunMid},${ma.toFixed(3)})`);
    g.addColorStop(1, `rgba(${cfg.sunMid},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

export function CanopyShadows({ enabled = true, theme = "classic" }: { enabled?: boolean; theme?: MatTheme }) {
  const shadowRef = useRef<HTMLCanvasElement | null>(null);
  const sunRef = useRef<HTMLCanvasElement | null>(null);
  const paintedRef = useRef(false);
  const cfg = CONFIGS[theme];

  useEffect(() => {
    if (!paintedRef.current && shadowRef.current) { renderShadows(shadowRef.current); paintedRef.current = true; }
  }, []);
  useEffect(() => {
    if (sunRef.current) renderSun(sunRef.current, CONFIGS[theme]);
  }, [theme]);

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none select-none overflow-hidden transition-opacity duration-500" style={{ zIndex: 30, opacity: enabled ? 1 : 0 }}>
      <canvas ref={shadowRef} width={W} height={H} className="canopy-layer canopy-drift-shadow transition-opacity duration-300" style={{ mixBlendMode: "multiply", opacity: cfg.shadowOpacity }} />
      <canvas ref={sunRef} width={W} height={H} className="canopy-layer canopy-drift-sun transition-opacity duration-300" style={{ mixBlendMode: "soft-light", opacity: cfg.sunOpacity }} />
    </div>
  );
}
