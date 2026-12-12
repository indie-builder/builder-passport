import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { resumeData, type PassportState } from "./data/resume";
import { CuttingMat, type MatTheme } from "./components/CuttingMat";
import { CanopyShadows } from "./components/CanopyShadows";
import { FloatingChrome, type EngineMode } from "./components/FloatingChrome";
import { CompanionCardStage, PassportBook } from "./components/PassportBook";
import { MobilePassport } from "./components/MobilePassport";
import { PrintResume } from "./components/PrintResume";
import {
  isSoundEnabled,
  playCoverFlip,
  playMicroTick,
  playPaperFlip,
  setSoundEnabled as persistSoundEnabled,
} from "./lib/sounds";

const ThreePassportBook = lazy(
  () => import("./components/three/ThreePassportBook"),
);

const HASH_BY_STATE: Record<PassportState, string> = {
  0: "cover",
  1: "identity",
  2: "career",
  3: "projects",
  4: "visas",
  5: "signal",
  6: "links",
  7: "contact",
};

const STATE_BY_HASH: Record<string, PassportState> = {
  cover: 0,
  identity: 1,
  career: 2,
  projects: 3,
  visas: 4,
  signal: 5,
  links: 6,
  contact: 7,
};

const MAT_ORDER: readonly MatTheme[] = ["classic", "pine", "graphite"];
const MAT_STORAGE_KEY = "passport-mat-theme";
const ENGINE_STORAGE_KEY = "passport-engine-mode";
const FLIPPED_STORAGE_KEY = "passport-flipped-once";

const MAT_BG: Record<MatTheme, string> = {
  classic: "#4B8158",
  pine: "#314D3F",
  graphite: "#2D3236",
};

function isMatTheme(value: string | null | undefined): value is MatTheme {
  return value === "classic" || value === "pine" || value === "graphite";
}

function isEngineMode(value: string | null | undefined): value is EngineMode {
  return value === "css" || value === "three";
}

function readStateFromHash(): PassportState {
  const raw = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  return STATE_BY_HASH[raw] ?? 0;
}

function readInitialMatTheme(): MatTheme {
  const queryRaw = new URLSearchParams(window.location.search)
    .get("mat")
    ?.trim()
    .toLowerCase();
  if (isMatTheme(queryRaw)) {
    return queryRaw;
  }
  const stored = window.localStorage
    .getItem(MAT_STORAGE_KEY)
    ?.trim()
    .toLowerCase();
  if (isMatTheme(stored)) {
    return stored;
  }
  return "classic";
}

function readInitialEngineMode(): EngineMode {
  const queryRaw = new URLSearchParams(window.location.search)
    .get("engine")
    ?.trim()
    .toLowerCase();
  if (isEngineMode(queryRaw)) {
    return queryRaw;
  }
  const stored = window.localStorage
    .getItem(ENGINE_STORAGE_KEY)
    ?.trim()
    .toLowerCase();
  if (isEngineMode(stored)) {
    return stored;
  }
  return "css";
}

function getInitialDesktop(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 1024px)").matches;
}

