import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { PassportState, ResumeData } from "../../data/resume";
import { createGoldSealPbrMaps, createLeatherPbrMaps, createPaperRoughnessMap } from "./leatherTextures";
import { createPassportTextureAtlas, type UvHitRegion, type VisitorStamp } from "./pageTextures";
import {
  playCardSlide, playGatefoldSwing, playMicroTick, playScanChime, playShutterClick, playStampThunk, playThermalReprint,
} from "../../lib/sounds";
import { clamp, hasScrollableAncestor, lerp, PORTRAIT_STYLES, VISITOR_STAMP_ANGLES } from "../../lib/visuals";

const LEAF_COUNT = 7, PAGE_H = 5.0, PAGE_W = PAGE_H * 0.715, INNER_W = PAGE_W - 0.14, INNER_H = PAGE_H - 0.17;
const COVER_T = 0.038, LEAF_GAP = 0.026, MAX_REST_DOME = 0.018, FLAP_W = INNER_W * 0.56;
const COVER_R_SPINE = 0.04, COVER_R_OUTER = 0.24, INNER_R_SPINE = 0.02, INNER_R_OUTER = 0.2;
const CAMERA_FOV = 32, WHEEL_MS = 560, REPRINT_MS = 620, FLAP_CLOSED = -Math.PI + 0.035;

function createRoundedRectShape(w: number, h: number, rLeft: number, rRight: number): THREE.Shape {
  const s = new THREE.Shape();
  const hh = h * 0.5;
  s.moveTo(rLeft, -hh);
  s.lineTo(w - rRight, -hh);
  s.quadraticCurveTo(w, -hh, w, -hh + rRight);
  s.lineTo(w, hh - rRight);
  s.quadraticCurveTo(w, hh, w - rRight, hh);
  s.lineTo(rLeft, hh);
  s.quadraticCurveTo(0, hh, 0, hh - rLeft);
  s.lineTo(0, -hh + rLeft);
  s.quadraticCurveTo(0, -hh, rLeft, -hh);
  return s;
}

function createRoundedFaceGeometry(w: number, h: number, rLeft: number, rRight: number, isBack: boolean): THREE.ShapeGeometry {
  const geo = new THREE.ShapeGeometry(createRoundedRectShape(w, h, rLeft, rRight), 12);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    uvs[i * 2] = isBack ? 1 - x / w : x / w;
    uvs[i * 2 + 1] = (y + h * 0.5) / h;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  if (isBack) {
    const idx = geo.getIndex();
    if (idx) {
      const arr = idx.array as Uint16Array | Uint32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i + 2];
        arr[i + 2] = tmp;
      }
      idx.needsUpdate = true;
    }
    const nrm = geo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 0, -1);
    nrm.needsUpdate = true;
  }
  return geo;
}

function createRoundedBoardGeometry(w: number, h: number, depth: number, rLeft: number, rRight: number): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(w, h, rLeft, rRight), {
    depth, bevelEnabled: false, curveSegments: 12,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

type EphemeronKind = "hello" | "mascot" | "postcard";
type EphemeronRuntime = {
  kind: EphemeronKind; frontMesh: THREE.Mesh; backMesh: THREE.Mesh;
  fBx: Float32Array; fBy: Float32Array; bBx: Float32Array; bBy: Float32Array;
  cx: number; cy: number; ox: number; oy: number; wSign: number;
  hTgt: number; hAmt: number; hLast: number; fTgt: number; fAmt: number; fLast: number;
};
type LeafRuntime = {
  index: number; pivot: THREE.Group; angle: number; targetAngle: number;
  openAmt: number; peelAmt: number; peelCornerY: number; twistAmt: number;
  lastA: number; lastO: number; lastP: number; lastPY: number; lastT: number;
  isHardcover: boolean; frontMesh: THREE.Mesh; backMesh: THREE.Mesh;
  fBx?: Float32Array; fBy?: Float32Array; bBx?: Float32Array; bBy?: Float32Array;
  ephemeron?: EphemeronRuntime;
};

const getBookPose = (s: PassportState, isNarrow: boolean) =>
  s === 0
    ? { x: -PAGE_W * 0.5, zoom: 1.0 }
    : s === 2
      ? { x: -PAGE_W * 0.25, zoom: 1.1 }
      : s === 7
        ? (isNarrow ? { x: PAGE_W * 0.5, zoom: 1.06 } : { x: -PAGE_W * 0.045, zoom: 1.0 })
        : { x: 0, zoom: 1.0 };

function computeBaseCamZ(w: number, h: number): number {
  const aspect = Math.max(0.45, w / Math.max(1, h));
  const tanHalf = Math.tan(((CAMERA_FOV * Math.PI) / 180) * 0.5);
  const byH = PAGE_H / 0.76 / (2 * tanHalf);
  return Math.max(byH, ((aspect >= 1.1 ? PAGE_W * 2.12 / 0.84 : PAGE_W * 1.18 / 0.9) / (2 * tanHalf * aspect)));
}

function computePaperPoint(bx: number, by: number, angle: number, openAmt: number, peelAmt: number, peelY: number, twist: number) {
  const prog = clamp(-angle / Math.PI, 0, 1), turnSin = Math.sin(prog * Math.PI), side = 1 - 2 * prog;
  const vNorm = clamp(by / (INNER_H * 0.5), -1.25, 1.25);
  const cW = Math.max(0, 1 - Math.abs(vNorm - peelY) * 0.72);
  if (bx <= INNER_W) {
    const u = Math.max(0, bx / INNER_W);
    const curl = Math.sin(u * Math.PI) * turnSin * 0.52 + u ** 1.7 * turnSin * 0.14 * (1 - 0.16 * vNorm * vNorm);
    const z = curl + turnSin * u ** 1.35 * twist * vNorm * 0.16
      + openAmt * side * Math.sin(u ** 0.72 * Math.PI) * MAX_REST_DOME * (1 - turnSin * 0.75)
      + side * peelAmt * u ** 2.5 * cW * 0.22 * (1 - turnSin);
    return { x: bx * (1 - turnSin * 0.036 * u - peelAmt * 0.014 * u * u * cW), y: by, z };
  }
  const over = bx - INNER_W;
  const xE = INNER_W * (1 - turnSin * 0.036 - peelAmt * 0.014 * cW);
  const zE = turnSin * 0.14 * (1 - 0.16 * vNorm * vNorm) + turnSin * twist * vNorm * 0.16 + side * peelAmt * cW * 0.22 * (1 - turnSin);
  const dz = -Math.PI * turnSin * 0.52 + 1.7 * turnSin * 0.14 * (1 - 0.16 * vNorm * vNorm) + 1.35 * turnSin * twist * vNorm * 0.16 + side * peelAmt * 2.5 * cW * 0.22 * (1 - turnSin);
  return { x: xE + over * (1 - turnSin * 0.072), y: by, z: zE + (over / INNER_W) * dz * 0.45 };
}

function makeSubdividedPlane(w: number, h: number, sx: number, sy: number, isBack: boolean, tx: number, ty: number, tz: number, rotZ = 0) {
  const geo = new THREE.PlaneGeometry(w, h, sx, sy);
  if (isBack) geo.rotateY(Math.PI);
  if (rotZ) geo.rotateZ(rotZ);
  geo.translate(tx, ty, tz);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const bx = new Float32Array(pos.count), by = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { bx[i] = pos.getX(i); by[i] = pos.getY(i); }
  return { geo, bx, by };
}

function deformPaper(geo: THREE.PlaneGeometry, bx: Float32Array, by: Float32Array, zOff: number, leaf: LeafRuntime) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const pt = computePaperPoint(bx[i], by[i], leaf.angle, leaf.openAmt, leaf.peelAmt, leaf.peelCornerY, leaf.twistAmt);
    pos.setXYZ(i, pt.x, pt.y, pt.z + zOff);
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
}

