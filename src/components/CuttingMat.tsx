import { useEffect, useRef } from "react";

export type MatTheme = "classic" | "pine" | "graphite";

type MatPalette = {
  bodyBg: string; center: string; mid: string; edge: string; vignette: string;
  grid: string; crosshair: string; border: string; ticks: string; numerals: string; colophon: string;
};

const MAT_PALETTES: Record<MatTheme, MatPalette> = {
  classic: {
    bodyBg: "#4B8158", center: "#558C63", mid: "#4C8259", edge: "#3A6847", vignette: "rgba(14,34,21,0.34)",
    grid: "rgba(255,255,255,0.22)", crosshair: "rgba(255,255,255,0.14)", border: "rgba(255,255,255,0.42)",
    ticks: "rgba(255,255,255,0.46)", numerals: "rgba(255,255,255,0.48)", colophon: "rgba(255,255,255,0.5)",
  },
  pine: {
    bodyBg: "#314D3F", center: "#3F6250", mid: "#314D3F", edge: "#263D31", vignette: "rgba(11,22,16,0.4)",
    grid: "rgba(246,244,236,0.14)", crosshair: "rgba(246,244,236,0.09)", border: "rgba(246,244,236,0.28)",
    ticks: "rgba(246,244,236,0.28)", numerals: "rgba(246,244,236,0.38)", colophon: "rgba(246,244,236,0.42)",
  },
  graphite: {
    bodyBg: "#2D3236", center: "#3B4045", mid: "#2D3236", edge: "#212529", vignette: "rgba(8,10,12,0.46)",
    grid: "rgba(240,238,230,0.11)", crosshair: "rgba(240,238,230,0.075)", border: "rgba(240,238,230,0.26)",
    ticks: "rgba(240,238,230,0.26)", numerals: "rgba(240,238,230,0.36)", colophon: "rgba(240,238,230,0.42)",
  },
};

function createGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const gctx = tile.getContext("2d");
  if (!gctx) return null;
  const img = gctx.createImageData(128, 128);
  let s = 918273645;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const v = (s >>> 24) & 255, b = v > 128 ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = b;
    img.data[i + 3] = Math.round(((v & 31) / 31) * 11);
  }
  gctx.putImageData(img, 0, 0);
  return ctx.createPattern(tile, "repeat");
}

function drawCuttingMat(canvas: HTMLCanvasElement, grainRef: { current: CanvasPattern | null }, theme: MatTheme): void {
  const p = MAT_PALETTES[theme];
  const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.08, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.62);
  bg.addColorStop(0, p.center); bg.addColorStop(0.55, p.mid); bg.addColorStop(1, p.edge);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  if (!grainRef.current) grainRef.current = createGrainPattern(ctx);
  if (grainRef.current) { ctx.fillStyle = grainRef.current; ctx.fillRect(0, 0, w, h); }

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.32, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.64);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, p.vignette);
  ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);

  const compact = w < 768;
  const padX = compact ? Math.max(20, w * 0.05) : Math.max(54, w * 0.062);
  const padY = compact ? Math.max(40, h * 0.075) : Math.max(58, h * 0.085);
  const availW = Math.max(120, w - padX * 2), availH = Math.max(120, h - padY * 2);
  const rows = 11, cols = compact ? Math.max(7, Math.min(21, Math.round((availW / availH) * rows))) : 21;
  const cell = Math.min(availW / cols, availH / rows), gridW = cell * cols, gridH = cell * rows;
  const ox = Math.round((w - gridW) * 0.5) + 0.5, oy = Math.round((h - gridH) * 0.5) + 0.5;

  ctx.lineWidth = 1;
  ctx.strokeStyle = p.grid;
  ctx.beginPath();
  for (let c = 1; c < cols; c++) { const x = Math.round(ox + c * cell) + 0.5; ctx.moveTo(x, oy); ctx.lineTo(x, oy + gridH); }
  for (let r = 1; r < rows; r++) { const y = Math.round(oy + r * cell) + 0.5; ctx.moveTo(ox, y); ctx.lineTo(ox + gridW, y); }
  ctx.stroke();

  if (cell >= 34) {
    ctx.strokeStyle = p.crosshair;
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {
      const cx = ox + (c + 0.5) * cell;
      for (let r = 0; r < rows; r++) {
        const cy = oy + (r + 0.5) * cell;
        ctx.moveTo(cx - 2.5, cy); ctx.lineTo(cx + 2.5, cy); ctx.moveTo(cx, cy - 2.5); ctx.lineTo(cx, cy + 2.5);
      }
    }
    ctx.stroke();
  }

  ctx.strokeStyle = p.border;
  ctx.strokeRect(ox, oy, gridW, gridH);

  const sub = cell >= 32 ? 10 : 5;
  ctx.strokeStyle = p.ticks;
  ctx.beginPath();
  const tickLen = (i: number) => (i % sub === 0 ? 9 : sub === 10 && i % 5 === 0 ? 7 : 4);
  for (let i = 0; i <= cols * sub; i++) {
    const x = ox + (i / sub) * cell, l = tickLen(i);
    ctx.moveTo(x, oy); ctx.lineTo(x, oy - l); ctx.moveTo(x, oy + gridH); ctx.lineTo(x, oy + gridH + l);
  }
  for (let j = 0; j <= rows * sub; j++) {
    const y = oy + (j / sub) * cell, l = tickLen(j);
    ctx.moveTo(ox, y); ctx.lineTo(ox - l, y); ctx.moveTo(ox + gridW, y); ctx.lineTo(ox + gridW + l, y);
  }
  ctx.stroke();

  const fontSize = Math.max(9, Math.min(11, Math.round(cell * 0.165)));
  ctx.font = `500 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = p.numerals; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let c = 1; c < cols; c++) {
    const x = ox + c * cell, s = String(c);
    ctx.fillText(s, x, oy - 19); ctx.fillText(s, x, oy + gridH + 19);
  }
  for (let r = 1; r < rows; r++) {
    const y = oy + r * cell, s = String(r);
    ctx.fillText(s, ox - 21, y); ctx.fillText(s, ox + gridW + 21, y);
  }

  const cs = compact ? 9 : 10.5;
  ctx.font = `500 ${cs}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = p.colophon; ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText("CHEN YUAN · BUILDER PASSPORT", ox, Math.min(h - cs - 12, oy + gridH + 33));
}

export function CuttingMat({ theme = "classic" }: { theme?: MatTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const grainRef = useRef<CanvasPattern | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    document.body.style.backgroundColor = MAT_PALETTES[theme].bodyBg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", MAT_PALETTES[theme].bodyBg);

    let rafId = 0;
    let cancelled = false;
    const render = () => { rafId = 0; drawCuttingMat(canvas, grainRef, theme); };
    render();
    void document.fonts?.ready.then(() => { if (!cancelled) render(); });
    const onResize = () => { if (rafId) cancelAnimationFrame(rafId); rafId = requestAnimationFrame(render); };
    window.addEventListener("resize", onResize);
    return () => { cancelled = true; window.removeEventListener("resize", onResize); if (rafId) cancelAnimationFrame(rafId); };
  }, [theme]);

  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none select-none" />;
}
