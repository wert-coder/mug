import type { FilterDef } from '../../types';
import { TAU, clamp, makeCanvas, randAt, sparkle } from '../draw';
import { bloom } from '../fx';
import { drawGrain, drawVignette, linearWash, lightWash } from './helpers';

/* ------------------------------------------------------------------ */
/* Ripple Room — sunlit pool water bends the frame                     */
/* ------------------------------------------------------------------ */

interface Warp {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
}

let warp: Warp | null = null;

function getWarp(W: number, H: number): Warp | null {
  if (!warp || warp.w !== W || warp.h !== H) {
    const canvas = makeCanvas(W, H);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    warp = { canvas, ctx, w: W, h: H };
  }
  return warp;
}

/** Horizontal strips sliding sideways; edge gaps get a stretched edge sliver. */
function slipRows(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  W: number,
  H: number,
  strips: number,
  offsetAt: (y: number) => number,
) {
  for (let i = 0; i < strips; i++) {
    const y0 = Math.floor((i * H) / strips);
    const y1 = Math.floor(((i + 1) * H) / strips);
    const h = y1 - y0;
    if (h <= 0) continue;
    const dx = offsetAt(y0 + h / 2);
    if (Math.abs(dx) < 0.05) {
      ctx.drawImage(src, 0, y0, W, h, 0, y0, W, h);
      continue;
    }
    ctx.drawImage(src, 0, y0, W, h, dx, y0, W, h);
    if (dx > 0) {
      ctx.drawImage(src, 0, y0, 1, h, 0, y0, Math.ceil(dx) + 1, h);
    } else {
      const gap = Math.ceil(-dx) + 1;
      ctx.drawImage(src, W - 1, y0, 1, h, W - gap, y0, gap, h);
    }
  }
}

/** Vertical strips sliding up/down, same edge treatment. */
function slipCols(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  W: number,
  H: number,
  strips: number,
  offsetAt: (x: number) => number,
) {
  for (let i = 0; i < strips; i++) {
    const x0 = Math.floor((i * W) / strips);
    const x1 = Math.floor(((i + 1) * W) / strips);
    const w = x1 - x0;
    if (w <= 0) continue;
    const dy = offsetAt(x0 + w / 2);
    if (Math.abs(dy) < 0.05) {
      ctx.drawImage(src, x0, 0, w, H, x0, 0, w, H);
      continue;
    }
    ctx.drawImage(src, x0, 0, w, H, x0, dy, w, H);
    if (dy > 0) {
      ctx.drawImage(src, x0, 0, w, 1, x0, 0, w, Math.ceil(dy) + 1);
    } else {
      const gap = Math.ceil(-dy) + 1;
      ctx.drawImage(src, x0, H - 1, w, 1, x0, H - gap, w, gap);
    }
  }
}

