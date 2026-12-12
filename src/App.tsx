import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { resumeData, type PassportState } from "./data/resume";
import { CuttingMat, type MatTheme } from "./components/CuttingMat";
import { CanopyShadows } from "./components/CanopyShadows";
import { FloatingChrome, type EngineMode } from "./components/FloatingChrome";
import { CompanionCardStage, PassportBook } from "./components/PassportBook";
import { MobilePassport } from "./components/MobilePassport";
import { PrintResume } from "./components/PrintResume";
import {
  isSoundEnabled, playCoverFlip, playMicroTick, playPaperFlip, setSoundEnabled as persistSound,
} from "./lib/sounds";

const ThreePassportBook = lazy(() => import("./components/three/ThreePassportBook"));
const HASHES = ["cover", "identity", "career", "projects", "visas", "signal", "links", "contact"] as const;
const MAT_ORDER: readonly MatTheme[] = ["classic", "pine", "graphite"];
const MAT_BG: Record<MatTheme, string> = { classic: "#4B8158", pine: "#314D3F", graphite: "#2D3236" };
const FLIPPED_KEY = "passport-flipped-once";

function readStateFromHash(): PassportState {
  const idx = HASHES.indexOf(window.location.hash.replace(/^#/, "").trim().toLowerCase() as (typeof HASHES)[number]);
  return (idx >= 0 ? idx : 0) as PassportState;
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

export default function App() {
  const [state, setState] = useState<PassportState>(readStateFromHash);
  const prevStateRef = useRef<PassportState>(state);
  const [matTheme, setMatTheme] = useUrlSyncedPref<MatTheme>("mat", "passport-mat-theme", MAT_ORDER, "classic");
  const [engineMode, setEngineMode] = useUrlSyncedPref<EngineMode>("engine", "passport-engine-mode", ["css", "three"], "css");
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
      if (e.key === "ArrowRight") { e.preventDefault(); handleNext(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); handlePrev(); }
      else if (e.key === "Home") { e.preventDefault(); setState(0); }
      else if (e.key === "End") { e.preventDefault(); setState(7); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleNext, handlePrev, cycleMat, toggleEngine, handleToggleSound]);

  const useThree = engineMode === "three";
  const showSide = isDesktop || useThree;

  return (
    <main className="relative h-dvh w-screen overflow-hidden print:h-auto print:w-auto print:overflow-visible print:bg-white" style={{ backgroundColor: MAT_BG[matTheme] }}>
      <div className="print:hidden">
        <CuttingMat theme={matTheme} />
        {useThree ? (
          <Suspense fallback={<div className="fixed inset-0 z-15 flex items-center justify-center" aria-live="polite"><span className="font-mono-mrz text-[11px] tracking-[0.18em] text-[#EAF4EC]/70 uppercase">LOADING 3D PASSPORT...</span></div>}>
            <ThreePassportBook state={state} data={resumeData} onNext={handleNext} onPrev={handlePrev} onJump={handleJump} />
          </Suspense>
        ) : isDesktop ? (
          <PassportBook state={state} data={resumeData} onNext={handleNext} onPrev={handlePrev} onJump={handleJump} />
        ) : (
          <MobilePassport state={state} data={resumeData} onStateChange={handleJump} />
        )}
        <CanopyShadows theme={matTheme} />
        {isDesktop && <CompanionCardStage visible={state === 7} data={resumeData} onJump={handleJump} />}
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
