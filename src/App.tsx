import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { resumeData, type PassportState } from "./data/resume";
import { CuttingMat, type MatTheme } from "./components/CuttingMat";
import { CanopyShadows } from "./components/CanopyShadows";
import { FloatingChrome, type EngineMode } from "./components/FloatingChrome";
import { PrintResume } from "./components/PrintResume";
import {
  isSoundEnabled, playCoverFlip, playMicroTick, playPaperFlip, setSoundEnabled as persistSound,
} from "./lib/sounds";

const ThreePassportBook = lazy(() => import("./components/three/ThreePassportBook"));
const PassportBook = lazy(() => import("./components/PassportBook"));
const MobilePassport = lazy(() => import("./components/MobilePassport"));
const CompanionCardStage = lazy(() =>
  import("./components/spreads/BackCoverCard").then((m) => ({ default: m.CompanionCardStage })),
);

const HASHES = ["cover", "identity", "career", "projects", "visas", "signal", "links", "contact"] as const;
const MAT_ORDER: readonly MatTheme[] = ["classic", "pine", "graphite"];
const MAT_BG: Record<MatTheme, string> = { classic: "#4B8158", pine: "#314D3F", graphite: "#2D3236" };
const FLIPPED_KEY = "passport-flipped-once";
const ENGINE_KEY = "passport-engine-mode";