/** Drifting caustic light web: a family of wavy, glowing lines. */
function causticFamily(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  s: number,
  rot: number,
  phase: number,
  alpha: number,
  color: string,
) {
  const span = Math.hypot(W, H) * 1.15;
  const gap = Math.max(W, H) * 0.118;
  const lines = Math.ceil((span * 2) / gap) + 1;
  const step = Math.max(14, W * 0.024);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(rot);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14 * s;
  for (let j = 0; j < lines; j++) {
    const base = -span + j * gap + Math.sin(t * 0.62 + j * 1.31 + phase) * gap * 0.2;
    ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(j * 1.9 + phase + t * 0.5) ** 2);
    ctx.lineWidth = (2.1 + 1.5 * (0.5 + 0.5 * Math.sin(j * 2.3 + phase))) * s;
    ctx.beginPath();
    for (let x = -span; x <= span; x += step) {
      const k = x / Math.max(W, H);
      const y =
        base +
        Math.sin(k * TAU * 1.35 + t * 1.05 + j * 0.74 + phase) * gap * 0.42 +
        Math.sin(k * TAU * 3.1 - t * 1.5 + j * 0.38) * gap * 0.13;
      if (x === -span) ctx.moveTo(x * 0.88, y);
      else ctx.lineTo(x * 0.88, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

const rippleRoom: FilterDef = {
  id: 'ripple-room',
  name: 'Ripple Room',
  category: 'wild',
  categoryLabel: 'Wild',
  description: 'Sunlit pool water bends the whole frame under drifting caustic light webs and rising bubbles.',
  tags: ['pool', 'water', 'caustics'],
  swatch: { bg: '#7FE0EA', accent: '#0E5E7A', ink: '#062634' },
  grade: { brightness: 1.04, contrast: 1.09, saturate: 1.16, sepia: 0.0, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, scale: s, amount: a } = scene;
    const base = scene.base;
    const wa = getWarp(W, H);

    if (base && wa) {
      const amp = a;
      // Pass 1 — horizontal strips drift on a slow swell.
      slipRows(wa.ctx, base, W, H, 48, (y) => {
        const v = y / H;
        return (
          s *
          amp *
          (7.5 * Math.sin(v * TAU * 1.35 + t * 1.9) + 3.2 * Math.sin(v * TAU * 3.2 - t * 1.3 + 1.1))
        );
      });
      // Pass 2 — vertical strips add crossing motion, drawn fresh over the frame.
      slipCols(ctx, wa.canvas, W, H, 64, (x) => {
        const u = x / W;
        return (
          s *
          amp *
          (6.2 * Math.sin(u * TAU * 1.2 + t * 2.15 + 0.6) + 2.6 * Math.sin(u * TAU * 2.8 - t * 1.45))
        );
      });
    }

    // Cool pool light pushed through the frame.
    linearWash(
      ctx,
      W,
      H,
      0.05,
      0,
      0.9,
      1,
      [
        [0, 'rgba(140,236,255,0.46)'],
        [0.48, 'rgba(46,150,190,0.2)'],
        [1, 'rgba(6,34,66,0.52)'],
      ],
      'soft-light',
      0.85 * a,
    );
    lightWash(ctx, W, H, W * 0.18, H * 0.08, Math.max(W, H) * 0.62, '170,238,255', 0.2 * a, 'screen');
    bloom(ctx, scene, 12, 0.16 * a, '#9fe6ff', 'screen');

    // Caustic web: two crossing line families drifting in opposite directions.
    causticFamily(ctx, W, H, t, s, -0.52, 0.4, 0.34 * a, 'rgba(196,246,255,1)');
    causticFamily(ctx, W, H, t, s, 0.66, 2.7, 0.26 * a, 'rgba(170,236,255,1)');

    // Rising bubbles.
    ctx.save();
    for (let i = 0; i < 13; i++) {
      const speed = 0.045 + randAt(11, i) * 0.065;
      const prog = (t * speed + randAt(17, i)) % 1;
      const x = W * (0.07 + randAt(23, i) * 0.86) + Math.sin(t * 1.6 + i * 2.1) * 14 * s;
      const y = H * (1.08 - prog * 1.16);
      const r = (4.5 + randAt(29, i) * 11) * s * (0.7 + 0.5 * Math.sin(prog * Math.PI));
      const alpha = clamp(Math.min(prog * 8, (1 - prog) * 5), 0, 1) * a;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = 'rgba(196,242,255,0.16)';
      ctx.fill();
      ctx.lineWidth = Math.max(1, 1.5 * s);
      ctx.strokeStyle = 'rgba(228,250,255,0.82)';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.2, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill();
    }
    ctx.restore();

    // A few sun glints skittering across the surface.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.5 + i * 0.31) + i * 1.7));
      const gx = W * (0.14 + randAt(41, i) * 0.74);
      const gy = H * (0.12 + randAt(43, i) * 0.7);
      ctx.globalAlpha = 0.62 * tw * a;
      sparkle(ctx, gx, gy, (9 + randAt(47, i) * 12) * s * (0.6 + 0.4 * tw), '#f2fdff', 0.2 + i);
    }
    ctx.restore();

    drawVignette(ctx, W, H, '4,26,44', 0.3 * a, 0.5, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.06 * a);
  },
};

export { rippleRoom };
