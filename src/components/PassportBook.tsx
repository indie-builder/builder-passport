import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PassportState, ResumeData } from "../data/resume";
import { FrontCover } from "./spreads/FrontCover";
import { Spread01Left, Spread01Right } from "./spreads/Spread01Identity";
import { Spread02Flap, Spread02FlapCover, Spread02Left, Spread02Right } from "./spreads/Spread02Career";
import { Spread03Left, Spread03Right } from "./spreads/Spread03Projects";
import { Spread04Left, Spread04Right } from "./spreads/Spread04Visas";
import { Spread05Left, Spread05Right } from "./spreads/Spread05Curation";
import { Spread06Left, Spread06Right } from "./spreads/Spread06Links";
import { BackCover, CompanionCard } from "./spreads/BackCoverCard";
import { ArchivePostcard, HelloSticker, MascotSticker } from "./PeekingEphemera";
import { PerforatedMarginMark, SaddleStitchStaples } from "./BookDecorations";
import { playCardSlide, playGatefoldSwing } from "../lib/sounds";
import { clamp, hasScrollableAncestor, lerp } from "../lib/visuals";

const LEAF_COUNT = 7, FLIP_MS = 740, STAGGER_MS = 55, WHEEL_MS = 560;
const INTERACTIVE_SEL = 'button, a, input, textarea, select, [role="button"], [data-interactive="true"]';
const isTarget = (t: EventTarget | null, sel: string) => t instanceof Element && Boolean(t.closest(sel));
const restZ = (i: number, s: PassportState) => (i < s ? 10 + i : 20 - i);
const stagePoseFor = (s: PassportState) =>
  s === 0 ? { shiftX: -25, scale: 1 } : s === 2 ? { shiftX: -12.5, scale: 0.91 } : s === 7 ? { shiftX: -2.5, scale: 1 } : { shiftX: 0, scale: 1 };
const shadowPoseFor = (s: PassportState) => (s === 0 ? { tx: 50, sx: 0.5 } : s === 7 ? { tx: 0, sx: 0.5 } : { tx: 0, sx: 1 });

type DragSession = {
  pointerId: number; startX: number; startY: number; lastX: number; lastTime: number; velocityX: number;
  pageW: number; direction: "forward" | "backward" | null; leafIdx: number; targetState: PassportState;
  progress: number; active: boolean; rafId: number | null; pendingDx: number;
};

export const PASSPORT_STAGE_VARS = {
  "--page-h": "clamp(460px, min(76vh, 45.5vw), 760px)",
  "--page-w": "calc(var(--page-h) * 0.715)",
} as CSSProperties;

