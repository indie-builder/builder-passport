import { useEffect, useRef } from "react";

export type MatTheme = "classic" | "pine" | "graphite";

interface MatPalette {
  bodyBg: string;
  center: string;
  mid: string;
  edge: string;
  vignetteOuter: string;
  grid: string;
  crosshair: string;
  border: string;
  ticks: string;
  numerals: string;
  colophon: string;
}

const MAT_PALETTES: Record<MatTheme, MatPalette> = {
  classic: {
    bodyBg: "#4B8158",
    center: "#558C63",
    mid: "#4C8259",
    edge: "#3A6847",
    vignetteOuter: "rgba(14, 34, 21, 0.34)",
    grid: "rgba(255, 255, 255, 0.22)",
    crosshair: "rgba(255, 255, 255, 0.14)",
    border: "rgba(255, 255, 255, 0.42)",
    ticks: "rgba(255, 255, 255, 0.46)",
    numerals: "rgba(255, 255, 255, 0.48)",
    colophon: "rgba(255, 255, 255, 0.5)",
  },
  pine: {
    bodyBg: "#314D3F",
    center: "#3F6250",
    mid: "#314D3F",
    edge: "#263D31",
    vignetteOuter: "rgba(11, 22, 16, 0.4)",
    grid: "rgba(246, 244, 236, 0.14)",
    crosshair: "rgba(246, 244, 236, 0.09)",
    border: "rgba(246, 244, 236, 0.28)",
    ticks: "rgba(246, 244, 236, 0.28)",
    numerals: "rgba(246, 244, 236, 0.38)",
    colophon: "rgba(246, 244, 236, 0.42)",
  },
  graphite: {
    bodyBg: "#2D3236",
    center: "#3B4045",
    mid: "#2D3236",
    edge: "#212529",
    vignetteOuter: "rgba(8, 10, 12, 0.46)",
    grid: "rgba(240, 238, 230, 0.11)",
    crosshair: "rgba(240, 238, 230, 0.075)",
    border: "rgba(240, 238, 230, 0.26)",
    ticks: "rgba(240, 238, 230, 0.26)",
    numerals: "rgba(240, 238, 230, 0.36)",
    colophon: "rgba(240, 238, 230, 0.42)",
  },
};

const COLS = 21; // Grid interior lines numbered 1..20
const ROWS = 11; // Grid interior lines numbered 1..10

function createGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement("canvas");
  tile.width = 128;
  tile.height = 128;
  const gctx = tile.getContext("2d");
  if (!gctx) return null;

  const img = gctx.createImageData(128, 128);
  const data = img.data;
  let s = 918273645;
  for (let i = 0; i < data.length; i += 4) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const v = (s >>> 24) & 255;
    const bright = v > 128 ? 255 : 0;
    data[i] = bright;
    data[i + 1] = bright;
    data[i + 2] = bright;
    data[i + 3] = Math.round(((v & 31) / 31) * 11);
  }
  gctx.putImageData(img, 0, 0);
  return ctx.createPattern(tile, "repeat");
}

