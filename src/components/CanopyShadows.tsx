import { useEffect, useRef } from "react";
import type { MatTheme } from "./CuttingMat";

const BUFFER_W = 480;
const BUFFER_H = 270;

interface LeafSpec {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  alpha: number;
}

interface SunPoolSpec {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface CanopyThemeConfig {
  shadowOpacity: number;
  sunOpacity: number;
  sunBoost: number;
  sunRgbInner: string;
  sunRgbMid: string;
}

const CANOPY_THEME_CONFIG: Record<MatTheme, CanopyThemeConfig> = {
  classic: {
    shadowOpacity: 0.72,
    sunOpacity: 0.75,
    sunBoost: 1,
    sunRgbInner: "255, 246, 218",
    sunRgbMid: "255, 240, 200",
  },
  pine: {
    shadowOpacity: 0.66,
    sunOpacity: 0.82,
    sunBoost: 1.08,
    sunRgbInner: "255, 246, 216",
    sunRgbMid: "255, 239, 198",
  },
  graphite: {
    shadowOpacity: 0.58,
    sunOpacity: 0.95,
    sunBoost: 1.38,
    sunRgbInner: "255, 245, 214",
    sunRgbMid: "255, 236, 190",
  },
};

function seededRand(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Deterministic organic foliage clusters framing the sunlit desk, matching
 * Google AI Studio Builder Passport's dappled tree canopy.
 */
function buildCanopyScene(): { leaves: LeafSpec[]; sunPools: SunPoolSpec[] } {
  const rand = seededRand(20260808);
  const leaves: LeafSpec[] = [];

  const clusters: {
    cx: number;
    cy: number;
    spreadX: number;
    spreadY: number;
    count: number;
    scale: number;
  }[] = [
    // Top-left overhanging bough
    { cx: 52, cy: 36, spreadX: 95, spreadY: 56, count: 22, scale: 1.1 },
    { cx: 140, cy: 14, spreadX: 80, spreadY: 44, count: 16, scale: 0.95 },
    // Mid-left trailing branch
    { cx: 36, cy: 132, spreadX: 68, spreadY: 72, count: 18, scale: 1.0 },
    // Bottom-left foliage cluster
    { cx: 64, cy: 238, spreadX: 110, spreadY: 58, count: 22, scale: 1.12 },
    { cx: 170, cy: 256, spreadX: 72, spreadY: 42, count: 14, scale: 0.92 },
    // Top-center wispy branch reaching over the book
    { cx: 266, cy: 26, spreadX: 76, spreadY: 46, count: 14, scale: 0.9 },
    // Top-right & mid-right lush canopy
    { cx: 416, cy: 48, spreadX: 96, spreadY: 68, count: 24, scale: 1.12 },
    { cx: 448, cy: 148, spreadX: 74, spreadY: 66, count: 18, scale: 1.05 },
    // Bottom-right dense shadow mass
    { cx: 412, cy: 238, spreadX: 108, spreadY: 56, count: 24, scale: 1.15 },
    // Soft diagonal shadow dappled lightly across center-lower book
    { cx: 205, cy: 196, spreadX: 76, spreadY: 52, count: 12, scale: 0.85 },
  ];

  for (const cluster of clusters) {
    for (let i = 0; i < cluster.count; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.pow(rand(), 0.72);
      const x = cluster.cx + Math.cos(a) * cluster.spreadX * d;
      const y = cluster.cy + Math.sin(a) * cluster.spreadY * d;
      const rx = (11 + rand() * 19) * cluster.scale;
      const ry = (6 + rand() * 11) * cluster.scale;
      leaves.push({
        x,
        y,
        rx,
        ry,
        angle: rand() * Math.PI,
        alpha: 0.14 + rand() * 0.2,
      });
    }
  }

  const sunPools: SunPoolSpec[] = [
    { x: 220, y: 112, r: 92, alpha: 0.28 },
    { x: 312, y: 94, r: 80, alpha: 0.24 },
    { x: 282, y: 186, r: 76, alpha: 0.22 },
    { x: 146, y: 146, r: 68, alpha: 0.2 },
    { x: 356, y: 158, r: 62, alpha: 0.18 },
    { x: 196, y: 54, r: 58, alpha: 0.17 },
  ];

  return { leaves, sunPools };
}

const SCENE = buildCanopyScene();

/**
 * Draws all leaves unblurred onto an offscreen canvas, then blits once with
 * a single Gaussian blur pass (1 blur total on mount instead of 188/frame).
 */
function renderStaticShadowLayer(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const offscreen = document.createElement("canvas");
  offscreen.width = BUFFER_W;
  offscreen.height = BUFFER_H;
  const offCtx = offscreen.getContext("2d");
  if (!offCtx) return;

  for (const leaf of SCENE.leaves) {
    offCtx.save();
    offCtx.translate(leaf.x, leaf.y);
    offCtx.rotate(leaf.angle);
    offCtx.fillStyle = `rgba(18, 34, 28, ${leaf.alpha.toFixed(3)})`;
    offCtx.beginPath();
    offCtx.ellipse(0, 0, leaf.rx, leaf.ry, 0, 0, Math.PI * 2);
    offCtx.fill();
    offCtx.restore();
  }

  ctx.clearRect(0, 0, BUFFER_W, BUFFER_H);
  ctx.save();
  ctx.filter = "blur(6.5px)";
  ctx.drawImage(offscreen, 0, 0);
  ctx.restore();
}

function renderStaticSunLayer(canvas: HTMLCanvasElement, config: CanopyThemeConfig): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, BUFFER_W, BUFFER_H);
  for (const pool of SCENE.sunPools) {
    const innerAlpha = Math.min(0.65, pool.alpha * config.sunBoost);
    const midAlpha = Math.min(0.35, innerAlpha * 0.45);
    const grad = ctx.createRadialGradient(pool.x, pool.y, pool.r * 0.08, pool.x, pool.y, pool.r);
    grad.addColorStop(0, `rgba(${config.sunRgbInner}, ${innerAlpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(${config.sunRgbMid}, ${midAlpha.toFixed(3)})`);
    grad.addColorStop(1, `rgba(${config.sunRgbMid}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pool.x, pool.y, pool.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function CanopyShadows({
  enabled = true,
  theme = "classic",
}: {
  enabled?: boolean;
  theme?: MatTheme;
}) {
  const shadowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sunCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const shadowRenderedRef = useRef(false);

  const config = CANOPY_THEME_CONFIG[theme];

  useEffect(() => {
    if (shadowRenderedRef.current) return;
    const shadowCanvas = shadowCanvasRef.current;
    if (!shadowCanvas) return;

    renderStaticShadowLayer(shadowCanvas);
    shadowRenderedRef.current = true;
  }, []);

  useEffect(() => {
    const sunCanvas = sunCanvasRef.current;
    if (!sunCanvas) return;

    renderStaticSunLayer(sunCanvas, CANOPY_THEME_CONFIG[theme]);
  }, [theme]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none select-none overflow-hidden transition-opacity duration-500"
      style={{
        zIndex: 30,
        opacity: enabled ? 1 : 0,
      }}
    >
      <canvas
        ref={shadowCanvasRef}
        width={BUFFER_W}
        height={BUFFER_H}
        className="canopy-layer canopy-drift-shadow transition-opacity duration-300"
        style={{
          mixBlendMode: "multiply",
          opacity: config.shadowOpacity,
        }}
      />
      <canvas
        ref={sunCanvasRef}
        width={BUFFER_W}
        height={BUFFER_H}
        className="canopy-layer canopy-drift-sun transition-opacity duration-300"
        style={{
          mixBlendMode: "soft-light",
          opacity: config.sunOpacity,
        }}
      />
    </div>
  );
}