function LeafFace({
  side, isCover, isLiftedCover, darkMargin, interactive, isMoving, delay, castActive,
  castRef, sheenRef, children,
}: {
  side: "front" | "back"; isCover: boolean; isLiftedCover?: boolean; darkMargin?: boolean;
  interactive: boolean; isMoving: boolean; delay: number; castActive: boolean;
  castRef: (el: HTMLDivElement | null) => void; sheenRef: (el: HTMLDivElement | null) => void; children: ReactNode;
}) {
  const isFront = side === "front";
  const dir = isFront ? "right" : "left";
  return (
    <div
      className="absolute"
      inert={!interactive}
      aria-hidden={!interactive}
      style={{
        inset: isCover ? "0" : isFront ? "4px 4px 4px 0" : "4px 0 4px 4px",
        borderRadius: isCover ? (isFront ? "3px 18px 18px 3px" : "18px 3px 3px 18px") : isFront ? "0 14px 14px 0" : "14px 0 0 14px",
        overflow: "hidden", contain: "layout style paint", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden",
        pointerEvents: interactive ? "auto" : "none",
        transform: isFront ? "translateZ(0.4px)" : "rotateY(180deg) translateZ(0.4px)",
        boxShadow: isCover
          ? isLiftedCover
            ? "14px 24px 52px rgba(10,22,16,0.50), inset 1px 0 0 rgba(255,255,255,0.18)"
            : isFront
              ? "0 18px 42px rgba(10,22,16,0.42), inset 1px 0 0 rgba(255,255,255,0.12)"
              : "0 18px 42px rgba(10,22,16,0.42), inset -1px 0 0 rgba(255,255,255,0.1)"
          : "inset 0 0 0 0.5px rgba(45,42,36,0.08)",
        transition: isCover && isFront ? "box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1)" : undefined,
      }}
    >
      <div className="relative h-full w-full">
        {children}
        {!isCover && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 ${isFront ? "left-0" : "right-0"} z-20 w-[14%]`}
            style={{
              background: isFront
                ? "linear-gradient(to right, rgba(16,20,28,0.28) 0%, rgba(16,20,28,0.14) 16%, rgba(16,20,28,0.04) 38%, rgba(255,255,255,0.22) 62%, rgba(255,255,255,0.06) 82%, transparent 100%)"
                : "linear-gradient(to left, rgba(16,20,28,0.30) 0%, rgba(16,20,28,0.15) 16%, rgba(16,20,28,0.04) 38%, rgba(255,255,255,0.16) 62%, rgba(255,255,255,0.04) 82%, transparent 100%)",
            }}
          />
        )}
        {isFront && !isCover && <PerforatedMarginMark darkSurface={Boolean(darkMargin)} />}
        <div
          ref={castRef} aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 ${isFront ? "left-0" : "right-0"} z-25 w-[68%]`}
          style={{
            transformOrigin: `${isFront ? "left" : "right"} center`, opacity: 0,
            background: `linear-gradient(to ${dir}, rgba(10,18,14,0.36) 0%, rgba(10,18,14,0.15) 46%, transparent 100%)`,
            animation: castActive ? `castShadowSweep ${FLIP_MS}ms ease-out both` : undefined,
          }}
        />
        <div
          ref={sheenRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30"
          style={{
            opacity: 0,
            background: `linear-gradient(${isFront ? 90 : 270}deg, rgba(14,18,26,0.20) 0%, rgba(255,255,255,0.24) 45%, rgba(255,255,255,0.14) 56%, rgba(14,18,26,0.18) 100%)`,
            animation: isMoving ? `${isFront ? "leafCrestSweepFront" : "leafCrestSweepBack"} ${FLIP_MS}ms ease-in-out ${delay}ms both` : undefined,
          }}
        />
      </div>
    </div>
  );
}

export function PassportBook({
  state, data, onNext, onPrev, onJump,
}: { state: PassportState; data: ResumeData; onNext: () => void; onPrev: () => void; onJump: (s: PassportState) => void }) {
  const prevStateRef = useRef(state);
  const stateRef = useRef(state);
  stateRef.current = state;
  const timersRef = useRef<number[]>([]);
  const pendingProjectRef = useRef<string | null>(null);
  const lastWheelRef = useRef(0);
  const suppressClickRef = useRef(false);
  const dragRef = useRef<DragSession | null>(null);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const stageCarrierRef = useRef<HTMLDivElement | null>(null);
  const deskShadowRef = useRef<HTMLDivElement | null>(null);
  const leafRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frontSheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const backSheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frontCastRefs = useRef<(HTMLDivElement | null)[]>([]);
  const backCastRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [leafZ, setLeafZ] = useState(() => Array.from({ length: LEAF_COUNT }, (_, i) => restZ(i, state)));
  const [flipping, setFlipping] = useState(() => Array<boolean>(LEAF_COUNT).fill(false));
  const [leafDelay, setLeafDelay] = useState(() => Array<number>(LEAF_COUNT).fill(0));
  const [castRight, setCastRight] = useState(() => Array<boolean>(LEAF_COUNT).fill(false));
  const [castLeft, setCastLeft] = useState(() => Array<boolean>(LEAF_COUNT).fill(false));
  const [flapVisible, setFlapVisible] = useState(state === 2);
  const [flapOpen, setFlapOpen] = useState(state === 2);
  const [coverCornerLift, setCoverCornerLift] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [activeMilestoneIdx, setActiveMilestoneIdx] = useState<number | null>(null);
  const [hoveredLayerIdx, setHoveredLayerIdx] = useState<number | null>(null);
  const [syncedTopicIdx, setSyncedTopicIdx] = useState<number | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  useEffect(() => { if (state !== 0) setCoverCornerLift(false); }, [state]);

  useEffect(() => {
    if (state !== 2) setActiveChapterId(null);
    if (state !== 3) setActiveMilestoneIdx(null);
    if (state !== 4) { setHoveredLayerIdx(null); setActiveProjectId(null); }
    if (state !== 5) setSyncedTopicIdx(null);
    if (state === 4 && pendingProjectRef.current) {
      const pending = pendingProjectRef.current;
      pendingProjectRef.current = null;
      const t = window.setTimeout(() => { playCardSlide(true); setActiveProjectId(pending); }, 420);
      return () => window.clearTimeout(t);
    }
  }, [state]);

  useEffect(() => {
    if (!activeProjectId && !activeChapterId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (activeProjectId) { playCardSlide(false); setActiveProjectId(null); }
      else setActiveChapterId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeProjectId, activeChapterId]);

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (activeProjectId !== null || hasScrollableAncestor(e.target, el)) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 24) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelRef.current < WHEEL_MS) return;
      if (delta > 0 && state < 7) { lastWheelRef.current = now; onNext(); }
      else if (delta < 0 && state > 0) { lastWheelRef.current = now; onPrev(); }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [state, activeProjectId, onNext, onPrev]);

  useEffect(() => {
    const prev = prevStateRef.current;
    if (prev === state) return;
    prevStateRef.current = state;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const moving: number[] = [];
    if (state > prev) for (let i = prev; i < state; i++) moving.push(i);
    else for (let i = prev - 1; i >= state; i--) moving.push(i);

    const delays = Array<number>(LEAF_COUNT).fill(0);
    const nextFlip = Array<boolean>(LEAF_COUNT).fill(false);
    const nextCR = Array<boolean>(LEAF_COUNT).fill(false);
    const nextCL = Array<boolean>(LEAF_COUNT).fill(false);
    const startZ = Array.from({ length: LEAF_COUNT }, (_, i) => restZ(i, prev));

    if (state > prev) {
      if (state < LEAF_COUNT) nextCR[state] = true;
      if (prev - 1 >= 0) nextCL[prev - 1] = true;
    } else {
      if (prev < LEAF_COUNT) nextCR[prev] = true;
      if (state - 1 >= 0) nextCL[state - 1] = true;
    }

    moving.forEach((idx, order) => {
      const delay = order * STAGGER_MS;
      delays[idx] = delay; nextFlip[idx] = true; startZ[idx] = 30 + (moving.length - order);
      timersRef.current.push(
        window.setTimeout(() => setLeafZ((c) => { const n = [...c]; n[idx] = 30 + order; return n; }), delay + Math.round(FLIP_MS * 0.48)),
        window.setTimeout(() => {
          setLeafZ((c) => { const n = [...c]; n[idx] = restZ(idx, state); return n; });
          setFlipping((c) => { const n = [...c]; n[idx] = false; return n; });
        }, delay + FLIP_MS + 40),
      );
    });
    timersRef.current.push(window.setTimeout(() => {
      setCastRight(Array<boolean>(LEAF_COUNT).fill(false));
      setCastLeft(Array<boolean>(LEAF_COUNT).fill(false));
    }, moving.length * STAGGER_MS + FLIP_MS + 60));

    setLeafDelay(delays); setFlipping(nextFlip); setCastRight(nextCR); setCastLeft(nextCL); setLeafZ(startZ);

    if (state === 2) {
      setFlapVisible(true); setFlapOpen(false);
      timersRef.current.push(window.setTimeout(() => { setFlapOpen(true); playGatefoldSwing(true); }, Math.max(260, moving.length * STAGGER_MS + 240)));
    } else {
      setFlapOpen(false);
      timersRef.current.push(window.setTimeout(() => setFlapVisible(false), 280));
    }
    return () => { timersRef.current.forEach((id) => window.clearTimeout(id)); timersRef.current = []; };
  }, [state]);

  const stagePose = stagePoseFor(state);
  const shadowPose = shadowPoseFor(state);
  const isAnyFlipping = flipping.some(Boolean);
  const isOpenSpread = state >= 1 && state <= 6;

  const clearDragOverrides = useCallback((idx: number) => {
    for (const el of [stageCarrierRef.current, deskShadowRef.current, leafRefs.current[idx]]) {
      if (el) el.style.transition = "";
    }
    if (leafRefs.current[idx]) leafRefs.current[idx]!.style.zIndex = "";
    for (const el of [frontSheenRefs.current[idx], backSheenRefs.current[idx], frontCastRefs.current[idx + 1], backCastRefs.current[idx - 1]]) {
      if (el) { el.style.opacity = ""; el.style.transform = ""; }
    }
  }, []);

  const applyDragFrame = useCallback((s: DragSession) => {
    if (!s.direction) return;
    const t = clamp(Math.abs(s.pendingDx) / (s.pageW * 0.88), 0, 1);
    s.progress = t;
    const angle = s.direction === "forward" ? -180 * t : -180 + 180 * t;
    const leafEl = leafRefs.current[s.leafIdx];
    if (leafEl) {
      leafEl.style.transition = "none"; leafEl.style.zIndex = String(t < 0.5 ? 36 : 38);
      leafEl.style.transform = `translateZ(26px) rotateY(${angle}deg)`;
    }
    const fromP = stagePoseFor(state), toP = stagePoseFor(s.targetState);
    if (stageCarrierRef.current) {
      stageCarrierRef.current.style.transition = "none";
      stageCarrierRef.current.style.transform = `translate3d(${lerp(fromP.shiftX, toP.shiftX, t)}%, 0, 0) scale(${lerp(fromP.scale, toP.scale, t)})`;
    }
    const fromS = shadowPoseFor(state), toS = shadowPoseFor(s.targetState);
    const st = state === 0 && s.direction === "forward" ? Math.max(0, (t - 0.45) / 0.55) : state === 1 && s.direction === "backward" ? Math.min(1, t / 0.55) : t;
    if (deskShadowRef.current) {
      deskShadowRef.current.style.transition = "none";
      deskShadowRef.current.style.transform = `translate3d(${lerp(fromS.tx, toS.tx, st)}%, 0, -10px) scaleX(${lerp(fromS.sx, toS.sx, st)})`;
    }
    const bell = Math.sin(t * Math.PI);
    const fs = frontSheenRefs.current[s.leafIdx], bs = backSheenRefs.current[s.leafIdx];
    if (fs) { fs.style.opacity = String(bell * 0.9); fs.style.transform = `translate3d(${(t - 0.5) * 34}%, 0, 0)`; }
    if (bs) { bs.style.opacity = String(bell * 0.9); bs.style.transform = `translate3d(${(0.5 - t) * 34}%, 0, 0)`; }
    const rc = frontCastRefs.current[s.leafIdx + 1], lc = backCastRefs.current[s.leafIdx - 1];
    if (rc) { const rf = Math.max(0, Math.sin(Math.min(1, t * 1.45) * Math.PI)); rc.style.opacity = String(rf * 0.65); rc.style.transform = `scaleX(${0.35 + rf * 0.65})`; }
    if (lc) { const lf = Math.max(0, Math.sin(Math.max(0, (t - 0.3) * 1.45) * Math.PI)); lc.style.opacity = String(lf * 0.65); lc.style.transform = `scaleX(${0.35 + lf * 0.65})`; }
  }, [state]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || activeProjectId !== null || isAnyFlipping) return;
    if (state === 0 || state === 7 ? isTarget(e.target, '[data-interactive="true"]') : isTarget(e.target, INTERACTIVE_SEL)) return;
    dragRef.current = {
      pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastTime: performance.now(),
      velocityX: 0, pageW: (stageBoxRef.current?.getBoundingClientRect().width ?? 900) * 0.5,
      direction: null, leafIdx: state, targetState: state, progress: 0, active: false, rafId: null, pendingDx: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragRef.current;
    if (!s || s.pointerId !== e.pointerId) return;
    const dx = e.clientX - s.startX, dy = e.clientY - s.startY, now = performance.now();
    s.velocityX = (e.clientX - s.lastX) / Math.max(1, now - s.lastTime);
    s.lastX = e.clientX; s.lastTime = now;
    if (!s.active) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.2) { dragRef.current = null; return; }
      if (dx < 0 && state < 7) { s.direction = "forward"; s.leafIdx = state; s.targetState = (state + 1) as PassportState; }
      else if (dx > 0 && state > 0) { s.direction = "backward"; s.leafIdx = state - 1; s.targetState = (state - 1) as PassportState; }
      else { dragRef.current = null; return; }
      s.active = true; suppressClickRef.current = true; setCoverCornerLift(false); setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    s.pendingDx = s.direction === "forward" ? Math.min(0, dx) : Math.max(0, dx);
    if (s.rafId === null) s.rafId = window.requestAnimationFrame(() => { s.rafId = null; applyDragFrame(s); });
  };

  const finishDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragRef.current;
    if (!s || s.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (s.rafId !== null) window.cancelAnimationFrame(s.rafId);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!s.active || !s.direction) return;
    setIsDragging(false);
    window.setTimeout(() => { suppressClickRef.current = false; }, 60);
    const v = s.direction === "forward" ? -s.velocityX : s.velocityX;
    if (s.progress >= 0.35 || v > 0.45) {
      clearDragOverrides(s.leafIdx);
      if (s.direction === "forward") onNext(); else onPrev();
    } else {
      const spring = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
      const leafEl = leafRefs.current[s.leafIdx];
      if (leafEl) {
        leafEl.style.transition = spring;
        leafEl.style.transform = `translateZ(${s.leafIdx < state ? s.leafIdx * 4 : (LEAF_COUNT - 1 - s.leafIdx) * 4}px) rotateY(${s.leafIdx < state ? -180 : 0}deg)`;
      }
      if (stageCarrierRef.current) { stageCarrierRef.current.style.transition = spring; stageCarrierRef.current.style.transform = `translate3d(${stagePose.shiftX}%, 0, 0) scale(${stagePose.scale})`; }
      if (deskShadowRef.current) { deskShadowRef.current.style.transition = spring; deskShadowRef.current.style.transform = `translate3d(${shadowPose.tx}%, 0, -10px) scaleX(${shadowPose.sx})`; }
      for (const el of [frontSheenRefs.current[s.leafIdx], backSheenRefs.current[s.leafIdx], frontCastRefs.current[s.leafIdx + 1], backCastRefs.current[s.leafIdx - 1]]) {
        if (el) el.style.opacity = "0";
      }
      timersRef.current.push(window.setTimeout(() => clearDragOverrides(s.leafIdx), 440));
    }
  }, [state, stagePose.shiftX, stagePose.scale, shadowPose.tx, shadowPose.sx, clearDragOverrides, onNext, onPrev]);

  const handleInspectVisa = useCallback((pid: string) => {
    if (stateRef.current === 4) setActiveProjectId(pid);
    else { pendingProjectRef.current = pid; onJump(4); }
  }, [onJump]);
  const handleMascot = useCallback(() => {
    if (stateRef.current === 4) {
      setActiveProjectId((c) => { playCardSlide(c === null); return c === null ? (data.visas.projects[0]?.id ?? "agent-platform") : null; });
    } else onJump(4);
  }, [onJump, data.visas.projects]);
  const jumpTo1 = useCallback(() => onJump(1), [onJump]);
  const jumpTo5 = useCallback(() => onJump(5), [onJump]);
  const coverIsLifted = state === 0 && !isDragging && !isAnyFlipping && coverCornerLift;

  const isS1 = state === 1, isS2 = state === 2, isS3 = state === 3, isS4 = state === 4, isS5 = state === 5, isS6 = state === 6;
  const leaf0 = useMemo(() => ({ index: 0, isFrontCover: true, isBackCover: false, frontDarkMargin: false, ephemeron: null as "hello" | "mascot" | "postcard" | null, hasFlap: false, front: <FrontCover data={data} onOpen={onNext} cornerLift={coverIsLifted} onCornerHover={setCoverCornerLift} />, back: <Spread01Left data={data} isActive={isS1} /> }), [data, onNext, coverIsLifted, isS1]);
  const leaf1 = useMemo(() => ({ index: 1, isFrontCover: false, isBackCover: false, frontDarkMargin: false, ephemeron: "hello" as const, hasFlap: false, front: <Spread01Right data={data} isActive={isS1} />, back: <Spread02Left data={data} isActive={isS2} activeChapterId={activeChapterId} /> }), [data, activeChapterId, isS1, isS2]);
  const leaf2 = useMemo(() => ({ index: 2, isFrontCover: false, isBackCover: false, frontDarkMargin: true, ephemeron: null, hasFlap: true, front: <Spread02Right data={data} isActive={isS2} activeChapterId={activeChapterId} onSelectChapter={setActiveChapterId} />, back: <Spread03Left data={data} isActive={isS3} activeMilestoneIdx={activeMilestoneIdx} onSelectMilestone={setActiveMilestoneIdx} /> }), [data, activeChapterId, activeMilestoneIdx, isS2, isS3]);
  const leaf3 = useMemo(() => ({ index: 3, isFrontCover: false, isBackCover: false, frontDarkMargin: false, ephemeron: null, hasFlap: false, front: <Spread03Right data={data} isActive={isS3} activeMilestoneIdx={activeMilestoneIdx} onSelectMilestone={setActiveMilestoneIdx} onInspectVisa={handleInspectVisa} />, back: <Spread04Left data={data} isActive={isS4} activeLayerIdx={hoveredLayerIdx} onHoverLayer={setHoveredLayerIdx} /> }), [data, activeMilestoneIdx, hoveredLayerIdx, handleInspectVisa, isS3, isS4]);
  const leaf4 = useMemo(() => ({ index: 4, isFrontCover: false, isBackCover: false, frontDarkMargin: false, ephemeron: "mascot" as const, hasFlap: false, front: <Spread04Right data={data} isActive={isS4} activeProjectId={activeProjectId} highlightedLayerIdx={hoveredLayerIdx} onSelectProject={setActiveProjectId} />, back: <Spread05Left data={data} isActive={isS5} syncedTopicIdx={syncedTopicIdx} onSyncTopic={setSyncedTopicIdx} /> }), [data, activeProjectId, hoveredLayerIdx, syncedTopicIdx, isS4, isS5]);
  const leaf5 = useMemo(() => ({ index: 5, isFrontCover: false, isBackCover: false, frontDarkMargin: false, ephemeron: "postcard" as const, hasFlap: false, front: <Spread05Right data={data} isActive={isS5} syncedTopicIdx={syncedTopicIdx} onSyncTopic={setSyncedTopicIdx} />, back: <Spread06Left data={data} isActive={isS6} /> }), [data, syncedTopicIdx, isS5, isS6]);
  const leaf6 = useMemo(() => ({ index: 6, isFrontCover: false, isBackCover: true, frontDarkMargin: false, ephemeron: null, hasFlap: false, front: <Spread06Right data={data} isActive={isS6} />, back: <BackCover data={data} onReopen={() => onJump(0)} /> }), [data, onJump, isS6]);
  const leaves = [leaf0, leaf1, leaf2, leaf3, leaf4, leaf5, leaf6];

  return (
    <div ref={stageWrapRef} className="relative z-15 flex h-screen w-screen items-center justify-center overflow-hidden select-none" style={PASSPORT_STAGE_VARS}>
      <div
        ref={stageBoxRef}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={finishDrag} onPointerCancel={finishDrag}
        onClickCapture={(e) => { if (suppressClickRef.current) { e.stopPropagation(); e.preventDefault(); suppressClickRef.current = false; } }}
        onClick={(e) => {
          if (!isOpenSpread || isTarget(e.target, INTERACTIVE_SEL)) return;
          const r = e.currentTarget.getBoundingClientRect(), rel = (e.clientX - r.left) / r.width;
          if (rel < 0.08 && state > 0) onPrev(); else if (rel > 0.92 && state < 7) onNext();
        }}
        className={`book-land-in relative ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ width: "calc(var(--page-w) * 2)", height: "var(--page-h)", perspective: "2400px", perspectiveOrigin: "50% 50%", touchAction: "none" }}
      >
        <div
          ref={stageCarrierRef} className="relative h-full w-full"
          style={{ transform: `translate3d(${stagePose.shiftX}%, 0, 0) scale(${stagePose.scale})`, transformStyle: "preserve-3d", transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)", willChange: "transform" }}
        >
          <div
            ref={deskShadowRef} aria-hidden="true"
            className="pointer-events-none absolute top-[1.2%] right-0 bottom-[-1.2%] left-0 rounded-[20px]"
            style={{ transformOrigin: "left center", transform: `translate3d(${shadowPose.tx}%, 0, -10px) scaleX(${shadowPose.sx})`, transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)", willChange: "transform", boxShadow: "0 24px 48px -4px rgba(10,22,16,0.44), 0 10px 22px rgba(10,22,16,0.24)" }}
          />
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 flex transition-opacity duration-350 ${isOpenSpread ? "opacity-100" : "opacity-0"}`} style={{ transform: "translateZ(-2px)" }}>
            <div className="h-full w-1/2 rounded-l-[18px]" style={{ background: "linear-gradient(135deg, #324285 0%, #243065 65%, #1E2855 100%)", boxShadow: "0 14px 32px rgba(10,22,16,0.36)" }} />
            <div className="h-full w-1/2 rounded-r-[18px]" style={{ background: "linear-gradient(225deg, #324285 0%, #243065 65%, #1E2855 100%)", boxShadow: "0 14px 32px rgba(10,22,16,0.36)" }} />
          </div>

          {leaves.map((leaf) => {
            const isTurned = leaf.index < state, isMoving = flipping[leaf.index], lifted = leaf.index === 0 && coverIsLifted;
            const zOff = isTurned ? leaf.index * 4 : (LEAF_COUNT - 1 - leaf.index) * 4;
            const angle = isTurned ? -180 : lifted ? -7.5 : 0;
            const trans = leaf.index === 0 && !isMoving && state === 0
              ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)"
              : `transform ${FLIP_MS}ms cubic-bezier(0.32, 0.08, 0.24, 1) ${leafDelay[leaf.index]}ms`;
            return (
              <div
                key={leaf.index} ref={(el) => { leafRefs.current[leaf.index] = el; }}
                className="absolute top-0 left-1/2 h-full w-1/2"
                style={{ transformOrigin: "left center", transformStyle: "preserve-3d", overflow: "visible", zIndex: leafZ[leaf.index], transform: `translateZ(${zOff}px) rotateY(${angle}deg)`, transition: trans, willChange: isMoving || isDragging ? "transform" : "auto" }}
              >
                <LeafFace side="front" isCover={leaf.isFrontCover} isLiftedCover={lifted} darkMargin={leaf.frontDarkMargin} interactive={leaf.index === state} isMoving={isMoving} delay={leafDelay[leaf.index]} castActive={castRight[leaf.index]} castRef={(el) => { frontCastRefs.current[leaf.index] = el; }} sheenRef={(el) => { frontSheenRefs.current[leaf.index] = el; }}>
                  {leaf.front}
                </LeafFace>
                <LeafFace side="back" isCover={leaf.isBackCover} interactive={leaf.index === state - 1} isMoving={isMoving} delay={leafDelay[leaf.index]} castActive={castLeft[leaf.index]} castRef={(el) => { backCastRefs.current[leaf.index] = el; }} sheenRef={(el) => { backSheenRefs.current[leaf.index] = el; }}>
                  {leaf.back}
                </LeafFace>

                {leaf.ephemeron === "hello" && <HelloSticker isActivePage={state === 1} onJump={jumpTo1} />}
                {leaf.ephemeron === "mascot" && <MascotSticker isActivePage={state === 4} onJump={handleMascot} />}
                {leaf.ephemeron === "postcard" && <ArchivePostcard isActivePage={state === 5} onJump={jumpTo5} />}

                {leaf.hasFlap && (
                  <div
                    inert={!flapOpen}
                    aria-hidden={!flapOpen}
                    className="absolute top-[4px] bottom-[4px]"
                    style={{
                      left: "calc(100% - 4px)", width: "56%", transformOrigin: "left center", transformStyle: "preserve-3d",
                      transform: flapOpen ? "translateZ(1.4px) rotateY(0deg)" : "translateZ(1.4px) rotateY(-178deg)",
                      opacity: flapVisible ? 1 : 0, visibility: flapVisible ? "visible" : "hidden", pointerEvents: flapOpen ? "auto" : "none",
                      transition: flapOpen ? "transform 760ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out" : "transform 280ms ease-in, opacity 180ms ease-in 80ms",
                    }}
                  >
                    <div className="absolute inset-0 overflow-hidden rounded-[14px]" style={{ contain: "layout style paint", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "translateZ(0.3px)", boxShadow: flapOpen ? "0 16px 36px rgba(10,22,16,0.32), inset 1px 0 0 rgba(255,255,255,0.6)" : "none" }}>
                      <Spread02Flap data={data} isOpen={flapOpen} activeChapterId={activeChapterId} onSelectChapter={setActiveChapterId} />
                      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[24px]" style={{ background: "linear-gradient(to right, rgba(20,24,30,0.18) 0%, rgba(20,24,30,0.05) 9px, transparent 24px)" }} />
                    </div>
                    <div className="absolute inset-0 overflow-hidden rounded-[14px]" style={{ contain: "layout style paint", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg) translateZ(0.3px)", boxShadow: "0 12px 28px rgba(10,14,18,0.34), inset -1px 0 0 rgba(255,255,255,0.08)" }}>
                      <Spread02FlapCover />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <SaddleStitchStaples visible={isOpenSpread && !isAnyFlipping && !isDragging} />
        </div>
      </div>
    </div>
  );
}

export function CompanionCardStage({ visible, data, onJump }: { visible: boolean; data: ResumeData; onJump: (s: PassportState) => void }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-34 flex items-center justify-center overflow-hidden" style={PASSPORT_STAGE_VARS} inert={!visible} aria-hidden={!visible}>
      <div className="relative" style={{ width: "calc(var(--page-w) * 2)", height: "var(--page-h)" }}>
        <div
          className={`absolute top-[6%] bottom-[6%] left-[53%] w-[45.5%] transition-all duration-650 ease-out ${visible ? "pointer-events-auto translate-x-0 scale-100 opacity-100" : "pointer-events-none translate-x-8 scale-[0.97] opacity-0"}`}
          style={{ transitionDelay: visible ? "180ms" : "0ms" }}
        >
          <CompanionCard data={data} isActive={visible} onJump={onJump} />
        </div>
      </div>
    </div>
  );
}
