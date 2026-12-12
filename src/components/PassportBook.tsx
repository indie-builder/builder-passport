import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PassportState, ResumeData } from "../data/resume";
import { FrontCover } from "./spreads/FrontCover";
import { Spread01Left, Spread01Right } from "./spreads/Spread01Identity";
import {
  Spread02Flap,
  Spread02FlapCover,
  Spread02Left,
  Spread02Right,
} from "./spreads/Spread02Career";
import { Spread03Left, Spread03Right } from "./spreads/Spread03Projects";
import { Spread04Left, Spread04Right } from "./spreads/Spread04Visas";
import { Spread05Left, Spread05Right } from "./spreads/Spread05Curation";
import { Spread06Left, Spread06Right } from "./spreads/Spread06Links";
import { BackCover, CompanionCard } from "./spreads/BackCoverCard";
import {
  ArchivePostcard,
  HelloSticker,
  MascotSticker,
} from "./PeekingEphemera";
import {
  PerforatedMarginMark,
  SaddleStitchStaples,
} from "./BookDecorations";
import {
  playCardSlide,
  playGatefoldSwing,
} from "../lib/sounds";

const LEAF_COUNT = 7;
const FLIP_DURATION_MS = 740;
const STAGGER_MS = 55;
const WHEEL_COOLDOWN_MS = 560;

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, [role="button"], [data-interactive="true"]',
    ),
  );
}

function isEphemeronTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('[data-interactive="true"]'));
}

function hasScrollableAncestor(
  target: EventTarget | null,
  boundary: HTMLElement | null,
): boolean {
  let node = target instanceof Element ? target : null;
  while (node && node !== boundary) {
    const style = window.getComputedStyle(node);
    const canScrollY =
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 2;
    if (canScrollY) return true;
    node = node.parentElement;
  }
  return false;
}

function getRestingZ(leafIdx: number, state: PassportState): number {
  return leafIdx < state ? 10 + leafIdx : 20 - leafIdx;
}

function getStagePose(s: PassportState): { shiftX: number; scale: number } {
  if (s === 0) return { shiftX: -25, scale: 1 };
  if (s === 2) return { shiftX: -12.5, scale: 0.91 };
  if (s === 7) return { shiftX: -2.5, scale: 1 };
  return { shiftX: 0, scale: 1 };
}

