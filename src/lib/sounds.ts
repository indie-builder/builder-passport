const STORAGE_KEY = "passport-sound-enabled";

let soundEnabledCache: boolean | null = null;
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let userInteracted = false;

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

if (typeof window !== "undefined") {
  const unlock = () => {
    userInteracted = true;
    if (audioCtx?.state === "suspended") void audioCtx.resume().catch(() => {});
  };
  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true, passive: true });
}

export function isSoundEnabled(): boolean {
  if (soundEnabledCache === null) {
    try {
      const raw = typeof window === "undefined" ? null : window.localStorage.getItem(STORAGE_KEY);
      soundEnabledCache = raw !== "false" && raw !== "0";
    } catch {
      soundEnabledCache = true;
    }
  }
  return soundEnabledCache;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabledCache = enabled;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch { /* ignore storage restrictions */ }
}

function getContext(): AudioContext | null {
  if (!isSoundEnabled() || typeof window === "undefined") return null;
  const nav = navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } };
  if (!userInteracted && !nav.userActivation?.hasBeenActive) return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") void audioCtx.resume().catch(() => {});
  return audioCtx.state === "closed" ? null : audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer?.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.65);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029;
    b1 = 0.985 * b1 + w * 0.032;
    b2 = 0.95 * b2 + w * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.4));
  }
  return (noiseBuffer = buf);
}

type NoiseOpts = {
  offset?: number; dur: number; type: BiquadFilterType;
  f0: number; fMid?: number; f1: number; q?: number; gain: number; atk?: number;
};

function playNoise(ctx: AudioContext, o: NoiseOpts): void {
  const t = ctx.currentTime + (o.offset ?? 0);
  const atk = Math.min(o.atk ?? 0.02, o.dur * 0.45);
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const flt = ctx.createBiquadFilter();
  flt.type = o.type;
  flt.Q.setValueAtTime(o.q ?? 1.2, t);
  flt.frequency.setValueAtTime(o.f0, t);
  if (o.fMid !== undefined) flt.frequency.exponentialRampToValueAtTime(o.fMid, t + o.dur * 0.42);
  flt.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.gain, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(ctx.destination);
  src.start(t, Math.random() * Math.max(0, src.buffer.duration - o.dur - 0.01), o.dur + 0.02);
}

function playTone(
  ctx: AudioContext, type: OscillatorType, f0: number, f1: number,
  dur: number, peak: number, atk: number, offset = 0, freqDur = dur,
): void {
  const t = ctx.currentTime + offset;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(f1, t + freqDur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.01);
}

export function playCoverFlip(opening: boolean): void {
  const ctx = getContext();
  if (!ctx) return;
  playNoise(ctx, { dur: 0.24, type: "lowpass", f0: opening ? 320 : 540, fMid: opening ? 920 : 760, f1: opening ? 420 : 240, q: 0.9, gain: 0.14, atk: 0.035 });
  playTone(ctx, "sine", opening ? 96 : 115, opening ? 46 : 48, 0.13, opening ? 0.11 : 0.16, 0.012, opening ? 0.02 : 0.055, 0.12);
}

export function playPaperFlip(direction: "next" | "prev" = "next"): void {
  const ctx = getContext();
  if (!ctx) return;
  const n = direction === "next";
  playNoise(ctx, { dur: 0.2, type: "bandpass", f0: n ? 520 : 620, fMid: n ? 2300 : 1950, f1: n ? 820 : 680, q: 1.35, gain: 0.14, atk: 0.028 });
  playNoise(ctx, { offset: 0.072, dur: 0.055, type: "highpass", f0: 2600, f1: 1600, q: 0.8, gain: 0.042, atk: 0.008 });
}

export function playGatefoldSwing(opening: boolean): void {
  const ctx = getContext();
  if (!ctx) return;
  playNoise(ctx, { dur: 0.18, type: "bandpass", f0: opening ? 420 : 1280, fMid: opening ? 1500 : 880, f1: opening ? 680 : 410, q: 1.1, gain: 0.125, atk: 0.025 });
}

export function playThermalReprint(): void {
  const ctx = getContext();
  if (!ctx) return;
  for (let i = 0; i < 5; i++) {
    playNoise(ctx, { offset: i * 0.07, dur: 0.026, type: "highpass", f0: 2600 + (i % 2) * 320, f1: 1800, q: 1.4, gain: 0.058, atk: 0.004 });
  }
}

export function playStampThunk(): void {
  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, "sine", 165, 56, 0.12, 0.18, 0.009, 0, 0.11);
  playNoise(ctx, { dur: 0.048, type: "bandpass", f0: 1150, f1: 480, q: 1.1, gain: 0.1, atk: 0.004 });
}

export function playCardSlide(opening: boolean): void {
  const ctx = getContext();
  if (!ctx) return;
  playNoise(ctx, { dur: 0.115, type: "bandpass", f0: opening ? 900 : 1680, f1: opening ? 1800 : 860, q: 1.5, gain: 0.09, atk: 0.016 });
}

export function playMicroTick(): void {
  const ctx = getContext();
  if (ctx) playTone(ctx, "triangle", 2200, 1320, 0.022, 0.045, 0.003);
}

export function playShutterClick(): void {
  const ctx = getContext();
  if (!ctx) return;
  playNoise(ctx, { offset: 0, dur: 0.018, type: "highpass", f0: 3400, f1: 1900, q: 1.4, gain: 0.09, atk: 0.002 });
  playNoise(ctx, { offset: 0.026, dur: 0.019, type: "bandpass", f0: 4200, f1: 2100, q: 1.8, gain: 0.08, atk: 0.002 });
  playTone(ctx, "triangle", 1650, 620, 0.018, 0.055, 0.002, 0, 0.016);
}

export function playScanChime(): void {
  const ctx = getContext();
  if (ctx) playTone(ctx, "sine", 880, 1320, 0.18, 0.06, 0.016, 0, 0.14);
}
