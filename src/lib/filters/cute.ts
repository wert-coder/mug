import type { FilterDef } from '../../types';
import {
  TAU,
  daisy,
  drawGrain,
  drawVignette,
  heartPath,
  leaf,
  lightWash,
  linearWash,
  sparkle,
  starPath,
} from '../draw';
import { SERIF, inFace, randAt, setFont } from './helpers';

/* ------------------------------------------------------------------ */
/* Doodle Bug                                                          */
/* ------------------------------------------------------------------ */

const DOODLE_INK = '#201B1A';

const doodleBug: FilterDef = {
  id: 'doodle-bug',
  name: 'Doodle Bug',
  category: 'cute',
  categoryLabel: 'Cute',
  description: 'Marker cat ears, scribbled whiskers, and notebook-margin energy.',
  tags: ['hand-drawn', 'cat', 'doodles'],
  swatch: { bg: '#FFF2D9', accent: '#FF8FB3', ink: '#1D1B2D' },
  grade: { brightness: 1.06, contrast: 0.98, saturate: 0.94, sepia: 0.04, hueRotate: 0 },
  glow: { blur: 12, alpha: 0.12 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Paper-cream wash + soft light.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.6,
      1,
      [
        [0, 'rgba(255,245,222,0.42)'],
        [0.55, 'rgba(255,214,220,0.25)'],
        [1, 'rgba(192,222,255,0.3)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.12, H * 0.1, W * 0.66, '255,232,190', 0.24, 'screen');

    // Marker-drawn cat kit.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.97;
      inFace(ctx, scene, (c) => {
        const wiggle = Math.sin(t * 1.4) * 0.012;

        // Cat ears.
        for (const side of [-1, 1] as const) {
          c.save();
          c.scale(side, 1);
          c.rotate(wiggle * side);
          // Outer ear.
          c.beginPath();
          c.moveTo(-1.06, -1.0);
          c.quadraticCurveTo(-1.08, -1.46, -0.9, -1.76 + wiggle);
          c.quadraticCurveTo(-0.84, -1.86 + wiggle, -0.74, -1.77 + wiggle);
          c.quadraticCurveTo(-0.56, -1.52, -0.36, -1.27);
          c.closePath();
          c.fillStyle = 'rgba(252,245,232,0.94)';
          c.fill();
          c.strokeStyle = DOODLE_INK;
          c.lineWidth = 0.078;
          c.lineJoin = 'round';
          c.lineCap = 'round';
          c.stroke();
          // Inner pink ear.
          c.beginPath();
          c.moveTo(-0.94, -1.13);
          c.quadraticCurveTo(-0.92, -1.43, -0.83, -1.59 + wiggle);
          c.quadraticCurveTo(-0.76, -1.48, -0.55, -1.27);
          c.closePath();
          c.fillStyle = '#FF97B9';
          c.fill();
          c.strokeStyle = DOODLE_INK;
          c.lineWidth = 0.042;
          c.stroke();
          // Tiny fur tufts.
          c.lineWidth = 0.045;
          c.beginPath();
          c.moveTo(-0.88, -1.79 + wiggle);
          c.lineTo(-0.94, -1.94 + wiggle);
          c.moveTo(-0.8, -1.81 + wiggle);
          c.lineTo(-0.8, -1.97 + wiggle);
          c.moveTo(-0.72, -1.78 + wiggle);
          c.lineTo(-0.65, -1.92 + wiggle);
          c.stroke();
          c.restore();
        }

        // Soft scribbled blush.
        for (const side of [-1, 1]) {
          c.save();
          c.translate(side * 0.84, 0.49);
          c.rotate(-0.12 * side);
          c.fillStyle = 'rgba(255,124,160,0.24)';
          c.beginPath();
          c.ellipse(0, 0, 0.3, 0.16, 0, 0, TAU);
          c.fill();
          c.strokeStyle = 'rgba(255,92,144,0.7)';
          c.lineWidth = 0.032;
          c.lineCap = 'round';
          for (let i = -1; i <= 1; i++) {
            c.beginPath();
            c.moveTo(i * 0.11 - 0.05, 0.09);
            c.lineTo(i * 0.11 + 0.05, -0.09);
            c.stroke();
          }
          c.restore();
        }

        // Marker glasses.
        for (const side of [-1, 1]) {
          c.save();
          c.translate(side * 0.5, 0);
          c.beginPath();
          c.arc(0, 0, 0.34, 0, TAU);
          c.fillStyle = side === -1 ? 'rgba(255,190,214,0.13)' : 'rgba(164,214,255,0.13)';
          c.fill();
          c.strokeStyle = DOODLE_INK;
          c.lineWidth = 0.064;
          c.stroke();
          // Glare strokes.
          c.strokeStyle = 'rgba(255,255,255,0.8)';
          c.lineWidth = 0.038;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(-0.2, -0.12);
          c.lineTo(-0.08, -0.22);
          c.moveTo(-0.12, -0.04);
          c.lineTo(-0.04, -0.11);
          c.stroke();
          c.restore();
        }
        c.strokeStyle = DOODLE_INK;
        c.lineWidth = 0.062;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-0.165, -0.045);
        c.quadraticCurveTo(0, -0.14, 0.165, -0.045);
        c.stroke();
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(side * 0.84, -0.05);
          c.lineTo(side * 1.12, -0.13);
          c.stroke();
        }

        // Whiskers, three each side, with a little wiggle.
        c.lineWidth = 0.05;
        for (const side of [-1, 1]) {
          const wob = Math.sin(t * 1.9 + side) * 0.018;
          c.beginPath();
          c.moveTo(side * 0.86, 0.33);
          c.quadraticCurveTo(side * 1.18, 0.24 + wob, side * 1.44, 0.2 + wob);
          c.moveTo(side * 0.9, 0.45);
          c.quadraticCurveTo(side * 1.24, 0.44 - wob, side * 1.5, 0.47 - wob);
          c.moveTo(side * 0.86, 0.57);
          c.quadraticCurveTo(side * 1.16, 0.64 + wob, side * 1.4, 0.72 + wob);
          c.stroke();
          // Whisker freckles.
          c.fillStyle = DOODLE_INK;
          for (const [dx, dy] of [
            [0.68, 0.33],
            [0.74, 0.39],
            [0.67, 0.45],
          ]) {
            c.beginPath();
            c.arc(side * dx, dy, 0.024, 0, TAU);
            c.fill();
          }
        }

        // Pink cat nose.
        c.beginPath();
        c.moveTo(-0.135, 0.5);
        c.quadraticCurveTo(0, 0.462, 0.135, 0.5);
        c.quadraticCurveTo(0.125, 0.59, 0, 0.672);
        c.quadraticCurveTo(-0.125, 0.59, -0.135, 0.5);
        c.closePath();
        c.fillStyle = '#FF8FB5';
        c.fill();
        c.strokeStyle = DOODLE_INK;
        c.lineWidth = 0.055;
        c.lineJoin = 'round';
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.72)';
        c.beginPath();
        c.ellipse(-0.036, 0.525, 0.038, 0.02, -0.4, 0, TAU);
        c.fill();
      });
      ctx.restore();
    }

    // Hand-drawn floating doodles around the edges.
    const doodles: Array<{ kind: 'heart' | 'star' | 'flower'; nx: number; ny: number; size: number; color: string; rot: number }> = [
      { kind: 'heart', nx: 0.09, ny: 0.25, size: 42, color: '#FF8FB3', rot: -0.22 },
      { kind: 'star', nx: 0.905, ny: 0.3, size: 34, color: '#FFD64F', rot: 0.18 },
      { kind: 'flower', nx: 0.095, ny: 0.7, size: 36, color: '#9CCBFF', rot: 0.1 },
      { kind: 'heart', nx: 0.905, ny: 0.74, size: 36, color: '#FFC2D6', rot: 0.26 },
      { kind: 'star', nx: 0.21, ny: 0.86, size: 22, color: '#C9F26C', rot: -0.15 },
    ];
    for (const [i, d] of doodles.entries()) {
      const x = W * d.nx + Math.sin(t * 0.8 + i * 1.6) * 7 * s;
      const y = H * d.ny + Math.sin(t * 1.1 + i * 1.1) * 9 * s;
      const r = d.size * s;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(d.rot + Math.sin(t * 0.7 + i) * 0.08);
      ctx.strokeStyle = DOODLE_INK;
      ctx.lineWidth = 4.6 * s;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (d.kind === 'heart') {
        heartPath(ctx, 0, 0, r * 1.3);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.arc(-r * 0.27, -r * 0.23, r * 0.19, Math.PI * 1.05, Math.PI * 1.6);
        ctx.stroke();
      } else if (d.kind === 'star') {
        starPath(ctx, 0, 0, r, r * 0.45, 5, -Math.PI / 2);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.stroke();
      } else {
        daisy(ctx, 0, 0, r, d.color, '#FFE068', 7, 0.3, { color: DOODLE_INK, width: 4.2 * s });
      }
      ctx.restore();
    }

    // Little speech bubble.
    ctx.save();
    ctx.translate(W - 132 * s, 116 * s);
    ctx.rotate(0.025 + Math.sin(t * 1.2) * 0.01);
    ctx.fillStyle = '#FFFDF6';
    ctx.strokeStyle = DOODLE_INK;
    ctx.lineWidth = 4.2 * s;
    ctx.lineJoin = 'round';
    // Tail first.
    ctx.beginPath();
    ctx.moveTo(-22 * s, 20 * s);
    ctx.lineTo(-44 * s, 44 * s);
    ctx.lineTo(2 * s, 24 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-54 * s, -26 * s, 108 * s, 50 * s, 20 * s);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18 * s, 21 * s);
    ctx.lineTo(-38 * s, 38 * s);
    ctx.strokeStyle = '#FFFDF6';
    ctx.lineWidth = 6 * s;
    ctx.stroke();
    setFont(ctx, 400, 29 * s, SERIF, 0, 'italic');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = DOODLE_INK;
    ctx.fillText('hiii!', 0, 1 * s);
    ctx.restore();

    drawVignette(ctx, W, H, '68,42,28', 0.22, 0.52, 1);
    drawGrain(ctx, W, H, t, 0.22);

    // Notebook-paper frame.
    const left = 40 * s;
    const top = 25 * s;
    const right = 25 * s;
    const bottom = 25 * s;
    const innerW = W - left - right;
    const innerH = H - top - bottom;
    const innerR = 22 * s;

    ctx.save();
    // Soft inner shadow.
    ctx.strokeStyle = 'rgba(20,12,6,0.22)';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.roundRect(left - 2 * s, top - 2 * s, innerW + 4 * s, innerH + 4 * s, innerR + 2 * s);
    ctx.stroke();

    // Cut paper frame.
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.roundRect(left, top, innerW, innerH, innerR);
    ctx.fillStyle = '#FBF4E4';
    ctx.fill('evenodd');

    // Ruled lines + margin + binder holes, clipped to the paper.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.roundRect(left, top, innerW, innerH, innerR);
    ctx.clip('evenodd');
    ctx.strokeStyle = 'rgba(104,158,214,0.52)';
    ctx.lineWidth = 1.6 * s;
    for (let y = 18 * s; y < H; y += 26 * s) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,115,132,0.72)';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(30 * s, 0);
    ctx.lineTo(30 * s, H);
    ctx.stroke();
    for (let y = 42 * s; y < H; y += 66 * s) {
      ctx.fillStyle = '#2C3255';
      ctx.beginPath();
      ctx.arc(18 * s, y, 5.6 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(200,190,170,0.85)';
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();
    }
    ctx.restore();

    // Ink rim around the viewport.
    ctx.strokeStyle = 'rgba(32,27,26,0.6)';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.roundRect(left, top, innerW, innerH, innerR);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Bear Hug                                                            */
/* ------------------------------------------------------------------ */

const HEART_COLORS = ['#FF7E97', '#FFB4C6', '#FFF0F3', '#F25776'];

const bearHug: FilterDef = {
  id: 'bear-hug',
  name: 'Bear Hug',
  category: 'cute',
  categoryLabel: 'Cute',
  description: 'Fuzzy ears, a button nose, and an unreasonable amount of hearts.',
  tags: ['cozy', 'bear', 'hearts'],
  swatch: { bg: '#F4CFAE', accent: '#F58AA0', ink: '#55301C' },
  grade: { brightness: 1.07, contrast: 0.96, saturate: 1.09, sepia: 0.06, hueRotate: 2 },
  glow: { blur: 16, alpha: 0.2 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Warm milky wash.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.7,
      1,
      [
        [0, 'rgba(255,221,186,0.55)'],
        [0.5, 'rgba(255,192,204,0.34)'],
        [1, 'rgba(255,170,196,0.4)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.82, H * 0.12, W * 0.72, '255,224,190', 0.34, 'screen');
    lightWash(ctx, W, H, W * 0.12, H * 0.9, W * 0.6, '255,184,210', 0.22, 'screen');
    if (face) {
      lightWash(ctx, W, H, face.eyeMid.x, face.eyeMid.y - face.eyeDist * 0.4, face.eyeDist * 5, '255,244,228', 0.25, 'screen');
    }

    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.98;
      inFace(ctx, scene, (c) => {
        const twitch = Math.sin(t * 1.3) * 0.012;

        // Fluffy ears.
        for (const side of [-1, 1] as const) {
          c.save();
          c.translate(side * 0.97, -1.2 + twitch * side);
          c.rotate(side * 0.12 + Math.sin(t * 0.9 + side) * 0.015);
          // Fluffy scallops around the top.
          c.fillStyle = '#8E5936';
          for (let i = 0; i < 13; i++) {
            const ang = (i / 13) * TAU;
            const rr = 0.44 + (i % 2 === 0 ? 0.055 : 0.0);
            c.beginPath();
            c.arc(Math.cos(ang) * rr, Math.sin(ang) * rr, 0.13, 0, TAU);
            c.fill();
          }
          const fur = c.createRadialGradient(-0.12, -0.16, 0.04, 0, 0, 0.5);
          fur.addColorStop(0, '#B57A4D');
          fur.addColorStop(0.62, '#935D38');
          fur.addColorStop(1, '#744627');
          c.fillStyle = fur;
          c.beginPath();
          c.arc(0, 0, 0.45, 0, TAU);
          c.fill();
          c.strokeStyle = 'rgba(64,34,16,0.36)';
          c.lineWidth = 0.028;
          c.stroke();
          const inner = c.createRadialGradient(0, -0.04, 0.02, 0, 0, 0.28);
          inner.addColorStop(0, '#F8D8B7');
          inner.addColorStop(1, '#D89D76');
          c.fillStyle = inner;
          c.beginPath();
          c.arc(0, 0.01, 0.255, 0, TAU);
          c.fill();
          c.strokeStyle = 'rgba(88,50,28,0.38)';
          c.lineWidth = 0.025;
          c.stroke();
          c.strokeStyle = 'rgba(255,255,255,0.2)';
          c.lineWidth = 0.04;
          c.lineCap = 'round';
          c.beginPath();
          c.arc(0, 0, 0.34, Math.PI * 1.08, Math.PI * 1.5);
          c.stroke();
          c.restore();
        }

        // Rosy cheeks.
        for (const side of [-1, 1]) {
          const g = c.createRadialGradient(side * 0.88, 0.37, 0.02, side * 0.88, 0.37, 0.36);
          g.addColorStop(0, 'rgba(255,118,134,0.45)');
          g.addColorStop(1, 'rgba(255,118,134,0)');
          c.fillStyle = g;
          c.fillRect(side * 0.88 - 0.4, -0.05, 0.8, 0.85);
        }

        // Soft muzzle.
        const muzzle = c.createRadialGradient(0, 0.44, 0.04, 0, 0.6, 0.7);
        muzzle.addColorStop(0, '#FFF9EF');
        muzzle.addColorStop(0.7, '#F6DFC4');
        muzzle.addColorStop(1, '#ECCDAA');
        c.save();
        c.shadowColor = 'rgba(73,37,18,0.33)';
        c.shadowBlur = 16 * s;
        c.shadowOffsetY = 4 * s;
        c.fillStyle = muzzle;
        c.beginPath();
        c.ellipse(0, 0.58, 0.62, 0.43, 0, 0, TAU);
        c.fill();
        c.restore();
        c.strokeStyle = 'rgba(104,62,34,0.26)';
        c.lineWidth = 0.022;
        c.stroke();

        // Muzzle freckles.
        c.fillStyle = 'rgba(142,94,60,0.58)';
        for (const [fx, fy] of [
          [-0.31, 0.48],
          [-0.39, 0.55],
          [-0.27, 0.61],
          [0.31, 0.48],
          [0.39, 0.55],
          [0.27, 0.61],
        ]) {
          c.beginPath();
          c.arc(fx, fy, 0.019, 0, TAU);
          c.fill();
        }

        // Bear nose.
        c.save();
        c.shadowColor = 'rgba(30,14,6,0.35)';
        c.shadowBlur = 8 * s;
        c.shadowOffsetY = 2 * s;
        c.beginPath();
        c.moveTo(-0.17, 0.39);
        c.quadraticCurveTo(0, 0.335, 0.17, 0.39);
        c.quadraticCurveTo(0.19, 0.47, 0.095, 0.525);
        c.quadraticCurveTo(0, 0.585, -0.095, 0.525);
        c.quadraticCurveTo(-0.19, 0.47, -0.17, 0.39);
        c.closePath();
        const nose = c.createLinearGradient(0, 0.34, 0, 0.58);
        nose.addColorStop(0, '#543221');
        nose.addColorStop(1, '#28150E');
        c.fillStyle = nose;
        c.fill();
        c.restore();
        c.fillStyle = 'rgba(255,255,255,0.5)';
        c.beginPath();
        c.ellipse(-0.06, 0.412, 0.052, 0.028, -0.35, 0, TAU);
        c.fill();

        // Little smile.
        c.save();
        c.strokeStyle = '#3B2013';
        c.lineWidth = 0.052;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(0, 0.56);
        c.lineTo(0, 0.632);
        c.moveTo(0, 0.632);
        c.quadraticCurveTo(-0.085, 0.775, -0.26, 0.668);
        c.moveTo(0, 0.632);
        c.quadraticCurveTo(0.085, 0.775, 0.26, 0.668);
        c.stroke();
        // Tongue.
        c.fillStyle = '#F58DA0';
        c.beginPath();
        c.ellipse(0, 0.72, 0.088, 0.052, 0, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(59,32,19,0.6)';
        c.lineWidth = 0.022;
        c.stroke();
        c.strokeStyle = 'rgba(255,215,220,0.7)';
        c.lineWidth = 0.018;
        c.beginPath();
        c.moveTo(0, 0.7);
        c.lineTo(0, 0.74);
        c.stroke();
        c.restore();

        // Strawberry clip (left).
        c.save();
        c.translate(-0.72, -1.56);
        c.rotate(-0.32 + Math.sin(t * 1.1) * 0.03);
        c.beginPath();
        c.moveTo(0, -0.1);
        c.bezierCurveTo(0.18, -0.15, 0.21, 0.08, 0, 0.23);
        c.bezierCurveTo(-0.21, 0.08, -0.18, -0.15, 0, -0.1);
        c.closePath();
        c.fillStyle = '#F25A61';
        c.fill();
        c.strokeStyle = 'rgba(80,26,26,0.65)';
        c.lineWidth = 0.024;
        c.stroke();
        c.fillStyle = '#FFE58E';
        for (const [sx, sy] of [
          [-0.06, 0.01],
          [0.05, 0.02],
          [0, 0.1],
          [-0.07, 0.1],
          [0.07, 0.11],
        ]) {
          c.beginPath();
          c.ellipse(sx, sy, 0.013, 0.021, 0.2, 0, TAU);
          c.fill();
        }
        for (const [ang, color] of [
          [-2.5, '#5FB761'],
          [-1.57, '#73C96E'],
          [-0.65, '#5FB761'],
        ] as Array<[number, string]>) {
          leaf(c, 0, -0.09, 0.12, 0.04, ang, color);
        }
        c.restore();

        // Tiny daisy clip (right).
        daisy(c, 0.72, -1.56, 0.135, '#FFF8EC', '#FFD24D', 8, 0.3, {
          color: 'rgba(80,45,24,0.45)',
          width: 0.016,
        });
      });
      ctx.restore();
    }

    // Rising, looping hearts around the edges.
    for (let i = 0; i < 12; i++) {
      const isRight = i % 2 === 0;
      const bandX = isRight
        ? 0.72 + randAt(21.7, i) * 0.22
        : 0.06 + randAt(21.7, i + 9) * 0.22;
      const speed = 0.055 + randAt(4.3, i) * 0.045;
      const progress = (t * speed + randAt(7.7, i)) % 1;
      const x = W * bandX + Math.sin(t * 0.7 + i * 1.8) * 18 * s;
      const y = H * (0.9 - progress * 0.76);
      const size = (16 + randAt(3.3, i) * 24) * s;
      const fade = Math.pow(Math.sin(progress * Math.PI), 0.55);
      ctx.save();
      ctx.globalAlpha = a * fade * 0.92;
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * 0.8 + i * 1.3) * 0.32);
      heartPath(ctx, 0, 0, size);
      ctx.fillStyle = HEART_COLORS[i % HEART_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(107,60,36,0.45)';
      ctx.lineWidth = Math.max(1.2, 2 * s);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-size * 0.22, -size * 0.2, size * 0.1, size * 0.06, -0.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Cream twinkles.
    const spots: Array<[number, number, number]> = [
      [0.2, 0.14, 10],
      [0.82, 0.18, 8],
      [0.13, 0.82, 8],
      [0.9, 0.86, 10],
      [0.3, 0.78, 6],
      [0.73, 0.68, 6],
    ];
    spots.forEach(([nx, ny, size], i) => {
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + i * 1.4));
      ctx.save();
      ctx.globalAlpha = a * pulse;
      ctx.fillStyle = '#FFF5E6';
      sparkle(ctx, W * nx, H * ny, size * s, '#FFF5E6', 0.3 + i * 0.25);
      ctx.restore();
    });

    drawVignette(ctx, W, H, '74,38,22', 0.26, 0.5, 1);
    drawGrain(ctx, W, H, t, 0.14, 'soft-light');

    // Soft pink border + dotted lace.
    ctx.save();
    ctx.globalAlpha = a * 0.93;
    ctx.strokeStyle = '#FFB2C4';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.roundRect(12 * s, 12 * s, W - 24 * s, H - 24 * s, 34 * s);
    ctx.stroke();
    ctx.strokeStyle = '#FFF8F0';
    ctx.lineWidth = 7.5 * s;
    ctx.lineCap = 'round';
    ctx.setLineDash([0.01, 18 * s]);
    ctx.beginPath();
    ctx.roundRect(22 * s, 22 * s, W - 44 * s, H - 44 * s, 27 * s);
    ctx.stroke();
    ctx.restore();

    // Stitched tag at bottom right.
    ctx.save();
    ctx.globalAlpha = a * 0.96;
    ctx.translate(W - 44 * s, H - 56 * s);
    ctx.rotate(-0.018);
    setFont(ctx, 400, 28 * s, SERIF, 0, 'italic');
    const label = 'bear hugs only';
    const tw = ctx.measureText(label).width;
    const pw = tw + 46 * s;
    const ph = 48 * s;
    ctx.fillStyle = 'rgba(255,248,238,0.94)';
    ctx.strokeStyle = '#6B4028';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.roundRect(-pw, -ph / 2, pw, ph, 18 * s);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([5 * s, 5 * s]);
    ctx.strokeStyle = 'rgba(107,64,40,0.36)';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.roundRect(-pw + 6 * s, -ph / 2 + 6 * s, pw - 12 * s, ph - 12 * s, 13 * s);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#6B4028';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, -18 * s, 2 * s);
    ctx.fillStyle = '#F25A76';
    heartPath(ctx, -pw + 19 * s, 0, 13 * s);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  },
};

export const CUTE_FILTERS: FilterDef[] = [doodleBug, bearHug];
