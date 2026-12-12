const STORAGE_KEY = "passport-sound-enabled";

let soundEnabledCache: boolean | null = null;
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let userInteracted = false;
let gestureHooksInstalled = false;

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function readPersistedEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "false" || raw === "0") return false;
    return true;
  } catch {
    return true;
  }
}

function installGestureHooks(): void {
  if (gestureHooksInstalled || typeof window === "undefined") return;
  gestureHooksInstalled = true;

  const markInteracted = () => {
    userInteracted = true;
    if (audioCtx && audioCtx.state === "suspended") {
      void audioCtx.resume().catch(() => {});
    }
  };

  window.addEventListener("pointerdown", markInteracted, { capture: true, passive: true });
  window.addEventListener("keydown", markInteracted, { capture: true, passive: true });
}

installGestureHooks();

export function isSoundEnabled(): boolean {
  if (soundEnabledCache === null) {
    soundEnabledCache = readPersistedEnabled();
  }
  return soundEnabledCache;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabledCache = enabled;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage restrictions
  }
}

function getContext(): AudioContext | null {
  if (!isSoundEnabled() || typeof window === "undefined") return null;

  // Never create/resume an AudioContext prior to user gesture (prevents Chrome autoplay warnings)
  const navActivation = (
    navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }
  ).userActivation;
  if (!userInteracted && !navActivation?.hasBeenActive) {
    return null;
  }

  if (!audioCtx) {
    const Ctor =
      window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  if (audioCtx.state === "closed") {
    return null;
  }

  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.65);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Softly shaped pink-ish noise sounds much warmer and more organic than raw white noise
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
  }

  noiseBuffer = buffer;
  return buffer;
}

