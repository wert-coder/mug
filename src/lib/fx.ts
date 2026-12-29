import type { RenderScene } from '../types';
import { TAU, clamp, makeCanvas, randAt } from './draw';

/**
 * Shared post-processing + atmosphere toolkit for filters.
 * Most helpers read `scene.base` (enabled by `needsBase` on the filter) so a
 * look can blur, split, reslice or re-tint the frame itself — not just draw
 * stickers on top of it.
 */

export type Ctx = CanvasRenderingContext2D;

interface Scratch {
  canvas: HTMLCanvasElement;
  ctx: Ctx;
}

const scratchPool: Record<string, Scratch> = {};

function scratchCtx(name: string, W: number, H: number, scaled = 1): Ctx | null {
  const cw = Math.max(1, Math.round(W * scaled));
  const ch = Math.max(1, Math.round(H * scaled));
  const key = `${name}@${scaled}`;
  let entry = scratchPool[key];
  if (!entry || entry.canvas.width !== cw || entry.canvas.height !== ch) {
    const canvas = makeCanvas(cw, ch);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    entry = { canvas, ctx };
    scratchPool[key] = entry;
  }
  return entry.ctx;
}

/** Resets the transform + blend state before a helper rewrites the whole frame. */
function beginRewrite(ctx: Ctx, W: number, H: number) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
  ctx.clearRect(0, 0, W, H);
}

/* ------------------------------------------------------------------ */
/* Frame-level optics                                                  */
/* ------------------------------------------------------------------ */

/**
 * Soft bloom / pro-mist diffusion of the graded frame. Radius is in design
 * pixels (scaled with the stage), tint is multiplied into the blurred copy.
 */