function deformEphemeron(geo: THREE.PlaneGeometry, bxArr: Float32Array, byArr: Float32Array, eph: EphemeronRuntime, zOff: number, isBack: boolean, leaf: LeafRuntime) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const h = eph.hAmt, wRad = h * 0.038 * eph.wSign, cosW = Math.cos(wRad), sinW = Math.sin(wRad);
  const phi = eph.fAmt * Math.PI, flipping = eph.fAmt > 0.0008, cosP = Math.cos(phi), sinP = Math.sin(phi);
  const lift = Math.sin(phi) * 0.28 + eph.fAmt * 0.032, halfT = isBack ? -0.002 : 0.002;
  for (let i = 0; i < pos.count; i++) {
    let bx = bxArr[i], by = byArr[i];
    if (h > 0.0005 && !flipping) {
      const rx = bx - eph.cx, ry = by - eph.cy;
      bx = eph.cx + rx * cosW - ry * sinW + h * eph.ox;
      by = eph.cy + rx * sinW + ry * cosW + h * eph.oy;
    }
    if (flipping) {
      const dx = bx - eph.cx, rotX = dx * cosP + halfT * sinP, rotZ = -dx * sinP + halfT * cosP;
      const pt = computePaperPoint(eph.cx + rotX, by, leaf.angle, leaf.openAmt, leaf.peelAmt, leaf.peelCornerY, leaf.twistAmt);
      pos.setXYZ(i, pt.x, pt.y, pt.z + 0.011 + lift + rotZ);
    } else {
      const pt = computePaperPoint(bx, by, leaf.angle, leaf.openAmt, leaf.peelAmt, leaf.peelCornerY, leaf.twistAmt);
      pos.setXYZ(i, pt.x, pt.y, pt.z + zOff);
    }
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
}

const findUvHit = (uv: THREE.Vector2, regions: readonly UvHitRegion[]) =>
  regions.find((r) => uv.x >= r.uMin && uv.x <= r.uMax && uv.y >= r.vMin && uv.y <= r.vMax) ?? null;

const dampSnap = (cur: number, tgt: number, k: number) => {
  const n = lerp(cur, tgt, k);
  return Math.abs(n - tgt) < 0.0008 ? tgt : n;
};

const CHAPTER_A11Y_LABELS = [
  "00 封面", "01 个人档案", "02 十二年四段路", "03 工程方法",
  "04 项目签证", "05 持续输入", "06 入口与戳记", "07 封底联络",
] as const;

function ThreeA11ySummary({ state, data }: { state: PassportState; data: ResumeData }) {
  return (
    <section className="sr-only" aria-label="护照当前页内容">
      <p aria-live="polite">当前章节：{CHAPTER_A11Y_LABELS[state]}</p>
      {state === 0 && (
        <>
          <h1>{data.identity.nameZh} {data.identity.nameEn} · Builder Passport</h1>
          <p>{data.identity.title}。{data.identity.tagline}</p>
        </>
      )}
      {state === 1 && (
        <>
          <h2>{data.identity.nameZh} · {data.identity.title}</h2>
          <p>{data.identity.yearsCount}+ 年工程经验，{data.identity.companiesCount} 段履历（{data.identity.sinceYear}–{data.identity.currentYear}）。</p>
          {data.identity.bioParagraphs.map((p) => <p key={p}>{p}</p>)}
        </>
      )}
      {state === 2 && (
        <>
          <h2>十二年四段路</h2>
          <ul>
            {data.career.chapters.map((ch) => (
              <li key={ch.id}>{ch.company}（{ch.period} · {ch.role}）：{ch.focus}</li>
            ))}
          </ul>
        </>
      )}
      {state === 3 && (
        <>
          <h2>工程方法</h2>
          <ul>
            {data.engineering.pillars.map((p) => <li key={p.title}>{p.title}：{p.desc}</li>)}
          </ul>
        </>
      )}
      {state === 4 && (
        <>
          <h2>核心代表项目签证</h2>
          <ul>
            {data.visas.projects.map((p) => (
              <li key={p.id}>
                {p.name}（{p.org} · {p.period}）：{p.tagline}
                {p.link && <> <a href={p.link.url} target="_blank" rel="noreferrer">{p.link.label}</a></>}
              </li>
            ))}
          </ul>
        </>
      )}
      {state === 5 && (
        <>
          <h2>持续输入与开源</h2>
          <p>共归档 {data.signal.totalCurations} 条工程信号，精选 {data.signal.featuredNews} / {data.signal.totalNewsScanned} 条 AI 资讯。</p>
          <ul>
            {data.signal.featuredRepos.map((repo) => (
              <li key={repo.name}><a href={repo.url} target="_blank" rel="noreferrer">{repo.name}</a></li>
            ))}
          </ul>
        </>
      )}
      {state === 6 && (
        <>
          <h2>入口与戳记</h2>
          <p>{data.links.nowNote}</p>
          <ul>
            {data.links.rows.map((r) => (
              <li key={r.id}><a href={r.url} target="_blank" rel="noreferrer">{r.title}：{r.subtitle}</a></li>
            ))}
          </ul>
        </>
      )}
      {state === 7 && (
        <>
          <h2>{data.contact.cardTitle}</h2>
          <p><a href={data.contact.ctaUrl} target="_blank" rel="noreferrer">{data.contact.ctaLabel}</a></p>
        </>
      )}
    </section>
  );
}

