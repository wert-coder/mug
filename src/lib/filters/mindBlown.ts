import type { FilterDef } from '../../types';
import { TAU, clamp, fillStar, randAt, rr, sparkle } from '../draw';
import { bloom } from '../fx';
import { trigger, wobble } from '../reactive';
import { drawGrain, drawHalftone, drawVignette, lightWash, linearWash } from './helpers';
import { popText } from './popText';

/* ------------------------------------------------------------------ */
/* Mind Blown — jaw-drop comic-book detonation                         */
/* ------------------------------------------------------------------ */

const INK = '#1B1438';

function easeOutBack(p: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const q = clamp(p, 0, 1);
  return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2);
}

function burstPath(ctx: CanvasRenderingContext2D, r: number, spikes: number, inner: number, rot: number) {
  ctx.beginPath();
  const n = spikes * 2;
  for (let i = 0; i < n; i++) {
    const rad = i % 2 === 0 ? r : r * inner;
    const ang = rot + (i / n) * TAU;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function comicBurst(
  ctx: CanvasRenderingContext2D,
  r: number,
  spikes: number,
  inner: number,
  rot: number,
  fill: string,
  inkW: number,
  offset = 0,
) {
  ctx.save();
  if (offset > 0) {
    ctx.save();
    ctx.translate(offset, offset * 1.1);
    burstPath(ctx, r, spikes, inner, rot);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();
  }
  burstPath(ctx, r, spikes, inner, rot);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.stroke();
  ctx.restore();
}

const mindBlown: FilterDef = {
  id: 'mind-blown',
  name: 'Mind Blown',
  category: 'wild',
  categoryLabel: 'Wild',
  description:
    'Pop-art comic panel with a detonating idea: open your mouth and a neon galaxy bursts out of the top of your head.',
  tags: ['jaw reactive', 'comic pop', 'galaxy'],
  swatch: { bg: '#FFD34D', accent: '#F0447E', ink: '#1B1438' },
  grade: { brightness: 1.04, contrast: 1.1, saturate: 1.18, sepia: 0, hueRotate: 0 },
  needsBase: true,
  gestureHint: 'open your mouth to blow minds',
  draw(ctx, scene) {
    const { W, H, t, amount: a, face } = scene;
    const tf = trigger(ctx, scene, { kind: 'jaw-drop', period: 4.0, hold: 1.35, on: 0.44, off: 0.24, dwell: 0.06 });
    const L = tf.level * a;
    const s = scene.scale;
    const fh = face ? face.faceH : Math.min(W, H) * 0.46;
    const crownX = clamp(face ? face.top.x : W * 0.5, W * 0.24, W * 0.76);
    const crownY = face ? face.top.y : H * 0.34;
    const bx = clamp(crownX, W * 0.26, W * 0.74);
    const by = clamp(crownY - fh * 0.12, H * 0.27, H * 0.38);
    const R = Math.min(fh * 0.56, Math.min(W, H) * 0.26);

    /* --------------------------- comic-book light --------------------- */
    linearWash(
      ctx,
      W,
      H,
      0.05,
      0,
      0.95,
      1,
      [
        [0, 'rgba(255,214,80,0.5)'],
        [0.52, 'rgba(255,140,110,0.28)'],
        [1, 'rgba(240,68,126,0.4)'],
      ],
      'soft-light',
      0.95 * a,
    );
    lightWash(ctx, W, H, W * 0.14, H * 0.1, Math.max(W, H) * 0.55, '255,222,120', 0.3 * a, 'screen');
    lightWash(ctx, W, H, W * 0.9, H * 0.92, Math.max(W, H) * 0.5, '255,90,150', 0.22 * a, 'screen');
    bloom(ctx, scene, 12, 0.16 * a, '#ffe6a8', 'screen');

    // Ben-Day dots, bigger in the corners where the colour is hottest.
    const dotSize = Math.max(6, Math.round(11 * Math.max(0.5, W / 1280)));
    drawHalftone(ctx, W, H, 0.2 * a, INK, dotSize, dotSize * 0.2, 'multiply');

    /* --------------------------- idle thought bubble ------------------ */
    const idle = clamp(1 - L * 4, 0, 1);
    if (idle > 0.02 && crownY > fh * 0.3) {
      const bob = Math.sin(t * 1.8) * 5 * s;
      const tx = clamp(crownX + fh * 0.15, W * 0.14, W * 0.82);
      const ty = Math.max(fh * 0.18, crownY - fh * 0.3) + bob;
      const br = Math.max(12, fh * 0.17);
      ctx.save();
      ctx.globalAlpha = a * idle;
      // Trailing thought dots up from the crown.
      ctx.fillStyle = '#FFF9EA';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.2, br * 0.09);
      const trail: Array<[number, number, number]> = [
        [crownX + fh * 0.05, crownY - fh * 0.05, br * 0.17],
        [tx - br * 0.62, ty + br * 0.78, br * 0.25],
      ];
      for (const [px, py, pr] of trail) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      // Cloud puff.
      ctx.beginPath();
      ctx.arc(tx, ty, br, 0, TAU);
      ctx.arc(tx - br * 0.62, ty + br * 0.16, br * 0.56, 0, TAU);
      ctx.arc(tx + br * 0.6, ty + br * 0.14, br * 0.54, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(tx + i * br * 0.42, ty + br * 0.05, br * 0.115, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    /* --------------------------- detonation --------------------------- */
    if (L > 0.01) {
      const grow = easeOutBack(clamp(tf.elapsed / 0.34, 0, 1));
      const scale = L * Math.min(grow, 1.08);
      const rot = t * 0.14 + tf.elapsed * 0.35;
      ctx.save();
      ctx.translate(bx, by);

      // Boom halo behind everything.
      ctx.save();
      ctx.scale(scale, scale);
      ctx.globalAlpha = L * 0.5;
      const halo = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.9);
      halo.addColorStop(0, 'rgba(255,246,200,0.95)');
      halo.addColorStop(0.45, 'rgba(255,196,80,0.45)');
      halo.addColorStop(1, 'rgba(255,120,120,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.9, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Ink action lines firing outward.
      ctx.save();
      ctx.scale(scale, scale);
      ctx.strokeStyle = INK;
      ctx.globalAlpha = L * 0.9;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.4, R * 0.045);
      const lines = 18;
      for (let i = 0; i < lines; i++) {
        const ang = -rot * 0.6 + (i / lines) * TAU + 0.12 * Math.sin(i * 3.1);
        const r0 = R * (1.24 + 0.08 * Math.sin(t * 11 + i * 1.7));
        const r1 = r0 + R * (0.14 + 0.11 * Math.abs(Math.sin(i * 2.3 + t * 2.2)));
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();

      ctx.scale(scale, scale);

      // Layered comic starbursts: yellow outer, pink inner, cyan core ring.
      comicBurst(ctx, R, 16, 0.56, rot, '#FFD23F', Math.max(2, R * 0.055), R * 0.07);
      comicBurst(ctx, R * 0.7, 13, 0.56, -rot * 1.25 + 0.2, '#FF4F87', Math.max(1.6, R * 0.045), R * 0.045);

      // Atom / galaxy core at the heart of the blast.
      const core = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.36);
      core.addColorStop(0, '#FFFFFF');
      core.addColorStop(0.38, '#9FF4FF');
      core.addColorStop(0.72, '#2FD6F0');
      core.addColorStop(1, 'rgba(27,20,56,0.92)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.36, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.6, R * 0.045);
      ctx.stroke();

      // Three elliptical orbits with travelling electrons.
      const orbitColors = ['#FFF6D8', '#FFE14D', '#FF7BA6'];
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate(rot * 0.9 + (k * Math.PI) / 3 + 0.35);
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.1, R * 0.028);
        ctx.beginPath();
        ctx.ellipse(0, 0, R * 0.92, R * 0.34, 0, 0, TAU);
        ctx.stroke();
        const ang = t * 3.4 + k * 2.1 + tf.elapsed * 2.6;
        const ex = Math.cos(ang) * R * 0.92;
        const ey = Math.sin(ang) * R * 0.34;
        ctx.fillStyle = orbitColors[k];
        ctx.beginPath();
        ctx.arc(ex, ey, R * 0.085, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Bright four-point twinkles tucked inside the burst.
      for (let i = 0; i < 7; i++) {
        const ang = randAt(31, i) * TAU + rot * 0.4;
        const rr2 = R * (0.48 + randAt(37, i) * 0.44);
        const tw = 0.55 + 0.45 * Math.sin(t * 6.4 + i * 1.9);
        ctx.save();
        ctx.globalAlpha = L * tw;
        sparkle(ctx, Math.cos(ang) * rr2, Math.sin(ang) * rr2, R * (0.06 + 0.05 * randAt(41, i)), '#FFFBE8', i + t * 0.4);
        ctx.restore();
      }

      // Shedding stars and planets looping out of the crown.
      for (let i = 0; i < 12; i++) {
        const p = (((tf.elapsed * (0.7 + randAt(43, i) * 0.5) + randAt(47, i)) % 1) + 1) % 1;
        const ang = -Math.PI / 2 + (randAt(53, i) - 0.5) * 2.6;
        const dist = R * (0.9 + p * 1.15);
        const px = Math.cos(ang) * dist + wobble(t, i + 2) * R * 0.05;
        const py = Math.sin(ang) * dist * 0.85 + p * p * R * 0.35;
        const size = R * (0.07 + randAt(59, i) * 0.05) * (1 - p * 0.45);
        const fade = clamp(p * 8, 0, 1) * clamp((1 - p) * 2, 0, 1);
        ctx.save();
        ctx.globalAlpha = L * fade;
        if (i % 3 === 0) fillStar(ctx, px, py, size, size * 0.45, '#FFF7D6', 5, p * 3 + i);
        else if (i % 3 === 1) {
          ctx.fillStyle = i % 2 === 0 ? '#FFE14D' : '#FF7BA6';
          ctx.strokeStyle = INK;
          ctx.lineWidth = Math.max(1, size * 0.3);
          ctx.beginPath();
          ctx.arc(px, py, size * 0.8, 0, TAU);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = '#9FF4FF';
          ctx.strokeStyle = INK;
          ctx.lineWidth = Math.max(1, size * 0.26);
          ctx.beginPath();
          ctx.arc(px, py, size * 0.55, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();

      /* --------------------------- caption banner --------------------- */
      // Comic title banner: pinned across the top in the stage, along the
      // bottom on small deck thumbnails so the number badge never covers it.
      const bannerX = W * 0.5;
      const bannerY = W < 500 ? H * 0.885 : H * 0.115;
      const maxByWidth = (W * 0.92) / 8.6;
      const fontSize = Math.min(clamp(fh * 0.2, W * 0.085, H * 0.13), maxByWidth);
      const pop = easeOutBack(clamp(tf.elapsed / 0.26, 0, 1));
      const bscale = L * (0.5 + 0.5 * clamp(pop, 0, 1.1));
      const bw = fontSize * 8.6;
      const bh = fontSize * 1.62;
      const tilt = -0.045 + wobble(t, 7) * 0.008;
      ctx.save();
      ctx.translate(bannerX, bannerY);
      ctx.rotate(tilt);
      ctx.scale(bscale, bscale);
      // Ink drop shadow + yellow box.
      ctx.fillStyle = INK;
      rr(ctx, -bw / 2 + fontSize * 0.09, -bh / 2 + fontSize * 0.1, bw, bh, bh * 0.26);
      ctx.fill();
      ctx.fillStyle = '#FFD23F';
      rr(ctx, -bw / 2, -bh / 2, bw, bh, bh * 0.26);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2, fontSize * 0.075);
      ctx.stroke();
      // Corner speed marks.
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.4, fontSize * 0.055);
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const x0 = (bw / 2 - fontSize * 0.55) * side;
        const len = fontSize * 0.42;
        ctx.beginPath();
        ctx.moveTo(x0, -len * 0.5);
        ctx.lineTo(x0 + len * 0.42 * side, 0);
        ctx.lineTo(x0, len * 0.5);
        ctx.stroke();
      }
      ctx.restore();
      // Unrotated box but rotated text: reuse transform by drawing text inside the same frame.
      ctx.save();
      ctx.translate(bannerX, bannerY);
      ctx.rotate(tilt);
      ctx.scale(bscale, bscale);
      popText(ctx, 'MIND BLOWN!', 0, fontSize * 0.03, fontSize, {
        fill: INK,
        weight: 800,
        spacing: 0.02,
        alpha: a,
      });
      ctx.restore();
    }

    /* --------------------------- comic panel frame -------------------- */
    const inset = Math.min(W, H) * 0.022;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, inset * 1.05);
    rr(ctx, inset, inset, W - inset * 2, H - inset * 2, inset * 1.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,216,0.72)';
    ctx.lineWidth = Math.max(1, inset * 0.22);
    rr(ctx, inset * 1.75, inset * 1.75, W - inset * 3.5, H - inset * 3.5, inset * 0.8);
    ctx.stroke();
    ctx.restore();

    drawVignette(ctx, W, H, '40,18,60', 0.24 * a, 0.5, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.08 * a);
  },
};

export { mindBlown };