export function bloom(
  ctx: Ctx,
  scene: RenderScene,
  radius: number,
  alpha: number,
  tint = '#ffffff',
  mode: GlobalCompositeOperation = 'screen',
  downscale = 3,
) {
  const base = scene.base;
  if (!base || alpha <= 0) return;
  const { W, H } = scene;
  // Bloom is soft by definition, so it is computed at reduced resolution:
  // far cheaper per frame and smoother once scaled back up.
  const q = Math.max(1, downscale);
  const sctx = scratchCtx('bloom', W, H, 1 / q);
  if (!sctx) return;
  const sw = sctx.canvas.width;
  const sh = sctx.canvas.height;
  sctx.save();
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.globalCompositeOperation = 'copy';
  sctx.globalAlpha = 1;
  sctx.filter = `blur(${Math.max(0.6, (radius * scene.scale) / q)}px)`;
  sctx.drawImage(base, 0, 0, sw, sh);
  sctx.restore();
  if (tint.toLowerCase() !== '#ffffff') {
    sctx.save();
    sctx.globalCompositeOperation = 'multiply';
    sctx.fillStyle = tint;
    sctx.fillRect(0, 0, sw, sh);
    sctx.restore();
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(sctx.canvas, 0, 0, sw, sh, 0, 0, W, H);
  ctx.restore();
}

/** Writes a full-strength RGB-split copy of `base` into `out`. */
function paintChromaSplit(out: Ctx, base: CanvasImageSource, W: number, H: number, dx: number, dy: number) {
  const layer = scratchCtx('chromaLayer', W, H);
  out.save();
  out.setTransform(1, 0, 0, 1, 0, 0);
  out.globalAlpha = 1;
  out.filter = 'none';
  out.clearRect(0, 0, W, H);
  if (!layer) {
    out.globalCompositeOperation = 'source-over';
    out.drawImage(base, 0, 0);
    out.restore();
    return;
  }
  out.globalCompositeOperation = 'lighter';
  const add = (tint: string, ox: number, oy: number) => {
    layer.save();
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.globalCompositeOperation = 'copy';
    layer.globalAlpha = 1;
    layer.filter = 'none';
    layer.drawImage(base, 0, 0);
    layer.globalCompositeOperation = 'multiply';
    layer.fillStyle = tint;
    layer.fillRect(0, 0, W, H);
    layer.restore();
    out.drawImage(layer.canvas, ox, oy);
  };
  add('#ff0000', -dx, -dy);
  add('#00ffff', dx, dy);
  out.restore();
}

/**
 * Radial RGB channel split. Red and cyan copies of the base are shifted in
 * opposite directions and recombined additively. Rewrites the frame, so call
 * it before drawing overlays. `strength` dials how much splitting is applied.
 */
export function chromaSplit(ctx: Ctx, scene: RenderScene, dx: number, dy = 0, strength = 1) {
  const base = scene.base;
  if (!base) return;
  const { W, H } = scene;
  const a = clamp(scene.amount * strength, 0, 1);
  const out = scratchCtx('chromaOut', W, H);
  if (!out) return;
  paintChromaSplit(out, base, W, H, dx, dy);
  beginRewrite(ctx, W, H);
  if (a < 0.995) {
    ctx.globalAlpha = 1;
    ctx.drawImage(base, 0, 0);
  }
  ctx.globalAlpha = a;
  ctx.drawImage(out.canvas, 0, 0);
  ctx.restore();
}

/**
 * Chroma-split frame re-sliced into horizontal strips; each strip slides by
 * `offsetAt(y, H, scale)`. One rewrite pass powers VHS tracking, wobble and
 * glitch tears while keeping colour fringing baked in.
 */
export function glitchScan(
  ctx: Ctx,
  scene: RenderScene,
  opts: {
    dx: number;
    dy?: number;
    offsetAt?: (y: number, H: number, s: number) => number;
    strips?: number;
  },
) {
  const base = scene.base;
  if (!base) return;
  const { W, H, scale } = scene;
  const a = clamp(scene.amount, 0, 1);
  const out = scratchCtx('chromaOut', W, H);
  if (!out) return;
  paintChromaSplit(out, base, W, H, opts.dx, opts.dy ?? 0);
  const strips = Math.max(1, opts.strips ?? 1);
  beginRewrite(ctx, W, H);
  for (let i = 0; i < strips; i++) {
    const y0 = Math.floor((i * H) / strips);
    const y1 = Math.floor(((i + 1) * H) / strips);
    const h = y1 - y0;
    if (h <= 0) continue;
    const dx = opts.offsetAt ? opts.offsetAt(y0 + h / 2, H, scale) * a : 0;
    if (a < 0.995) {
      ctx.globalAlpha = 1;
      ctx.drawImage(base, 0, y0, W, h, dx, y0, W, h);
    }
    ctx.globalAlpha = a;
    ctx.drawImage(out.canvas, 0, y0, W, h, dx, y0, W, h);
  }
  ctx.restore();
}

/**
 * Re-draws the frame as horizontal strips, letting each row slide sideways.
 * Rewrites the frame.
 */
export function resliceBase(
  ctx: Ctx,
  scene: RenderScene,
  offsetAt: (y: number, H: number, s: number) => number,
  stripCount = 64,
) {
  const base = scene.base;
  if (!base) return;
  const { W, H, scale } = scene;
  const a = clamp(scene.amount, 0, 1);
  beginRewrite(ctx, W, H);
  for (let i = 0; i < stripCount; i++) {
    const y0 = Math.floor((i * H) / stripCount);
    const y1 = Math.floor(((i + 1) * H) / stripCount);
    const h = y1 - y0;
    if (h <= 0) continue;
    const dx = offsetAt(y0 + h / 2, H, scale) * a;
    ctx.drawImage(base, 0, y0, W, h, dx, y0, W, h);
  }
  ctx.restore();
}

/** Horizontal smear of the frame edges (cheap analog bleed). */
export function edgeSmear(ctx: Ctx, scene: RenderScene, width: number, rgb: string, alpha: number) {
  const base = scene.base;
  if (!base || alpha <= 0) return;
  const { W, H } = scene;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const l = ctx.createLinearGradient(0, 0, width, 0);
  l.addColorStop(0, `rgba(${rgb},1)`);
  l.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = l;
  ctx.fillRect(0, 0, width, H);
  const r = ctx.createLinearGradient(W, 0, W - width, 0);
  r.addColorStop(0, `rgba(${rgb},1)`);
  r.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = r;
  ctx.fillRect(W - width, 0, width, H);
  ctx.restore();
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Cover-fits the graded base frame into `rect`. Returns the scale factor applied. */
export function baseInRect(ctx: Ctx, scene: RenderScene, rect: Rect, dx = 0, dy = 0) {
  const base = scene.base;
  if (!base) return 1;
  const { W, H } = scene;
  const k = Math.max(rect.w / W, rect.h / H);
  const dw = W * k;
  const dh = H * k;
  ctx.drawImage(base, rect.x + (rect.w - dw) / 2 + dx, rect.y + (rect.h - dh) / 2 + dy, dw, dh);
  return k;
}

/**
 * Maps the full-frame coordinate system into `rect` (matching `baseInRect`) so
 * face-tracked props land exactly where the re-framed subject is.
 */
export function inMappedRect(
  ctx: Ctx,
  scene: RenderScene,
  rect: Rect,
  k: number,
  dx: number,
  dy: number,
  fn: () => void,
) {
  const { W, H } = scene;
  ctx.save();
  ctx.translate(rect.x + rect.w / 2 + dx, rect.y + rect.h / 2 + dy);
  ctx.scale(k, k);
  ctx.translate(-W / 2, -H / 2);
  fn();
  ctx.restore();
}

/** Tapered flower petal centred on the origin, pointing up. */
export function petal(ctx: Ctx, len: number, width: number, fill: string | CanvasGradient, vein?: string) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width, -len * 0.28, -width * 0.92, -len * 0.78, 0, -len);
  ctx.bezierCurveTo(width * 0.92, -len * 0.78, width, -len * 0.28, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (vein) {
    ctx.strokeStyle = vein;
    ctx.lineWidth = Math.max(0.8, width * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.1);
    ctx.quadraticCurveTo(width * 0.08, -len * 0.5, 0, -len * 0.86);
    ctx.stroke();
  }
  ctx.restore();
}

/** Diamond / four-point sparkle built from straight edges (for grid & glints). */
export function lozenge(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - ry);
  ctx.lineTo(x + rx, y);
  ctx.lineTo(x, y + ry);
  ctx.lineTo(x - rx, y);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* Light + atmosphere                                                  */
/* ------------------------------------------------------------------ */

/** Soft radial light blob. */
export function glow(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  rgb: string,
  alpha: number,
  mode: GlobalCompositeOperation = 'screen',
  midStop = 0.45,
) {
  if (alpha <= 0 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(midStop, `rgba(${rgb},${alpha * 0.42})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export interface RayOptions {
  count?: number;
  len: number;
  rgb?: string;
  alpha?: number;
  /** Rotation offset in radians (usually t * speed). */
  phase?: number;
  /** Fraction of each slice that is lit. */
  duty?: number;
  seed?: number;
  mode?: GlobalCompositeOperation;
}

/** Volumetric sun rays fanning out from a point. */
export function sunRays(ctx: Ctx, cx: number, cy: number, opts: RayOptions) {
  const {
    count = 18,
    len,
    rgb = '255,214,150',
    alpha = 0.32,
    phase = 0,
    duty = 0.5,
    seed = 3,
    mode = 'screen',
  } = opts;
  if (alpha <= 0) return;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, len);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.32, `rgba(${rgb},${alpha * 0.58})`);
  g.addColorStop(0.72, `rgba(${rgb},${alpha * 0.18})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const base = phase + (i / count) * TAU + (randAt(seed, i) - 0.5) * 0.16;
    const spread = ((TAU / count) * duty) * (0.5 + randAt(seed + 7, i) * 0.65);
    const l = len * (0.72 + randAt(seed + 13, i) * 0.4);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(base - spread / 2) * l, cy + Math.sin(base - spread / 2) * l);
    ctx.lineTo(cx + Math.cos(base) * l * 1.04, cy + Math.sin(base) * l * 1.04);
    ctx.lineTo(cx + Math.cos(base + spread / 2) * l, cy + Math.sin(base + spread / 2) * l);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

export interface BokehOptions {
  count?: number;
  seed?: number;
  colors?: string[];
  alpha?: number;
  minR?: number;
  maxR?: number;
  mode?: GlobalCompositeOperation;
  /** Vertical drift in design px over the loop. */
  drift?: number;
}

/** Photographic bokeh discs with a brighter rim, drifting gently. */
export function bokeh(ctx: Ctx, W: number, H: number, t: number, s: number, opts: BokehOptions = {}) {
  const {
    count = 12,
    seed = 5,
    colors = ['255,214,150', '255,170,190', '255,240,200'],
    alpha = 0.3,
    minR = 14,
    maxR = 52,
    mode = 'screen',
    drift = 14,
  } = opts;
  ctx.save();
  ctx.globalCompositeOperation = mode;
  for (let i = 0; i < count; i++) {
    const depth = 0.5 + randAt(seed + 3, i) * 0.5;
    const bx = W * (0.04 + randAt(seed, i) * 0.92);
    const by =
      H * (0.06 + randAt(seed + 1, i) * 0.86) +
      Math.sin(t * 0.35 + i * 1.9) * drift * s * depth;
    const r = (minR + randAt(seed + 2, i) * (maxR - minR)) * s * depth;
    const c = colors[i % colors.length];
    const pulse = 0.62 + 0.38 * Math.sin(t * 0.6 + i * 2.3);
    const a = alpha * pulse * depth;
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    g.addColorStop(0, `rgba(${c},${a * 0.42})`);
    g.addColorStop(0.7, `rgba(${c},${a * 0.5})`);
    g.addColorStop(0.88, `rgba(${c},${a})`);
    g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export interface StarOptions {
  count?: number;
  seed?: number;
  color?: string;
  maxR?: number;
  alpha?: number;
  /** Normalized bounds of the field. */
  rect?: [number, number, number, number];
  twinkle?: number;
}

/** Twinkling star field. */
export function starfield(ctx: Ctx, W: number, H: number, t: number, s: number, opts: StarOptions = {}) {
  const {
    count = 90,
    seed = 11,
    color = '255,248,228',
    maxR = 2.6,
    alpha = 0.9,
    rect = [0, 0, 1, 1],
    twinkle = 1.3,
  } = opts;
  const [x0, y0, x1, y1] = rect;
  ctx.save();
  ctx.fillStyle = `rgb(${color})`;
  for (let i = 0; i < count; i++) {
    const x = W * (x0 + randAt(seed, i) * (x1 - x0));
    const y = H * (y0 + randAt(seed + 2, i) * (y1 - y0));
    const r = (0.5 + Math.pow(randAt(seed + 5, i), 2.2) * maxR) * s;
    const phase = randAt(seed + 9, i) * TAU;
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * twinkle + phase));
    ctx.globalAlpha = alpha * pulse * (0.4 + 0.6 * randAt(seed + 7, i));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export interface FlareOptions {
  rgb?: string;
  alpha?: number;
  /** Anamorphic streak half-length as a multiple of size. */
  streak?: number;
  /** Tilt of the flare axis in radians. */
  angle?: number;
  ghosts?: Array<{ pos: number; r: number; rgb?: string }>;
}

/** Lens flare: hot core, anamorphic streak, star burst and ghost discs. */
export function lensFlare(ctx: Ctx, x: number, y: number, size: number, opts: FlareOptions = {}) {
  const {
    rgb = '255,214,150',
    alpha = 0.7,
    streak = 3.4,
    angle = 0.18,
    ghosts = [
      { pos: 0.55, r: 0.09 },
      { pos: 0.92, r: 0.05 },
      { pos: 1.35, r: 0.14 },
      { pos: 1.74, r: 0.07 },
    ],
  } = opts;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Anamorphic streak.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, 0.036);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, size * streak);
  sg.addColorStop(0, `rgba(${rgb},${alpha})`);
  sg.addColorStop(0.3, `rgba(${rgb},${alpha * 0.55})`);
  sg.addColorStop(0.68, `rgba(${rgb},${alpha * 0.16})`);
  sg.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(0, 0, size * streak, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Core bloom + hot centre.
  const cg = ctx.createRadialGradient(x, y, 0, x, y, size);
  cg.addColorStop(0, `rgba(255,252,240,${alpha})`);
  cg.addColorStop(0.16, `rgba(${rgb},${alpha * 0.82})`);
  cg.addColorStop(0.5, `rgba(${rgb},${alpha * 0.26})`);
  cg.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, TAU);
  ctx.fill();

  // Short starburst spikes.
  ctx.strokeStyle = `rgba(${rgb},${alpha * 0.5})`;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = angle + Math.PI / 2 + (i / 6) * TAU + 0.3;
    const len = size * (0.34 + (i % 2 === 0 ? 0.26 : 0.1));
    ctx.lineWidth = Math.max(1, size * 0.018);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * size * 0.08, y + Math.sin(a) * size * 0.08);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  // Ghost discs trailing through the frame centre.
  for (const gh of ghosts) {
    const gx = x - Math.cos(angle) * gh.pos * size * 1.5 - (x - ctx.canvas.width / 2) * 0.18 * gh.pos;
    const gy = y - Math.sin(angle) * gh.pos * size * 1.5 - (y - ctx.canvas.height / 2) * 0.18 * gh.pos;
    const gr = size * gh.r;
    const grgb = gh.rgb ?? rgb;
    const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    rg.addColorStop(0, `rgba(${grgb},${alpha * 0.1})`);
    rg.addColorStop(0.72, `rgba(${grgb},${alpha * 0.14})`);
    rg.addColorStop(0.93, `rgba(${grgb},${alpha * 0.3})`);
    rg.addColorStop(1, `rgba(${grgb},0)`);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Shapes                                                              */
/* ------------------------------------------------------------------ */

export interface CloudStyle {
  top: string;
  bottom: string;
  shade?: string;
  outline?: string;
  outlineWidth?: number;
}

/**
 * Rich cumulus cloud in unit space: roughly x ∈ [-1.3, 1.3], y ∈ [-0.95, 0.62].
 * Gradient body, soft underside and top highlights; draw it inside a translated,
 * scaled + rotated context.
 */
export function cloudShape(ctx: Ctx, style: CloudStyle) {
  const { top, bottom, shade = 'rgba(88,72,140,0.24)', outline, outlineWidth = 0.035 } = style;
  const puffs: Array<[number, number, number]> = [
    [-1.04, 0.18, 0.33],
    [-0.72, 0.0, 0.43],
    [-0.33, -0.24, 0.5],
    [-0.02, -0.42, 0.52],
    [0.36, -0.24, 0.54],
    [0.74, -0.04, 0.45],
    [1.05, 0.17, 0.33],
    [0.32, 0.12, 0.48],
    [-0.34, 0.14, 0.45],
    [0.0, 0.16, 0.5],
  ];

  ctx.save();
  // Soft cast shadow below.
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(0.04, 0.56, 1.12, 0.13, 0, 0, TAU);
  ctx.fill();

  const trace = () => {
    ctx.beginPath();
    ctx.roundRect(-1.2, 0.08, 2.4, 0.42, 0.21);
    for (const [px, py, pr] of puffs) {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, TAU);
    }
  };

  const g = ctx.createLinearGradient(0, -0.96, 0, 0.56);
  g.addColorStop(0, top);
  g.addColorStop(0.62, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  trace();
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    ctx.lineJoin = 'round';
    trace();
    ctx.stroke();
  }

  // Warm bounce light on the underside + crisp top highlights.
  const under = ctx.createLinearGradient(0, 0.12, 0, 0.56);
  under.addColorStop(0, 'rgba(255,255,255,0)');
  under.addColorStop(1, 'rgba(120,96,170,0.24)');
  ctx.save();
  trace();
  ctx.clip();
  ctx.fillStyle = under;
  ctx.fillRect(-1.4, 0.05, 2.8, 0.6);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-0.3, -0.5, 0.26, 0.13, -0.35, 0, TAU);
  ctx.ellipse(0.42, -0.42, 0.2, 0.1, 0.3, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Circle with a soft inner gradient — handy for spheres, planets, berries. */
export function sphere(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  light: string,
  mid: string,
  dark: string,
  lightX = -0.36,
  lightY = -0.4,
) {
  const g = ctx.createRadialGradient(x + r * lightX, y + r * lightY, r * 0.06, x, y, r * 1.06);
  g.addColorStop(0, light);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Wobbly hand-drawn circle outline (for doodles). */
export function sketchCircle(ctx: Ctx, cx: number, cy: number, r: number, seed = 1, wobble = 0.05, steps = 22) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    const rr = r * (1 + (randAt(seed, i % steps) - 0.5) * wobble * 2);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function polyline(ctx: Ctx, pts: Array<{ x: number; y: number }>, close = false) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  if (close) ctx.closePath();
}

/** Smooth closed/open curve through points using quadratic midpoints. */
export function smoothPath(ctx: Ctx, pts: Array<{ x: number; y: number }>, close = false) {
  const n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  if (n === 2) {
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });
  if (close) {
    const first = mid(pts[n - 1], pts[0]);
    ctx.moveTo(first.x, first.y);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const m = mid(p, pts[(i + 1) % n]);
      ctx.quadraticCurveTo(p.x, p.y, m.x, m.y);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < n - 1; i++) {
      const m = mid(pts[i], pts[i + 1]);
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y);
    }
    ctx.lineTo(pts[n - 1].x, pts[n - 1].y);
  }
}

/** Text with tracking + a soft shadow. */
export function shadowText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  opts: { color?: string; shadow?: string; blur?: number; align?: CanvasTextAlign; baseline?: CanvasTextBaseline },
) {
  const { color = '#fff7e6', shadow = 'rgba(20,12,6,0.55)', blur = 10, align, baseline } = opts;
  ctx.save();
  if (align) ctx.textAlign = align;
  if (baseline) ctx.textBaseline = baseline;
  ctx.shadowColor = shadow;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
