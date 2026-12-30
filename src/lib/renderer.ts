import type { FacePose, FilterDef, GestureSignals, Grade, HandPose, Landmark, Pt, RenderScene } from '../types';
import { clamp, makeCanvas } from './draw';

export interface RenderOptions {
  W: number;
  H: number;
  mirror: boolean;
  amount: number;
  /** Milliseconds, used for animation. */
  time: number;
  focusX?: number;
  focusY?: number;
  /** True for the live camera feed (enables real gesture signals). */
  live?: boolean;
  /** True for a single still frame (deck thumbnails show reactive looks triggered). */
  still?: boolean;
  /** Freeze reactive poses when the visitor prefers reduced motion. */
  reducedMotion?: boolean;
  /** Face blendshape scores for the detected face, when the tracker provides them. */
  blendshapes?: Record<string, number> | null;
  /** Normalized hand landmarks in source space, when a hand is tracked. */
  handLandmarks?: Landmark[] | null;
}

interface Crop {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  k: number;
}

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function coverCrop(
  srcW: number,
  srcH: number,
  W: number,
  H: number,
  focusX = 0.5,
  focusY = 0.5,
): Crop {
  const k = Math.max(W / srcW, H / srcH);
  const sw = W / k;
  const sh = H / k;
  const sx = clamp((srcW - sw) * focusX, 0, Math.max(0, srcW - sw));
  const sy = clamp((srcH - sh) * focusY, 0, Math.max(0, srcH - sh));
  return { sx, sy, sw, sh, k };
}

/**
 * Turn normalized landmarks (in source space) into pixels in the rendered
 * frame, applying the same cover crop + mirror as the video itself.
 */
export function buildFacePose(
  landmarks: Landmark[],
  srcW: number,
  srcH: number,
  crop: Crop,
  W: number,
  mirror: boolean,
): FacePose | null {
  if (landmarks.length < 400) return null;
  const pts: Pt[] = new Array(landmarks.length);
  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    let x = (lm.x * srcW - crop.sx) * crop.k;
    if (mirror) x = W - x;
    const y = (lm.y * srcH - crop.sy) * crop.k;
    pts[i] = { x, y };
  }

  const eyeCornerA = mid(pts[33], pts[133]);
  const eyeCornerB = mid(pts[362], pts[263]);
  let eyeL = eyeCornerA;
  let eyeR = eyeCornerB;
  if (eyeL.x > eyeR.x) [eyeL, eyeR] = [eyeR, eyeL];

  const eyeDist = Math.max(2, dist(eyeL, eyeR));
  const eyeMid = mid(eyeL, eyeR);
  const roll = Math.atan2(eyeR.y - eyeL.y, eyeR.x - eyeL.x);

  let cheekL = pts[50];
  let cheekR = pts[280];
  if (cheekL.x > cheekR.x) [cheekL, cheekR] = [cheekR, cheekL];

  return {
    pts,
    eyeL,
    eyeR,
    eyeMid,
    eyeDist,
    roll,
    top: pts[10],
    forehead: pts[151],
    chin: pts[152],
    nose: pts[1],
    mouth: mid(pts[13], pts[14]),
    cheekL,
    cheekR,
    faceW: dist(pts[234], pts[454]) || eyeDist * 2.3,
    faceH: dist(pts[10], pts[152]) || eyeDist * 4,
  };
}

/**
 * Map normalized hand landmarks (21 points) into rendered-frame pixels and
 * estimate how open the palm is. Finger i counts as open when its tip sits
 * clearly farther from the wrist than its PIP joint.
 */
export function buildHandPose(
  landmarks: Landmark[],
  srcW: number,
  srcH: number,
  crop: Crop,
  W: number,
  mirror: boolean,
): HandPose | null {
  if (landmarks.length < 21) return null;
  const pts: Pt[] = new Array(21);
  for (let i = 0; i < 21; i++) {
    const lm = landmarks[i];
    let x = (lm.x * srcW - crop.sx) * crop.k;
    if (mirror) x = W - x;
    pts[i] = { x, y: (lm.y * srcH - crop.sy) * crop.k };
  }
  const wrist = pts[0];
  const span = dist(pts[0], pts[9]) * 2.1;
  const size = Math.max(span, dist(pts[0], pts[12]));
  if (size < W * 0.025) return null;

  const finger = (tip: number, pip: number) => {
    const dTip = dist(pts[tip], wrist);
    const dPip = Math.max(1, dist(pts[pip], wrist));
    return clamp((dTip / dPip - 1) / 0.22, 0, 1);
  };
  const thumb = (() => {
    const dTip = dist(pts[4], wrist);
    const dIp = Math.max(1, dist(pts[2], wrist));
    return clamp((dTip / dIp - 1) / 0.2, 0, 1);
  })();
  const openPalm = clamp(
    (thumb + finger(8, 6) + finger(12, 10) + finger(16, 14) + finger(20, 18)) / 5,
    0,
    1,
  );

  const palm = {
    x: (pts[0].x + pts[5].x + pts[9].x + pts[13].x + pts[17].x) / 5,
    y: (pts[0].y + pts[5].y + pts[9].y + pts[13].y + pts[17].y) / 5,
  };
  return { openPalm, palm, wrist, size, pts };
}

