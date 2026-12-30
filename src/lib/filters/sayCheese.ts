import type { FilterDef } from '../../types';
import { TAU, clamp, fillHeart, fillStar, randAt, rr, smooth, sparkle } from '../draw';
import { bloom } from '../fx';
import { trigger } from '../reactive';
import { drawGrain, drawVignette, lightWash, linearWash } from './helpers';
import { popText } from './popText';

/* ------------------------------------------------------------------ */
/* Say Cheese — smile-triggered photo-booth flash                      */
/* ------------------------------------------------------------------ */

function easeOutBack(p: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const q = clamp(p, 0, 1);
  return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2);
}

const CONFETTI_COLORS = ['#FF5E86', '#FF9A6C', '#FFD34D', '#FFB3D1', '#C9A7FF', '#FFF8EC'];

const sayCheese: FilterDef = {
  id: 'say-cheese',
  name: 'Say Cheese',
  category: 'cute',
  categoryLabel: 'Cute',
  description:
    'A sunny photo-booth print that pops a flash, a swirl of hearts and a big CHEESE! the moment you smile.',
  tags: ['smile reactive', 'hearts', 'photo booth'],
  swatch: { bg: '#FFE27A', accent: '#FF6B8B', ink: '#3A1E28' },
  grade: { brightness: 1.05, contrast: 1.02, saturate: 1.1, sepia: 0.03, hueRotate: 0 },
  needsBase: true,
  gestureHint: 'smile to pop the flash',
  draw(ctx, scene) {
    const { W, H, t, amount: a, face } = scene;
    const tf = trigger(ctx, scene, { kind: 'smile', period: 4.4, hold: 1.5, on: 0.42, off: 0.24, dwell: 0.06 });
    const L = tf.level * a;
    const cx = face ? face.eyeMid.x : W * 0.5;
    const cy = face ? face.eyeMid.y : H * 0.44;
    const fh = face ? face.faceH : Math.min(W, H) * 0.46;
    const ew = face ? face.eyeDist : fh * 0.22;
    const s = scene.scale;

    /* --------------------------- warm booth light --------------------- */
    linearWash(
      ctx,
      W,
      H,
      0.08,
      0,
      0.94,
      1,
      [
        [0, 'rgba(255,214,120,0.42)'],
        [0.5, 'rgba(255,158,166,0.2)'],
        [1, 'rgba(255,120,170,0.36)'],
      ],
      'soft-light',
      0.9 * a,
    );
    lightWash(ctx, W, H, W * 0.12, H * 0.08, Math.max(W, H) * 0.5, '255,226,160', 0.3 * a, 'screen');
    lightWash(ctx, W, H, W * 0.92, H * 0.96, Math.max(W, H) * 0.55, '255,150,190', 0.26 * a, 'screen');
    bloom(ctx, scene, 14, 0.18 * a, '#ffe4c4', 'screen');

    /* --------------------------- drifting doodles --------------------- */
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const dx = W * (0.07 + randAt(2, i) * 0.86);
      const dy = ((H * (0.1 + randAt(4, i) * 0.82) + Math.sin(t * 0.7 + i * 1.9) * 16 * s) % H + H) % H;
      const size = ew * (0.11 + randAt(6, i) * 0.1);
      const tw = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.3);
      ctx.globalAlpha = a * (0.22 + 0.3 * tw);
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      if (i % 3 === 0) fillHeart(ctx, dx, dy, size, color);
      else if (i % 3 === 1) fillStar(ctx, dx, dy, size, size * 0.45, color, 5, t * 0.3 + i);
      else sparkle(ctx, dx, dy, size * 0.85, color, i + t * 0.2);
    }
    ctx.restore();

    /* --------------------------- smile burst -------------------------- */
    if (L > 0.01) {
      // Revolving sunburst fanning out from behind the face.
      const rays = 18;
      const rot = t * 0.16 + tf.elapsed * 0.32;
      const inner = ew * 1.25;
      const outer = Math.hypot(W, H) * 1.05;
      ctx.save();
      ctx.globalAlpha = L;
      for (let i = 0; i < rays; i++) {
        const a0 = rot + (i / rays) * TAU;
        const a1 = a0 + (TAU / rays) * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a0) * inner, cy + Math.sin(a0) * inner);
        ctx.lineTo(cx + Math.cos(a0) * outer, cy + Math.sin(a0) * outer);
        ctx.lineTo(cx + Math.cos(a1) * outer, cy + Math.sin(a1) * outer);
        ctx.lineTo(cx + Math.cos(a1) * inner, cy + Math.sin(a1) * inner);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,247,228,0.3)' : 'rgba(255,128,150,0.24)';
        ctx.fill();
      }
      ctx.restore();

      // Pulsing halo rings around the head.
      ctx.save();
      ctx.globalAlpha = L * 0.6;
      ctx.strokeStyle = 'rgba(255,250,236,0.85)';
      ctx.lineWidth = Math.max(1.5, ew * 0.06);
      const ringR = ew * (2.05 + 0.18 * Math.sin(t * 5.2 + tf.elapsed * 3));
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = L * 0.32;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR * 1.34, 0, TAU);
      ctx.stroke();
      ctx.restore();

      // Hearts, stars and sparkles spiralling out and floating up.
      const count = 26;
      for (let i = 0; i < count; i++) {
        const speed = 0.62 + randAt(11, i) * 0.42;
        const p = (((tf.elapsed * speed + randAt(13, i)) % 1) + 1) % 1;
        const angle = (i / count) * TAU + (randAt(17, i) - 0.5) * 0.5 + tf.elapsed * 0.22;
        const reach = ew * (1.05 + randAt(19, i) * 2.5);
        const dist = ew * 0.95 + (reach - ew * 0.95) * smooth(clamp(p * 2.2, 0, 1));
        const px = cx + Math.cos(angle) * dist + Math.sin(t * 4.4 + i * 1.7) * ew * 0.12;
        const py =
          cy + Math.sin(angle) * dist * 0.88 - p * p * ew * 0.9 + Math.cos(t * 3.8 + i) * ew * 0.08;
        const fade = clamp(p * 9, 0, 1) * clamp((1 - p) * 1.9, 0, 1);
        const size = ew * (0.17 + randAt(23, i) * 0.14) * (1 - p * 0.32);
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        ctx.save();
        ctx.globalAlpha = L * fade * 0.95;
        if (i % 4 === 0) fillHeart(ctx, px, py, size * 1.25, color);
        else if (i % 4 === 1) fillStar(ctx, px, py, size, size * 0.46, color, 5, p * 2 + i);
        else if (i % 4 === 2) sparkle(ctx, px, py, size, color, p * 1.5 + i);
        else {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, size * 0.44, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      // Die-cut CHEESE! sticker above the forehead, popping in with overshoot.
      const pop = easeOutBack(clamp(tf.elapsed / 0.24, 0, 1));
      const scale = 0.52 + 0.48 * clamp(pop, 0, 1.12);
      const topY = face ? Math.min(face.top.y, face.forehead.y - fh * 0.04) : cy - fh * 0.42;
      const plateW = 5.15;
      let baseSize = clamp(fh * 0.27, Math.min(W, H) * 0.085, H * 0.18);
      if (baseSize * plateW > W * 0.86) baseSize = (W * 0.86) / plateW;
      const size = baseSize * scale;
      const stickX = clamp(cx, baseSize * plateW * 0.5 + W * 0.03, W - baseSize * plateW * 0.5 - W * 0.03);
      // On small deck thumbnails drop the caption to the chest so the number
      // badge never covers the word; on the stage it sits above the forehead.
      const stickY =
        W < 500
          ? H * 0.73
          : clamp(topY - fh * 0.2, baseSize * 0.65 + H * 0.05, H * 0.68);
      ctx.save();
      ctx.translate(stickX, stickY);
      ctx.rotate(-0.085 + Math.sin(t * 8 + tf.elapsed * 5) * 0.018);
      // Cream backing plate so the word reads on any frame.
      ctx.save();
      ctx.globalAlpha = a * L * 0.94;
      ctx.fillStyle = '#FFF8EC';
      ctx.strokeStyle = 'rgba(58,18,32,0.82)';
      ctx.lineWidth = Math.max(1.2, size * 0.055);
      const bw = size * plateW;
      const bh = size * 1.3;
      ctx.shadowColor = 'rgba(58,18,32,0.34)';
      ctx.shadowBlur = size * 0.28;
      ctx.shadowOffsetY = size * 0.14;
      rr(ctx, -bw / 2, -bh / 2, bw, bh, bh * 0.42);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      popText(ctx, 'CHEESE!', stickX, stickY + size * 0.02, size * 0.92, {
        fill: '#FF4F7A',
        stroke: '#FFF8EC',
        strokeW: 0.035,
        rot: -0.085 + Math.sin(t * 8 + tf.elapsed * 5) * 0.018,
        weight: 800,
        spacing: 0.035,
        alpha: a * L,
      });

      // Camera flash pop on the first frames of the smile.
      if (tf.elapsed < 0.22) {
        ctx.save();
        ctx.globalAlpha = (1 - tf.elapsed / 0.22) * 0.5 * L;
        ctx.fillStyle = '#FFF9EC';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    /* --------------------------- photo print border ------------------- */
    const border = Math.max(3, Math.min(W, H) * 0.024);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#FFF6E6';
    ctx.lineWidth = border;
    rr(ctx, border / 2, border / 2, W - border, H - border, border * 1.15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,107,139,0.55)';
    ctx.lineWidth = Math.max(1, border * 0.13);
    rr(ctx, border * 0.95, border * 0.95, W - border * 1.9, H - border * 1.9, border * 0.85);
    ctx.stroke();
    ctx.restore();

    drawVignette(ctx, W, H, '120,44,60', 0.2 * a, 0.52, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.07 * a);
  },
};

export { sayCheese };
