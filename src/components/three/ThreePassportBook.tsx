import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { PassportState, ResumeData } from "../../data/resume";
import {
  createGoldSealPbrMaps,
  createLeatherPbrMaps,
  createPaperRoughnessMap,
} from "./leatherTextures";
import {
  createPassportTextureAtlas,
  type UvHitRegion,
} from "./pageTextures";
import {
  playCardSlide,
  playGatefoldSwing,
  playMicroTick,
  playScanChime,
  playShutterClick,
  playStampThunk,
  playThermalReprint,
} from "../../lib/sounds";

const LEAF_COUNT = 7;
const PAGE_H = 5.0;
const PAGE_W = PAGE_H * 0.715;
const INNER_W = PAGE_W - 0.06;
const INNER_H = PAGE_H - 0.12;
const COVER_THICKNESS = 0.048;
const LEAF_GAP = 0.07;
const MAX_REST_DOME = 0.024;
const FLAP_W = INNER_W * 0.56;
const SEG_X = 28;
const SEG_Y = 12;
const EPHEMERON_SEG_X = 10;
const EPHEMERON_SEG_Y = 4;
const CAMERA_FOV = 32;
const WHEEL_COOLDOWN_MS = 560;
const REPRINT_DURATION_MS = 620;

type ThreePassportBookProps = {
  state: PassportState;
  data: ResumeData;
  onNext: () => void;
  onPrev: () => void;
  onJump: (state: PassportState) => void;
};

type EphemeronKind = "hello" | "mascot" | "postcard";

type EphemeronRuntime = {
  kind: EphemeronKind;
  frontMesh: THREE.Mesh;
  backMesh: THREE.Mesh;
  frontBaseX: Float32Array;
  frontBaseY: Float32Array;
  backBaseX: Float32Array;
  backBaseY: Float32Array;
  centerX: number;
  centerY: number;
  outwardX: number;
  outwardY: number;
  wiggleSign: number;
  hoverTarget: number;
  hoverAmt: number;
  lastHoverAmt: number;
  flipTarget: number;
  flipAmt: number;
  lastFlipAmt: number;
};

type LeafRuntime = {
  index: number;
  pivot: THREE.Group;
  angle: number;
  targetAngle: number;
  openAmt: number;
  peelAmt: number;
  peelCornerY: number;
  twistAmt: number;
  lastDeformedAngle: number;
  lastOpenAmt: number;
  lastPeelAmt: number;
  lastPeelCornerY: number;
  lastTwistAmt: number;
  isHardcover: boolean;
  frontMesh: THREE.Mesh;
  backMesh: THREE.Mesh;
  frontBaseX?: Float32Array;
  frontBaseY?: Float32Array;
  backBaseX?: Float32Array;
  backBaseY?: Float32Array;
  ephemeron?: EphemeronRuntime;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  anchorV: number;
  direction: "forward" | "backward" | null;
  leafIdx: number;
  targetState: PassportState;
  progress: number;
  active: boolean;
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getBookPose(s: PassportState): { x: number; zoom: number } {
  if (s === 0) return { x: -PAGE_W * 0.5, zoom: 1.0 };
  if (s === 2) return { x: -PAGE_W * 0.25, zoom: 1.1 };
  if (s === 7) return { x: -PAGE_W * 0.045, zoom: 1.0 };
  return { x: 0, zoom: 1.0 };
}

function computeBaseCameraZ(width: number, height: number): number {
  const aspect = Math.max(0.45, width / Math.max(1, height));
  const tanHalf = Math.tan(((CAMERA_FOV * Math.PI) / 180) * 0.5);
  const byHeight = PAGE_H / 0.76 / (2 * tanHalf);
  if (aspect >= 1.1) {
    const byWidth = (PAGE_W * 2.12) / 0.84 / (2 * tanHalf * aspect);
    return Math.max(byHeight, byWidth);
  }
  const mobileSingle = (PAGE_W * 1.18) / 0.9 / (2 * tanHalf * aspect);
  return Math.max(byHeight, mobileSingle);
}

/**
 * Shared exact paper surface deformation used by BOTH subdivided paper leaves AND
 * subdivided attached ephemera:
 * - Parabolic/cylindrical arch curl during flips
 * - Asymmetric directional drag twist (`twistAmt`) leading with the grabbed top/bottom corner
 * - Gentle resting spine dome strictly on top exposed spread leaves (`openAmount`)
 * - Upward outer-corner hover peel (`peelAmt`, `peelCornerY`) strictly toward the viewer
 */
function computePaperPoint(
  bx: number,
  by: number,
  angle: number,
  openAmount: number,
  peelAmt: number,
  peelCornerY: number,
  twistAmt: number,
): { x: number; y: number; z: number } {
  const progress = Math.max(0, Math.min(1, -angle / Math.PI));
  const turnSin = Math.sin(progress * Math.PI);
  const sideSign = 1 - 2 * progress;
  const halfH = INNER_H * 0.5;
  const vNorm = Math.max(-1.25, Math.min(1.25, by / halfH));
  const cornerWeight = Math.max(0, 1 - Math.abs(vNorm - peelCornerY) * 0.72);

  if (bx <= INNER_W) {
    const u = Math.max(0, bx / INNER_W);
    const archCurl =
      Math.sin(u * Math.PI) * turnSin * 0.52 +
      Math.pow(u, 1.7) * turnSin * 0.14 * (1 - 0.16 * vNorm * vNorm);
    const dragTwist = turnSin * Math.pow(u, 1.35) * twistAmt * vNorm * 0.16;
    const restDome =
      openAmount *
      sideSign *
      Math.sin(Math.pow(u, 0.72) * Math.PI) *
      MAX_REST_DOME *
      (1 - turnSin * 0.75);
    const cornerPeel =
      sideSign *
      peelAmt *
      Math.pow(u, 2.5) *
      cornerWeight *
      0.22 *
      (1 - turnSin);
    const x = bx * (1 - turnSin * 0.036 * u - peelAmt * 0.014 * u * u * cornerWeight);
    return { x, y: by, z: archCurl + dragTwist + restDome + cornerPeel };
  }

  // Smooth C0/C1 tangent extrapolation for ephemera overhanging past the outer right edge (u > 1)
  const over = bx - INNER_W;
  const xEdge =
    INNER_W * (1 - turnSin * 0.036 - peelAmt * 0.014 * cornerWeight);
  const zEdge =
    turnSin * 0.14 * (1 - 0.16 * vNorm * vNorm) +
    turnSin * twistAmt * vNorm * 0.16 +
    sideSign * peelAmt * cornerWeight * 0.22 * (1 - turnSin);
  const dzDuEdge =
    -Math.PI * turnSin * 0.52 +
    1.7 * turnSin * 0.14 * (1 - 0.16 * vNorm * vNorm) +
    1.35 * turnSin * twistAmt * vNorm * 0.16 +
    sideSign * peelAmt * 2.5 * cornerWeight * 0.22 * (1 - turnSin);
  return {
    x: xEdge + over * (1 - turnSin * 0.072),
    y: by,
    z: zEdge + (over / INNER_W) * dzDuEdge * 0.45,
  };
}

function createSubdividedPlane(
  width: number,
  height: number,
  isBack: boolean,
  zOffset: number,
): {
  geometry: THREE.PlaneGeometry;
  baseX: Float32Array;
  baseY: Float32Array;
} {
  const geometry = new THREE.PlaneGeometry(width, height, SEG_X, SEG_Y);
  if (isBack) {
    geometry.rotateY(Math.PI);
  }
  geometry.translate(width * 0.5, 0, zOffset);

  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const baseX = new Float32Array(pos.count);
  const baseY = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i += 1) {
    baseX[i] = pos.getX(i);
    baseY[i] = pos.getY(i);
  }
  return { geometry, baseX, baseY };
}

function createSubdividedEphemeronPlane(
  width: number,
  height: number,
  centerX: number,
  centerY: number,
  rotZ: number,
  isBack: boolean,
): {
  geometry: THREE.PlaneGeometry;
  baseX: Float32Array;
  baseY: Float32Array;
} {
  const geometry = new THREE.PlaneGeometry(
    width,
    height,
    EPHEMERON_SEG_X,
    EPHEMERON_SEG_Y,
  );
  if (isBack) {
    geometry.rotateY(Math.PI);
  }
  geometry.rotateZ(rotZ);
  geometry.translate(centerX, centerY, 0);

  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const baseX = new Float32Array(pos.count);
  const baseY = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i += 1) {
    baseX[i] = pos.getX(i);
    baseY[i] = pos.getY(i);
  }
  return { geometry, baseX, baseY };
}