function readStateFromHash(): PassportState {
  const idx = HASHES.indexOf(window.location.hash.replace(/^#/, "").trim().toLowerCase() as (typeof HASHES)[number]);
  return (idx >= 0 ? idx : 0) as PassportState;
}

function readExplicitEngine(): EngineMode | null {
  const q = new URLSearchParams(window.location.search).get("engine")?.trim().toLowerCase();
  if (q === "css" || q === "three") return q;
  const s = window.localStorage.getItem(ENGINE_KEY)?.trim().toLowerCase();
  return s === "css" || s === "three" ? s : null;
}

function canUseWebGL2(): boolean {
  if (typeof document === "undefined" || typeof WebGL2RenderingContext === "undefined") return false;
  return document.createElement("canvas").getContext("webgl2") !== null;
}

const WEBGL2_SUPPORTED = canUseWebGL2();

class ThreeErrorBoundary extends Component<{ onFallback: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFallback(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function useUrlSyncedPref<T extends string>(
  param: string, storageKey: string, valid: readonly T[], fallback: T,
): [T, (next: T) => void] {
  const [val, setVal] = useState<T>(() => {
    const q = new URLSearchParams(window.location.search).get(param)?.trim().toLowerCase() as T | undefined;
    if (q && valid.includes(q)) return q;
    const s = window.localStorage.getItem(storageKey)?.trim().toLowerCase() as T | undefined;
    return s && valid.includes(s) ? s : fallback;
  });
  const setSynced = useCallback((next: T) => {
    setVal(next);
    playMicroTick();
    window.localStorage.setItem(storageKey, next);
    const url = new URL(window.location.href);
    if (next === fallback) url.searchParams.delete(param);
    else url.searchParams.set(param, next);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [param, storageKey, fallback]);
  return [val, setSynced];
}

const LoadingLabel = ({ text }: { text: string }) => (
  <div className="fixed inset-0 z-15 flex items-center justify-center" aria-live="polite">
    <span className="font-mono-mrz text-[11px] tracking-[0.18em] text-[#EAF4EC]/70 uppercase">{text}</span>
  </div>
);

export default function App() {
  const [state, setState] = useState<PassportState>(readStateFromHash);
  const prevStateRef = useRef<PassportState>(state);
  const [matTheme, setMatTheme] = useUrlSyncedPref<MatTheme>("mat", "passport-mat-theme", MAT_ORDER, "classic");
  const [explicitEngine, setExplicitEngine] = useState<EngineMode | null>(readExplicitEngine);
  const [webglFallback, setWebglFallback] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(isSoundEnabled);
  const [hasFlippedOnce, setHasFlippedOnce] = useState(() => window.localStorage.getItem(FLIPPED_KEY) === "1");
  const [isDesktop, setIsDesktop] = useState(() => typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const autoEngine: EngineMode = isDesktop && WEBGL2_SUPPORTED ? "three" : "css";
  const engineMode: EngineMode = !WEBGL2_SUPPORTED || webglFallback ? "css" : (explicitEngine ?? autoEngine);
  const useThree = engineMode === "three";
  const showSide = isDesktop || useThree;

  const setEngineMode = useCallback((next: EngineMode) => {
    playMicroTick();
    if (next === "three" && WEBGL2_SUPPORTED) setWebglFallback(false);
    setExplicitEngine(next);
    window.localStorage.setItem(ENGINE_KEY, next);
    const url = new URL(window.location.href);
    if (next === autoEngine) url.searchParams.delete("engine");
    else url.searchParams.set("engine", next);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [autoEngine]);

  const handleWebglFallback = useCallback(() => {
    setWebglFallback(true);
  }, []);

  useEffect(() => {
    const hash = `#${HASHES[state]}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
    }
    const prev = prevStateRef.current;
    if (prev !== state) {
      prevStateRef.current = state;
      const crossedCover = prev === 0 || state === 0 || prev === 7 || state === 7;
      if (crossedCover) playCoverFlip(state > prev);
      else playPaperFlip(state > prev ? "next" : "prev");
    }
    if (state > 0 && !hasFlippedOnce) {
      setHasFlippedOnce(true);
      window.localStorage.setItem(FLIPPED_KEY, "1");
    }
  }, [state, hasFlippedOnce]);

  useEffect(() => {
    const onHash = () => setState((curr) => { const n = readStateFromHash(); return curr === n ? curr : n; });
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const handlePrev = useCallback(() => setState((c) => (c > 0 ? ((c - 1) as PassportState) : c)), []);
  const handleNext = useCallback(() => setState((c) => (c < 7 ? ((c + 1) as PassportState) : c)), []);
  const handleJump = useCallback((next: PassportState) => setState(next), []);
  const handleToggleSound = useCallback(() => {
    setSoundEnabled((c) => { const n = !c; persistSound(n); if (n) playMicroTick(); return n; });
  }, []);
  const cycleMat = useCallback(() => setMatTheme(MAT_ORDER[(MAT_ORDER.indexOf(matTheme) + 1) % MAT_ORDER.length]), [matTheme, setMatTheme]);
  const toggleEngine = useCallback(() => setEngineMode(engineMode === "css" ? "three" : "css"), [engineMode, setEngineMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLElement && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === "m") { e.preventDefault(); cycleMat(); return; }
        if (k === "v") { e.preventDefault(); toggleEngine(); return; }
        if (k === "s") { e.preventDefault(); handleToggleSound(); return; }
      }
      if (!showSide) return;
      if (e.key === "ArrowRight") { e.preventDefault(); handleNext(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); handlePrev(); }
      else if (e.key === "Home") { e.preventDefault(); setState(0); }
      else if (e.key === "End") { e.preventDefault(); setState(7); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showSide, handleNext, handlePrev, cycleMat, toggleEngine, handleToggleSound]);

  return (
    <main
      className="relative h-dvh w-screen overflow-hidden bg-[var(--mat-bg)] print:h-auto print:w-auto print:overflow-visible print:bg-white"
      style={{ "--mat-bg": MAT_BG[matTheme] } as CSSProperties}
    >
      <div className="print:hidden">
        <CuttingMat theme={matTheme} />
        {useThree ? (
          <ThreeErrorBoundary onFallback={handleWebglFallback}>
            <Suspense fallback={<LoadingLabel text="LOADING 3D PASSPORT..." />}>
              <ThreePassportBook state={state} data={resumeData} onNext={handleNext} onPrev={handlePrev} onJump={handleJump} onContextLost={handleWebglFallback} />
            </Suspense>
          </ThreeErrorBoundary>
        ) : isDesktop ? (
          <Suspense fallback={<LoadingLabel text="LOADING PASSPORT..." />}>
            <PassportBook state={state} data={resumeData} onNext={handleNext} onPrev={handlePrev} onJump={handleJump} />
          </Suspense>
        ) : (
          <Suspense fallback={<LoadingLabel text="LOADING PASSPORT..." />}>
            <MobilePassport state={state} data={resumeData} onStateChange={handleJump} />
          </Suspense>
        )}
        <CanopyShadows theme={matTheme} />
        {showSide && state === 7 && (
          <Suspense fallback={null}>
            <CompanionCardStage visible data={resumeData} onJump={handleJump} />
          </Suspense>
        )}
        <FloatingChrome
          state={state} canPrev={showSide && state > 0} canNext={showSide && state < 7}
          matTheme={matTheme} onSelectMatTheme={setMatTheme}
          engineMode={engineMode} onSelectEngineMode={setEngineMode}
          soundEnabled={soundEnabled} onToggleSound={handleToggleSound}
          showGestureHint={isDesktop && state === 0 && !hasFlippedOnce}
          onPrev={handlePrev} onNext={handleNext} onJump={handleJump}
        />
      </div>
      <PrintResume data={resumeData} />
    </main>
  );
}