function playFilteredNoise(
  ctx: AudioContext,
  options: {
    startOffset?: number;
    duration: number;
    filterType: BiquadFilterType;
    startFreq: number;
    midFreq?: number;
    endFreq: number;
    q?: number;
    peakGain: number;
    attack?: number;
  },
): void {
  const now = ctx.currentTime + (options.startOffset ?? 0);
  const dur = options.duration;
  const attack = Math.min(options.attack ?? 0.02, dur * 0.45);

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = options.filterType;
  filter.Q.setValueAtTime(options.q ?? 1.2, now);
  filter.frequency.setValueAtTime(options.startFreq, now);
  if (options.midFreq !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(options.midFreq, now + dur * 0.42);
    filter.frequency.exponentialRampToValueAtTime(options.endFreq, now + dur);
  } else {
    filter.frequency.exponentialRampToValueAtTime(options.endFreq, now + dur);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(options.peakGain, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  const maxOffset = Math.max(0, src.buffer.duration - dur - 0.01);
  src.start(now, Math.random() * maxOffset, dur + 0.02);
}

/**
 * Soft pebbled leather lift/close + muted woody desk thump.
 */
export function playCoverFlip(opening: boolean): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Leather brush whoosh
  playFilteredNoise(ctx, {
    duration: 0.24,
    filterType: "lowpass",
    startFreq: opening ? 320 : 540,
    midFreq: opening ? 920 : 760,
    endFreq: opening ? 420 : 240,
    q: 0.9,
    peakGain: 0.14,
    attack: 0.035,
  });

  // Warm muted woody desk thump
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";

  const thumpStart = opening ? now + 0.02 : now + 0.055;
  osc.frequency.setValueAtTime(opening ? 96 : 115, thumpStart);
  osc.frequency.exponentialRampToValueAtTime(opening ? 46 : 48, thumpStart + 0.12);

  gain.gain.setValueAtTime(0.0001, thumpStart);
  gain.gain.linearRampToValueAtTime(opening ? 0.11 : 0.16, thumpStart + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, thumpStart + 0.13);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(thumpStart);
  osc.stop(thumpStart + 0.14);
}

/**
 * Crisp archival cotton paper turn whoosh with subtle mid-flip crinkle transient.
 */
export function playPaperFlip(direction: "next" | "prev" = "next"): void {
  const ctx = getContext();
  if (!ctx) return;

  const isNext = direction === "next";
  playFilteredNoise(ctx, {
    duration: 0.2,
    filterType: "bandpass",
    startFreq: isNext ? 520 : 620,
    midFreq: isNext ? 2300 : 1950,
    endFreq: isNext ? 820 : 680,
    q: 1.35,
    peakGain: 0.14,
    attack: 0.028,
  });

  // Delicate mid-flip paper crinkle transient
  playFilteredNoise(ctx, {
    startOffset: 0.072,
    duration: 0.055,
    filterType: "highpass",
    startFreq: 2600,
    endFreq: 1600,
    q: 0.8,
    peakGain: 0.042,
    attack: 0.008,
  });
}

/**
 * Heavier cardstock gatefold flap swing (Spread 02 thermal receipt flap).
 */
export function playGatefoldSwing(opening: boolean): void {
  const ctx = getContext();
  if (!ctx) return;

  playFilteredNoise(ctx, {
    duration: 0.18,
    filterType: "bandpass",
    startFreq: opening ? 420 : 1280,
    midFreq: opening ? 1500 : 880,
    endFreq: opening ? 680 : 410,
    q: 1.1,
    peakGain: 0.125,
    attack: 0.025,
  });
}

/**
 * Delicate thermal receipt stepper-motor feed (5 crisp micro-ticks spaced 70ms apart).
 */
export function playThermalReprint(): void {
  const ctx = getContext();
  if (!ctx) return;

  for (let i = 0; i < 5; i++) {
    const offset = i * 0.07;
    playFilteredNoise(ctx, {
      startOffset: offset,
      duration: 0.026,
      filterType: "highpass",
      startFreq: 2600 + (i % 2) * 320,
      endFreq: 1800,
      q: 1.4,
      peakGain: 0.058,
      attack: 0.004,
    });
  }
}

/**
 * Satisfying rubber ink-pad stamp thump + crisp paper slap.
 */
export function playStampThunk(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(56, now + 0.11);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.13);

  // Short crisp paper contact slap
  playFilteredNoise(ctx, {
    duration: 0.048,
    filterType: "bandpass",
    startFreq: 1150,
    endFreq: 480,
    q: 1.1,
    peakGain: 0.1,
    attack: 0.004,
  });
}

/**
 * Soft paper insert card slide (PassportInsertCard / Q&A card).
 */
export function playCardSlide(opening: boolean): void {
  const ctx = getContext();
  if (!ctx) return;

  playFilteredNoise(ctx, {
    duration: 0.115,
    filterType: "bandpass",
    startFreq: opening ? 900 : 1680,
    endFreq: opening ? 1800 : 860,
    q: 1.5,
    peakGain: 0.09,
    attack: 0.016,
  });
}

/**
 * Ultra-subtle tactile tap for stickers, year stamps, swatches, and chips.
 */
export function playMicroTick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(2200, now);
  osc.frequency.exponentialRampToValueAtTime(1320, now + 0.022);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.045, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.026);
}

/**
 * Ultra-crisp photo-booth mechanical shutter double-click (~45ms).
 */
export function playShutterClick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Curtain open snap (0ms) + curtain close metallic click (+26ms)
  playFilteredNoise(ctx, {
    startOffset: 0,
    duration: 0.018,
    filterType: "highpass",
    startFreq: 3400,
    endFreq: 1900,
    q: 1.4,
    peakGain: 0.09,
    attack: 0.002,
  });
  playFilteredNoise(ctx, {
    startOffset: 0.026,
    duration: 0.019,
    filterType: "bandpass",
    startFreq: 4200,
    endFreq: 2100,
    q: 1.8,
    peakGain: 0.08,
    attack: 0.002,
  });

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1650, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.016);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.02);
}

/**
 * Gentle warm passport-scanner chime (880Hz -> 1320Hz soft sine sweep, ~180ms).
 */
export function playScanChime(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(1320, now + 0.14);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.19);
}