function deformMeshToPaper(
  geometry: THREE.PlaneGeometry,
  baseX: Float32Array,
  baseY: Float32Array,
  zOffset: number,
  angle: number,
  openAmount: number,
  peelAmt: number,
  peelCornerY: number,
  twistAmt: number,
): void {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const pt = computePaperPoint(
      baseX[i],
      baseY[i],
      angle,
      openAmount,
      peelAmt,
      peelCornerY,
      twistAmt,
    );
    pos.setXYZ(i, pt.x, pt.y, pt.z + zOffset);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function deformEphemeronToPaper(
  geometry: THREE.PlaneGeometry,
  baseX: Float32Array,
  baseY: Float32Array,
  eph: EphemeronRuntime,
  zOffset: number,
  isBackFace: boolean,
  angle: number,
  openAmount: number,
  peelAmt: number,
  peelCornerY: number,
  twistAmt: number,
): void {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const h = eph.hoverAmt;
  const wiggleRad = h * 0.038 * eph.wiggleSign;
  const cosW = Math.cos(wiggleRad);
  const sinW = Math.sin(wiggleRad);
  const shiftX = h * eph.outwardX;
  const shiftY = h * eph.outwardY;

  const phi = eph.flipAmt * Math.PI;
  const isFlipping = eph.flipAmt > 0.0008;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);
  const flipLift = Math.sin(phi) * 0.28 + eph.flipAmt * 0.032;
  const halfThick = isBackFace ? -0.002 : 0.002;

  for (let i = 0; i < pos.count; i += 1) {
    let bx = baseX[i];
    let by = baseY[i];
    if (h > 0.0005 && !isFlipping) {
      const rx = bx - eph.centerX;
      const ry = by - eph.centerY;
      bx = eph.centerX + rx * cosW - ry * sinW + shiftX;
      by = eph.centerY + rx * sinW + ry * cosW + shiftY;
    }

    if (isFlipping) {
      const dx = bx - eph.centerX;
      const rotX = dx * cosP + halfThick * sinP;
      const rotZ = -dx * sinP + halfThick * cosP;
      const pt = computePaperPoint(
        eph.centerX + rotX,
        by,
        angle,
        openAmount,
        peelAmt,
        peelCornerY,
        twistAmt,
      );
      pos.setXYZ(i, pt.x, pt.y, pt.z + 0.011 + flipLift + rotZ);
    } else {
      const pt = computePaperPoint(
        bx,
        by,
        angle,
        openAmount,
        peelAmt,
        peelCornerY,
        twistAmt,
      );
      pos.setXYZ(i, pt.x, pt.y, pt.z + zOffset);
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

function findUvHit(
  uv: THREE.Vector2,
  regions: readonly UvHitRegion[],
): UvHitRegion | null {
  for (const r of regions) {
    if (
      uv.x >= r.uMin &&
      uv.x <= r.uMax &&
      uv.y >= r.vMin &&
      uv.y <= r.vMax
    ) {
      return r;
    }
  }
  return null;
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

export function ThreePassportBook({
  state,
  data,
  onNext,
  onPrev,
  onJump,
}: ThreePassportBookProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef<PassportState>(state);
  const onNextRef = useRef(onNext);
  const onPrevRef = useRef(onPrev);
  const onJumpRef = useRef(onJump);

  stateRef.current = state;
  onNextRef.current = onNext;
  onPrevRef.current = onPrev;
  onJumpRef.current = onJump;

  const pendingProjectRef = useRef<string | null>(null);

  const [cursorMode, setCursorMode] = useState<
    "default" | "grab" | "grabbing" | "pointer"
  >("default");

  const lastWheelRef = useRef<number>(0);

  // Main Three.js WebGL2 scene lifecycle
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const reducedMotionMq = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let reducedMotion = reducedMotionMq.matches;
    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionMq.addEventListener("change", onReducedMotionChange);

    const initialW = Math.max(1, host.clientWidth || window.innerWidth);
    const initialH = Math.max(1, host.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const leatherPbr = createLeatherPbrMaps();
    leatherPbr.normalMap.repeat.set(3, 4.2);
    leatherPbr.roughnessMap.repeat.set(3, 4.2);
    const goldPbr = createGoldSealPbrMaps();
    const paperRoughness = createPaperRoughnessMap();
    const atlas = createPassportTextureAtlas(data, maxAnisotropy);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      initialW / initialH,
      0.1,
      60,
    );
    let baseCamZ = computeBaseCameraZ(initialW, initialH);
    const initPose = getBookPose(stateRef.current);
    camera.position.set(0, -0.05, baseCamZ * initPose.zoom);
    camera.lookAt(0, 0, 0);

    // Studio PBR lighting rig: warm ambient + soft key shadow + pointer-tracked cool-cyan foil fill
    const ambientLight = new THREE.AmbientLight(0xfff8ee, 0.78);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0x3b4f41, 0.56);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff9f0, 1.42);
    keyLight.position.set(2.4, 3.2, 9.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -7.2;
    keyLight.shadow.camera.right = 7.2;
    keyLight.shadow.camera.top = 5.4;
    keyLight.shadow.camera.bottom = -5.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const foilFillLight = new THREE.PointLight(0x9ce2ff, 1.45, 22, 1.4);
    foilFillLight.position.set(1.6, 1.4, 4.4);
    scene.add(foilFillLight);

    // Desk shadow catcher plane directly beneath the book
    const deskShadowGeo = new THREE.PlaneGeometry(24, 16);
    const deskShadowMat = new THREE.ShadowMaterial({
      color: 0x0b1610,
      opacity: 0.34,
    });
    const deskShadowMesh = new THREE.Mesh(deskShadowGeo, deskShadowMat);
    deskShadowMesh.position.set(0, 0, -0.09);
    deskShadowMesh.receiveShadow = true;
    scene.add(deskShadowMesh);

    const bookGroup = new THREE.Group();
    bookGroup.position.set(initPose.x, 0, 0);
    scene.add(bookGroup);

    const geometries: THREE.BufferGeometry[] = [deskShadowGeo];
    const materials: THREE.Material[] = [deskShadowMat];

    const leatherEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x2a3874,
      normalMap: leatherPbr.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: leatherPbr.roughnessMap,
      roughness: 0.8,
      metalness: 0.08,
    });
    materials.push(leatherEdgeMat);

    const makePaperMat = (map: THREE.CanvasTexture) => {
      const mat = new THREE.MeshStandardMaterial({
        map,
        roughnessMap: paperRoughness,
        roughness: 0.91,
        metalness: 0.0,
        side: THREE.FrontSide,
      });
      materials.push(mat);
      return mat;
    };

    const frontCoverMat = new THREE.MeshStandardMaterial({
      map: atlas.frontCover,
      normalMap: leatherPbr.normalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: leatherPbr.roughnessMap,
      roughness: 0.78,
      metalnessMap: atlas.frontCoverMetalness,
      metalness: 0.76,
      emissiveMap: atlas.frontCoverEmissive,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.92,
    });
    const backCoverMat = new THREE.MeshStandardMaterial({
      map: atlas.backCover,
      normalMap: leatherPbr.normalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: leatherPbr.roughnessMap,
      roughness: 0.82,
      metalness: 0.1,
    });
    materials.push(frontCoverMat, backCoverMat);

    const leafPairConfigs = [
      {
        isHardcover: true,
        frontMat: frontCoverMat,
        backMat: makePaperMat(atlas.spreads.s01Left),
      },
      {
        isHardcover: false,
        frontMat: makePaperMat(atlas.spreads.s01Right),
        backMat: makePaperMat(atlas.spreads.s02Left),
      },
      {
        isHardcover: false,
        frontMat: makePaperMat(atlas.spreads.s02Right),
        backMat: makePaperMat(atlas.spreads.s03Left),
      },
      {
        isHardcover: false,
        frontMat: makePaperMat(atlas.spreads.s03Right),
        backMat: makePaperMat(atlas.spreads.s04Left),
      },
      {
        isHardcover: false,
        frontMat: makePaperMat(atlas.spreads.s04Right),
        backMat: makePaperMat(atlas.spreads.s05Left),
      },
      {
        isHardcover: false,
        frontMat: makePaperMat(atlas.spreads.s05Right),
        backMat: makePaperMat(atlas.spreads.s06Left),
      },
      {
        isHardcover: true,
        frontMat: makePaperMat(atlas.spreads.s06Right),
        backMat: backCoverMat,
      },
    ] as const;

    const leaves: LeafRuntime[] = [];
    const pickableMeshes: THREE.Object3D[] = [];

    const isTopExposedLeaf = (leafIdx: number, s: PassportState): boolean => {
      if (s < 1 || s > 6) return false;
      return leafIdx === s - 1 || leafIdx === s;
    };

    // Build all 7 double-sided physical leaves
    for (let i = 0; i < LEAF_COUNT; i += 1) {
      const cfg = leafPairConfigs[i];
      const pivot = new THREE.Group();
      const initialTurned = i < stateRef.current;
      const initAngle = initialTurned ? -Math.PI : 0;
      const initZ = initialTurned
        ? i * LEAF_GAP
        : (LEAF_COUNT - 1 - i) * LEAF_GAP;
      pivot.position.set(0, 0, initZ);
      pivot.rotation.y = initAngle;
      bookGroup.add(pivot);

      if (cfg.isHardcover) {
        const boxGeo = new THREE.BoxGeometry(PAGE_W, PAGE_H, COVER_THICKNESS);
        boxGeo.translate(PAGE_W * 0.5, 0, 0);
        geometries.push(boxGeo);

        const boardMesh = new THREE.Mesh(boxGeo, [
          leatherEdgeMat,
          leatherEdgeMat,
          leatherEdgeMat,
          leatherEdgeMat,
          cfg.frontMat,
          cfg.backMat,
        ]);
        boardMesh.castShadow = true;
        boardMesh.receiveShadow = true;
        boardMesh.userData = { kind: "leaf", leafIndex: i };
        pivot.add(boardMesh);
        pickableMeshes.push(boardMesh);

        leaves.push({
          index: i,
          pivot,
          angle: initAngle,
          targetAngle: initAngle,
          openAmt: 0,
          peelAmt: 0,
          peelCornerY: 1,
          twistAmt: 0,
          lastDeformedAngle: initAngle,
          lastOpenAmt: 0,
          lastPeelAmt: 0,
          lastPeelCornerY: 1,
          lastTwistAmt: 0,
          isHardcover: true,
          frontMesh: boardMesh,
          backMesh: boardMesh,
        });
      } else {
        const frontData = createSubdividedPlane(INNER_W, INNER_H, false, 0.003);
        const backData = createSubdividedPlane(INNER_W, INNER_H, true, -0.003);
        geometries.push(frontData.geometry, backData.geometry);

        const frontMesh = new THREE.Mesh(frontData.geometry, cfg.frontMat);
        frontMesh.castShadow = true;
        frontMesh.receiveShadow = true;
        frontMesh.userData = { kind: "leafFront", leafIndex: i };

        const backMesh = new THREE.Mesh(backData.geometry, cfg.backMat);
        backMesh.castShadow = true;
        backMesh.receiveShadow = true;
        backMesh.userData = { kind: "leafBack", leafIndex: i };

        pivot.add(frontMesh, backMesh);
        pickableMeshes.push(frontMesh, backMesh);

        const initOpenAmt = isTopExposedLeaf(i, stateRef.current) ? 1 : 0;
        deformMeshToPaper(
          frontData.geometry,
          frontData.baseX,
          frontData.baseY,
          0.003,
          initAngle,
          initOpenAmt,
          0,
          1,
          0,
        );
        deformMeshToPaper(
          backData.geometry,
          backData.baseX,
          backData.baseY,
          -0.003,
          initAngle,
          initOpenAmt,
          0,
          1,
          0,
        );

        leaves.push({
          index: i,
          pivot,
          angle: initAngle,
          targetAngle: initAngle,
          openAmt: initOpenAmt,
          peelAmt: 0,
          peelCornerY: 1,
          twistAmt: 0,
          lastDeformedAngle: initAngle,
          lastOpenAmt: initOpenAmt,
          lastPeelAmt: 0,
          lastPeelCornerY: 1,
          lastTwistAmt: 0,
          isHardcover: false,
          frontMesh,
          backMesh,
          frontBaseX: frontData.baseX,
          frontBaseY: frontData.baseY,
          backBaseX: backData.baseX,
          backBaseY: backData.baseY,
        });
      }
    }

    // Upgrade #5: Independent 3D Embossed Metallic Gold Foil Seal on Spread 06 Right (Leaf 6 front)
    const goldSealGeo = new THREE.CircleGeometry(0.46, 36);
    const goldSealMat = new THREE.MeshStandardMaterial({
      map: goldPbr.colorMap,
      normalMap: goldPbr.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: goldPbr.roughnessMap,
      metalness: 0.42,
      roughness: 0.28,
      emissive: new THREE.Color(0x3b2a06),
      alphaTest: 0.1,
      transparent: true,
      side: THREE.FrontSide,
    });
    geometries.push(goldSealGeo);
    materials.push(goldSealMat);
    const goldSealMesh = new THREE.Mesh(goldSealGeo, goldSealMat);
    goldSealMesh.position.set(
      INNER_W * 0.76,
      -INNER_H * 0.31,
      COVER_THICKNESS * 0.5 + 0.008,
    );
    leaves[6].pivot.add(goldSealMesh);

    // 5 Physical 3D Metallic Silver Saddle-Stitch Staples along the open spine
    const staplesGroup = new THREE.Group();
    staplesGroup.position.set(0, 0, LEAF_COUNT * LEAF_GAP + 0.03);
    const stapleGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.24, 8);
    const stapleMat = new THREE.MeshStandardMaterial({
      color: 0xe9edf3,
      metalness: 0.92,
      roughness: 0.2,
    });
    geometries.push(stapleGeo);
    materials.push(stapleMat);
    for (const pct of [-0.34, -0.17, 0, 0.17, 0.34]) {
      const m = new THREE.Mesh(stapleGeo, stapleMat);
      m.position.set(0, pct * INNER_H, 0);
      staplesGroup.add(m);
    }
    bookGroup.add(staplesGroup);

    // Spread 02 Double-Sided Gatefold Flap (hinged on Leaf 2 right edge, cleanly above max 0.024 dome)
    const flapPivot = new THREE.Group();
    flapPivot.position.set(INNER_W, 0, 0.036);
    const flapFrontGeo = new THREE.PlaneGeometry(FLAP_W, INNER_H);
    flapFrontGeo.translate(FLAP_W * 0.5, 0, 0.002);
    const flapBackGeo = new THREE.PlaneGeometry(FLAP_W, INNER_H);
    flapBackGeo.rotateY(Math.PI);
    flapBackGeo.translate(FLAP_W * 0.5, 0, -0.002);
    geometries.push(flapFrontGeo, flapBackGeo);

    const flapFrontMesh = new THREE.Mesh(
      flapFrontGeo,
      makePaperMat(atlas.spreads.s02FlapFront),
    );
    flapFrontMesh.castShadow = true;
    flapFrontMesh.receiveShadow = true;
    flapFrontMesh.userData = { kind: "flapFront" };

    const flapBackMesh = new THREE.Mesh(
      flapBackGeo,
      makePaperMat(atlas.spreads.s02FlapBack),
    );
    flapBackMesh.castShadow = true;
    flapBackMesh.receiveShadow = true;
    flapBackMesh.userData = { kind: "flapBack" };

    flapPivot.add(flapFrontMesh, flapBackMesh);
    pickableMeshes.push(flapFrontMesh, flapBackMesh);

    let flapAngle = stateRef.current === 2 ? 0 : -Math.PI + 0.035;
    let flapTargetAngle = flapAngle;
    flapPivot.rotation.y = flapAngle;
    flapPivot.visible = stateRef.current === 2;
    leaves[2].pivot.add(flapPivot);

    // Attach 3 Subdivided Double-Sided Physical Peeking Ephemera deformed identically to their leaf
    const attachEphemeron = (
      leafIndex: number,
      kind: EphemeronKind,
      frontTex: THREE.CanvasTexture,
      backTex: THREE.CanvasTexture,
      width: number,
      height: number,
      centerX: number,
      centerY: number,
      rotZ: number,
      outwardX: number,
      outwardY: number,
      wiggleSign: number,
    ) => {
      const fPlane = createSubdividedEphemeronPlane(
        width,
        height,
        centerX,
        centerY,
        rotZ,
        false,
      );
      const bPlane = createSubdividedEphemeronPlane(
        width,
        height,
        centerX,
        centerY,
        rotZ,
        true,
      );
      geometries.push(fPlane.geometry, bPlane.geometry);

      const fMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.72,
        metalness: 0.04,
        side: THREE.FrontSide,
      });
      const bMat = new THREE.MeshStandardMaterial({
        map: backTex,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.86,
        metalness: 0.0,
        side: THREE.FrontSide,
      });
      materials.push(fMat, bMat);

      const fMesh = new THREE.Mesh(fPlane.geometry, fMat);
      fMesh.castShadow = true;
      fMesh.userData = { kind: "ephemeron", ephemeron: kind };

      const bMesh = new THREE.Mesh(bPlane.geometry, bMat);
      bMesh.userData = { kind: "ephemeron", ephemeron: kind };

      const leaf = leaves[leafIndex];
      leaf.pivot.add(fMesh, bMesh);

      const eph: EphemeronRuntime = {
        kind,
        frontMesh: fMesh,
        backMesh: bMesh,
        frontBaseX: fPlane.baseX,
        frontBaseY: fPlane.baseY,
        backBaseX: bPlane.baseX,
        backBaseY: bPlane.baseY,
        centerX,
        centerY,
        outwardX,
        outwardY,
        wiggleSign,
        hoverTarget: 0,
        hoverAmt: 0,
        lastHoverAmt: 0,
        flipTarget: 0,
        flipAmt: 0,
        lastFlipAmt: 0,
      };

      deformEphemeronToPaper(
        fPlane.geometry,
        fPlane.baseX,
        fPlane.baseY,
        eph,
        0.011,
        false,
        leaf.angle,
        leaf.openAmt,
        0,
        1,
        0,
      );
      deformEphemeronToPaper(
        bPlane.geometry,
        bPlane.baseX,
        bPlane.baseY,
        eph,
        0.008,
        true,
        leaf.angle,
        leaf.openAmt,
        0,
        1,
        0,
      );

      leaf.ephemeron = eph;
      pickableMeshes.push(fMesh, bMesh);
    };

    // Leaf 1 bottom-right: Red HELLO sticker (~20% protruding right)
    attachEphemeron(
      1,
      "hello",
      atlas.ephemera.helloFront,
      atlas.ephemera.helloBack,
      PAGE_W * 0.37,
      (PAGE_W * 0.37) / 1.56,
      INNER_W * 0.89,
      -INNER_H * 0.34,
      (11 * Math.PI) / 180,
      0.085,
      0,
      1,
    );

    // Leaf 4 mid-right: Die-cut builder mascot vinyl sticker (~26% protruding right)
    attachEphemeron(
      4,
      "mascot",
      atlas.ephemera.mascotFront,
      atlas.ephemera.mascotBack,
      PAGE_W * 0.26,
      PAGE_W * 0.26 * 1.15,
      INNER_W * 0.96,
      -INNER_H * 0.04,
      (-6 * Math.PI) / 180,
      0.085,
      0,
      -1,
    );

    // Leaf 5 top-right: Vintage Greetings from archive postcard (~20% protruding top)
    attachEphemeron(
      5,
      "postcard",
      atlas.ephemera.postcardFront,
      atlas.ephemera.postcardBack,
      PAGE_W * 0.31,
      (PAGE_W * 0.31) / 0.78,
      INNER_W * 0.79,
      INNER_H * 0.435,
      (3.5 * Math.PI) / 180,
      0,
      0.085,
      1,
    );

    // Per-spread interactive state (zero React re-renders on hover, zero idle redraws!)
    let portraitMode = 0;
    let mrzVerified = false;
    let mrzVerifyTimer: number | null = null;
    let selectedYearIdx: number | null = null;
    let shownYearIdx: number | null = null;
    let helloRoleIdx = 0;

    let activeChapterId: string | null = null;
    let reprintStartTs: number | null = null;
    let lastReprintStep = -1;

    let hoveredStackIdx: number | null = null;
    let activeProjectId: string | null = null;
    let hoveredVisaId: string | null = null;
    let hoveredLayerIdx: number | null = null;
    let shownLayerIdx: number | null = null;
    let shownVisaHoverId: string | null = null;
    let shownVisaActiveId: string | null = null;
    let shownVisaLayerIdx: number | null = null;
    let pendingVisaTimer: number | null = null;

    let selectedTopicIdx: number | null = null;
    let shownTopicIdx: number | null = null;

    let selectedBarIdx: number | null = null;
    let shownBarIdx: number | null = null;

    let hoveredLinkId: string | null = null;
    type PlacedStamp = { u: number; v: number; variant: number; angle: number };
    const visitorStamps: PlacedStamp[] = [];
    let hoveredStampZone = false;

    // Tactile animation targets for Upgrades #1, #3, #5, #7 + first-mount desk drop
    let mountDropZ = reducedMotion ? 0 : 0.6;
    let peelTargetLeafIdx = -1;
    let peelTargetCornerY = 1;
    let stampBounceZ = 0;
    let stampBounceVel = 0;

    let rippleTarget = 0;
    let rippleStrength = 0;
    let rippleU = 0.5;
    let rippleV = 0.5;
    let lastRippleDrawTs = 0;
    let rippleCleared = true;
    let goldSealSweepStartTs: number | null = null;
    let reprintDelayTimer: number | null = null;

    const triggerThermalReprint = () => {
      reprintStartTs = performance.now();
      lastReprintStep = -1;
      playThermalReprint();
    };

    const setHoveredEphemeron = (kind: EphemeronKind | null) => {
      for (const leaf of leaves) {
        if (leaf.ephemeron) {
          leaf.ephemeron.hoverTarget = leaf.ephemeron.kind === kind ? 1 : 0;
        }
      }
    };

    const setS01Display = (idx: number | null) => {
      if (shownYearIdx === idx) return;
      shownYearIdx = idx;
      atlas.redrawS01Right(idx);
    };

    const setS02Chapter = (
      chapterId: string | null,
      animateReprint = false,
    ) => {
      const changed = activeChapterId !== chapterId;
      activeChapterId = chapterId;
      if (changed) {
        atlas.redrawS02Left(chapterId);
        atlas.redrawS02Right(chapterId);
      }
      if (animateReprint) {
        triggerThermalReprint();
      } else if (changed) {
        reprintStartTs = null;
        atlas.redrawS02Flap(chapterId, 1);
      }
    };

    const setS03Hover = (idx: number | null) => {
      if (hoveredStackIdx === idx) return;
      hoveredStackIdx = idx;
      atlas.redrawS03Right(idx);
    };

    const setS04Display = (
      hoverId: string | null,
      activeId: string | null,
      layerIdx: number | null = hoveredLayerIdx,
    ) => {
      if (
        shownVisaHoverId === hoverId &&
        shownVisaActiveId === activeId &&
        shownVisaLayerIdx === layerIdx
      ) {
        return;
      }
      shownVisaHoverId = hoverId;
      shownVisaActiveId = activeId;
      shownVisaLayerIdx = layerIdx;
      atlas.redrawS04Right(hoverId, activeId, layerIdx);
    };

    const setS04Layer = (idx: number | null) => {
      hoveredLayerIdx = idx;
      if (shownLayerIdx !== idx) {
        shownLayerIdx = idx;
        atlas.redrawS04Left(idx);
      }
      setS04Display(hoveredVisaId, activeProjectId, idx);
    };

    const setS04ActiveProject = (
      nextId: string | null,
      playSound = false,
    ) => {
      const prevId = activeProjectId;
      activeProjectId = nextId;
      hoveredVisaId = null;
      setS04Display(null, nextId, hoveredLayerIdx);
      if (playSound) {
        if (prevId === null && nextId !== null) playCardSlide(true);
        else if (prevId !== null && nextId === null) playCardSlide(false);
        else if (prevId !== nextId) playMicroTick();
      }
    };

    const setS05TopicDisplay = (idx: number | null) => {
      if (shownTopicIdx === idx) return;
      shownTopicIdx = idx;
      atlas.redrawS05Left(idx);
    };

    const setS05BarDisplay = (idx: number | null) => {
      if (shownBarIdx === idx) return;
      shownBarIdx = idx;
      atlas.redrawS05Right(idx);
    };

    const setS06LinkHover = (id: string | null) => {
      if (hoveredLinkId === id) return;
      hoveredLinkId = id;
      atlas.redrawS06Left(id);
    };

    const setS06StampHover = (hovered: boolean) => {
      if (hoveredStampZone === hovered) return;
      hoveredStampZone = hovered;
      atlas.redrawS06Right(visitorStamps, hovered);
    };

    const clearHoverHighlights = () => {
      peelTargetLeafIdx = -1;
      rippleTarget = 0;
      setHoveredEphemeron(null);
      setS01Display(selectedYearIdx);
      setS03Hover(null);
      hoveredVisaId = null;
      if (hoveredLayerIdx !== null) {
        setS04Layer(null);
      } else {
        setS04Display(null, activeProjectId, null);
      }
      setS05TopicDisplay(selectedTopicIdx);
      setS05BarDisplay(selectedBarIdx);
      setS06LinkHover(null);
      if (hoveredStampZone) {
        setS06StampHover(false);
      }
    };

    // Pointer, raycaster, hover lift, drag-to-peel & spring animation state
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(0, 0);
    let coverHoverLifted = false;
    let foilTargetX = 1.6;
    let foilTargetY = 1.4;
    let foilTargetIntensity = 1.45;
    let lastSyncedState: PassportState = stateRef.current;
    let flapOpenDelayTimer: number | null = null;

    const drag: DragState = {
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastTime: 0,
      velocityX: 0,
      anchorV: 0,
      direction: null,
      leafIdx: 0,
      targetState: stateRef.current,
      progress: 0,
      active: false,
    };

    const setPointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const checkInnerCornerPeel = (
      ud: { kind?: string; leafIndex?: number },
      uv: THREE.Vector2 | undefined,
      curState: PassportState,
    ): boolean => {
      if (!uv || curState < 1 || curState > 6) {
        peelTargetLeafIdx = -1;
        return false;
      }
      const vNorm = uv.y * 2 - 1;
      if (Math.abs(vNorm) < 0.32) {
        peelTargetLeafIdx = -1;
        return false;
      }
      // Exposed top right inner leaf (Leaves 1..5)
      if (
        ud.kind === "leafFront" &&
        ud.leafIndex === curState &&
        curState >= 1 &&
        curState <= 5 &&
        uv.x >= 0.78
      ) {
        peelTargetLeafIdx = curState;
        peelTargetCornerY = vNorm >= 0 ? 1 : -1;
        return true;
      }
      // Exposed top left inner leaf (Leaves 1..5)
      if (
        ud.kind === "leafBack" &&
        ud.leafIndex === curState - 1 &&
        curState - 1 >= 1 &&
        curState - 1 <= 5 &&
        uv.x <= 0.22
      ) {
        peelTargetLeafIdx = curState - 1;
        peelTargetCornerY = vNorm >= 0 ? 1 : -1;
        return true;
      }
      peelTargetLeafIdx = -1;
      return false;
    };

    const updateHoverCursor = (clientX: number, clientY: number) => {
      if (drag.active) return;
      setPointerNdc(clientX, clientY);
      foilTargetX = pointerNdc.x * 4.4;
      foilTargetY = pointerNdc.y * 3.2;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      const firstHit = hits[0];

      if (!firstHit) {
        coverHoverLifted = false;
        foilTargetIntensity = 1.4;
        clearHoverHighlights();
        setCursorMode("default");
        return;
      }

      const ud = firstHit.object.userData as {
        kind?: string;
        leafIndex?: number;
        ephemeron?: EphemeronKind;
      };
      const curState = stateRef.current;

      // Closed Front Cover: corner-hover lift (~8deg) + iridescent foil + CY halftone ripple
      if (curState === 0 && ud.kind === "leaf" && ud.leafIndex === 0) {
        const u = firstHit.uv?.x ?? 0.5;
        const v = firstHit.uv?.y ?? 0.5;
        const lifting = u >= 0.62;
        coverHoverLifted = lifting;
        foilTargetIntensity = lifting ? 2.85 : 1.75;
        rippleU = u;
        rippleV = v;
        rippleTarget = 1;
        setHoveredEphemeron(null);
        peelTargetLeafIdx = -1;
        setCursorMode("grab");
        return;
      }
      coverHoverLifted = false;
      rippleTarget = 0;
      foilTargetIntensity = 1.5;

      // Peeking Ephemera Hover Wiggle + Subtle Outward Peek
      if (ud.kind === "ephemeron" && ud.ephemeron) {
        peelTargetLeafIdx = -1;
        setHoveredEphemeron(ud.ephemeron);
        setCursorMode("pointer");
        return;
      }
      setHoveredEphemeron(null);

      // Spread 01 Left (portrait photo booth + MRZ scan) & Right (12 Year Stamps)
      if (curState === 1 && firstHit.uv) {
        if (ud.kind === "leaf" && ud.leafIndex === 0) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s01Left);
          peelTargetLeafIdx = -1;
          setCursorMode(hit ? "pointer" : "grab");
          return;
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 1) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s01Right);
          setS01Display(hit?.index ?? selectedYearIdx);
          if (hit) {
            peelTargetLeafIdx = -1;
            setCursorMode("pointer");
          } else {
            checkInnerCornerPeel(ud, firstHit.uv, curState);
            setCursorMode("grab");
          }
          return;
        }
      }

      // Spread 02 Right (coral rows) & Spread 02 Gatefold Flap (front receipt & folded-in black cover)
      if (curState === 2 && firstHit.uv) {
        if (ud.kind === "flapBack" && flapPivot.visible && flapAngle < -1.2) {
          peelTargetLeafIdx = -1;
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s02FlapBack);
          setCursorMode(hit ? "pointer" : "pointer");
          return;
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 2) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s02Right);
          peelTargetLeafIdx = -1;
          setCursorMode(hit ? "pointer" : "grab");
          return;
        }
        if (ud.kind === "flapFront" && flapPivot.visible && flapAngle > -0.6) {
          peelTargetLeafIdx = -1;
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s02Flap);
          setCursorMode(hit ? "pointer" : "default");
          return;
        }
      }

      // Spread 03 Right: 8 Core Stack pills
      if (
        curState === 3 &&
        ud.kind === "leafFront" &&
        ud.leafIndex === 3 &&
        firstHit.uv
      ) {
        const hit = findUvHit(firstHit.uv, atlas.hitRegions.s03Right);
        setS03Hover(hit?.index ?? null);
        if (hit) {
          peelTargetLeafIdx = -1;
          setCursorMode("pointer");
        } else {
          checkInnerCornerPeel(ud, firstHit.uv, curState);
          setCursorMode("grab");
        }
        return;
      }

      // Spread 04 Left (exploding 4-layer architecture stack) & Right (2x2 Visa Wall / In-Page Dossier)
      if (curState === 4 && firstHit.uv) {
        if (ud.kind === "leafBack" && ud.leafIndex === 3) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s04Left);
          const layerIdx = hit?.index ?? null;
          setS04Layer(layerIdx);
          if (hit) {
            peelTargetLeafIdx = -1;
            setCursorMode("pointer");
          } else {
            checkInnerCornerPeel(ud, firstHit.uv, curState);
            setCursorMode("grab");
          }
          return;
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 4) {
          if (hoveredLayerIdx !== null) setS04Layer(null);
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s04Right);
          hoveredVisaId = hit?.kind === "visa" ? hit.id : null;
          setS04Display(hoveredVisaId, activeProjectId, null);
          if (hit) {
            peelTargetLeafIdx = -1;
            setCursorMode("pointer");
          } else {
            checkInnerCornerPeel(ud, firstHit.uv, curState);
            setCursorMode("grab");
          }
          return;
        }
      }

      // Spread 05 Left (5 radar topics) <-> Right (7 domain bars) bidirectional sync
      if (curState === 5 && firstHit.uv) {
        if (ud.kind === "leafBack" && ud.leafIndex === 4) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s05Left);
          const topicIdx = hit?.index ?? selectedTopicIdx;
          setS05TopicDisplay(topicIdx);
          setS05BarDisplay(
            topicIdx !== null && topicIdx < 5 ? topicIdx : selectedBarIdx,
          );
          if (hit) {
            peelTargetLeafIdx = -1;
            setCursorMode("pointer");
          } else {
            checkInnerCornerPeel(ud, firstHit.uv, curState);
            setCursorMode("grab");
          }
          return;
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 5) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s05Right);
          const barIdx = hit?.index ?? selectedBarIdx;
          setS05BarDisplay(barIdx);
          setS05TopicDisplay(
            barIdx !== null && barIdx < 5 ? barIdx : selectedTopicIdx,
          );
          if (hit) {
            peelTargetLeafIdx = -1;
            setCursorMode("pointer");
          } else {
            checkInnerCornerPeel(ud, firstHit.uv, curState);
            setCursorMode("grab");
          }
          return;
        }
      }

      // Spread 06 Left (4 external links) & Right (Click-anywhere Visitor Stamp Zone + Gold Seal sparkle)
      if (curState === 6 && firstHit.uv) {
        if (ud.kind === "leafBack" && ud.leafIndex === 5) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s06Left);
          setS06LinkHover(hit?.id ?? null);
          setS06StampHover(false);
          if (hit) {
            peelTargetLeafIdx = -1;
            setCursorMode("pointer");
          } else {
            checkInnerCornerPeel(ud, firstHit.uv, curState);
            setCursorMode("grab");
          }
          return;
        }
        if (ud.kind === "leaf" && ud.leafIndex === 6) {
          peelTargetLeafIdx = -1;
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s06Right);
          setS06StampHover(Boolean(hit));
          setS06LinkHover(null);
          if (firstHit.uv.x > 0.58 && firstHit.uv.y < 0.34) {
            foilTargetIntensity = 2.4;
          }
          setCursorMode(hit ? "pointer" : "grab");
          return;
        }
      }

      // Fallback inner corner peel on non-interactive exposed inner leaves (e.g. S02Left, S03Left, S04Left)
      clearHoverHighlights();
      checkInnerCornerPeel(ud, firstHit.uv, curState);
      setCursorMode("grab");
    };

    const handleRaycastClick = (clientX: number, clientY: number) => {
      setPointerNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      const firstHit = hits[0];
      if (!firstHit) return;

      const ud = firstHit.object.userData as {
        kind?: string;
        leafIndex?: number;
        ephemeron?: EphemeronKind;
      };
      const curState = stateRef.current;

      // 1. Peeking ephemera click
      if (ud.kind === "ephemeron") {
        playMicroTick();
        if (ud.ephemeron === "hello") {
          if (curState === 1) {
            helloRoleIdx = (helloRoleIdx + 1) % 4;
            atlas.redrawHelloSticker(helloRoleIdx);
          } else {
            onJumpRef.current(1);
          }
          return;
        }
        if (ud.ephemeron === "mascot") {
          if (curState === 4) {
            setS04ActiveProject(
              activeProjectId === null
                ? (data.visas.projects[0]?.id ?? "agent-platform")
                : null,
              true,
            );
          } else {
            onJumpRef.current(4);
          }
          return;
        }
        if (ud.ephemeron === "postcard") {
          const postcardEph = leaves[5]?.ephemeron;
          if (curState === 5 && postcardEph) {
            const nextFlip = postcardEph.flipTarget > 0.5 ? 0 : 1;
            postcardEph.flipTarget = nextFlip;
            playCardSlide(nextFlip === 1);
          } else {
            onJumpRef.current(5);
          }
          return;
        }
      }

      // 2. Closed Front Cover -> open book; Closed Back Cover -> return to front cover
      if (curState === 0 && ud.kind === "leaf" && ud.leafIndex === 0) {
        onNextRef.current();
        return;
      }
      if (curState === 7 && ud.kind === "leaf" && ud.leafIndex === 6) {
        onJumpRef.current(0);
        return;
      }

      // 3. Spread 01 Left (portrait photo booth + MRZ scan) & Right (12 year stamps)
      if (curState === 1 && firstHit.uv) {
        if (ud.kind === "leaf" && ud.leafIndex === 0) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s01Left);
          if (hit?.kind === "portrait") {
            portraitMode = (portraitMode + 1) % 3;
            playShutterClick();
            atlas.redrawS01Left(portraitMode, mrzVerified);
            return;
          }
          if (hit?.kind === "mrz") {
            mrzVerified = true;
            playScanChime();
            atlas.redrawS01Left(portraitMode, true);
            if (mrzVerifyTimer !== null) {
              window.clearTimeout(mrzVerifyTimer);
            }
            mrzVerifyTimer = window.setTimeout(() => {
              mrzVerified = false;
              mrzVerifyTimer = null;
              atlas.redrawS01Left(portraitMode, false);
            }, 2600);
            return;
          }
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 1) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s01Right);
          if (hit && hit.index !== undefined) {
            playMicroTick();
            selectedYearIdx = selectedYearIdx === hit.index ? null : hit.index;
            setS01Display(selectedYearIdx);
            return;
          }
        }
      }

      // 4. Spread 02: manual gatefold open/close + reprint + company detail rows
      if (curState === 2 && firstHit.uv) {
        // Clicking folded-in matte-black cover swings gatefold open
        if (ud.kind === "flapBack" && flapPivot.visible && flapAngle < -1.2) {
          if (flapOpenDelayTimer !== null) {
            window.clearTimeout(flapOpenDelayTimer);
            flapOpenDelayTimer = null;
          }
          flapTargetAngle = 0;
          playGatefoldSwing(true);
          return;
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 2) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s02Right);
          if (hit) {
            const nextId = activeChapterId === hit.id ? null : hit.id;
            if (flapTargetAngle < -0.5) {
              flapTargetAngle = 0;
              playGatefoldSwing(true);
            }
            if (nextId === null) playMicroTick();
            setS02Chapter(nextId, nextId !== null);
            return;
          }
        }
        if (ud.kind === "flapFront" && flapPivot.visible && flapAngle > -0.6) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s02Flap);
          if (hit) {
            if (hit.kind === "flap-toggle") {
              flapTargetAngle = -Math.PI + 0.035;
              playGatefoldSwing(false);
            } else if (hit.kind === "flap-reprint") {
              triggerThermalReprint();
            } else if (hit.kind === "flap-back") {
              playMicroTick();
              setS02Chapter(null, false);
            } else if (hit.kind === "chapter") {
              setS02Chapter(hit.id, true);
            }
            return;
          }
        }
      }

      // 5. Spread 03 Right: click Core Stack tag -> flip to Spread 04 & pull out matching Visa Insert
      if (
        curState === 3 &&
        ud.kind === "leafFront" &&
        ud.leafIndex === 3 &&
        firstHit.uv
      ) {
        const hit = findUvHit(firstHit.uv, atlas.hitRegions.s03Right);
        if (hit?.projectId) {
          playMicroTick();
          pendingProjectRef.current = hit.projectId;
          onJumpRef.current(4);
          return;
        }
      }

      // 6. Spread 04 Left (architecture layer explode) & Right (In-Page 3D Visa Wall <-> Project Dossier)
      if (curState === 4 && firstHit.uv) {
        if (ud.kind === "leafBack" && ud.leafIndex === 3) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s04Left);
          if (hit && hit.index !== undefined) {
            playMicroTick();
            setS04Layer(hoveredLayerIdx === hit.index ? null : hit.index);
            return;
          }
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 4) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s04Right);
          if (hit) {
            if (hit.kind === "visa") {
              setS04ActiveProject(hit.id, true);
            } else if (hit.kind === "visa-back") {
              setS04ActiveProject(null, true);
            } else if (hit.kind === "link" && hit.url) {
              playMicroTick();
              window.open(hit.url, "_blank", "noopener,noreferrer");
            }
            return;
          }
        }
      }

      // 7. Spread 05 Left (radar topic) <-> Right (domain bar) bidirectional click sync
      if (curState === 5 && firstHit.uv) {
        if (ud.kind === "leafBack" && ud.leafIndex === 4) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s05Left);
          if (hit && hit.index !== undefined) {
            playMicroTick();
            selectedTopicIdx =
              selectedTopicIdx === hit.index ? null : hit.index;
            selectedBarIdx = selectedTopicIdx;
            setS05TopicDisplay(selectedTopicIdx);
            setS05BarDisplay(selectedBarIdx);
            return;
          }
        }
        if (ud.kind === "leafFront" && ud.leafIndex === 5) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s05Right);
          if (hit?.kind === "link" && hit.url) {
            playMicroTick();
            window.open(hit.url, "_blank", "noopener,noreferrer");
            return;
          }
          if (hit && hit.index !== undefined) {
            playMicroTick();
            selectedBarIdx = selectedBarIdx === hit.index ? null : hit.index;
            selectedTopicIdx =
              selectedBarIdx !== null && selectedBarIdx < 5
                ? selectedBarIdx
                : null;
            setS05BarDisplay(selectedBarIdx);
            setS05TopicDisplay(selectedTopicIdx);
            return;
          }
        }
      }

      // 8. Spread 06 Left (external links) & Right (Click-anywhere Multi-Stamp + tactile thump bounce + SFX!)
      if (curState === 6 && firstHit.uv) {
        if (ud.kind === "leafBack" && ud.leafIndex === 5) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s06Left);
          if (hit?.url) {
            playMicroTick();
            window.open(hit.url, "_blank", "noopener,noreferrer");
            return;
          }
        }
        if (ud.kind === "leaf" && ud.leafIndex === 6) {
          const hit = findUvHit(firstHit.uv, atlas.hitRegions.s06Right);
          if (hit) {
            if (visitorStamps.length >= 8) {
              visitorStamps.shift();
            }
            const tiltAngles = [-6.5, 4.5, -3.5, 6.0, -5.0, 3.0, -7.0, 5.2];
            const idx = visitorStamps.length;
            visitorStamps.push({
              u: firstHit.uv.x,
              v: firstHit.uv.y,
              variant: idx % 4,
              angle: tiltAngles[idx % tiltAngles.length],
            });
            hoveredStampZone = false;
            atlas.redrawS06Right(visitorStamps, false);
            playStampThunk();
            if (!reducedMotion) {
              stampBounceVel = -1.65;
            }
            return;
          }
        }
      }

      // 9. Outer page edge click -> flip prev / next
      if (curState >= 1 && curState <= 6 && firstHit.uv) {
        if (
          (ud.kind === "leafFront" || (ud.kind === "leaf" && ud.leafIndex === 6)) &&
          firstHit.uv.x > 0.84 &&
          curState < 7
        ) {
          onNextRef.current();
        } else if (
          (ud.kind === "leafBack" || (ud.kind === "leaf" && ud.leafIndex === 0)) &&
          firstHit.uv.x < 0.16 &&
          curState > 0
        ) {
          onPrevRef.current();
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      setPointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = raycaster.intersectObjects(pickableMeshes, false)[0];
      const anchorV = hit?.uv
        ? Math.max(-1, Math.min(1, hit.uv.y * 2 - 1))
        : Math.max(-1, Math.min(1, pointerNdc.y));

      const now = performance.now();
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastTime = now;
      drag.velocityX = 0;
      drag.anchorV = anchorV;
      drag.direction = null;
      drag.progress = 0;
      drag.active = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (drag.pointerId !== e.pointerId) {
        updateHoverCursor(e.clientX, e.clientY);
        return;
      }

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      drag.velocityX = (e.clientX - drag.lastX) / dt;
      drag.lastX = e.clientX;
      drag.lastTime = now;

      if (!drag.active) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.2) {
          drag.pointerId = -1;
          return;
        }
        const curState = stateRef.current;
        if (dx < 0 && curState < 7) {
          drag.direction = "forward";
          drag.leafIdx = curState;
          drag.targetState = (curState + 1) as PassportState;
        } else if (dx > 0 && curState > 0) {
          drag.direction = "backward";
          drag.leafIdx = curState - 1;
          drag.targetState = (curState - 1) as PassportState;
        } else {
          drag.pointerId = -1;
          return;
        }

        drag.active = true;
        coverHoverLifted = false;
        clearHoverHighlights();
        setCursorMode("grabbing");
        renderer.domElement.setPointerCapture(e.pointerId);
      }

      const rect = renderer.domElement.getBoundingClientRect();
      const pagePx = Math.max(220, rect.width * 0.34);
      const directionalDx =
        drag.direction === "forward" ? Math.min(0, dx) : Math.max(0, dx);
      drag.progress = Math.max(0, Math.min(1, Math.abs(directionalDx) / pagePx));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (drag.pointerId !== e.pointerId) return;
      const wasActive = drag.active;
      const dir = drag.direction;
      const prog = drag.progress;
      const vel = drag.velocityX;
      drag.pointerId = -1;
      drag.active = false;
      drag.direction = null;

      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }

      if (!wasActive || !dir) {
        handleRaycastClick(e.clientX, e.clientY);
        return;
      }

      setCursorMode("grab");
      const dirVel = dir === "forward" ? -vel : vel;
      if (prog >= 0.35 || dirVel > 0.45) {
        if (dir === "forward") onNextRef.current();
        else onPrevRef.current();
      }
    };

    const onPointerLeave = () => {
      if (!drag.active) {
        coverHoverLifted = false;
        foilTargetIntensity = 1.4;
        clearHoverHighlights();
        setCursorMode("default");
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (hasScrollableAncestor(e.target, containerRef.current)) return;

      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 24) return;

      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelRef.current < WHEEL_COOLDOWN_MS) return;

      const curState = stateRef.current;
      if (delta > 0 && curState < 7) {
        lastWheelRef.current = now;
        onNextRef.current();
      } else if (delta < 0 && curState > 0) {
        lastWheelRef.current = now;
        onPrevRef.current();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeProjectId !== null) {
          e.preventDefault();
          setS04ActiveProject(null, true);
        } else if (activeChapterId !== null) {
          e.preventDefault();
          setS02Chapter(null, false);
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointermove", onPointerMove);
    domEl.addEventListener("pointerup", onPointerUp);
    domEl.addEventListener("pointercancel", onPointerUp);
    domEl.addEventListener("pointerleave", onPointerLeave);
    domEl.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      baseCamZ = computeBaseCameraZ(w, h);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(host);

    // 60 FPS damped spring render loop
    let rafId = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const curState = stateRef.current;

      // Detect state transitions for Spread 02 gatefold + reset transient spread selections
      if (curState !== lastSyncedState) {
        lastSyncedState = curState;
        clearHoverHighlights();
        if (curState !== 1 && selectedYearIdx !== null) {
          selectedYearIdx = null;
          setS01Display(null);
        }
        if (curState !== 2 && activeChapterId !== null) {
          setS02Chapter(null, false);
        }
        if (pendingVisaTimer !== null) {
          window.clearTimeout(pendingVisaTimer);
          pendingVisaTimer = null;
        }
        if (curState !== 4 && activeProjectId !== null) {
          setS04ActiveProject(null, false);
        } else if (curState === 4 && pendingProjectRef.current) {
          const pendingId = pendingProjectRef.current;
          pendingProjectRef.current = null;
          pendingVisaTimer = window.setTimeout(() => {
            setS04ActiveProject(pendingId, true);
            pendingVisaTimer = null;
          }, 360);
        }
        if (curState !== 5) {
          if (leaves[5]?.ephemeron) {
            leaves[5].ephemeron.flipTarget = 0;
          }
          if (selectedTopicIdx !== null) {
            selectedTopicIdx = null;
            setS05TopicDisplay(null);
          }
          if (selectedBarIdx !== null) {
            selectedBarIdx = null;
            setS05BarDisplay(null);
          }
        }

        if (flapOpenDelayTimer !== null) {
          window.clearTimeout(flapOpenDelayTimer);
          flapOpenDelayTimer = null;
        }
        if (reprintDelayTimer !== null) {
          window.clearTimeout(reprintDelayTimer);
          reprintDelayTimer = null;
        }
        if (curState === 2) {
          flapPivot.visible = true;
          flapAngle = -Math.PI + 0.035;
          flapTargetAngle = -Math.PI + 0.035;
          flapOpenDelayTimer = window.setTimeout(() => {
            flapTargetAngle = 0;
            playGatefoldSwing(true);
            flapOpenDelayTimer = null;
            if (!reducedMotion) {
              reprintDelayTimer = window.setTimeout(() => {
                triggerThermalReprint();
                reprintDelayTimer = null;
              }, 220);
            }
          }, 280);
        } else {
          reprintStartTs = null;
          flapTargetAngle = -Math.PI + 0.035;
        }

        // Arrival metallic golden flash across the 3D embossed gold seal on Spread 06
        if (curState === 6 && !reducedMotion) {
          goldSealSweepStartTs = now;
        } else {
          goldSealSweepStartTs = null;
        }
      }

      const damping = 1 - Math.exp(-10.5 * dt);
      const fastDamping = 1 - Math.exp(-14 * dt);

      // Upgrade #6: Stepped thermal paper-feed reprint reveal on Spread 02 flap
      if (reprintStartTs !== null) {
        const elapsed = now - reprintStartTs;
        const progress = Math.min(1, elapsed / REPRINT_DURATION_MS);
        const step = Math.floor(progress * 15);
        if (progress >= 1) {
          reprintStartTs = null;
          lastReprintStep = -1;
          atlas.redrawS02Flap(activeChapterId, 1);
        } else if (step !== lastReprintStep) {
          lastReprintStep = step;
          atlas.redrawS02Flap(activeChapterId, 0.14 + progress * 0.86);
        }
      }

      // Upgrade #7: Interactive FrontCover CY halftone ripple (throttled ~32ms, 0ms when idle)
      const effectiveRippleTarget =
        curState === 0 && !drag.active ? rippleTarget : 0;
      rippleStrength = lerp(rippleStrength, effectiveRippleTarget, fastDamping);
      if (rippleStrength < 0.008 && effectiveRippleTarget === 0) {
        rippleStrength = 0;
        if (!rippleCleared) {
          atlas.updateCoverRipple(rippleU, rippleV, 0);
          rippleCleared = true;
        }
      } else if (rippleStrength >= 0.008 && now - lastRippleDrawTs >= 32) {
        lastRippleDrawTs = now;
        rippleCleared = false;
        atlas.updateCoverRipple(rippleU, rippleV, rippleStrength);
      }

      // Upgrade #5: Damped spring thump bounce when stamping Spread 06
      if (Math.abs(stampBounceZ) > 0.0004 || Math.abs(stampBounceVel) > 0.004) {
        const accel = -240 * stampBounceZ - 18 * stampBounceVel;
        stampBounceVel += accel * dt;
        stampBounceZ += stampBounceVel * dt;
      } else {
        stampBounceZ = 0;
        stampBounceVel = 0;
      }

      // Compute book horizontal centering + camera zoom + subtle 3D parallax (Upgrade #4)
      let targetBookX: number;
      let targetZoom: number;
      if (drag.active && drag.direction) {
        const fromPose = getBookPose(curState);
        const toPose = getBookPose(drag.targetState);
        targetBookX = lerp(fromPose.x, toPose.x, drag.progress);
        targetZoom = lerp(fromPose.zoom, toPose.zoom, drag.progress);
      } else {
        const pose = getBookPose(curState);
        targetBookX = pose.x;
        targetZoom = pose.zoom;
      }

      // Gentle first-mount desk drop (0.6 -> 0)
      if (mountDropZ > 0.0005) {
        mountDropZ = lerp(mountDropZ, 0, damping);
        if (mountDropZ < 0.0008) mountDropZ = 0;
      }

      bookGroup.position.x = lerp(bookGroup.position.x, targetBookX, damping);
      bookGroup.position.z = mountDropZ + stampBounceZ;

      const camTargetX = reducedMotion ? 0 : pointerNdc.x * 0.14;
      const camTargetY = reducedMotion ? -0.05 : -0.05 + pointerNdc.y * 0.1;
      camera.position.x = lerp(camera.position.x, camTargetX, damping);
      camera.position.y = lerp(camera.position.y, camTargetY, damping);
      camera.position.z = lerp(
        camera.position.z,
        baseCamZ * targetZoom,
        damping,
      );
      camera.lookAt(0, 0, 0);

      // Smooth pointer-tracked iridescent fill light (with Spread 06 arrival golden flash sweep)
      let desiredLightX = foilTargetX;
      let desiredLightY = foilTargetY;
      let desiredLightIntensity = foilTargetIntensity;
      if (goldSealSweepStartTs !== null) {
        const sweepT = (now - goldSealSweepStartTs) / 680;
        if (sweepT >= 1) {
          goldSealSweepStartTs = null;
        } else {
          desiredLightX = lerp(0.4, 3.6, sweepT);
          desiredLightY = -1.5;
          desiredLightIntensity = 1.6 + Math.sin(sweepT * Math.PI) * 1.5;
        }
      }
      foilFillLight.position.x = lerp(
        foilFillLight.position.x,
        desiredLightX,
        damping,
      );
      foilFillLight.position.y = lerp(
        foilFillLight.position.y,
        desiredLightY,
        damping,
      );
      foilFillLight.intensity = lerp(
        foilFillLight.intensity,
        desiredLightIntensity,
        damping,
      );

      // Update Spread 02 double-sided gatefold hinge BEFORE Leaf 2 rest-dome check
      flapAngle = lerp(flapAngle, flapTargetAngle, damping);
      flapPivot.rotation.y = flapAngle;
      if (curState !== 2 && Math.abs(flapAngle - (-Math.PI + 0.035)) < 0.08) {
        flapPivot.visible = false;
      }

      // Update all 7 leaves (angle, depth slot, openAmt, corner peel, drag twist & ephemera)
      let anyLeafMoving = false;
      for (let i = 0; i < LEAF_COUNT; i += 1) {
        const leaf = leaves[i];
        const isDraggedLeaf =
          drag.active && drag.leafIdx === i && drag.direction !== null;

        if (isDraggedLeaf && drag.direction) {
          leaf.targetAngle =
            drag.direction === "forward"
              ? -Math.PI * drag.progress
              : -Math.PI + Math.PI * drag.progress;
          leaf.angle = lerp(leaf.angle, leaf.targetAngle, 0.55);
        } else {
          const turned = i < curState;
          if (i === 0 && curState === 0 && !drag.active && coverHoverLifted) {
            leaf.targetAngle = (-8 * Math.PI) / 180;
          } else {
            leaf.targetAngle = turned ? -Math.PI : 0;
          }
          leaf.angle = lerp(leaf.angle, leaf.targetAngle, fastDamping);
          if (Math.abs(leaf.angle - leaf.targetAngle) < 0.0008) {
            leaf.angle = leaf.targetAngle;
          }
        }

        const p = Math.max(0, Math.min(1, -leaf.angle / Math.PI));
        if (p > 0.02 && p < 0.98) anyLeafMoving = true;

        const restRightZ = (LEAF_COUNT - 1 - i) * LEAF_GAP;
        const restLeftZ = i * LEAF_GAP;
        const liftZ = Math.sin(p * Math.PI) * 0.075;
        leaf.pivot.position.z = lerp(restRightZ, restLeftZ, p) + liftZ;
        leaf.pivot.rotation.y = leaf.angle;

        // Per-leaf restDome strictly on top exposed spread leaves
        let leafTargetOpen = isTopExposedLeaf(i, curState) ? 1 : 0;
        if (i === 2 && curState === 2 && flapAngle < -0.15) {
          leafTargetOpen = 0;
        }
        leaf.openAmt = lerp(leaf.openAmt, leafTargetOpen, fastDamping);
        if (Math.abs(leaf.openAmt - leafTargetOpen) < 0.0008) {
          leaf.openAmt = leafTargetOpen;
        }

        // Upgrade #1: Upward outer-corner hover peel strictly on exposed top inner leaf
        const targetPeel =
          !drag.active && peelTargetLeafIdx === i && !reducedMotion ? 1 : 0;
        if (targetPeel > 0) {
          leaf.peelCornerY = lerp(leaf.peelCornerY, peelTargetCornerY, fastDamping);
        }
        leaf.peelAmt = lerp(leaf.peelAmt, targetPeel, fastDamping);
        if (Math.abs(leaf.peelAmt - targetPeel) < 0.0008) {
          leaf.peelAmt = targetPeel;
        }

        // Upgrade #2: Asymmetric directional drag twist
        const targetTwist = isDraggedLeaf ? drag.anchorV : 0;
        leaf.twistAmt = lerp(leaf.twistAmt, targetTwist, fastDamping);
        if (Math.abs(leaf.twistAmt - targetTwist) < 0.0008) {
          leaf.twistAmt = targetTwist;
        }

        // Upgrade #3 & Postcard Flip-in-Place: smooth ephemeron hover wiggle + 180deg flip
        let ephemeronAnimChanged = false;
        if (leaf.ephemeron) {
          const targetH = reducedMotion ? 0 : leaf.ephemeron.hoverTarget;
          leaf.ephemeron.hoverAmt = lerp(
            leaf.ephemeron.hoverAmt,
            targetH,
            fastDamping,
          );
          if (Math.abs(leaf.ephemeron.hoverAmt - targetH) < 0.0008) {
            leaf.ephemeron.hoverAmt = targetH;
          }

          const targetF = leaf.ephemeron.flipTarget;
          leaf.ephemeron.flipAmt = reducedMotion
            ? targetF
            : lerp(leaf.ephemeron.flipAmt, targetF, damping);
          if (Math.abs(leaf.ephemeron.flipAmt - targetF) < 0.0008) {
            leaf.ephemeron.flipAmt = targetF;
          }

          ephemeronAnimChanged =
            Math.abs(leaf.ephemeron.hoverAmt - leaf.ephemeron.lastHoverAmt) >
              0.0006 ||
            Math.abs(leaf.ephemeron.flipAmt - leaf.ephemeron.lastFlipAmt) >
              0.0006;
        }

        const leafGeometryDirty =
          !leaf.isHardcover &&
          leaf.frontBaseX &&
          leaf.frontBaseY &&
          leaf.backBaseX &&
          leaf.backBaseY &&
          (Math.abs(leaf.angle - leaf.lastDeformedAngle) > 0.0006 ||
            Math.abs(leaf.openAmt - leaf.lastOpenAmt) > 0.0006 ||
            Math.abs(leaf.peelAmt - leaf.lastPeelAmt) > 0.0006 ||
            (leaf.peelAmt > 0.001 &&
              Math.abs(leaf.peelCornerY - leaf.lastPeelCornerY) > 0.004) ||
            Math.abs(leaf.twistAmt - leaf.lastTwistAmt) > 0.0006);

        if (leafGeometryDirty) {
          deformMeshToPaper(
            leaf.frontMesh.geometry as THREE.PlaneGeometry,
            leaf.frontBaseX!,
            leaf.frontBaseY!,
            0.003,
            leaf.angle,
            leaf.openAmt,
            leaf.peelAmt,
            leaf.peelCornerY,
            leaf.twistAmt,
          );
          deformMeshToPaper(
            leaf.backMesh.geometry as THREE.PlaneGeometry,
            leaf.backBaseX!,
            leaf.backBaseY!,
            -0.003,
            leaf.angle,
            leaf.openAmt,
            leaf.peelAmt,
            leaf.peelCornerY,
            leaf.twistAmt,
          );
          leaf.lastDeformedAngle = leaf.angle;
          leaf.lastOpenAmt = leaf.openAmt;
          leaf.lastPeelAmt = leaf.peelAmt;
          leaf.lastPeelCornerY = leaf.peelCornerY;
          leaf.lastTwistAmt = leaf.twistAmt;
        }

        if (leaf.ephemeron && (leafGeometryDirty || ephemeronAnimChanged)) {
          deformEphemeronToPaper(
            leaf.ephemeron.frontMesh.geometry as THREE.PlaneGeometry,
            leaf.ephemeron.frontBaseX,
            leaf.ephemeron.frontBaseY,
            leaf.ephemeron,
            0.011,
            false,
            leaf.angle,
            leaf.openAmt,
            leaf.peelAmt,
            leaf.peelCornerY,
            leaf.twistAmt,
          );
          deformEphemeronToPaper(
            leaf.ephemeron.backMesh.geometry as THREE.PlaneGeometry,
            leaf.ephemeron.backBaseX,
            leaf.ephemeron.backBaseY,
            leaf.ephemeron,
            0.008,
            true,
            leaf.angle,
            leaf.openAmt,
            leaf.peelAmt,
            leaf.peelCornerY,
            leaf.twistAmt,
          );
          leaf.ephemeron.lastHoverAmt = leaf.ephemeron.hoverAmt;
          leaf.ephemeron.lastFlipAmt = leaf.ephemeron.flipAmt;
        }
      }

      // Show 5 metallic silver staples when spread is open and settled
      staplesGroup.visible =
        curState >= 1 && curState <= 6 && !anyLeafMoving && !drag.active;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      reducedMotionMq.removeEventListener("change", onReducedMotionChange);
      window.cancelAnimationFrame(rafId);
      if (flapOpenDelayTimer !== null) {
        window.clearTimeout(flapOpenDelayTimer);
      }
      if (reprintDelayTimer !== null) {
        window.clearTimeout(reprintDelayTimer);
      }
      if (pendingVisaTimer !== null) {
        window.clearTimeout(pendingVisaTimer);
      }
      if (mrzVerifyTimer !== null) {
        window.clearTimeout(mrzVerifyTimer);
      }
      resizeObserver.disconnect();
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("pointercancel", onPointerUp);
      domEl.removeEventListener("pointerleave", onPointerLeave);
      domEl.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);

      atlas.dispose();
      leatherPbr.dispose();
      goldPbr.dispose();
      paperRoughness.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
      if (domEl.parentNode === host) {
        host.removeChild(domEl);
      }
    };
  }, [data]);

  const cursorClass =
    cursorMode === "grabbing"
      ? "cursor-grabbing"
      : cursorMode === "pointer"
        ? "cursor-pointer"
        : cursorMode === "grab"
          ? "cursor-grab"
          : "cursor-default";

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-15 overflow-hidden select-none"
    >
      <div ref={canvasHostRef} className={`h-full w-full ${cursorClass}`} />
    </div>
  );
}

export default ThreePassportBook;
