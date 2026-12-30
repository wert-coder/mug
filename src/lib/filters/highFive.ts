import type { FilterDef } from '../../types';
import { TAU, clamp, fillStar, randAt, rr, sparkle } from '../draw';
import { bloom } from '../fx';
import { trigger, wobble } from '../reactive';
import { drawGrain, drawScanlines, drawVignette, lightWash, linearWash } from './helpers';
import { popText } from './popText';

/* ------------------------------------------------------------------ */
/* High Five — open-palm neon arcade scanner                           */
/* ------------------------------------------------------------------ */

const INK = '#120A36';
const PINK = '#FF4FCB';
const CYAN = '#4FE8FF';

function easeOutBack(p: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const q = clamp(p, 0, 1);
  return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2);
}

const HAND_LINKS: Array<[number, number]> = (() => {
  const links: Array<[number, number]> = [];
  const chains = [
    [0, 1, 2, 3, 4],
    [0, 5, 6, 7, 8],
    [0, 9, 10, 11, 12],
    [0, 13, 14, 15, 16],
    [0, 17, 18, 19, 20],
    [5, 9, 13, 17],
  ];
  for (const chain of chains) {
    for (let i = 0; i < chain.length - 1; i++) links.push([chain[i], chain[i + 1]]);
  }
  return links;
})();

/** Neon scan reticle: corner brackets around a simple palm glyph. */
function drawReticle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, t: number) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  const pulse = 0.86 + 0.14 * Math.sin(t * 4.2);
  ctx.scale(pulse, pulse);
  const neon = ctx.createLinearGradient(-r, -r, r, r);
  neon.addColorStop(0, CYAN);
  neon.addColorStop(0.55, '#B48CFF');
  neon.addColorStop(1, PINK);
  ctx.strokeStyle = neon;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = r * 0.35;
  ctx.lineWidth = Math.max(1.4, r * 0.085);

  // Dashed scan square.
  ctx.save();
  ctx.setLineDash([r * 0.24, r * 0.18]);
  ctx.lineDashOffset = -t * r * 0.22;
  rr(ctx, -r, -r, r * 2, r * 2, r * 0.34);
  ctx.stroke();
  ctx.restore();

  // Solid corner brackets.
  ctx.beginPath();
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    ctx.moveTo(sx * r * 1.22, sy * (r * 1.22 - r * 0.34));
    ctx.lineTo(sx * r * 1.22, sy * r * 1.22);
    ctx.lineTo(sx * (r * 1.22 - r * 0.34), sy * r * 1.22);
  }
  ctx.stroke();

  // Palm glyph: rounded palm + four fingers + thumb.
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.beginPath();
  ctx.roundRect(-r * 0.26, -r * 0.02, r * 0.52, r * 0.44, r * 0.14);
  ctx.stroke();
  for (const [fx, fy] of [
    [-0.19, -0.36],
    [-0.065, -0.46],
    [0.065, -0.44],
    [0.19, -0.34],
  ]) {
    ctx.beginPath();
    ctx.moveTo(fx * r, -r * 0.02);
    ctx.lineTo(fx * r * 1.08, fy * r);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-r * 0.24, r * 0.16);
  ctx.lineTo(-r * 0.44, r * 0.03);
  ctx.stroke();
  ctx.restore();
}