export function ThreePassportBook({
  state, data, onNext, onPrev, onJump, onContextLost,
}: {
  state: PassportState; data: ResumeData;
  onNext: () => void; onPrev: () => void; onJump: (s: PassportState) => void;
  onContextLost?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef(state), onNextRef = useRef(onNext), onPrevRef = useRef(onPrev), onJumpRef = useRef(onJump), onContextLostRef = useRef(onContextLost);
  stateRef.current = state; onNextRef.current = onNext; onPrevRef.current = onPrev; onJumpRef.current = onJump; onContextLostRef.current = onContextLost;
  const pendingProjectRef = useRef<string | null>(null);
  const lastWheelRef = useRef(0);
  const wakeRef = useRef<(() => void) | null>(null);
  const [cursorMode, setCursorMode] = useState<"default" | "grab" | "grabbing" | "pointer">("default");

  useEffect(() => { wakeRef.current?.(); }, [state]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const rmMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = rmMq.matches;
    const onRmChange = (e: MediaQueryListEvent) => { reducedMotion = e.matches; };
    rmMq.addEventListener("change", onRmChange);

    const w0 = Math.max(1, host.clientWidth || window.innerWidth), h0 = Math.max(1, host.clientHeight || window.innerHeight);
    let isNarrow = w0 < 1024;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block", touchAction: "none" });
    host.appendChild(renderer.domElement);

    let rafId = 0, lastTs = performance.now(), disposed = false;
    let animateFn: ((now: number) => void) | null = null;
    const wake = () => {
      if (disposed || rafId !== 0 || !animateFn) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(animateFn);
    };
    wakeRef.current = wake;

    const leatherPbr = createLeatherPbrMaps();
    leatherPbr.normalMap.repeat.set(3, 4.2); leatherPbr.roughnessMap.repeat.set(3, 4.2);
    const goldPbr = createGoldSealPbrMaps();
    const paperRough = createPaperRoughnessMap();
    const atlas = createPassportTextureAtlas(data, Math.min(8, renderer.capabilities.getMaxAnisotropy()), stateRef.current, wake);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, w0 / h0, 0.1, 60);
    let baseCamZ = computeBaseCamZ(w0, h0);
    const initPose = getBookPose(stateRef.current, isNarrow);
    camera.position.set(0, -0.05, baseCamZ * initPose.zoom);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xfff8ee, 0.78), new THREE.HemisphereLight(0xf6f9ff, 0x3b4f41, 0.56));
    const keyLight = new THREE.DirectionalLight(0xfff9f0, 1.42);
    keyLight.position.set(2.4, 3.2, 9.6); keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(keyLight.shadow.camera, { near: 2, far: 18, left: -7.2, right: 7.2, top: 5.4, bottom: -5.4 });
    keyLight.shadow.bias = -0.0005; keyLight.shadow.radius = 4;
    const foilLight = new THREE.PointLight(0x9ce2ff, 1.45, 22, 1.4);
    foilLight.position.set(1.6, 1.4, 4.4);
    scene.add(keyLight, foilLight);

    const geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [];
    const shadowGeo = new THREE.PlaneGeometry(24, 16), shadowMat = new THREE.ShadowMaterial({ color: 0x0b1610, opacity: 0.34 });
    geos.push(shadowGeo); mats.push(shadowMat);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0, 0, -0.09); shadowMesh.receiveShadow = true; scene.add(shadowMesh);

    const bookGroup = new THREE.Group();
    bookGroup.position.set(initPose.x, 0, 0); scene.add(bookGroup);

    const paperMat = (map: THREE.CanvasTexture) => {
      const m = new THREE.MeshStandardMaterial({ map, roughnessMap: paperRough, roughness: 0.91, metalness: 0, alphaTest: 0.5, side: THREE.FrontSide });
      mats.push(m); return m;
    };
    const leatherEdgeMat = new THREE.MeshStandardMaterial({ color: 0x2a3874, normalMap: leatherPbr.normalMap, normalScale: new THREE.Vector2(0.22, 0.22), roughnessMap: leatherPbr.roughnessMap, roughness: 0.8, metalness: 0.08 });
    const frontCoverMat = new THREE.MeshStandardMaterial({ map: atlas.frontCover, normalMap: leatherPbr.normalMap, normalScale: new THREE.Vector2(0.26, 0.26), roughnessMap: leatherPbr.roughnessMap, roughness: 0.78, metalnessMap: atlas.frontCoverMetalness, metalness: 0.76, emissiveMap: atlas.frontCoverEmissive, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.92 });
    const backCoverMat = new THREE.MeshStandardMaterial({ map: atlas.backCover, normalMap: leatherPbr.normalMap, normalScale: new THREE.Vector2(0.26, 0.26), roughnessMap: leatherPbr.roughnessMap, roughness: 0.82, metalness: 0.1 });
    mats.push(leatherEdgeMat, frontCoverMat, backCoverMat);

    const leafPairs = [
      { hard: true, f: frontCoverMat, b: paperMat(atlas.spreads.s01Left) },
      { hard: false, f: paperMat(atlas.spreads.s01Right), b: paperMat(atlas.spreads.s02Left) },
      { hard: false, f: paperMat(atlas.spreads.s02Right), b: paperMat(atlas.spreads.s03Left) },
      { hard: false, f: paperMat(atlas.spreads.s03Right), b: paperMat(atlas.spreads.s04Left) },
      { hard: false, f: paperMat(atlas.spreads.s04Right), b: paperMat(atlas.spreads.s05Left) },
      { hard: false, f: paperMat(atlas.spreads.s05Right), b: paperMat(atlas.spreads.s06Left) },
      { hard: true, f: paperMat(atlas.spreads.s06Right), b: backCoverMat },
    ];

    const leaves: LeafRuntime[] = [], pickables: THREE.Object3D[] = [];
    const isTopLeaf = (i: number, s: PassportState) => s >= 1 && s <= 6 && (i === s - 1 || i === s);

    leafPairs.forEach((cfg, i) => {
      const pivot = new THREE.Group();
      const turned = i < stateRef.current, a0 = turned ? -Math.PI : 0;
      pivot.position.set(0, 0, turned ? i * LEAF_GAP : (LEAF_COUNT - 1 - i) * LEAF_GAP);
      pivot.rotation.y = a0; bookGroup.add(pivot);
      if (cfg.hard) {
        const boardGeo = createRoundedBoardGeometry(PAGE_W, PAGE_H, COVER_T, COVER_R_SPINE, COVER_R_OUTER);
        const fGeo = i === 0
          ? createRoundedFaceGeometry(PAGE_W, PAGE_H, COVER_R_SPINE, COVER_R_OUTER, false)
          : createRoundedFaceGeometry(INNER_W, INNER_H, INNER_R_SPINE, INNER_R_OUTER, false);
        const bGeo = i === 6
          ? createRoundedFaceGeometry(PAGE_W, PAGE_H, COVER_R_SPINE, COVER_R_OUTER, true)
          : createRoundedFaceGeometry(INNER_W, INNER_H, INNER_R_SPINE, INNER_R_OUTER, true);
        geos.push(boardGeo, fGeo, bGeo);
        const board = new THREE.Mesh(boardGeo, leatherEdgeMat);
        board.castShadow = board.receiveShadow = true;
        const fm = new THREE.Mesh(fGeo, cfg.f), bm = new THREE.Mesh(bGeo, cfg.b);
        fm.position.z = COVER_T * 0.5 + 0.002;
        bm.position.z = -COVER_T * 0.5 - 0.002;
        fm.castShadow = fm.receiveShadow = bm.castShadow = bm.receiveShadow = true;
        fm.userData = { kind: i === 0 ? "leaf" : "leafFront", leafIndex: i };
        bm.userData = { kind: i === 6 ? "leaf" : "leafBack", leafIndex: i };
        pivot.add(board, fm, bm);
        pickables.push(fm, bm);
        leaves.push({ index: i, pivot, angle: a0, targetAngle: a0, openAmt: 0, peelAmt: 0, peelCornerY: 1, twistAmt: 0, lastA: a0, lastO: 0, lastP: 0, lastPY: 1, lastT: 0, isHardcover: true, frontMesh: fm, backMesh: bm });
      } else {
        const fP = makeSubdividedPlane(INNER_W, INNER_H, 28, 12, false, INNER_W * 0.5, 0, 0.003);
        const bP = makeSubdividedPlane(INNER_W, INNER_H, 28, 12, true, INNER_W * 0.5, 0, -0.003);
        geos.push(fP.geo, bP.geo);
        const fm = new THREE.Mesh(fP.geo, cfg.f), bm = new THREE.Mesh(bP.geo, cfg.b);
        fm.castShadow = fm.receiveShadow = bm.castShadow = bm.receiveShadow = true;
        fm.userData = { kind: "leafFront", leafIndex: i }; bm.userData = { kind: "leafBack", leafIndex: i };
        pivot.add(fm, bm); pickables.push(fm, bm);
        const o0 = isTopLeaf(i, stateRef.current) ? 1 : 0;
        const leaf: LeafRuntime = { index: i, pivot, angle: a0, targetAngle: a0, openAmt: o0, peelAmt: 0, peelCornerY: 1, twistAmt: 0, lastA: a0, lastO: o0, lastP: 0, lastPY: 1, lastT: 0, isHardcover: false, frontMesh: fm, backMesh: bm, fBx: fP.bx, fBy: fP.by, bBx: bP.bx, bBy: bP.by };
        deformPaper(fP.geo, fP.bx, fP.by, 0.003, leaf);
        deformPaper(bP.geo, bP.bx, bP.by, -0.003, leaf);
        leaves.push(leaf);
      }
    });

    // Embossed 3D Metallic Gold Foil Seal on Spread 06 Right
    const sealGeo = new THREE.CircleGeometry(0.46, 36);
    const sealMat = new THREE.MeshStandardMaterial({ map: goldPbr.colorMap, normalMap: goldPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: goldPbr.roughnessMap, metalness: 0.42, roughness: 0.28, emissive: new THREE.Color(0x3b2a06), alphaTest: 0.1, transparent: true, side: THREE.FrontSide });
    geos.push(sealGeo); mats.push(sealMat);
    const sealMesh = new THREE.Mesh(sealGeo, sealMat);
    sealMesh.position.set(INNER_W * 0.76, -INNER_H * 0.31, COVER_T * 0.5 + 0.008);
    leaves[6].pivot.add(sealMesh);

    // 5 Metallic Silver Saddle-Stitch Staples
    const staplesGroup = new THREE.Group();
    staplesGroup.position.set(0, 0, LEAF_COUNT * LEAF_GAP + 0.024);
    const stGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.24, 8);
    const stMat = new THREE.MeshStandardMaterial({ color: 0xe9edf3, metalness: 0.92, roughness: 0.2 });
    geos.push(stGeo); mats.push(stMat);
    for (const pct of [-0.34, -0.17, 0, 0.17, 0.34]) {
      const m = new THREE.Mesh(stGeo, stMat); m.position.set(0, pct * INNER_H, 0); staplesGroup.add(m);
    }
    bookGroup.add(staplesGroup);

    // Spread 02 Double-Sided Gatefold Flap
    const flapPivot = new THREE.Group();
    flapPivot.position.set(INNER_W, 0, 0.036);
    const ffGeo = new THREE.PlaneGeometry(FLAP_W, INNER_H); ffGeo.translate(FLAP_W * 0.5, 0, 0.002);
    const fbGeo = new THREE.PlaneGeometry(FLAP_W, INNER_H); fbGeo.rotateY(Math.PI); fbGeo.translate(FLAP_W * 0.5, 0, -0.002);
    geos.push(ffGeo, fbGeo);
    const ffMesh = new THREE.Mesh(ffGeo, paperMat(atlas.spreads.s02FlapFront));
    const fbMesh = new THREE.Mesh(fbGeo, paperMat(atlas.spreads.s02FlapBack));
    ffMesh.castShadow = ffMesh.receiveShadow = fbMesh.castShadow = fbMesh.receiveShadow = true;
    ffMesh.userData = { kind: "flapFront" }; fbMesh.userData = { kind: "flapBack" };
    flapPivot.add(ffMesh, fbMesh); pickables.push(ffMesh, fbMesh);
    let flapAngle = stateRef.current === 2 ? 0 : FLAP_CLOSED, flapTarget = flapAngle;
    flapPivot.rotation.y = flapAngle; flapPivot.visible = stateRef.current === 2;
    leaves[2].pivot.add(flapPivot);

    // 3 Subdivided Peeking Ephemera
    const ephSpecs: [number, EphemeronKind, THREE.CanvasTexture, THREE.CanvasTexture, number, number, number, number, number, number, number, number][] = [
      [1, "hello", atlas.ephemera.helloFront, atlas.ephemera.helloBack, PAGE_W * 0.355, (PAGE_W * 0.355) / 1.56, INNER_W * 0.905, -INNER_H * 0.34, (11 * Math.PI) / 180, 0.085, 0, 1],
      [4, "mascot", atlas.ephemera.mascotFront, atlas.ephemera.mascotBack, PAGE_W * 0.248, PAGE_W * 0.248 * 1.15, INNER_W * 0.965, -INNER_H * 0.04, (-6 * Math.PI) / 180, 0.085, 0, -1],
      [5, "postcard", atlas.ephemera.postcardFront, atlas.ephemera.postcardBack, PAGE_W * 0.285, (PAGE_W * 0.285) / 0.78, INNER_W * 0.76, INNER_H * 0.445, (3.5 * Math.PI) / 180, 0, 0.085, 1],
    ];
    for (const [li, kind, fTex, bTex, w, h, cx, cy, rz, ox, oy, wSign] of ephSpecs) {
      const fP = makeSubdividedPlane(w, h, 10, 4, false, cx, cy, 0, rz);
      const bP = makeSubdividedPlane(w, h, 10, 4, true, cx, cy, 0, rz);
      geos.push(fP.geo, bP.geo);
      const fM = new THREE.MeshStandardMaterial({ map: fTex, transparent: true, alphaTest: 0.08, roughness: 0.72, metalness: 0.04, side: THREE.FrontSide });
      const bM = new THREE.MeshStandardMaterial({ map: bTex, transparent: true, alphaTest: 0.08, roughness: 0.86, metalness: 0, side: THREE.FrontSide });
      mats.push(fM, bM);
      const fm = new THREE.Mesh(fP.geo, fM), bm = new THREE.Mesh(bP.geo, bM);
      fm.castShadow = true; fm.userData = bm.userData = { kind: "ephemeron", ephemeron: kind };
      const leaf = leaves[li];
      const eph: EphemeronRuntime = { kind, frontMesh: fm, backMesh: bm, fBx: fP.bx, fBy: fP.by, bBx: bP.bx, bBy: bP.by, cx, cy, ox, oy, wSign, hTgt: 0, hAmt: 0, hLast: 0, fTgt: 0, fAmt: 0, fLast: 0 };
      deformEphemeron(fP.geo, fP.bx, fP.by, eph, 0.011, false, leaf);
      deformEphemeron(bP.geo, bP.bx, bP.by, eph, 0.008, true, leaf);
      leaf.pivot.add(fm, bm); leaf.ephemeron = eph; pickables.push(fm, bm);
    }

    // Per-spread interactive & animation state
    let portraitMode = 0, mrzVerified = false, selectedYear: number | null = null, shownYear: number | null = null, helloRole = 0;
    let activeChapter: string | null = null, reprintStart: number | null = null, lastReprintStep = -1;
    let hoveredStack: number | null = null, activeMilestone: number | null = null, shownMilestone: number | null = null;
    let activeProject: string | null = null, hoveredVisa: string | null = null, hoveredLayer: number | null = null;
    let shownLayer: number | null = null, shownVisaH: string | null = null, shownVisaA: string | null = null, shownVisaL: number | null = null;
    let selectedTopic: number | null = null, shownTopic: number | null = null, selectedBar: number | null = null, shownBar: number | null = null;
    let hoveredLink: string | null = null, hoveredStamp = false, hoveredStampClear = false;
    const visitorStamps: VisitorStamp[] = [];
    let mountDropZ = reducedMotion ? 0 : 0.6, peelLeaf = -1, peelY = 1, stampBounceZ = 0, stampBounceV = 0;
    let rippleTgt = 0, rippleStr = 0, rippleU = 0.5, rippleV = 0.5, lastRippleTs = 0, rippleCleared = true;
    let goldSweepTs: number | null = null, coverHover = false, foilX = 1.6, foilY = 1.4, foilInt = 1.45;
    let lastSynced: PassportState = stateRef.current;
    const timers: Record<string, number | null> = { mrz: null, visa: null, flap: null, reprint: null };
    const clearT = (k: keyof typeof timers) => { if (timers[k] !== null) { window.clearTimeout(timers[k]!); timers[k] = null; } };

    const triggerReprint = () => { reprintStart = performance.now(); lastReprintStep = -1; playThermalReprint(); wake(); };
    const setHoveredEph = (k: EphemeronKind | null) => leaves.forEach((l) => { if (l.ephemeron) l.ephemeron.hTgt = l.ephemeron.kind === k ? 1 : 0; });
    const setS01 = (i: number | null) => { if (shownYear !== i) { shownYear = i; atlas.redrawS01Right(i); wake(); } };
    const setS02 = (id: string | null, reprint = false) => {
      const changed = activeChapter !== id; activeChapter = id;
      if (changed) { atlas.redrawS02Left(id); atlas.redrawS02Right(id); wake(); }
      if (reprint) triggerReprint(); else if (changed) { reprintStart = null; atlas.redrawS02Flap(id, 1); wake(); }
    };
    const setS03 = (stack: number | null, ms: number | null = shownMilestone) => {
      if (hoveredStack !== stack || shownMilestone !== ms) {
        hoveredStack = stack;
        if (shownMilestone !== ms) { shownMilestone = ms; atlas.redrawS03Left(ms); }
        atlas.redrawS03Right(stack, ms);
        wake();
      }
    };
    const setS04Vis = (h: string | null, a: string | null, l: number | null = hoveredLayer) => {
      if (shownVisaH === h && shownVisaA === a && shownVisaL === l) return;
      shownVisaH = h; shownVisaA = a; shownVisaL = l; atlas.redrawS04Right(h, a, l); wake();
    };
    const setS04Layer = (i: number | null) => {
      hoveredLayer = i;
      if (shownLayer !== i) { shownLayer = i; atlas.redrawS04Left(i); wake(); }
      setS04Vis(hoveredVisa, activeProject, i);
    };
    const setS04Active = (id: string | null, sfx = false) => {
      const prev = activeProject; activeProject = id; hoveredVisa = null; setS04Vis(null, id, hoveredLayer);
      if (sfx) { if (prev === null && id !== null) playCardSlide(true); else if (prev !== null && id === null) playCardSlide(false); else if (prev !== id) playMicroTick(); }
    };
    const setS05Topic = (i: number | null) => { if (shownTopic !== i) { shownTopic = i; atlas.redrawS05Left(i); wake(); } };
    const setS05Bar = (i: number | null) => { if (shownBar !== i) { shownBar = i; atlas.redrawS05Right(i); wake(); } };
    const setS06Link = (id: string | null) => { if (hoveredLink !== id) { hoveredLink = id; atlas.redrawS06Left(id); wake(); } };
    const setS06Stamp = (h: boolean, hc = false) => {
      if (hoveredStamp !== h || hoveredStampClear !== hc) {
        hoveredStamp = h; hoveredStampClear = hc;
        atlas.redrawS06Right(visitorStamps, h, hc);
        wake();
      }
    };

    const clearHover = () => {
      peelLeaf = -1; rippleTgt = 0; setHoveredEph(null); setS01(selectedYear); setS03(null, activeMilestone); hoveredVisa = null;
      if (hoveredLayer !== null) setS04Layer(null); else setS04Vis(null, activeProject, null);
      setS05Topic(selectedTopic); setS05Bar(selectedBar); setS06Link(null); if (hoveredStamp || hoveredStampClear) setS06Stamp(false, false);
    };

    const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const drag = { id: -1, sx: 0, sy: 0, lx: 0, lt: 0, vx: 0, av: 0, dir: null as "forward" | "backward" | null, leaf: 0, tgt: stateRef.current, prog: 0, active: false };

    const pickHit = (cx: number, cy: number) => {
      const r = renderer.domElement.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObjects(pickables, false)[0] ?? null;
    };

    const checkPeel = (ud: { kind?: string; leafIndex?: number }, uv: THREE.Vector2 | undefined, s: PassportState) => {
      if (!uv || s < 1 || s > 6) { peelLeaf = -1; return; }
      const vN = uv.y * 2 - 1;
      if (Math.abs(vN) < 0.32) { peelLeaf = -1; return; }
      if (ud.kind === "leafFront" && ud.leafIndex === s && s <= 5 && uv.x >= 0.78) { peelLeaf = s; peelY = vN >= 0 ? 1 : -1; return; }
      if (ud.kind === "leafBack" && ud.leafIndex === s - 1 && s >= 2 && uv.x <= 0.22) { peelLeaf = s - 1; peelY = vN >= 0 ? 1 : -1; return; }
      peelLeaf = -1;
    };

    const setHitCursor = (hit: unknown, ud: { kind?: string; leafIndex?: number }, uv: THREE.Vector2, s: PassportState) => {
      if (hit) { peelLeaf = -1; setCursorMode("pointer"); } else { checkPeel(ud, uv, s); setCursorMode("grab"); }
    };

    const updateHover = (cx: number, cy: number) => {
      if (drag.active) return;
      const first = pickHit(cx, cy);
      foilX = ndc.x * 4.4; foilY = ndc.y * 3.2;
      if (!first) { coverHover = false; foilInt = 1.4; clearHover(); setCursorMode("default"); return; }

      const ud = first.object.userData as { kind?: string; leafIndex?: number; ephemeron?: EphemeronKind };
      const s = stateRef.current, uv = first.uv;

      if (s === 0 && ud.kind === "leaf" && ud.leafIndex === 0) {
        const u = uv?.x ?? 0.5, v = uv?.y ?? 0.5, lifting = u >= 0.62;
        coverHover = lifting; foilInt = lifting ? 2.85 : 1.75; rippleU = u; rippleV = v; rippleTgt = 1;
        setHoveredEph(null); peelLeaf = -1; setCursorMode("grab"); return;
      }
      coverHover = false; rippleTgt = 0; foilInt = 1.5;

      if (ud.kind === "ephemeron" && ud.ephemeron) { peelLeaf = -1; setHoveredEph(ud.ephemeron); setCursorMode("pointer"); return; }
      setHoveredEph(null);

      if (uv) {
        if (s === 1 && ud.kind === "leafBack" && ud.leafIndex === 0) { peelLeaf = -1; setCursorMode(findUvHit(uv, atlas.hitRegions.s01Left) ? "pointer" : "grab"); return; }
        if (s === 1 && ud.kind === "leafFront" && ud.leafIndex === 1) { const h = findUvHit(uv, atlas.hitRegions.s01Right); setS01(h?.index ?? selectedYear); setHitCursor(h, ud, uv, s); return; }
        if (s === 2 && ud.kind === "flapBack" && flapPivot.visible && flapAngle < -1.2) { peelLeaf = -1; setCursorMode("pointer"); return; }
        if (s === 2 && ud.kind === "leafFront" && ud.leafIndex === 2) { peelLeaf = -1; setCursorMode(findUvHit(uv, atlas.hitRegions.s02Right) ? "pointer" : "grab"); return; }
        if (s === 2 && ud.kind === "flapFront" && flapPivot.visible && flapAngle > -0.6) { peelLeaf = -1; setCursorMode(findUvHit(uv, atlas.hitRegions.s02Flap) ? "pointer" : "default"); return; }
        if (s === 3 && ud.kind === "leafBack" && ud.leafIndex === 2) {
          const h = findUvHit(uv, atlas.hitRegions.s03Left);
          setS03(null, h?.index ?? activeMilestone); setHitCursor(h, ud, uv, s); return;
        }
        if (s === 3 && ud.kind === "leafFront" && ud.leafIndex === 3) {
          const h = findUvHit(uv, atlas.hitRegions.s03Right);
          setS03(h?.kind === "stack" ? (h.index ?? null) : null, h?.kind === "milestone" ? (h.index ?? null) : activeMilestone);
          setHitCursor(h, ud, uv, s); return;
        }
        if (s === 4 && ud.kind === "leafBack" && ud.leafIndex === 3) { const h = findUvHit(uv, atlas.hitRegions.s04Left); setS04Layer(h?.index ?? null); setHitCursor(h, ud, uv, s); return; }
        if (s === 4 && ud.kind === "leafFront" && ud.leafIndex === 4) {
          if (hoveredLayer !== null) setS04Layer(null);
          const h = findUvHit(uv, atlas.hitRegions.s04Right);
          hoveredVisa = h?.kind === "visa" ? h.id : null; setS04Vis(hoveredVisa, activeProject, null); setHitCursor(h, ud, uv, s); return;
        }
        if (s === 5 && ud.kind === "leafBack" && ud.leafIndex === 4) {
          const h = findUvHit(uv, atlas.hitRegions.s05Left), ti = h?.index ?? selectedTopic;
          setS05Topic(ti); setS05Bar(ti !== null && ti < 5 ? ti : selectedBar); setHitCursor(h, ud, uv, s); return;
        }
        if (s === 5 && ud.kind === "leafFront" && ud.leafIndex === 5) {
          const h = findUvHit(uv, atlas.hitRegions.s05Right), bi = h?.index ?? selectedBar;
          setS05Bar(bi); setS05Topic(bi !== null && bi < 5 ? bi : selectedTopic); setHitCursor(h, ud, uv, s); return;
        }
        if (s === 6 && ud.kind === "leafBack" && ud.leafIndex === 5) { const h = findUvHit(uv, atlas.hitRegions.s06Left); setS06Link(h?.id ?? null); setS06Stamp(false); setHitCursor(h, ud, uv, s); return; }
        if (s === 6 && ud.kind === "leafFront" && ud.leafIndex === 6) {
          peelLeaf = -1; const h = findUvHit(uv, atlas.hitRegions.s06Right);
          setS06Stamp(Boolean(h && h.kind === "stamp-zone"), Boolean(h && h.kind === "stamp-clear"));
          setS06Link(null);
          if (uv.x > 0.58 && uv.y < 0.34) foilInt = 2.4; setCursorMode(h ? "pointer" : "grab"); return;
        }
      }
      clearHover(); checkPeel(ud, uv, s); setCursorMode("grab");
    };

    const handleClick = (cx: number, cy: number) => {
      const first = pickHit(cx, cy);
      if (!first) return;
      const ud = first.object.userData as { kind?: string; leafIndex?: number; ephemeron?: EphemeronKind };
      const s = stateRef.current, uv = first.uv;

      if (ud.kind === "ephemeron") {
        playMicroTick();
        if (ud.ephemeron === "hello") {
          if (s === 1) { helloRole = (helloRole + 1) % 4; atlas.redrawHelloSticker(helloRole); } else onJumpRef.current(1);
        } else if (ud.ephemeron === "mascot") {
          if (s === 4) setS04Active(activeProject === null ? (data.visas.projects[0]?.id ?? "agent-platform") : null, true); else onJumpRef.current(4);
        } else if (ud.ephemeron === "postcard") {
          const pe = leaves[5]?.ephemeron;
          if (s === 5 && pe) {
            if (pe.fTgt > 0.5 && first.uv && first.uv.x > 0.5 && first.uv.y < 0.45) {
              window.open("https://default-coder.lovemyrmb.cn/", "_blank", "noopener,noreferrer");
            } else {
              pe.fTgt = pe.fTgt > 0.5 ? 0 : 1; playCardSlide(pe.fTgt === 1); wake();
            }
          } else onJumpRef.current(5);
        }
        return;
      }
      if (s === 0 && ud.kind === "leaf" && ud.leafIndex === 0) { onNextRef.current(); return; }
      if (s === 7 && ud.kind === "leaf" && ud.leafIndex === 6) { onJumpRef.current(0); return; }

      if (uv) {
        if (s === 1 && ud.kind === "leafBack" && ud.leafIndex === 0) {
          const h = findUvHit(uv, atlas.hitRegions.s01Left);
          if (h?.kind === "portrait") { portraitMode = (portraitMode + 1) % PORTRAIT_STYLES.length; playShutterClick(); atlas.redrawS01Left(portraitMode, mrzVerified); wake(); return; }
          if (h?.kind === "mrz") {
            mrzVerified = true; playScanChime(); atlas.redrawS01Left(portraitMode, true); wake(); clearT("mrz");
            timers.mrz = window.setTimeout(() => { mrzVerified = false; timers.mrz = null; atlas.redrawS01Left(portraitMode, false); wake(); }, 2600);
            return;
          }
        }
        if (s === 1 && ud.kind === "leafFront" && ud.leafIndex === 1) {
          const h = findUvHit(uv, atlas.hitRegions.s01Right);
          if (h?.index !== undefined) { playMicroTick(); selectedYear = selectedYear === h.index ? null : h.index; setS01(selectedYear); return; }
        }
        if (s === 2 && ud.kind === "flapBack" && flapPivot.visible && flapAngle < -1.2) { clearT("flap"); flapTarget = 0; playGatefoldSwing(true); wake(); return; }
        if (s === 2 && ud.kind === "leafFront" && ud.leafIndex === 2) {
          const h = findUvHit(uv, atlas.hitRegions.s02Right);
          if (h) {
            const nid = activeChapter === h.id ? null : h.id;
            if (flapTarget < -0.5) { flapTarget = 0; playGatefoldSwing(true); wake(); }
            if (nid === null) playMicroTick(); setS02(nid, nid !== null); return;
          }
        }
        if (s === 2 && ud.kind === "flapFront" && flapPivot.visible && flapAngle > -0.6) {
          const h = findUvHit(uv, atlas.hitRegions.s02Flap);
          if (h) {
            if (h.kind === "flap-toggle") { flapTarget = FLAP_CLOSED; playGatefoldSwing(false); wake(); }
            else if (h.kind === "flap-reprint") triggerReprint();
            else if (h.kind === "flap-back") { playMicroTick(); setS02(null, false); }
            else if (h.kind === "chapter") setS02(h.id, true);
            return;
          }
        }
        if (s === 3 && ud.kind === "leafBack" && ud.leafIndex === 2) {
          const h = findUvHit(uv, atlas.hitRegions.s03Left);
          if (h?.kind === "milestone" && h.index !== undefined) {
            playMicroTick(); activeMilestone = activeMilestone === h.index ? null : h.index; setS03(null, activeMilestone); return;
          }
        }
        if (s === 3 && ud.kind === "leafFront" && ud.leafIndex === 3) {
          const h = findUvHit(uv, atlas.hitRegions.s03Right);
          if (h?.kind === "milestone" && h.index !== undefined) {
            playMicroTick(); activeMilestone = activeMilestone === h.index ? null : h.index; setS03(null, activeMilestone); return;
          }
          if (h?.projectId) { playMicroTick(); pendingProjectRef.current = h.projectId; onJumpRef.current(4); return; }
        }
        if (s === 4 && ud.kind === "leafBack" && ud.leafIndex === 3) {
          const h = findUvHit(uv, atlas.hitRegions.s04Left);
          if (h?.index !== undefined) { playMicroTick(); setS04Layer(hoveredLayer === h.index ? null : h.index); return; }
        }
        if (s === 4 && ud.kind === "leafFront" && ud.leafIndex === 4) {
          const h = findUvHit(uv, atlas.hitRegions.s04Right);
          if (h) {
            if (h.kind === "visa") setS04Active(h.id, true);
            else if (h.kind === "visa-back") setS04Active(null, true);
            else if (h.kind === "link" && h.url) { playMicroTick(); window.open(h.url, "_blank", "noopener,noreferrer"); }
            return;
          }
        }
        if (s === 5 && ud.kind === "leafBack" && ud.leafIndex === 4) {
          const h = findUvHit(uv, atlas.hitRegions.s05Left);
          if (h?.index !== undefined) { playMicroTick(); selectedTopic = selectedTopic === h.index ? null : h.index; selectedBar = selectedTopic; setS05Topic(selectedTopic); setS05Bar(selectedBar); return; }
        }
        if (s === 5 && ud.kind === "leafFront" && ud.leafIndex === 5) {
          const h = findUvHit(uv, atlas.hitRegions.s05Right);
          if (h?.kind === "link" && h.url) { playMicroTick(); window.open(h.url, "_blank", "noopener,noreferrer"); return; }
          if (h?.index !== undefined) {
            playMicroTick(); selectedBar = selectedBar === h.index ? null : h.index;
            selectedTopic = selectedBar !== null && selectedBar < 5 ? selectedBar : null;
            setS05Bar(selectedBar); setS05Topic(selectedTopic); return;
          }
        }
        if (s === 6 && ud.kind === "leafBack" && ud.leafIndex === 5) {
          const h = findUvHit(uv, atlas.hitRegions.s06Left);
          if (h?.url) { playMicroTick(); window.open(h.url, "_blank", "noopener,noreferrer"); return; }
        }
        if (s === 6 && ud.kind === "leafFront" && ud.leafIndex === 6) {
          const h = findUvHit(uv, atlas.hitRegions.s06Right);
          if (h?.kind === "stamp-clear") {
            visitorStamps.length = 0; hoveredStamp = false; hoveredStampClear = false;
            atlas.redrawS06Right(visitorStamps, false, false); playMicroTick(); wake(); return;
          }
          if (h?.kind === "stamp-zone") {
            if (visitorStamps.length >= 8) visitorStamps.shift();
            const idx = visitorStamps.length;
            visitorStamps.push({ u: uv.x, v: uv.y, variant: idx % 4, angle: VISITOR_STAMP_ANGLES[idx % VISITOR_STAMP_ANGLES.length] });
            hoveredStamp = false; hoveredStampClear = false;
            atlas.redrawS06Right(visitorStamps, false, false); playStampThunk();
            if (!reducedMotion) stampBounceV = -1.65;
            wake();
            return;
          }
        }
        if (s >= 1 && s <= 6) {
          if (ud.kind === "leafFront" && uv.x > 0.84 && s < 7) onNextRef.current();
          else if (ud.kind === "leafBack" && uv.x < 0.16 && s > 0) onPrevRef.current();
        }
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      wake();
      const hit = pickHit(e.clientX, e.clientY);
      Object.assign(drag, { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, lt: performance.now(), vx: 0, av: clamp(hit?.uv ? hit.uv.y * 2 - 1 : ndc.y, -1, 1), dir: null, prog: 0, active: false });
    };
    const onMove = (e: PointerEvent) => {
      wake();
      if (drag.id !== e.pointerId) { updateHover(e.clientX, e.clientY); return; }
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, now = performance.now();
      drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = e.clientX; drag.lt = now;
      if (!drag.active) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.2) { drag.id = -1; return; }
        const s = stateRef.current;
        if (dx < 0 && s < 7) { drag.dir = "forward"; drag.leaf = s; drag.tgt = (s + 1) as PassportState; }
        else if (dx > 0 && s > 0) { drag.dir = "backward"; drag.leaf = s - 1; drag.tgt = (s - 1) as PassportState; }
        else { drag.id = -1; return; }
        drag.active = true; coverHover = false; clearHover(); setCursorMode("grabbing"); renderer.domElement.setPointerCapture(e.pointerId);
      }
      const pagePx = Math.max(220, renderer.domElement.getBoundingClientRect().width * 0.34);
      drag.prog = clamp(Math.abs(drag.dir === "forward" ? Math.min(0, dx) : Math.max(0, dx)) / pagePx, 0, 1);
    };
    const onUp = (e: PointerEvent) => {
      if (drag.id !== e.pointerId) return;
      const { active, dir, prog, vx } = drag;
      drag.id = -1; drag.active = false; drag.dir = null;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) renderer.domElement.releasePointerCapture(e.pointerId);
      if (!active || !dir) { handleClick(e.clientX, e.clientY); return; }
      setCursorMode("grab");
      if (prog >= 0.35 || (dir === "forward" ? -vx : vx) > 0.45) { if (dir === "forward") onNextRef.current(); else onPrevRef.current(); }
      else if (prog > 0.08) playCardSlide(false);
    };
    const onLeave = () => { if (!drag.active) { coverHover = false; foilInt = 1.4; clearHover(); setCursorMode("default"); wake(); } };
    const onWheel = (e: WheelEvent) => {
      if (hasScrollableAncestor(e.target, containerRef.current)) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 24) return;
      e.preventDefault();
      const now = performance.now(), s = stateRef.current;
      if (now - lastWheelRef.current < WHEEL_MS) return;
      if (delta > 0 && s < 7) { lastWheelRef.current = now; onNextRef.current(); }
      else if (delta < 0 && s > 0) { lastWheelRef.current = now; onPrevRef.current(); }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (activeProject !== null) { e.preventDefault(); setS04Active(null, true); }
      else if (activeChapter !== null) { e.preventDefault(); setS02(null, false); }
    };

    const onContextLostEvent = (e: Event) => {
      e.preventDefault();
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      onContextLostRef.current?.();
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onDown); dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp); dom.addEventListener("pointercancel", onUp);
    dom.addEventListener("pointerleave", onLeave); dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("webglcontextlost", onContextLostEvent);
    window.addEventListener("keydown", onKey);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect; if (!r) return;
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      isNarrow = w < 1024;
      camera.aspect = w / h; baseCamZ = computeBaseCamZ(w, h); camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
      wake();
    });
    ro.observe(host);

    void document.fonts?.ready.then(() => { if (!disposed) atlas.redrawFonts(); });

    const animate = (now: number) => {
      rafId = 0;
      const dt = clamp((now - lastTs) / 1000, 0.001, 0.05); lastTs = now;
      const s = stateRef.current;

      if (s !== lastSynced) {
        atlas.ensureState(s);
        lastSynced = s; clearHover();
        if (s !== 1 && selectedYear !== null) { selectedYear = null; setS01(null); }
        if (s !== 2 && activeChapter !== null) setS02(null, false);
        if (s !== 3 && activeMilestone !== null) { activeMilestone = null; setS03(null, null); }
        clearT("visa");
        if (s !== 4 && activeProject !== null) setS04Active(null, false);
        else if (s === 4 && pendingProjectRef.current) {
          const pid = pendingProjectRef.current; pendingProjectRef.current = null;
          timers.visa = window.setTimeout(() => { setS04Active(pid, true); timers.visa = null; wake(); }, 360);
        }
        if (s !== 5) {
          if (leaves[5]?.ephemeron) leaves[5].ephemeron.fTgt = 0;
          if (selectedTopic !== null) { selectedTopic = null; setS05Topic(null); }
          if (selectedBar !== null) { selectedBar = null; setS05Bar(null); }
        }
        clearT("flap"); clearT("reprint");
        if (s === 2) {
          flapPivot.visible = true; flapAngle = flapTarget = FLAP_CLOSED;
          timers.flap = window.setTimeout(() => {
            flapTarget = 0; playGatefoldSwing(true); timers.flap = null; wake();
            if (!reducedMotion) timers.reprint = window.setTimeout(() => { triggerReprint(); timers.reprint = null; }, 220);
          }, 280);
        } else { reprintStart = null; flapTarget = FLAP_CLOSED; }
        goldSweepTs = s === 6 && !reducedMotion ? now : null;
      }

      const damp = 1 - Math.exp(-10.5 * dt), fast = 1 - Math.exp(-14 * dt);
      let active = drag.active || reprintStart !== null || goldSweepTs !== null;

      if (reprintStart !== null) {
        const p = Math.min(1, (now - reprintStart) / REPRINT_MS), step = Math.floor(p * 15);
        if (p >= 1) { reprintStart = null; lastReprintStep = -1; atlas.redrawS02Flap(activeChapter, 1); }
        else if (step !== lastReprintStep) { lastReprintStep = step; atlas.redrawS02Flap(activeChapter, 0.14 + p * 0.86); }
      }

      const effRip = s === 0 && !drag.active ? rippleTgt : 0;
      rippleStr = lerp(rippleStr, effRip, fast);
      if (rippleStr < 0.008 && effRip === 0) {
        rippleStr = 0;
        if (!rippleCleared) { atlas.updateCoverRipple(rippleU, rippleV, 0); rippleCleared = true; }
      } else {
        active = true;
        if (rippleStr >= 0.008 && now - lastRippleTs >= 32) {
          lastRippleTs = now; rippleCleared = false; atlas.updateCoverRipple(rippleU, rippleV, rippleStr);
        }
      }

      if (Math.abs(stampBounceZ) > 0.0004 || Math.abs(stampBounceV) > 0.004) {
        stampBounceV += (-240 * stampBounceZ - 18 * stampBounceV) * dt; stampBounceZ += stampBounceV * dt;
        active = true;
      } else { stampBounceZ = stampBounceV = 0; }

      const pose = drag.active && drag.dir
        ? { x: lerp(getBookPose(s, isNarrow).x, getBookPose(drag.tgt, isNarrow).x, drag.prog), zoom: lerp(getBookPose(s, isNarrow).zoom, getBookPose(drag.tgt, isNarrow).zoom, drag.prog) }
        : getBookPose(s, isNarrow);
      if (mountDropZ > 0.0005) { mountDropZ = dampSnap(mountDropZ, 0, damp); active = true; }
      else mountDropZ = 0;
      const nx = dampSnap(bookGroup.position.x, pose.x, damp);
      if (nx !== pose.x) active = true;
      bookGroup.position.x = nx;
      bookGroup.position.z = mountDropZ + stampBounceZ;

      const cxT = reducedMotion ? 0 : ndc.x * 0.14;
      const cyT = reducedMotion ? -0.05 : -0.05 + ndc.y * 0.1;
      const czT = baseCamZ * pose.zoom;
      const ncx = dampSnap(camera.position.x, cxT, damp);
      const ncy = dampSnap(camera.position.y, cyT, damp);
      const ncz = dampSnap(camera.position.z, czT, damp);
      if (ncx !== cxT || ncy !== cyT || ncz !== czT) active = true;
      camera.position.set(ncx, ncy, ncz);
      camera.lookAt(0, 0, 0);

      let lx = foilX, ly = foilY, li = foilInt;
      if (goldSweepTs !== null) {
        const st = (now - goldSweepTs) / 680;
        if (st >= 1) goldSweepTs = null;
        else { lx = lerp(0.4, 3.6, st); ly = -1.5; li = 1.6 + Math.sin(st * Math.PI) * 1.5; }
      }
      const nlx = dampSnap(foilLight.position.x, lx, damp);
      const nly = dampSnap(foilLight.position.y, ly, damp);
      const nli = dampSnap(foilLight.intensity, li, damp);
      if (nlx !== lx || nly !== ly || nli !== li) active = true;
      foilLight.position.x = nlx;
      foilLight.position.y = nly;
      foilLight.intensity = nli;

      const nfa = dampSnap(flapAngle, flapTarget, damp);
      if (nfa !== flapTarget) active = true;
      flapAngle = nfa; flapPivot.rotation.y = flapAngle;
      if (s !== 2 && Math.abs(flapAngle - FLAP_CLOSED) < 0.08) flapPivot.visible = false;

      let moving = false;
      for (let i = 0; i < LEAF_COUNT; i++) {
        const l = leaves[i], dragged = drag.active && drag.leaf === i && drag.dir !== null;
        if (dragged) {
          l.targetAngle = drag.dir === "forward" ? -Math.PI * drag.prog : -Math.PI + Math.PI * drag.prog;
          l.angle = lerp(l.angle, l.targetAngle, 0.55);
          active = true;
        } else {
          l.targetAngle = i === 0 && s === 0 && !drag.active && coverHover ? (-8 * Math.PI) / 180 : i < s ? -Math.PI : 0;
          l.angle = dampSnap(l.angle, l.targetAngle, fast);
          if (l.angle !== l.targetAngle) active = true;
        }
        const p = clamp(-l.angle / Math.PI, 0, 1);
        if (p > 0.02 && p < 0.98) moving = true;
        l.pivot.position.z = lerp((LEAF_COUNT - 1 - i) * LEAF_GAP, i * LEAF_GAP, p) + Math.sin(p * Math.PI) * 0.055;
        l.pivot.rotation.y = l.angle;

        const tgtO = isTopLeaf(i, s) && !(i === 2 && s === 2 && flapAngle < -0.15) ? 1 : 0;
        l.openAmt = dampSnap(l.openAmt, tgtO, fast);
        if (l.openAmt !== tgtO) active = true;
        const tgtP = !drag.active && peelLeaf === i && !reducedMotion ? 1 : 0;
        if (tgtP > 0) l.peelCornerY = lerp(l.peelCornerY, peelY, fast);
        l.peelAmt = dampSnap(l.peelAmt, tgtP, fast);
        if (l.peelAmt !== tgtP) active = true;
        const tgtT = dragged ? drag.av : 0;
        l.twistAmt = dampSnap(l.twistAmt, tgtT, fast);
        if (l.twistAmt !== tgtT) active = true;

        let ephDirty = false;
        if (l.ephemeron) {
          const e = l.ephemeron;
          const ht = reducedMotion ? 0 : e.hTgt;
          e.hAmt = dampSnap(e.hAmt, ht, fast);
          e.fAmt = reducedMotion ? e.fTgt : dampSnap(e.fAmt, e.fTgt, damp);
          if (e.hAmt !== ht || e.fAmt !== e.fTgt) active = true;
          ephDirty = Math.abs(e.hAmt - e.hLast) > 0.0006 || Math.abs(e.fAmt - e.fLast) > 0.0006;
        }
        const geoDirty = !l.isHardcover && l.fBx && l.fBy && l.bBx && l.bBy && (
          Math.abs(l.angle - l.lastA) > 0.0006 || Math.abs(l.openAmt - l.lastO) > 0.0006 ||
          Math.abs(l.peelAmt - l.lastP) > 0.0006 || (l.peelAmt > 0.001 && Math.abs(l.peelCornerY - l.lastPY) > 0.004) ||
          Math.abs(l.twistAmt - l.lastT) > 0.0006
        );
        if (geoDirty) {
          deformPaper(l.frontMesh.geometry as THREE.PlaneGeometry, l.fBx!, l.fBy!, 0.003, l);
          deformPaper(l.backMesh.geometry as THREE.PlaneGeometry, l.bBx!, l.bBy!, -0.003, l);
          l.lastA = l.angle; l.lastO = l.openAmt; l.lastP = l.peelAmt; l.lastPY = l.peelCornerY; l.lastT = l.twistAmt;
        }
        if (l.ephemeron && (geoDirty || ephDirty)) {
          const e = l.ephemeron;
          deformEphemeron(e.frontMesh.geometry as THREE.PlaneGeometry, e.fBx, e.fBy, e, 0.011, false, l);
          deformEphemeron(e.backMesh.geometry as THREE.PlaneGeometry, e.bBx, e.bBy, e, 0.008, true, l);
          e.hLast = e.hAmt; e.fLast = e.fAmt;
        }
      }
      staplesGroup.visible = s >= 1 && s <= 6 && !moving && !drag.active;
      renderer.render(scene, camera);
      if (active && !disposed) rafId = window.requestAnimationFrame(animate);
    };
    animateFn = animate;
    wake();

    return () => {
      disposed = true;
      wakeRef.current = null;
      rmMq.removeEventListener("change", onRmChange);
      if (rafId) window.cancelAnimationFrame(rafId);
      Object.keys(timers).forEach((k) => clearT(k as keyof typeof timers));
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown); dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp); dom.removeEventListener("pointercancel", onUp);
      dom.removeEventListener("pointerleave", onLeave); dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("webglcontextlost", onContextLostEvent);
      window.removeEventListener("keydown", onKey);
      atlas.dispose(); leatherPbr.dispose(); goldPbr.dispose(); paperRough.dispose();
      geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose());
      renderer.dispose();
      if (dom.parentNode === host) host.removeChild(dom);
    };
  }, [data]);

  const cursorCls = cursorMode === "grabbing" ? "cursor-grabbing" : cursorMode === "pointer" ? "cursor-pointer" : cursorMode === "grab" ? "cursor-grab" : "cursor-default";
  return (
    <div ref={containerRef} className="fixed inset-0 z-15 overflow-hidden select-none">
      <div ref={canvasHostRef} className={`h-full w-full ${cursorCls}`} />
      <ThreeA11ySummary state={state} data={data} />
    </div>
  );
}

export default ThreePassportBook;