/** Expression signals: blendshapes when available, landmark ratios otherwise. */
export function buildGesture(face: FacePose | null, blendshapes?: Record<string, number> | null): GestureSignals | null {
  if (!face) return null;
  if (blendshapes && typeof blendshapes.jawOpen === 'number') {
    return {
      jawOpen: clamp(blendshapes.jawOpen, 0, 1),
      smile: clamp(
        ((blendshapes.mouthSmileLeft ?? blendshapes.mouthSmileRight ?? 0) +
          (blendshapes.mouthSmileRight ?? blendshapes.mouthSmileLeft ?? 0)) /
          2,
        0,
        1,
      ),
    };
  }
  const gap = dist(face.pts[13], face.pts[14]) / face.eyeDist;
  const corners = dist(face.pts[61], face.pts[291]) / face.eyeDist;
  return {
    jawOpen: clamp((gap - 0.06) / 0.24, 0, 1),
    smile: clamp((corners - 0.86) / 0.34, 0, 1),
  };
}

function mixGrade(grade: Grade, amount: number): Grade {
  return {
    brightness: 1 + (grade.brightness - 1) * amount,
    contrast: 1 + (grade.contrast - 1) * amount,
    saturate: 1 + (grade.saturate - 1) * amount,
    sepia: grade.sepia * amount,
    hueRotate: grade.hueRotate * amount,
  };
}

function gradeString(g: Grade) {
  return [
    `brightness(${g.brightness.toFixed(3)})`,
    `contrast(${g.contrast.toFixed(3)})`,
    `saturate(${g.saturate.toFixed(3)})`,
    `sepia(${g.sepia.toFixed(3)})`,
    `hue-rotate(${g.hueRotate.toFixed(2)}deg)`,
  ].join(' ');
}

let glowCanvas: HTMLCanvasElement | null = null;
let glowCtx: CanvasRenderingContext2D | null = null;

let baseCanvas: HTMLCanvasElement | null = null;
let baseCtx: CanvasRenderingContext2D | null = null;

function paintBase(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  crop: Crop,
  W: number,
  H: number,
  mirror: boolean,
  needsGrade: boolean,
  grade: Grade,
) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (needsGrade) ctx.filter = gradeString(grade);
  if (mirror) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, H);
  ctx.restore();
}

function applyGlow(ctx: CanvasRenderingContext2D, blur: number, alpha: number) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  if (!glowCanvas || glowCanvas.width !== W || glowCanvas.height !== H) {
    glowCanvas = makeCanvas(W, H);
    glowCtx = glowCanvas.getContext('2d');
  }
  if (!glowCtx) return;
  glowCtx.save();
  glowCtx.filter = `blur(${blur}px)`;
  glowCtx.clearRect(0, 0, W, H);
  glowCtx.drawImage(ctx.canvas, 0, 0);
  glowCtx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(glowCanvas, 0, 0);
  ctx.restore();
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  landmarks: Landmark[] | null,
  filter: FilterDef,
  opts: RenderOptions,
) {
  const { W, H, mirror, time } = opts;
  const amount = clamp(opts.amount, 0, 1);
  const crop = coverCrop(srcW, srcH, W, H, opts.focusX ?? 0.5, opts.focusY ?? 0.5);

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  const grade = mixGrade(filter.grade, amount);
  const needsGrade =
    Math.abs(grade.brightness - 1) > 0.001 ||
    Math.abs(grade.contrast - 1) > 0.001 ||
    Math.abs(grade.saturate - 1) > 0.001 ||
    grade.sepia > 0.001 ||
    Math.abs(grade.hueRotate) > 0.01;

  let base: HTMLCanvasElement | null = null;
  if (filter.needsBase) {
    if (!baseCanvas || baseCanvas.width !== W || baseCanvas.height !== H) {
      baseCanvas = makeCanvas(W, H);
      baseCtx = baseCanvas.getContext('2d', { alpha: false });
    }
    if (baseCtx) {
      paintBase(baseCtx, source, crop, W, H, mirror, needsGrade, grade);
      base = baseCanvas;
      ctx.drawImage(baseCanvas, 0, 0);
    }
  }
  if (!base) {
    paintBase(ctx, source, crop, W, H, mirror, needsGrade, grade);
  }

  if (filter.glow && amount > 0.01) {
    applyGlow(ctx, filter.glow.blur * (W / 1280), filter.glow.alpha * amount);
  }

  const face = landmarks ? buildFacePose(landmarks, srcW, srcH, crop, W, mirror) : null;
  const gesture = buildGesture(face, opts.blendshapes ?? null);
  const hand = opts.handLandmarks ? buildHandPose(opts.handLandmarks, srcW, srcH, crop, W, mirror) : null;
  const scene: RenderScene = {
    W,
    H,
    t: time / 1000,
    amount,
    scale: W / 1280,
    face,
    base,
    gesture,
    hand,
    live: opts.live === true,
    still: opts.still === true,
    reducedMotion: opts.reducedMotion === true,
  };

  if (amount > 0.001) {
    ctx.save();
    filter.draw(ctx, scene);
    ctx.restore();
  }

  ctx.restore();
}

/** Renders a filter at thumbnail size using the same engine as the live stage. */
export function renderThumb(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  landmarks: Landmark[] | null,
  filter: FilterDef,
  opts: { W: number; H: number; mirror: boolean; time: number; focusX?: number; focusY?: number },
) {
  renderScene(ctx, source, srcW, srcH, landmarks, filter, {
    W: opts.W,
    H: opts.H,
    mirror: opts.mirror,
    amount: 1,
    time: opts.time,
    focusX: opts.focusX ?? 0.6,
    focusY: opts.focusY ?? 0.5,
    live: false,
    still: true,
  });
}
