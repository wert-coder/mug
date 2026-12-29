import type { Category, FacePose, Pt, RenderScene } from '../../types';

export const SANS = '"Bricolage Grotesque Variable", "Arial Black", sans-serif';
export const SERIF = '"Instrument Serif", Georgia, serif';
export const MONO = '"DM Mono", "Courier New", monospace';

export const CATEGORIES: Category[] = [
  { id: 'all', label: 'All looks', color: '#FFE08A' },
  { id: 'everyday', label: 'Clean', color: '#F6E7BF' },
  { id: 'dreamy', label: 'Dreamy', color: '#D9C8FF' },
  { id: 'retro', label: 'Retro', color: '#FFC06B' },
  { id: 'wild', label: 'Wild', color: '#FF816B' },
  { id: 'cute', label: 'Cute', color: '#FFB5D0' },
  { id: 'cool', label: 'Cool', color: '#86E5F4' },
];

/** Draw in face-local units: origin between the eyes, 1 unit = eye distance. */
export function inFace(
  ctx: CanvasRenderingContext2D,
  scene: RenderScene,
  fn: (ctx: CanvasRenderingContext2D, face: FacePose) => void,
) {
  const f = scene.face;
  if (!f) return;
  ctx.save();
  ctx.translate(f.eyeMid.x, f.eyeMid.y);
  ctx.rotate(f.roll);
  ctx.scale(f.eyeDist, f.eyeDist);
  fn(ctx, f);
  ctx.restore();
}

export function localToScreen(f: FacePose, x: number, y: number): Pt {
  const c = Math.cos(f.roll);
  const s = Math.sin(f.roll);
  return {
    x: f.eyeMid.x + (x * c - y * s) * f.eyeDist,
    y: f.eyeMid.y + (x * s + y * c) * f.eyeDist,
  };
}

export function setFont(
  ctx: CanvasRenderingContext2D,
  weight: number | string,
  size: number,
  family: string,
  spacing = 0,
  style = '',
) {
  ctx.font = `${style}${style ? ' ' : ''}${weight} ${Math.max(1, size)}px ${family}`;
  try {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing}px`;
  } catch {
    /* Older engines simply ignore tracking. */
  }
}

export function withLayer(
  ctx: CanvasRenderingContext2D,
  amount: number,
  alpha: number,
  fn: () => void,
  mode?: GlobalCompositeOperation,
) {
  ctx.save();
  ctx.globalAlpha = amount * alpha;
  if (mode) ctx.globalCompositeOperation = mode;
  fn();
  ctx.restore();
}

/** Film grain + no real randomness so frames stay stable and reproducible. */
export { drawGrain, drawHalftone, drawScanlines, drawVignette, lightWash, linearWash } from '../draw';

/** Deterministic pseudo-random each time the returned value is sampled. */
export function randAt(seed: number, i: number) {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** A classic rounded, fuzzy-edged cloud path for side props. */
export function puffyCloud(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  shadow?: string,
) {
  ctx.save();
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(0.06, 0.48, 1.12, 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(-1.12, 0.08, 2.24, 0.4, 0.2);
  const puffs: Array<[number, number, number]> = [
    [-0.78, 0.14, 0.32],
    [-0.42, -0.1, 0.44],
    [0.04, -0.3, 0.54],
    [0.5, -0.1, 0.44],
    [0.84, 0.16, 0.3],
    [0.22, 0.18, 0.46],
    [-0.26, 0.2, 0.4],
  ];
  for (const [x, y, r] of puffs) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}