function getShadowPose(s: PassportState): { tx: number; sx: number } {
  if (s === 0) return { tx: 50, sx: 0.5 };
  if (s === 7) return { tx: 0, sx: 0.5 };
  return { tx: 0, sx: 1 };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

type DragSession = {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  pageW: number;
  direction: "forward" | "backward" | null;
  leafIdx: number;
  targetState: PassportState;
  progress: number;
  active: boolean;
  rafId: number | null;
  pendingDx: number;
};

export const PASSPORT_STAGE_VARS = {
  "--page-h": "clamp(460px, min(76vh, 45.5vw), 760px)",
  "--page-w": "calc(var(--page-h) * 0.715)",
} as React.CSSProperties;

type PassportBookProps = {
  state: PassportState;
  data: ResumeData;
  onNext: () => void;
  onPrev: () => void;
  onJump: (state: PassportState) => void;
};

export function PassportBook({
  state,
  data,
  onNext,
  onPrev,
  onJump,
}: PassportBookProps) {
  const prevStateRef = useRef<PassportState>(state);
  const stateRef = useRef<PassportState>(state);
  stateRef.current = state;
  const timersRef = useRef<number[]>([]);
  const pendingProjectRef = useRef<string | null>(null);
  const lastWheelFlipRef = useRef<number>(0);
  const suppressClickRef = useRef<boolean>(false);
  const dragRef = useRef<DragSession | null>(null);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const stageCarrierRef = useRef<HTMLDivElement | null>(null);
  const deskShadowRef = useRef<HTMLDivElement | null>(null);
  const leafRefs = useRef<(HTMLDivElement | null)[]>([]);
  const leafFrontSheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const leafBackSheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const leafFrontCastRefs = useRef<(HTMLDivElement | null)[]>([]);
  const leafBackCastRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [leafZ, setLeafZ] = useState<number[]>(() =>
    Array.from({ length: LEAF_COUNT }, (_, i) => getRestingZ(i, state)),
  );
  const [flipping, setFlipping] = useState<boolean[]>(() =>
    Array.from({ length: LEAF_COUNT }, () => false),
  );
  const [leafDelay, setLeafDelay] = useState<number[]>(() =>
    Array.from({ length: LEAF_COUNT }, () => 0),
  );
  const [castRightMask, setCastRightMask] = useState<boolean[]>(() =>
    Array.from({ length: LEAF_COUNT }, () => false),
  );
  const [castLeftMask, setCastLeftMask] = useState<boolean[]>(() =>
    Array.from({ length: LEAF_COUNT }, () => false),
  );

  // Spread 02 double-sided gatefold choreography:
  // flapVisible keeps the black outer cover visible on arrival before it swings open
  const [flapVisible, setFlapVisible] = useState<boolean>(state === 2);
  const [flapOpen, setFlapOpen] = useState<boolean>(state === 2);

  const [coverCornerLift, setCoverCornerLift] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [activeMilestoneIdx, setActiveMilestoneIdx] = useState<number | null>(
    null,
  );
  const [hoveredLayerIdx, setHoveredLayerIdx] = useState<number | null>(null);
  const [syncedTopicIdx, setSyncedTopicIdx] = useState<number | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  // Clear cover hover lift whenever leaving State 0
  useEffect(() => {
    if (state !== 0) setCoverCornerLift(false);
  }, [state]);

  // Auto-reset in-page cross-spread states when leaving their respective spreads
  useEffect(() => {
    if (state !== 2) setActiveChapterId(null);
    if (state !== 3) setActiveMilestoneIdx(null);
    if (state !== 4) setHoveredLayerIdx(null);
    if (state !== 5) setSyncedTopicIdx(null);
    if (state !== 4) {
      setActiveProjectId(null);
      return;
    }
    const pending = pendingProjectRef.current;
    if (pending) {
      pendingProjectRef.current = null;
      const timer = window.setTimeout(() => {
        playCardSlide(true);
        setActiveProjectId(pending);
      }, 420);
      return () => window.clearTimeout(timer);
    }
  }, [state]);

  // Escape returns an open in-page visa dossier or detailed career receipt to overview
  useEffect(() => {
    if (!activeProjectId && !activeChapterId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (activeProjectId) {
          playCardSlide(false);
          setActiveProjectId(null);
        } else if (activeChapterId) {
          setActiveChapterId(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeProjectId, activeChapterId]);

  // Desktop scroll-wheel / trackpad page flip with scrollable-child guard
  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (activeProjectId !== null) return;
      if (hasScrollableAncestor(e.target, el)) return;

      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 24) return;

      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelFlipRef.current < WHEEL_COOLDOWN_MS) return;

      if (delta > 0 && state < 7) {
        lastWheelFlipRef.current = now;
        onNext();
      } else if (delta < 0 && state > 0) {
        lastWheelFlipRef.current = now;
        onPrev();
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [state, activeProjectId, onNext, onPrev]);

  // Main page-flip z-index, lighting, cast-shadow & Spread 02 gatefold choreography
  useEffect(() => {
    const prev = prevStateRef.current;
    if (prev === state) return;
    prevStateRef.current = state;

    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];

    const movingLeaves: number[] = [];
    if (state > prev) {
      for (let i = prev; i < state; i += 1) movingLeaves.push(i);
    } else {
      for (let i = prev - 1; i >= state; i -= 1) movingLeaves.push(i);
    }

    const nextDelays = Array.from({ length: LEAF_COUNT }, () => 0);
    const nextFlipping = Array.from({ length: LEAF_COUNT }, () => false);
    const nextCastRight = Array.from({ length: LEAF_COUNT }, () => false);
    const nextCastLeft = Array.from({ length: LEAF_COUNT }, () => false);
    const startZ = Array.from({ length: LEAF_COUNT }, (_, i) =>
      getRestingZ(i, prev),
    );

    // Highlight underneath revealed/target pages with directional cast shadow wedge
    if (state > prev) {
      if (state < LEAF_COUNT) nextCastRight[state] = true;
      if (prev - 1 >= 0) nextCastLeft[prev - 1] = true;
    } else {
      if (prev < LEAF_COUNT) nextCastRight[prev] = true;
      if (state - 1 >= 0) nextCastLeft[state - 1] = true;
    }

    movingLeaves.forEach((leafIdx, order) => {
      const delay = order * STAGGER_MS;
      nextDelays[leafIdx] = delay;
      nextFlipping[leafIdx] = true;
      startZ[leafIdx] = 30 + (movingLeaves.length - order);

      const midTimer = window.setTimeout(() => {
        setLeafZ((curr) => {
          const copy = [...curr];
          copy[leafIdx] = 30 + order;
          return copy;
        });
      }, delay + Math.round(FLIP_DURATION_MS * 0.48));

      const endTimer = window.setTimeout(() => {
        setLeafZ((curr) => {
          const copy = [...curr];
          copy[leafIdx] = getRestingZ(leafIdx, state);
          return copy;
        });
        setFlipping((curr) => {
          const copy = [...curr];
          copy[leafIdx] = false;
          return copy;
        });
      }, delay + FLIP_DURATION_MS + 40);

      timersRef.current.push(midTimer, endTimer);
    });

    const castClearTimer = window.setTimeout(
      () => {
        setCastRightMask(Array.from({ length: LEAF_COUNT }, () => false));
        setCastLeftMask(Array.from({ length: LEAF_COUNT }, () => false));
      },
      movingLeaves.length * STAGGER_MS + FLIP_DURATION_MS + 60,
    );
    timersRef.current.push(castClearTimer);

    setLeafDelay(nextDelays);
    setFlipping(nextFlipping);
    setCastRightMask(nextCastRight);
    setCastLeftMask(nextCastLeft);
    setLeafZ(startZ);

    // Spread 02 Double-Sided Matte-Black Gatefold Choreography:
    // Show folded-in black cover on arrival, then smoothly swing open 180deg
    if (state === 2) {
      setFlapVisible(true);
      setFlapOpen(false);
      const openDelay = Math.max(260, movingLeaves.length * STAGGER_MS + 240);
      const flapTimer = window.setTimeout(() => {
        setFlapOpen(true);
        playGatefoldSwing(true);
      }, openDelay);
      timersRef.current.push(flapTimer);
    } else {
      setFlapOpen(false);
      const hideTimer = window.setTimeout(() => {
        setFlapVisible(false);
      }, 280);
      timersRef.current.push(hideTimer);
    }

    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, [state]);

  const stagePose = getStagePose(state);
  const shadowPose = getShadowPose(state);
  const isAnyFlipping = flipping.some(Boolean);
  const isOpenSpread = state >= 1 && state <= 6;

  // Clear transient drag-only DOM overrides without wiping React-owned transforms
  const clearDragTransientOverrides = useCallback((leafIdx: number) => {
    const carrier = stageCarrierRef.current;
    if (carrier) carrier.style.transition = "";
    const shadow = deskShadowRef.current;
    if (shadow) shadow.style.transition = "";
    const leafEl = leafRefs.current[leafIdx];
    if (leafEl) {
      leafEl.style.transition = "";
      leafEl.style.zIndex = "";
    }
    const frontSheen = leafFrontSheenRefs.current[leafIdx];
    if (frontSheen) {
      frontSheen.style.opacity = "";
      frontSheen.style.transform = "";
    }
    const backSheen = leafBackSheenRefs.current[leafIdx];
    if (backSheen) {
      backSheen.style.opacity = "";
      backSheen.style.transform = "";
    }
    const rightCast = leafFrontCastRefs.current[leafIdx + 1];
    if (rightCast) {
      rightCast.style.opacity = "";
      rightCast.style.transform = "";
    }
    const leftCast = leafBackCastRefs.current[leafIdx - 1];
    if (leftCast) {
      leftCast.style.opacity = "";
      leftCast.style.transform = "";
    }
  }, []);

  // Apply live 60fps drag frame directly to DOM refs (zero React setState per frame)
  const applyDragFrame = useCallback(
    (session: DragSession) => {
      if (!session.direction) return;
      const t = Math.max(
        0,
        Math.min(1, Math.abs(session.pendingDx) / (session.pageW * 0.88)),
      );
      session.progress = t;

      const angle =
        session.direction === "forward" ? -180 * t : -180 + 180 * t;
      const leafEl = leafRefs.current[session.leafIdx];
      if (leafEl) {
        leafEl.style.transition = "none";
        leafEl.style.zIndex = String(t < 0.5 ? 36 : 38);
        leafEl.style.transform = `translateZ(26px) rotateY(${angle}deg)`;
      }

      // Smoothly interpolate horizontal book centering & scale
      const fromPose = getStagePose(state);
      const toPose = getStagePose(session.targetState);
      const curShiftX = lerp(fromPose.shiftX, toPose.shiftX, t);
      const curScale = lerp(fromPose.scale, toPose.scale, t);
      const carrier = stageCarrierRef.current;
      if (carrier) {
        carrier.style.transition = "none";
        carrier.style.transform = `translate3d(${curShiftX}%, 0, 0) scale(${curScale})`;
      }

      // Smoothly interpolate GPU ambient desk shadow (delay State 0 left expansion until cover crosses -80deg)
      const fromShadow = getShadowPose(state);
      const toShadow = getShadowPose(session.targetState);
      const shadowT =
        state === 0 && session.direction === "forward"
          ? Math.max(0, (t - 0.45) / 0.55)
          : state === 1 && session.direction === "backward"
            ? Math.min(1, t / 0.55)
            : t;
      const curShadowTx = lerp(fromShadow.tx, toShadow.tx, shadowT);
      const curShadowSx = lerp(fromShadow.sx, toShadow.sx, shadowT);
      const shadow = deskShadowRef.current;
      if (shadow) {
        shadow.style.transition = "none";
        shadow.style.transform = `translate3d(${curShadowTx}%, 0, -10px) scaleX(${curShadowSx})`;
      }

      // Crest highlight band on the turning leaf
      const bell = Math.sin(t * Math.PI);
      const frontSheen = leafFrontSheenRefs.current[session.leafIdx];
      if (frontSheen) {
        frontSheen.style.opacity = String(bell * 0.9);
        frontSheen.style.transform = `translate3d(${(t - 0.5) * 34}%, 0, 0)`;
      }
      const backSheen = leafBackSheenRefs.current[session.leafIdx];
      if (backSheen) {
        backSheen.style.opacity = String(bell * 0.9);
        backSheen.style.transform = `translate3d(${(0.5 - t) * 34}%, 0, 0)`;
      }

      // Directional cast shadow wedge on underlying pages
      const rightCast = leafFrontCastRefs.current[session.leafIdx + 1];
      if (rightCast) {
        const rightFactor = Math.max(0, Math.sin(Math.min(1, t * 1.45) * Math.PI));
        rightCast.style.opacity = String(rightFactor * 0.65);
        rightCast.style.transform = `scaleX(${0.35 + rightFactor * 0.65})`;
      }
      const leftCast = leafBackCastRefs.current[session.leafIdx - 1];
      if (leftCast) {
        const leftFactor = Math.max(
          0,
          Math.sin(Math.max(0, (t - 0.3) * 1.45) * Math.PI),
        );
        leftCast.style.opacity = String(leftFactor * 0.65);
        leftCast.style.transform = `scaleX(${0.35 + leftFactor * 0.65})`;
      }
    },
    [state],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || activeProjectId !== null || isAnyFlipping) return;
    // On closed covers (State 0 / 7), allow dragging the cover button itself while skipping peeking stickers.
    // On open spreads (States 1-6), skip interactive buttons/links/stickers.
    if (state === 0 || state === 7) {
      if (isEphemeronTarget(e.target)) return;
    } else if (isInteractiveTarget(e.target)) {
      return;
    }

    const stageW = stageBoxRef.current?.getBoundingClientRect().width ?? 900;
    const now = performance.now();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: now,
      velocityX: 0,
      pageW: stageW * 0.5,
      direction: null,
      leafIdx: state,
      targetState: state,
      progress: 0,
      active: false,
      rafId: null,
      pendingDx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const session = dragRef.current;
    if (!session || session.pointerId !== e.pointerId) return;

    const dx = e.clientX - session.startX;
    const dy = e.clientY - session.startY;
    const now = performance.now();
    const dt = Math.max(1, now - session.lastTime);
    session.velocityX = (e.clientX - session.lastX) / dt;
    session.lastX = e.clientX;
    session.lastTime = now;

    if (!session.active) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.2) {
        dragRef.current = null;
        return;
      }

      if (dx < 0 && state < 7) {
        session.direction = "forward";
        session.leafIdx = state;
        session.targetState = (state + 1) as PassportState;
      } else if (dx > 0 && state > 0) {
        session.direction = "backward";
        session.leafIdx = state - 1;
        session.targetState = (state - 1) as PassportState;
      } else {
        dragRef.current = null;
        return;
      }

      session.active = true;
      suppressClickRef.current = true;
      setCoverCornerLift(false);
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    // Clamp drag direction so peeling past 0 doesn't invert
    session.pendingDx =
      session.direction === "forward" ? Math.min(0, dx) : Math.max(0, dx);

    if (session.rafId === null) {
      session.rafId = window.requestAnimationFrame(() => {
        session.rafId = null;
        applyDragFrame(session);
      });
    }
  };

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const session = dragRef.current;
      if (!session || session.pointerId !== e.pointerId) return;
      dragRef.current = null;

      if (session.rafId !== null) {
        window.cancelAnimationFrame(session.rafId);
        session.rafId = null;
      }

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      if (!session.active || !session.direction) {
        return;
      }

      setIsDragging(false);

      // Keep suppressClickRef alive briefly so trailing synthetic click is swallowed
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);

      const directionalVelocity =
        session.direction === "forward"
          ? -session.velocityX
          : session.velocityX;
      const shouldCommit =
        session.progress >= 0.35 || directionalVelocity > 0.45;

      const leafIdx = session.leafIdx;

      if (shouldCommit) {
        // Restore CSS transitions synchronously so React's state update smoothly finishes
        // flipping from the live dragged angle right into the destination pose
        clearDragTransientOverrides(leafIdx);
        if (session.direction === "forward") onNext();
        else onPrev();
      } else {
        // Smooth spring-back to resting closed/open pose
        const springCurve = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
        const leafEl = leafRefs.current[leafIdx];
        const restOffsetZ =
          leafIdx < state ? leafIdx * 4 : (LEAF_COUNT - 1 - leafIdx) * 4;
        const restAngle = leafIdx < state ? -180 : 0;
        if (leafEl) {
          leafEl.style.transition = springCurve;
          leafEl.style.transform = `translateZ(${restOffsetZ}px) rotateY(${restAngle}deg)`;
        }
        const carrier = stageCarrierRef.current;
        if (carrier) {
          carrier.style.transition = springCurve;
          carrier.style.transform = `translate3d(${stagePose.shiftX}%, 0, 0) scale(${stagePose.scale})`;
        }
        const shadow = deskShadowRef.current;
        if (shadow) {
          shadow.style.transition = springCurve;
          shadow.style.transform = `translate3d(${shadowPose.tx}%, 0, -10px) scaleX(${shadowPose.sx})`;
        }

        const frontSheen = leafFrontSheenRefs.current[leafIdx];
        if (frontSheen) frontSheen.style.opacity = "0";
        const backSheen = leafBackSheenRefs.current[leafIdx];
        if (backSheen) backSheen.style.opacity = "0";
        const rightCast = leafFrontCastRefs.current[leafIdx + 1];
        if (rightCast) rightCast.style.opacity = "0";
        const leftCast = leafBackCastRefs.current[leafIdx - 1];
        if (leftCast) leftCast.style.opacity = "0";

        const settleTimer = window.setTimeout(() => {
          clearDragTransientOverrides(leafIdx);
        }, 440);
        timersRef.current.push(settleTimer);
      }
    },
    [
      state,
      stagePose.shiftX,
      stagePose.scale,
      shadowPose.tx,
      shadowPose.sx,
      clearDragTransientOverrides,
      onNext,
      onPrev,
    ],
  );

  // Swallow trailing clicks immediately following a drag-to-peel gesture
  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressClickRef.current = false;
    }
  };

  // Edge click zones (outer 8% of open left / right page)
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isOpenSpread || isInteractiveTarget(e.target)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.08 && state > 0) {
      onPrev();
    } else if (relX > 0.92 && state < 7) {
      onNext();
    }
  };

  const handleCornerHover = useCallback((lifting: boolean) => {
    setCoverCornerLift(lifting);
  }, []);

  const handleInspectVisa = useCallback(
    (projectId: string) => {
      if (stateRef.current === 4) {
        setActiveProjectId(projectId);
      } else {
        pendingProjectRef.current = projectId;
        onJump(4);
      }
    },
    [onJump],
  );

  const handleSelectProject = useCallback((projectId: string | null) => {
    setActiveProjectId(projectId);
  }, []);

  const jumpTo1 = useCallback(() => onJump(1), [onJump]);
  const handleMascotClick = useCallback(() => {
    if (stateRef.current === 4) {
      setActiveProjectId((curr) => {
        if (curr === null) {
          playCardSlide(true);
          return data.visas.projects[0]?.id ?? "agent-platform";
        }
        playCardSlide(false);
        return null;
      });
    } else {
      onJump(4);
    }
  }, [onJump, data.visas.projects]);
  const jumpTo5 = useCallback(() => onJump(5), [onJump]);

  const coverIsLifted =
    state === 0 && !isDragging && !isAnyFlipping && coverCornerLift;

  const isS1 = state === 1;
  const isS2 = state === 2;
  const isS3 = state === 3;
  const isS4 = state === 4;
  const isS5 = state === 5;
  const isS6 = state === 6;

  // Per-leaf memoization keyed strictly on boolean isActive flags so midpoint leafZ/flipping
  // never re-reconciles spread subtrees, and flipping only updates the leaving & arriving spreads.
  const leaf0 = useMemo(
    () => ({
      index: 0,
      isFrontCover: true,
      isBackCover: false,
      frontDarkMargin: false,
      front: (
        <FrontCover
          data={data}
          onOpen={onNext}
          cornerLift={coverIsLifted}
          onCornerHover={handleCornerHover}
        />
      ),
      back: <Spread01Left data={data} isActive={isS1} />,
      ephemeronKind: null as "hello" | "mascot" | "postcard" | null,
      hasFlap: false,
    }),
    [data, onNext, coverIsLifted, handleCornerHover, isS1],
  );

  const leaf1 = useMemo(
    () => ({
      index: 1,
      isFrontCover: false,
      isBackCover: false,
      frontDarkMargin: false,
      front: <Spread01Right data={data} isActive={isS1} />,
      back: (
        <Spread02Left
          data={data}
          isActive={isS2}
          activeChapterId={activeChapterId}
        />
      ),
      ephemeronKind: "hello" as const,
      hasFlap: false,
    }),
    [data, activeChapterId, isS1, isS2],
  );

  const leaf2 = useMemo(
    () => ({
      index: 2,
      isFrontCover: false,
      isBackCover: false,
      frontDarkMargin: true,
      front: (
        <Spread02Right
          data={data}
          isActive={isS2}
          activeChapterId={activeChapterId}
          onSelectChapter={setActiveChapterId}
        />
      ),
      back: (
        <Spread03Left
          data={data}
          isActive={isS3}
          activeMilestoneIdx={activeMilestoneIdx}
          onSelectMilestone={setActiveMilestoneIdx}
        />
      ),
      ephemeronKind: null as "hello" | "mascot" | "postcard" | null,
      hasFlap: true,
    }),
    [data, activeChapterId, activeMilestoneIdx, isS2, isS3],
  );

  const leaf3 = useMemo(
    () => ({
      index: 3,
      isFrontCover: false,
      isBackCover: false,
      frontDarkMargin: false,
      front: (
        <Spread03Right
          data={data}
          isActive={isS3}
          activeMilestoneIdx={activeMilestoneIdx}
          onSelectMilestone={setActiveMilestoneIdx}
          onInspectVisa={handleInspectVisa}
        />
      ),
      back: (
        <Spread04Left
          data={data}
          isActive={isS4}
          activeLayerIdx={hoveredLayerIdx}
          onHoverLayer={setHoveredLayerIdx}
        />
      ),
      ephemeronKind: null as "hello" | "mascot" | "postcard" | null,
      hasFlap: false,
    }),
    [data, activeMilestoneIdx, hoveredLayerIdx, handleInspectVisa, isS3, isS4],
  );

  const leaf4 = useMemo(
    () => ({
      index: 4,
      isFrontCover: false,
      isBackCover: false,
      frontDarkMargin: false,
      front: (
        <Spread04Right
          data={data}
          isActive={isS4}
          activeProjectId={activeProjectId}
          highlightedLayerIdx={hoveredLayerIdx}
          onSelectProject={handleSelectProject}
        />
      ),
      back: (
        <Spread05Left
          data={data}
          isActive={isS5}
          syncedTopicIdx={syncedTopicIdx}
          onSyncTopic={setSyncedTopicIdx}
        />
      ),
      ephemeronKind: "mascot" as const,
      hasFlap: false,
    }),
    [
      data,
      activeProjectId,
      hoveredLayerIdx,
      syncedTopicIdx,
      handleSelectProject,
      isS4,
      isS5,
    ],
  );

  const leaf5 = useMemo(
    () => ({
      index: 5,
      isFrontCover: false,
      isBackCover: false,
      frontDarkMargin: false,
      front: (
        <Spread05Right
          data={data}
          isActive={isS5}
          syncedTopicIdx={syncedTopicIdx}
          onSyncTopic={setSyncedTopicIdx}
        />
      ),
      back: <Spread06Left data={data} isActive={isS6} />,
      ephemeronKind: "postcard" as const,
      hasFlap: false,
    }),
    [data, syncedTopicIdx, isS5, isS6],
  );

  const leaf6 = useMemo(
    () => ({
      index: 6,
      isFrontCover: false,
      isBackCover: true,
      frontDarkMargin: false,
      front: <Spread06Right data={data} isActive={isS6} />,
      back: <BackCover data={data} onReopen={() => onJump(0)} />,
      ephemeronKind: null as "hello" | "mascot" | "postcard" | null,
      hasFlap: false,
    }),
    [data, onJump, isS6],
  );

  const staticLeaves = [leaf0, leaf1, leaf2, leaf3, leaf4, leaf5, leaf6];

  return (
    <div
      ref={stageWrapRef}
      className="relative z-15 flex h-screen w-screen items-center justify-center overflow-hidden select-none"
      style={PASSPORT_STAGE_VARS}
    >
      {/* 3D Perspective Stage */}
      <div
        ref={stageBoxRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClickCapture={handleClickCapture}
        onClick={handleStageClick}
        className={`book-land-in relative ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{
          width: "calc(var(--page-w) * 2)",
          height: "var(--page-h)",
          perspective: "2400px",
          perspectiveOrigin: "50% 50%",
          touchAction: "none",
        }}
      >
        {/* Sliding & camera pull-back book carrier */}
        <div
          ref={stageCarrierRef}
          className="relative h-full w-full"
          style={{
            transform: `translate3d(${stagePose.shiftX}%, 0, 0) scale(${stagePose.scale})`,
            transformStyle: "preserve-3d",
            transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
            willChange: "transform",
          }}
        >
          {/* GPU-composited desk ambient shadow (zero filter:blur, zero layout animation) */}
          <div
            ref={deskShadowRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-[1.2%] right-0 bottom-[-1.2%] left-0 rounded-[20px]"
            style={{
              transformOrigin: "left center",
              transform: `translate3d(${shadowPose.tx}%, 0, -10px) scaleX(${shadowPose.sx})`,
              transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
              willChange: "transform",
              boxShadow:
                "0 24px 48px -4px rgba(10, 22, 16, 0.44), 0 10px 22px rgba(10, 22, 16, 0.24)",
            }}
          />

          {/* Thin indigo leather cover backing rim visible behind open paper stacks (States 1-6) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 flex transition-opacity duration-350 ${
              isOpenSpread ? "opacity-100" : "opacity-0"
            }`}
            style={{ transform: "translateZ(-2px)" }}
          >
            <div
              className="h-full w-1/2 rounded-l-[18px]"
              style={{
                background:
                  "linear-gradient(135deg, #324285 0%, #243065 65%, #1E2855 100%)",
                boxShadow: "0 14px 32px rgba(10, 22, 16, 0.36)",
              }}
            />
            <div
              className="h-full w-1/2 rounded-r-[18px]"
              style={{
                background:
                  "linear-gradient(225deg, #324285 0%, #243065 65%, #1E2855 100%)",
                boxShadow: "0 14px 32px rgba(10, 22, 16, 0.36)",
              }}
            />
          </div>

          {/* 7 Double-Sided 3D Book Leaves */}
          {staticLeaves.map((leaf) => {
            const isTurned = leaf.index < state;
            const isMoving = flipping[leaf.index];
            const restOffsetZ = isTurned
              ? leaf.index * 4
              : (LEAF_COUNT - 1 - leaf.index) * 4;
            const isLiftedCover = leaf.index === 0 && coverIsLifted;
            const leafAngle = isTurned ? -180 : isLiftedCover ? -7.5 : 0;
            const leafTransition =
              leaf.index === 0 && !isMoving && state === 0
                ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)"
                : `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.32, 0.08, 0.24, 1) ${leafDelay[leaf.index]}ms`;

            return (
              <div
                key={leaf.index}
                ref={(el) => {
                  leafRefs.current[leaf.index] = el;
                }}
                className="absolute top-0 left-1/2 h-full w-1/2"
                style={{
                  transformOrigin: "left center",
                  transformStyle: "preserve-3d",
                  overflow: "visible",
                  zIndex: leafZ[leaf.index],
                  transform: `translateZ(${restOffsetZ}px) rotateY(${leafAngle}deg)`,
                  transition: leafTransition,
                  willChange: isMoving || isDragging ? "transform" : "auto",
                }}
              >
                {/* FRONT FACE (visible when unturned, on the right half) */}
                <div
                  className="absolute"
                  style={{
                    inset: leaf.isFrontCover ? "0" : "4px 4px 4px 0",
                    borderRadius: leaf.isFrontCover
                      ? "3px 18px 18px 3px"
                      : "0 14px 14px 0",
                    overflow: "hidden",
                    contain: "layout style paint",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: "translateZ(0.4px)",
                    boxShadow: leaf.isFrontCover
                      ? isLiftedCover
                        ? "14px 24px 52px rgba(10, 22, 16, 0.50), inset 1px 0 0 rgba(255,255,255,0.18)"
                        : "0 18px 42px rgba(10, 22, 16, 0.42), inset 1px 0 0 rgba(255,255,255,0.12)"
                      : "inset 0 0 0 0.5px rgba(45, 42, 36, 0.08)",
                    transition: leaf.isFrontCover
                      ? "box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1)"
                      : undefined,
                  }}
                >
                  <div className="relative h-full w-full">
                    {leaf.front}

                    {/* Richer cylindrical resting spine gutter shading (14% width) */}
                    {!leaf.isFrontCover && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[14%]"
                        style={{
                          background:
                            "linear-gradient(to right, rgba(16,20,28,0.28) 0%, rgba(16,20,28,0.14) 16%, rgba(16,20,28,0.04) 38%, rgba(255,255,255,0.22) 62%, rgba(255,255,255,0.06) 82%, transparent 100%)",
                        }}
                      />
                    )}

                    {/* Laser-perforated dot-matrix CHEN YUAN mark along open right page margin */}
                    {!leaf.isFrontCover && (
                      <PerforatedMarginMark
                        darkSurface={leaf.frontDarkMargin}
                      />
                    )}

                    {/* Underneath directional cast shadow wedge from turning leaf above */}
                    <div
                      ref={(el) => {
                        leafFrontCastRefs.current[leaf.index] = el;
                      }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 z-25 w-[68%]"
                      style={{
                        transformOrigin: "left center",
                        opacity: 0,
                        background:
                          "linear-gradient(to right, rgba(10,18,14,0.36) 0%, rgba(10,18,14,0.15) 46%, transparent 100%)",
                        animation: castRightMask[leaf.index]
                          ? `castShadowSweep ${FLIP_DURATION_MS}ms ease-out both`
                          : undefined,
                      }}
                    />

                    {/* Sweeping cylindrical crest highlight during flip or live drag */}
                    <div
                      ref={(el) => {
                        leafFrontSheenRefs.current[leaf.index] = el;
                      }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-30"
                      style={{
                        opacity: 0,
                        background:
                          "linear-gradient(90deg, rgba(14,18,26,0.20) 0%, rgba(255,255,255,0.24) 45%, rgba(255,255,255,0.14) 56%, rgba(14,18,26,0.18) 100%)",
                        animation: isMoving
                          ? `leafCrestSweepFront ${FLIP_DURATION_MS}ms ease-in-out ${leafDelay[leaf.index]}ms both`
                          : undefined,
                      }}
                    />
                  </div>
                </div>

                {/* BACK FACE (visible when turned -180deg, on the left half) */}
                <div
                  className="absolute"
                  style={{
                    inset: leaf.isBackCover ? "0" : "4px 0 4px 4px",
                    borderRadius: leaf.isBackCover
                      ? "18px 3px 3px 18px"
                      : "14px 0 0 14px",
                    overflow: "hidden",
                    contain: "layout style paint",
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: "rotateY(180deg) translateZ(0.4px)",
                    boxShadow: leaf.isBackCover
                      ? "0 18px 42px rgba(10, 22, 16, 0.42), inset -1px 0 0 rgba(255,255,255,0.1)"
                      : "inset 0 0 0 0.5px rgba(45, 42, 36, 0.08)",
                  }}
                >
                  <div className="relative h-full w-full">
                    {leaf.back}

                    {/* Richer cylindrical resting spine gutter shading (14% width) */}
                    {!leaf.isBackCover && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-[14%]"
                        style={{
                          background:
                            "linear-gradient(to left, rgba(16,20,28,0.30) 0%, rgba(16,20,28,0.15) 16%, rgba(16,20,28,0.04) 38%, rgba(255,255,255,0.16) 62%, rgba(255,255,255,0.04) 82%, transparent 100%)",
                        }}
                      />
                    )}

                    {/* Underneath directional cast shadow wedge from descending leaf */}
                    <div
                      ref={(el) => {
                        leafBackCastRefs.current[leaf.index] = el;
                      }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 z-25 w-[68%]"
                      style={{
                        transformOrigin: "right center",
                        opacity: 0,
                        background:
                          "linear-gradient(to left, rgba(10,18,14,0.36) 0%, rgba(10,18,14,0.15) 46%, transparent 100%)",
                        animation: castLeftMask[leaf.index]
                          ? `castShadowSweep ${FLIP_DURATION_MS}ms ease-out both`
                          : undefined,
                      }}
                    />

                    {/* Sweeping cylindrical crest highlight during flip or live drag */}
                    <div
                      ref={(el) => {
                        leafBackSheenRefs.current[leaf.index] = el;
                      }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-30"
                      style={{
                        opacity: 0,
                        background:
                          "linear-gradient(270deg, rgba(14,18,26,0.20) 0%, rgba(255,255,255,0.24) 45%, rgba(255,255,255,0.14) 56%, rgba(14,18,26,0.18) 100%)",
                        animation: isMoving
                          ? `leafCrestSweepBack ${FLIP_DURATION_MS}ms ease-in-out ${leafDelay[leaf.index]}ms both`
                          : undefined,
                      }}
                    />
                  </div>
                </div>

                {/* Double-sided Physical Peeking Ephemera (overflows outside leaf!) */}
                {leaf.ephemeronKind === "hello" && (
                  <HelloSticker
                    isActivePage={state === 1}
                    onJump={jumpTo1}
                  />
                )}
                {leaf.ephemeronKind === "mascot" && (
                  <MascotSticker
                    isActivePage={state === 4}
                    onJump={handleMascotClick}
                  />
                )}
                {leaf.ephemeronKind === "postcard" && (
                  <ArchivePostcard
                    isActivePage={state === 5}
                    onJump={jumpTo5}
                  />
                )}

                {/* Spread 02 Double-Sided 3rd-Panel Gatefold (matte-black outer cover -> warm thermal receipt) */}
                {leaf.hasFlap && (
                  <div
                    className="absolute top-[4px] bottom-[4px]"
                    style={{
                      left: "calc(100% - 4px)",
                      width: "56%",
                      transformOrigin: "left center",
                      transformStyle: "preserve-3d",
                      transform: flapOpen
                        ? "translateZ(1.4px) rotateY(0deg)"
                        : "translateZ(1.4px) rotateY(-178deg)",
                      opacity: flapVisible ? 1 : 0,
                      visibility: flapVisible ? "visible" : "hidden",
                      pointerEvents: flapOpen ? "auto" : "none",
                      transition: flapOpen
                        ? "transform 760ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out"
                        : "transform 280ms ease-in, opacity 180ms ease-in 80ms",
                    }}
                  >
                    {/* Gatefold Front Face (0deg): Warm thermal receipt */}
                    <div
                      className="absolute inset-0 overflow-hidden rounded-[14px]"
                      style={{
                        contain: "layout style paint",
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        transform: "translateZ(0.3px)",
                        boxShadow: flapOpen
                          ? "0 16px 36px rgba(10, 22, 16, 0.32), inset 1px 0 0 rgba(255,255,255,0.6)"
                          : "none",
                      }}
                    >
                      <Spread02Flap
                        data={data}
                        isOpen={flapOpen}
                        activeChapterId={activeChapterId}
                        onSelectChapter={setActiveChapterId}
                      />
                      {/* Subtle fold-crease lighting gradient along left hinge */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[24px]"
                        style={{
                          background:
                            "linear-gradient(to right, rgba(20,24,30,0.18) 0%, rgba(20,24,30,0.05) 9px, transparent 24px)",
                        }}
                      />
                    </div>

                    {/* Gatefold Back Face (180deg): Speckled matte-black outer flap cover visible while folded inward */}
                    <div
                      className="absolute inset-0 overflow-hidden rounded-[14px]"
                      style={{
                        contain: "layout style paint",
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        transform: "rotateY(180deg) translateZ(0.3px)",
                        boxShadow:
                          "0 12px 28px rgba(10, 14, 18, 0.34), inset -1px 0 0 rgba(255,255,255,0.08)",
                      }}
                    >
                      <Spread02FlapCover />
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* 5 Silver Wire Saddle-Stitch Staples down center spine (visible on open spreads) */}
          <SaddleStitchStaples
            visible={isOpenSpread && !isAnyFlipping && !isDragging}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Un-shadowed State 7 Companion Card layer that sits ABOVE CanopyShadows (z-34)
 * while aligning identically with the right half of PassportBook's desk stage.
 */
export function CompanionCardStage({
  visible,
  data,
  onJump,
}: {
  visible: boolean;
  data: ResumeData;
  onJump: (state: PassportState) => void;
}) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-34 flex items-center justify-center overflow-hidden"
      style={PASSPORT_STAGE_VARS}
      aria-hidden={!visible}
    >
      <div
        className="relative"
        style={{
          width: "calc(var(--page-w) * 2)",
          height: "var(--page-h)",
        }}
      >
        <div
          className={`absolute top-[6%] bottom-[6%] left-[53%] w-[45.5%] transition-all duration-650 ease-out ${
            visible
              ? "pointer-events-auto translate-x-0 scale-100 opacity-100"
              : "pointer-events-none translate-x-8 scale-[0.97] opacity-0"
          }`}
          style={{
            transitionDelay: visible ? "180ms" : "0ms",
          }}
        >
          <CompanionCard data={data} isActive={visible} onJump={onJump} />
        </div>
      </div>
    </div>
  );
}