export default function App() {
  const [state, setState] = useState<PassportState>(() => readStateFromHash());
  const prevStateForSfxRef = useRef<PassportState>(state);
  const [matTheme, setMatTheme] = useState<MatTheme>(() =>
    readInitialMatTheme(),
  );
  const [engineMode, setEngineMode] = useState<EngineMode>(() =>
    readInitialEngineMode(),
  );
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() =>
    isSoundEnabled(),
  );
  const [hasFlippedOnce, setHasFlippedOnce] = useState<boolean>(
    () => window.localStorage.getItem(FLIPPED_STORAGE_KEY) === "1",
  );
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    getInitialDesktop(),
  );

  // Responsive desktop (>= 1024px) vs mobile deck switch
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Sync PassportState -> URL hash + tactile cover/paper Foley sound (skipping initial mount)
  useEffect(() => {
    const targetHash = `#${HASH_BY_STATE[state]}`;
    if (window.location.hash !== targetHash) {
      const nextUrl = `${window.location.pathname}${window.location.search}${targetHash}`;
      window.history.replaceState(null, "", nextUrl);
    }

    const prev = prevStateForSfxRef.current;
    if (prev !== state) {
      prevStateForSfxRef.current = state;
      const crossedCover =
        (prev === 0 && state > 0) ||
        (state === 0 && prev > 0) ||
        (prev === 7 && state < 7) ||
        (state === 7 && prev < 7);
      if (crossedCover) {
        playCoverFlip(state > prev);
      } else {
        playPaperFlip(state > prev ? "next" : "prev");
      }
    }

    if (state > 0 && !hasFlippedOnce) {
      setHasFlippedOnce(true);
      window.localStorage.setItem(FLIPPED_STORAGE_KEY, "1");
    }
  }, [state, hasFlippedOnce]);

  // Sync browser hashchange -> PassportState
  useEffect(() => {
    const onHashChange = () => {
      const next = readStateFromHash();
      setState((curr) => (curr === next ? curr : next));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handlePrev = useCallback(() => {
    setState((curr) => (curr > 0 ? ((curr - 1) as PassportState) : curr));
  }, []);

  const handleNext = useCallback(() => {
    setState((curr) => (curr < 7 ? ((curr + 1) as PassportState) : curr));
  }, []);

  const handleJump = useCallback((next: PassportState) => {
    setState(next);
  }, []);

  const handleSelectMatTheme = useCallback((next: MatTheme) => {
    setMatTheme(next);
    playMicroTick();
    window.localStorage.setItem(MAT_STORAGE_KEY, next);
    const url = new URL(window.location.href);
    if (next === "classic") {
      url.searchParams.delete("mat");
    } else {
      url.searchParams.set("mat", next);
    }
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, []);

  const handleSelectEngineMode = useCallback((next: EngineMode) => {
    setEngineMode(next);
    playMicroTick();
    window.localStorage.setItem(ENGINE_STORAGE_KEY, next);
    const url = new URL(window.location.href);
    if (next === "css") {
      url.searchParams.delete("engine");
    } else {
      url.searchParams.set("engine", next);
    }
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabledState((curr) => {
      const next = !curr;
      persistSoundEnabled(next);
      if (next) {
        playMicroTick();
      }
      return next;
    });
  }, []);

  const cycleMatTheme = useCallback(() => {
    const next =
      MAT_ORDER[(MAT_ORDER.indexOf(matTheme) + 1) % MAT_ORDER.length];
    handleSelectMatTheme(next);
  }, [matTheme, handleSelectMatTheme]);

  const toggleEngineMode = useCallback(() => {
    handleSelectEngineMode(engineMode === "css" ? "three" : "css");
  }, [engineMode, handleSelectEngineMode]);

  // Keyboard navigation (ArrowLeft, ArrowRight, Home, End, M mat, V engine, S sound)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.isContentEditable)
      ) {
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === "m" || e.key === "M") {
          e.preventDefault();
          cycleMatTheme();
          return;
        }
        if (e.key === "v" || e.key === "V") {
          e.preventDefault();
          toggleEngineMode();
          return;
        }
        if (e.key === "s" || e.key === "S") {
          e.preventDefault();
          handleToggleSound();
          return;
        }
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "Home") {
        e.preventDefault();
        setState(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setState(7);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleNext,
    handlePrev,
    cycleMatTheme,
    toggleEngineMode,
    handleToggleSound,
  ]);

  const useThreeEngine = engineMode === "three";
  const showSideChevrons = isDesktop || useThreeEngine;

  return (
    <main
      className="relative h-dvh w-screen overflow-hidden print:h-auto print:w-auto print:overflow-visible print:bg-white"
      style={{ backgroundColor: MAT_BG[matTheme] }}
    >
      <div className="print:hidden">
        {/* Cutting mat desk backdrop (classic | pine | graphite) */}
        <CuttingMat theme={matTheme} />

        {/* Toggleable Three.js WebGL2 curved-page engine vs CSS 3D / Mobile single-page deck */}
        {useThreeEngine ? (
          <Suspense
            fallback={
              <div
                className="fixed inset-0 z-15 flex items-center justify-center"
                aria-live="polite"
              >
                <span
                  className="text-[11px] tracking-[0.18em] text-[#EAF4EC]/70 uppercase"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  LOADING 3D PASSPORT...
                </span>
              </div>
            }
          >
            <ThreePassportBook
              state={state}
              data={resumeData}
              onNext={handleNext}
              onPrev={handlePrev}
              onJump={handleJump}
            />
          </Suspense>
        ) : isDesktop ? (
          <PassportBook
            state={state}
            data={resumeData}
            onNext={handleNext}
            onPrev={handlePrev}
            onJump={handleJump}
          />
        ) : (
          <MobilePassport
            state={state}
            data={resumeData}
            onStateChange={handleJump}
          />
        )}

        {/* GPU-drifting dappled sunlight & foliage shadows over mat + book */}
        <CanopyShadows theme={matTheme} />

        {/* Desktop State 7 un-shadowed Warm Sand Companion Card (shared across CSS & 3D engines) */}
        {isDesktop && (
          <CompanionCardStage
            visible={state === 7}
            data={resumeData}
            onJump={handleJump}
          />
        )}

        {/* Minimal floating navigation controls + diegetic silkscreen SFX / engine / mat switcher */}
        <FloatingChrome
          state={state}
          canPrev={showSideChevrons && state > 0}
          canNext={showSideChevrons && state < 7}
          matTheme={matTheme}
          onSelectMatTheme={handleSelectMatTheme}
          engineMode={engineMode}
          onSelectEngineMode={handleSelectEngineMode}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          showGestureHint={isDesktop && state === 0 && !hasFlippedOnce}
          onPrev={handlePrev}
          onNext={handleNext}
          onJump={handleJump}
        />
      </div>

      {/* Clean A4 Printable Online Resume (visible exclusively under @media print) */}
      <PrintResume data={resumeData} />
    </main>
  );
}