/** Cartoon open hand in unit space (palm centre at origin, wrist toward +y). */
function cartoonHand(ctx: CanvasRenderingContext2D, hs: number, t: number) {
  const fingers: Array<[number, number, number, number]> = [
    [-0.16, 0.02, -0.21, -0.5],
    [-0.055, 0.02, -0.065, -0.62],
    [0.06, 0.02, 0.08, -0.58],
    [0.17, 0.02, 0.25, -0.44],
  ];
  const palm = { x: 0, y: 0.1, r: 0.27 };
  const thumb: [number, number, number, number] = [-0.19, 0.2, -0.5, -0.02];
  const stroke = (width: number, style: string | CanvasGradient, glow: number, glowColor: string) => {
    ctx.strokeStyle = style;
    ctx.fillStyle = style;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = glow ? glowColor : 'transparent';
    ctx.shadowBlur = glow;
    ctx.beginPath();
    for (const [x0, y0, x1, y1] of fingers) {
      ctx.moveTo(x0, y0);
      const wig = Math.sin(t * 7 + x1 * 9) * 0.022;
      ctx.lineTo(x1 + wig, y1);
    }
    ctx.moveTo(thumb[0], thumb[1]);
    ctx.lineTo(thumb[2], thumb[3]);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(palm.x, palm.y, palm.r, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
  };

  // Ink silhouette pass.
  stroke(0.215, INK, 0, INK);
  // Neon body pass.
  const grad = ctx.createLinearGradient(-0.5, -0.55, 0.35, 0.4);
  grad.addColorStop(0, CYAN);
  grad.addColorStop(0.42, '#FFF6C8');
  grad.addColorStop(0.72, PINK);
  grad.addColorStop(1, '#FF9A5C');
  stroke(0.135, grad, hs * 0.32, PINK);

  // Soft palm plate + thumb pad highlight.
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.ellipse(-0.02, 0.06, 0.15, 0.11, -0.25, 0, TAU);
  ctx.fill();
  // Arcade wrist band.
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 0.075;
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = hs * 0.22;
  ctx.beginPath();
  ctx.moveTo(-0.2, 0.36);
  ctx.lineTo(0.2, 0.36);
  ctx.stroke();
  ctx.restore();
}

function neonFrame(ctx: CanvasRenderingContext2D, W: number, H: number, a: number, t: number) {
  const inset = Math.min(W, H) * 0.022;
  const rim = ctx.createLinearGradient(0, 0, W, H);
  rim.addColorStop(0, CYAN);
  rim.addColorStop(0.35, '#9A7BFF');
  rim.addColorStop(0.7, PINK);
  rim.addColorStop(1, '#FFB35C');
  ctx.save();
  ctx.globalAlpha = a * (0.86 + 0.14 * Math.sin(t * 2.6));
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(2, inset * 0.62);
  ctx.shadowColor = PINK;
  ctx.shadowBlur = inset * 1.4;
  rr(ctx, inset, inset, W - inset * 2, H - inset * 2, inset * 1.5);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = Math.max(0.8, inset * 0.14);
  rr(ctx, inset * 1.85, inset * 1.85, W - inset * 3.7, H - inset * 3.7, inset);
  ctx.stroke();
  ctx.restore();
}

const highFive: FilterDef = {
  id: 'high-five',
  name: 'High Five',
  category: 'cool',
  categoryLabel: 'Cool',
  description:
    'A neon arcade palm scanner: raise an open hand and it slaps a glowing HI-FIVE! across the screen with a shockwave.',
  tags: ['palm reactive', 'neon', 'hand tracking'],
  swatch: { bg: '#1B1250', accent: '#FF4FCB', ink: '#E9F7FF' },
  grade: { brightness: 0.99, contrast: 1.12, saturate: 1.16, sepia: 0, hueRotate: -8 },
  needsBase: true,
  needsHands: true,
  gestureHint: 'open palm to slap a high five',
  draw(ctx, scene) {
    const { W, H, t, amount: a, face, live } = scene;
    const tf = trigger(ctx, scene, { kind: 'palm', period: 4.2, hold: 1.5, on: 0.5, off: 0.3, dwell: 0.06 });
    const L = tf.level * a;
    const fh = face ? face.faceH : Math.min(W, H) * 0.46;
    const ew = face ? face.eyeDist : fh * 0.22;
    const cx = face ? face.eyeMid.x : W * 0.5;
    const minDim = Math.min(W, H);

    /* --------------------------- indigo arcade room ------------------- */
    linearWash(
      ctx,
      W,
      H,
      0.1,
      0,
      0.9,
      1,
      [
        [0, 'rgba(112,102,236,0.95)'],
        [0.5, 'rgba(122,56,186,0.9)'],
        [1, 'rgba(24,70,160,0.95)'],
      ],
      'multiply',
      0.6 * a,
    );
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      1,
      1,
      [
        [0, 'rgba(60,200,255,0.3)'],
        [0.55, 'rgba(150,80,255,0.16)'],
        [1, 'rgba(255,70,190,0.34)'],
      ],
      'screen',
      0.85 * a,
    );
    lightWash(ctx, W, H, W * 0.12, H * 0.1, Math.max(W, H) * 0.55, '80,210,255', 0.28 * a, 'screen');
    lightWash(ctx, W, H, W * 0.9, H * 0.94, Math.max(W, H) * 0.5, '255,80,200', 0.26 * a, 'screen');
    bloom(ctx, scene, 13, 0.2 * a, '#8fd8ff', 'screen');
    drawScanlines(ctx, W, H, 0.12 * a, 4);

    /* --------------------------- where is the hand? ------------------- */
    const liveHand = live ? scene.hand : null;
    const demoSize = minDim * 0.26;
    const handSide = cx < W * 0.5 ? 1 : -1;
    const demoX = clamp(cx + handSide * Math.max(W * 0.2, ew * 3.4), W * 0.2, W * 0.8);
    const demoY = H * 0.56;

    let hx = 0;
    let hy = 0;
    let hs = 0;
    let target = false;
    if (liveHand) {
      hx = liveHand.palm.x;
      hy = liveHand.palm.y;
      hs = Math.max(liveHand.size, minDim * 0.11);
      target = true;
    } else if (!live) {
      // Demo reel and thumbnails: an illustrated hand pops up on the ghost beat.
      hx = demoX;
      hy = demoY + (1 - clamp(L, 0, 1)) * demoSize * 0.85 + Math.sin(t * 3.4) * demoSize * 0.035;
      hs = demoSize;
      target = true;
    }

    /* --------------------------- reticle ------------------------------ */
    const reticleR = minDim * 0.085;
    if (!liveHand) {
      const reticleAlpha = live ? a * (0.55 + 0.35 * Math.sin(t * 3.1)) : a * clamp(1 - L * 1.35, 0, 1) * 0.85;
      const rx = live ? (cx > W * 0.64 ? W * 0.17 : W * 0.83) : demoX;
      const ry = live ? H * 0.68 : demoY;
      drawReticle(ctx, rx, ry, reticleR, reticleAlpha, t);
    }

    /* --------------------------- impact effects ----------------------- */
    if (L > 0.01 && target) {
      // Palm aura.
      ctx.save();
      const aura = ctx.createRadialGradient(hx, hy, 0, hx, hy, hs * 1.5);
      aura.addColorStop(0, `rgba(255,120,220,${0.62 * L})`);
      aura.addColorStop(0.45, `rgba(120,160,255,${0.3 * L})`);
      aura.addColorStop(1, 'rgba(60,220,255,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(hx, hy, hs * 1.5, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Shockwave rings expanding on the beat.
      for (let k = 0; k < 3; k++) {
        const p = (((tf.elapsed * 0.95 + k / 3) % 1) + 1) % 1;
        const ringR = hs * (0.78 + p * 1.85);
        ctx.save();
        ctx.globalAlpha = L * (1 - p) * 0.85;
        ctx.strokeStyle = k % 2 === 0 ? PINK : CYAN;
        ctx.lineWidth = Math.max(1.5, hs * 0.065 * (1 - p * 0.45));
        ctx.shadowColor = k % 2 === 0 ? PINK : CYAN;
        ctx.shadowBlur = hs * 0.2;
        ctx.beginPath();
        ctx.arc(hx, hy, ringR, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }

      // Radial speed lines.
      ctx.save();
      ctx.globalAlpha = L * 0.8;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.3, hs * 0.038);
      const beams = 16;
      for (let i = 0; i < beams; i++) {
        const ang = (i / beams) * TAU + Math.sin(i * 2.7) * 0.12 + t * 0.25;
        const r0 = hs * (1.28 + 0.08 * Math.sin(t * 8 + i * 1.9));
        const r1 = r0 + hs * (0.14 + 0.14 * Math.abs(Math.sin(t * 5 + i * 2.3)));
        const beam = ctx.createLinearGradient(
          hx + Math.cos(ang) * r0,
          hy + Math.sin(ang) * r0,
          hx + Math.cos(ang) * r1,
          hy + Math.sin(ang) * r1,
        );
        beam.addColorStop(0, i % 2 === 0 ? CYAN : PINK);
        beam.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = beam;
        ctx.beginPath();
        ctx.moveTo(hx + Math.cos(ang) * r0, hy + Math.sin(ang) * r0);
        ctx.lineTo(hx + Math.cos(ang) * r1, hy + Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();

      // Bursting stars and sparks.
      for (let i = 0; i < 16; i++) {
        const p = (((tf.elapsed * (0.78 + randAt(61, i) * 0.4) + randAt(67, i)) % 1) + 1) % 1;
        const ang = (i / 16) * TAU + (randAt(71, i) - 0.5) * 0.5;
        const dist = hs * (0.72 + p * 1.35);
        const px = hx + Math.cos(ang) * dist;
        const py = hy + Math.sin(ang) * dist * 0.92;
        const size = hs * (0.1 + randAt(73, i) * 0.09) * (1 - p * 0.45);
        const fade = clamp(p * 8, 0, 1) * clamp((1 - p) * 2, 0, 1);
        const color = [PINK, CYAN, '#FFE66D', '#FFFFFF', '#B48CFF'][i % 5];
        ctx.save();
        ctx.globalAlpha = L * fade;
        ctx.shadowColor = color;
        ctx.shadowBlur = size * 0.9;
        if (i % 3 === 0) fillStar(ctx, px, py, size, size * 0.46, color, 5, p * 2.4 + i);
        else if (i % 3 === 1) sparkle(ctx, px, py, size, color, p * 2 + i);
        else {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, size * 0.48, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    /* --------------------------- the hand ----------------------------- */
    if (liveHand) {
      // True tracked hand: neon skeleton overlay so tracking reads clearly.
      const alpha = a * (0.55 + 0.45 * L);
      const pts = liveHand.pts;
      const drawSkeleton = (color: string, width: number, glow: number) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = glow;
        ctx.beginPath();
        for (const [a0, b0] of HAND_LINKS) {
          if (!pts[a0] || !pts[b0]) continue;
          ctx.moveTo(pts[a0].x, pts[a0].y);
          ctx.lineTo(pts[b0].x, pts[b0].y);
        }
        ctx.stroke();
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          if (!p) continue;
          ctx.beginPath();
          ctx.arc(p.x, p.y, hs * (i % 4 === 0 ? 0.085 : 0.058), 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      };
      drawSkeleton(INK, hs * 0.15, 0);
      drawSkeleton(L > 0.2 ? PINK : CYAN, hs * 0.075, hs * 0.24);
      ctx.save();
      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = '#FFF4D6';
      ctx.lineWidth = hs * 0.028;
      ctx.lineCap = 'round';
      ctx.shadowColor = CYAN;
      ctx.shadowBlur = hs * 0.18;
      ctx.beginPath();
      for (const [a0, b0] of HAND_LINKS) {
        if (!pts[a0] || !pts[b0]) continue;
        ctx.moveTo(pts[a0].x, pts[a0].y);
        ctx.lineTo(pts[b0].x, pts[b0].y);
      }
      ctx.stroke();
      ctx.restore();
    } else if (!live && L > 0.01) {
      // Illustrated demo hand with arcade glow.
      const tilt = handSide * (0.11 + wobble(t, 4) * 0.035);
      ctx.save();
      ctx.globalAlpha = L;
      ctx.translate(hx, hy);
      ctx.rotate(tilt);
      ctx.scale(hs, hs);
      cartoonHand(ctx, hs, t);
      ctx.restore();
    }

    /* --------------------------- HI-FIVE! sticker --------------------- */
    if (L > 0.01 && target) {
      const towardCenter = hx < W * 0.5 ? 1 : -1;
      const pop = easeOutBack(clamp(tf.elapsed / 0.26, 0, 1));
      const bscale = L * (0.5 + 0.5 * clamp(pop, 0, 1.1));
      let size = clamp(hs * 0.42, minDim * 0.06, H * 0.13);
      const pillW = 6.35;
      if (size * pillW > W * 0.92) size = (W * 0.92) / pillW;
      const bw = size * pillW;
      const bh = size * 1.7;
      const rawX = hx + towardCenter * hs * 0.9;
      const sx = clamp(rawX, bw / 2 + W * 0.035, W - bw / 2 - W * 0.035);
      // Keep clear of the stage's bottom control row (demo CTA / snap button).
      const sy = clamp(hy + hs * 0.92, bh / 2 + H * 0.05, H - bh / 2 - H * 0.105);
      const tilt = -0.06 * towardCenter + wobble(t, 9) * 0.01;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(tilt);
      ctx.scale(bscale, bscale);
      // Ink shadow + dark glass backing with neon rim.
      ctx.fillStyle = 'rgba(8,4,28,0.92)';
      rr(ctx, -bw / 2 + size * 0.08, -bh / 2 + size * 0.09, bw, bh, bh * 0.32);
      ctx.fill();
      ctx.fillStyle = 'rgba(20,12,64,0.94)';
      rr(ctx, -bw / 2, -bh / 2, bw, bh, bh * 0.32);
      ctx.fill();
      const rim = ctx.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2);
      rim.addColorStop(0, CYAN);
      rim.addColorStop(0.5, '#B48CFF');
      rim.addColorStop(1, PINK);
      ctx.strokeStyle = rim;
      ctx.lineWidth = Math.max(2, size * 0.085);
      ctx.shadowColor = PINK;
      ctx.shadowBlur = size * 0.38;
      rr(ctx, -bw / 2, -bh / 2, bw, bh, bh * 0.32);
      ctx.stroke();
      ctx.restore();

      const fill = ctx.createLinearGradient(-size * 3, 0, size * 3, 0);
      fill.addColorStop(0, '#9FF6FF');
      fill.addColorStop(0.45, '#FFFFFF');
      fill.addColorStop(0.75, '#FFD6F2');
      fill.addColorStop(1, '#FF9AD8');
      popText(ctx, 'HI-FIVE!', sx, sy + size * 0.02, size, {
        fill,
        glow: CYAN,
        glowBlur: size * 0.42,
        rot: tilt,
        weight: 800,
        spacing: 0.035,
        alpha: a,
      });
    }

    neonFrame(ctx, W, H, a, t);
    drawVignette(ctx, W, H, '8,4,34', 0.32 * a, 0.5, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.07 * a);
  },
};

export { highFive };