function drawCuttingMat(
  canvas: HTMLCanvasElement,
  grainRef: { current: CanvasPattern | null },
  theme: MatTheme
): void {
  const palette = MAT_PALETTES[theme];
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Matte rubber base with subtle overhead studio warmth
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.46,
    Math.min(width, height) * 0.08,
    width * 0.5,
    height * 0.5,
    Math.hypot(width, height) * 0.62
  );
  bgGrad.addColorStop(0, palette.center);
  bgGrad.addColorStop(0.55, palette.mid);
  bgGrad.addColorStop(1, palette.edge);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle rubber matte speckle grain
  if (!grainRef.current) {
    grainRef.current = createGrainPattern(ctx);
  }
  if (grainRef.current) {
    ctx.fillStyle = grainRef.current;
    ctx.fillRect(0, 0, width, height);
  }

  // 3. Soft corner edge vignette
  const vignette = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.32,
    width * 0.5,
    height * 0.5,
    Math.hypot(width, height) * 0.64
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, palette.vignetteOuter);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // 4. Compute square grid geometry (21x11 cells -> 1..20 horizontal, 1..10 vertical)
  const isCompact = width < 768;
  const padX = isCompact ? Math.max(20, width * 0.05) : Math.max(54, width * 0.062);
  const padY = isCompact ? Math.max(40, height * 0.075) : Math.max(58, height * 0.085);

  const availW = Math.max(120, width - padX * 2);
  const availH = Math.max(120, height - padY * 2);

  // On desktop keep exact 21x11 square grid; on tall narrow screens adapt columns to preserve square cells
  const cols = isCompact ? Math.max(7, Math.min(COLS, Math.round((availW / availH) * ROWS))) : COLS;
  const rows = ROWS;
  const cell = Math.min(availW / cols, availH / rows);
  const gridW = cell * cols;
  const gridH = cell * rows;
  const ox = Math.round((width - gridW) * 0.5) + 0.5;
  const oy = Math.round((height - gridH) * 0.5) + 0.5;

  // 5. Internal grid lines
  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.grid;
  ctx.beginPath();
  for (let c = 1; c < cols; c++) {
    const x = Math.round(ox + c * cell) + 0.5;
    ctx.moveTo(x, oy);
    ctx.lineTo(x, oy + gridH);
  }
  for (let r = 1; r < rows; r++) {
    const y = Math.round(oy + r * cell) + 0.5;
    ctx.moveTo(ox, y);
    ctx.lineTo(ox + gridW, y);
  }
  ctx.stroke();

  // 6. Subtle half-unit center crosshairs inside cells
  if (cell >= 34) {
    const arm = 2.5;
    ctx.strokeStyle = palette.crosshair;
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {
      const cx = ox + (c + 0.5) * cell;
      for (let r = 0; r < rows; r++) {
        const cy = oy + (r + 0.5) * cell;
        ctx.moveTo(cx - arm, cy);
        ctx.lineTo(cx + arm, cy);
        ctx.moveTo(cx, cy - arm);
        ctx.lineTo(cx, cy + arm);
      }
    }
    ctx.stroke();
  }

  // 7. Outer crisp border
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(ox, oy, gridW, gridH);

  // 8. Millimeter perimeter ruler ticks (10 sub-divisions per unit on all 4 edges)
  const subStep = cell >= 32 ? 10 : 5;
  const shortTick = 4;
  const midTick = 7;
  const majorTick = 9;

  ctx.strokeStyle = palette.ticks;
  ctx.lineWidth = 1;
  ctx.beginPath();

  // Top & bottom horizontal ticks
  for (let i = 0; i <= cols * subStep; i++) {
    const x = ox + (i / subStep) * cell;
    const isMajor = i % subStep === 0;
    const isMid = subStep === 10 && i % 5 === 0 && !isMajor;
    const len = isMajor ? majorTick : isMid ? midTick : shortTick;

    ctx.moveTo(x, oy);
    ctx.lineTo(x, oy - len);
    ctx.moveTo(x, oy + gridH);
    ctx.lineTo(x, oy + gridH + len);
  }

  // Left & right vertical ticks
  for (let j = 0; j <= rows * subStep; j++) {
    const y = oy + (j / subStep) * cell;
    const isMajor = j % subStep === 0;
    const isMid = subStep === 10 && j % 5 === 0 && !isMajor;
    const len = isMajor ? majorTick : isMid ? midTick : shortTick;

    ctx.moveTo(ox, y);
    ctx.lineTo(ox - len, y);
    ctx.moveTo(ox + gridW, y);
    ctx.lineTo(ox + gridW + len, y);
  }
  ctx.stroke();

  // 9. Coordinate numbers (1..20 horizontal on top & bottom, 1..10 vertical on left & right)
  const fontSize = Math.max(9, Math.min(11, Math.round(cell * 0.165)));
  ctx.font = `500 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = palette.numerals;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const labelOffset = majorTick + 10;
  for (let c = 1; c < cols; c++) {
    const x = ox + c * cell;
    const label = String(c);
    ctx.fillText(label, x, oy - labelOffset);
    ctx.fillText(label, x, oy + gridH + labelOffset);
  }

  for (let r = 1; r < rows; r++) {
    const y = oy + r * cell;
    const label = String(r);
    ctx.fillText(label, ox - labelOffset - 2, y);
    ctx.fillText(label, ox + gridW + labelOffset + 2, y);
  }

  // 10. Subtle bottom-left colophon
  const colophonSize = isCompact ? 9 : 10.5;
  ctx.font = `500 ${colophonSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = palette.colophon;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const colophonY = Math.min(height - colophonSize - 12, oy + gridH + labelOffset + 14);
  ctx.fillText("CHEN YUAN · BUILDER PASSPORT", ox, colophonY);
}

export function CuttingMat({ theme = "classic" }: { theme?: MatTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const grainRef = useRef<CanvasPattern | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const palette = MAT_PALETTES[theme];
    document.body.style.backgroundColor = palette.bodyBg;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", palette.bodyBg);
    }

    let rafId = 0;
    const render = () => {
      rafId = 0;
      drawCuttingMat(canvas, grainRef, theme);
    };

    render();

    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(render);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
