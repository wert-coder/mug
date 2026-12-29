import type { FilterDef, RenderScene } from '../../types';
import { TAU, daisy, leaf } from '../draw';
import { baseInRect, bloom, inMappedRect } from '../fx';
import {
  MONO,
  drawGrain,
  drawVignette,
  inFace,
  lightWash,
  randAt,
  setFont,
} from './helpers';

/* ------------------------------------------------------------------ */
/* Shared props                                                        */
/* ------------------------------------------------------------------ */

function drawAviators(c: CanvasRenderingContext2D, s: number) {
  const lens = () => {
    c.beginPath();
    c.moveTo(-0.98, -0.1);
    c.quadraticCurveTo(-0.52, -0.3, -0.06, -0.1);
    c.quadraticCurveTo(-0.02, 0.14, -0.16, 0.3);
    c.quadraticCurveTo(-0.42, 0.48, -0.62, 0.42);
    c.quadraticCurveTo(-0.94, 0.32, -0.98, -0.1);
    c.closePath();
  };

  const one = () => {
    lens();
    const g = c.createLinearGradient(-0.52, -0.28, -0.52, 0.46);
    g.addColorStop(0, '#FFDE93');
    g.addColorStop(0.42, '#E6912F');
    g.addColorStop(1, '#6E3413');
    c.save();
    c.globalAlpha *= 0.9;
    c.fillStyle = g;
    c.fill();
    c.restore();
    // Diagonal glass shine.
    c.save();
    lens();
    c.clip();
    c.fillStyle = 'rgba(255,255,255,0.24)';
    c.beginPath();
    c.moveTo(-0.92, -0.36);
    c.lineTo(-0.66, -0.36);
    c.lineTo(-0.94, 0.56);
    c.lineTo(-1.2, 0.56);
    c.closePath();
    c.fill();
    c.restore();
    // Thin gold frame.
    lens();
    c.strokeStyle = '#F7CE74';
    c.lineWidth = 0.055;
    c.lineJoin = 'round';
    c.stroke();
    c.strokeStyle = `rgba(64,32,10,${0.55 * c.globalAlpha})`;
    c.lineWidth = 0.018;
    lens();
    c.stroke();
  };

  one();
  c.save();
  c.scale(-1, 1);
  one();
  c.restore();

  // Double bridge.
  c.strokeStyle = '#F0C161';
  c.lineCap = 'round';
  c.lineWidth = 0.05;
  c.beginPath();
  c.moveTo(-0.1, -0.05);
  c.quadraticCurveTo(0, -0.17, 0.1, -0.05);
  c.stroke();
  c.lineWidth = 0.036;
  c.beginPath();
  c.moveTo(-0.16, -0.17);
  c.quadraticCurveTo(0, -0.25, 0.16, -0.17);
  c.stroke();
  // Temples.
  c.lineWidth = 0.05;
  c.beginPath();
  c.moveTo(-0.98, -0.04);
  c.lineTo(-1.34, -0.09);
  c.moveTo(0.98, -0.04);
  c.lineTo(1.34, -0.09);
  c.stroke();
  void s;
}

function drawVinyl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  t: number,
  a: number,
  s: number,
) {
  ctx.save();
  ctx.globalAlpha = a;

  // Soft contact shadow.
  const shadow = ctx.createRadialGradient(cx + r * 0.08, cy + r * 0.14, r * 0.2, cx + r * 0.08, cy + r * 0.14, r * 1.32);
  shadow.addColorStop(0, 'rgba(43,24,16,0.42)');
  shadow.addColorStop(1, 'rgba(43,24,16,0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(cx + r * 0.08, cy + r * 0.14, r * 1.32, 0, TAU);
  ctx.fill();

  // Disc.
  const disc = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.34, r * 0.05, cx, cy, r * 1.05);
  disc.addColorStop(0, '#3E2D24');
  disc.addColorStop(0.4, '#1C1310');
  disc.addColorStop(0.8, '#0E0908');
  disc.addColorStop(1, '#1B1210');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();

  // Grooves.
  for (let k = 0; k < 8; k++) {
    ctx.strokeStyle = `rgba(255,224,188,${0.05 + (k % 2) * 0.025})`;
    ctx.lineWidth = Math.max(0.8, 1.15 * s);
    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.44 + k * 0.068), 0, TAU);
    ctx.stroke();
  }

  // Fixed sheen wedges.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.98, 0, TAU);
  ctx.clip();
  ctx.translate(cx, cy);
  for (const [rot, amt] of [
    [-0.62, 0.12],
    [2.52, 0.08],
  ] as Array<[number, number]>) {
    ctx.save();
    ctx.rotate(rot);
    const g = ctx.createLinearGradient(-r * 0.18, 0, r * 0.18, 0);
    g.addColorStop(0, 'rgba(255,228,192,0)');
    g.addColorStop(0.5, `rgba(255,228,192,${amt})`);
    g.addColorStop(1, 'rgba(255,228,192,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-r * 0.18, -r, r * 0.36, r * 2);
    ctx.restore();
  }
  ctx.restore();

  // Spinning label — the one asymmetric mark on the record.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((t * TAU) / 2.4);
  ctx.fillStyle = '#E2571F';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.37, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#F2B24A';
  ctx.lineWidth = Math.max(1, 2.4 * s);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#F6E7C8';
  ctx.lineWidth = r * 0.065;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.15, -0.5, 1.5);
  ctx.stroke();
  ctx.fillStyle = '#F6E7C8';
  ctx.beginPath();
  ctx.arc(-r * 0.16, -0.02, r * 0.035, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#2B1810';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.028, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Disco Nap — 1974 record sleeve                                      */
/* ------------------------------------------------------------------ */

const discoNap: FilterDef = {
  id: 'disco-nap',
  name: 'Disco Nap',
  category: 'retro',
  categoryLabel: 'Retro',
  description: 'A 1974 record sleeve: burnt orange sunburst, spinning vinyl, amber aviators.',
  tags: ['70s', 'vinyl', 'aviators'],
  swatch: { bg: '#E2571F', accent: '#F2B24A', ink: '#2B1810' },
  grade: { brightness: 1.04, contrast: 1.06, saturate: 1.14, sepia: 0.08, hueRotate: -4 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;

    // Warm print halation.
    bloom(ctx, scene, 24, 0.22 * a, '#ffb066', 'screen');

    // Two-tone sunburst printed behind the head.
    const c = face
      ? { x: face.eyeMid.x, y: face.eyeMid.y + face.eyeDist * 0.12 }
      : { x: W * 0.52, y: H * 0.46 };
    const rx0 = face ? face.eyeDist * 1.9 : Math.min(W, H) * 0.42;
    const ry0 = rx0 * 1.18;
    const R = Math.hypot(W, H) * 1.3;
    const rays = 18;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    for (let k = 0; k < rays; k++) {
      const a0 = (k / rays) * TAU - Math.PI / 2;
      const a1 = ((k + 1) / rays) * TAU - Math.PI / 2;
      ctx.globalAlpha = a * (k % 2 === 0 ? 0.62 : 0.4);
      ctx.fillStyle = k % 2 === 0 ? '#E1541C' : '#F2B24A';
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a0) * R, c.y + Math.sin(a0) * R);
      ctx.arc(c.x, c.y, R, a0, a1);
      ctx.lineTo(c.x + Math.cos(a1) * rx0, c.y + Math.sin(a1) * ry0);
      ctx.ellipse(c.x, c.y, rx0, ry0, 0, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Spinning 12" single, bottom-left.
    const vinylR = Math.min(W, H) * 0.148;
    drawVinyl(ctx, W * 0.155, H * 0.8, vinylR, t, a, s);

    // Amber aviators.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a;
      inFace(ctx, scene, (fc) => drawAviators(fc, s));
      ctx.restore();
    }

    drawVignette(ctx, W, H, '43,24,16', 0.28 * a, 0.48, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.14 * a);
  },
};

/* ------------------------------------------------------------------ */
/* Flower Power — screen-printed garden poster                         */
/* ------------------------------------------------------------------ */

function wavyRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  amp: number,
  freq: number,
  phase: number,
  steps = 110,
) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * TAU;
    const rr = outerR * (1 + amp * Math.sin(freq * th + phase));
    const x = cx + Math.cos(th) * rr;
    const y = cy + Math.sin(th) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const th = (i / steps) * TAU;
    const rr = innerR * (1 + amp * Math.sin(freq * th + phase + 0.5));
    ctx.lineTo(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr);
  }
  ctx.closePath();
}

function drawDaisyCrown(c: CanvasRenderingContext2D) {
  // Leaves tucked between the blooms.
  leaf(c, -0.92, -1.74, 0.36, 0.12, -2.35, '#3F5A2E');
  leaf(c, 0.92, -1.74, 0.36, 0.12, -0.79, '#3F5A2E');
  leaf(c, -0.3, -2.16, 0.3, 0.1, -1.95, '#557338');
  leaf(c, 0.3, -2.16, 0.3, 0.1, -1.19, '#557338');

  const count = 9;
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count;
    const th = Math.PI - f * Math.PI;
    const x = Math.cos(th) * 1.12;
    const y = -1.44 + Math.sin(th) * 0.84;
    const size = i === 4 ? 0.235 : 0.2 + (i % 2) * 0.022;
    daisy(c, x, y, size, '#F8F0DC', '#F0A72B', 11, i * 0.37);
    c.fillStyle = '#C9771B';
    c.beginPath();
    c.arc(x, y, size * 0.15, 0, TAU);
    c.fill();
  }
}

function drawRoundGlasses(c: CanvasRenderingContext2D) {
  c.save();
  c.lineCap = 'round';
  for (const side of [-1, 1] as const) {
    const gx = side * 0.52;
    const gy = 0.02;
    const gr = 0.43;
    // Tinted kaleidoscope glass: amber to rose.
    const lens = c.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr);
    lens.addColorStop(0, 'rgba(255,226,160,0.24)');
    lens.addColorStop(0.5, 'rgba(244,167,43,0.12)');
    lens.addColorStop(1, 'rgba(217,72,43,0.1)');
    c.fillStyle = lens;
    c.beginPath();
    c.arc(gx, gy, gr, 0, TAU);
    c.fill();
    // Inner kaleidoscope hairline ring.
    c.strokeStyle = 'rgba(228,184,74,0.55)';
    c.lineWidth = 0.022;
    c.beginPath();
    c.arc(gx, gy, gr * 0.8, 0, TAU);
    c.stroke();
    // Glass highlight.
    c.strokeStyle = 'rgba(255,250,232,0.72)';
    c.lineWidth = 0.034;
    c.beginPath();
    c.arc(gx, gy, gr * 0.9, Math.PI * 1.08, Math.PI * 1.4);
    c.stroke();
    // Gold frame.
    c.strokeStyle = '#D9A93A';
    c.lineWidth = 0.06;
    c.beginPath();
    c.arc(gx, gy, gr, 0, TAU);
    c.stroke();
    c.strokeStyle = 'rgba(255,236,170,0.75)';
    c.lineWidth = 0.018;
    c.beginPath();
    c.arc(gx, gy, gr - 0.036, Math.PI * 1.05, Math.PI * 1.5);
    c.stroke();
  }
  c.strokeStyle = '#D9A93A';
  c.lineWidth = 0.06;
  c.beginPath();
  c.moveTo(-0.1, -0.02);
  c.quadraticCurveTo(0, -0.16, 0.1, -0.02);
  c.moveTo(-0.95, 0.0);
  c.lineTo(-1.3, -0.04);
  c.moveTo(0.95, 0.0);
  c.lineTo(1.3, -0.04);
  c.stroke();
  c.restore();
}

const PETAL_COLORS = ['#F0A72B', '#F6D8C8', '#D9482B', '#F2C4A0', '#F0A72B', '#E983A8', '#F4EBD8', '#D9482B', '#F0A72B', '#E983A8'];

const flowerPower: FilterDef = {
  id: 'flower-power',
  name: 'Flower Power',
  category: 'retro',
  categoryLabel: 'Retro',
  description: 'Screen-printed garden poster: wavy tie-dye rings, falling petals, a daisy crown.',
  tags: ['70s', 'garden', 'daisies'],
  swatch: { bg: '#F0A72B', accent: '#6E7F3C', ink: '#2E3A17' },
  grade: { brightness: 1.04, contrast: 1.02, saturate: 1.1, sepia: 0.06, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;

    bloom(ctx, scene, 24, 0.2 * a, '#ffe1a6', 'screen');

    // Wavy tie-dye rings printed behind the head.
    const cx = face ? face.eyeMid.x : W * 0.5;
    const cy = face ? face.eyeMid.y + face.eyeDist * 0.12 : H * 0.46;
    const r0 = face ? face.eyeDist * 1.95 : Math.min(W, H) * 0.42;
    const bandW = r0 * 0.33;
    const ringColors = ['#F0A72B', '#FAEFD2', '#E07A8E', '#E88F1C', '#7C8B45'];
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const spin = -(t / 80) * TAU;
    ringColors.forEach((color, i) => {
      ctx.globalAlpha = a * 0.86;
      ctx.fillStyle = color;
      wavyRing(ctx, cx, cy, r0 + (i + 1) * bandW, r0 + i * bandW, 0.045, 9, spin + i * 0.55);
      ctx.fill();
    });
    ctx.restore();

    // Ten petals drifting down and swaying (seamless 12s loop).
    for (let i = 0; i < 10; i++) {
      const progress = ((t / 12 + randAt(21, i)) % 1 + 1) % 1;
      const x = W * (0.03 + randAt(31, i) * 0.94) + Math.sin((t / 12) * TAU + i * 1.9) * 34 * s;
      const y = -70 * s + progress * (H + 140 * s);
      const size = (1.0 + randAt(51, i) * 0.55) * 36 * s;
      const tumble = Math.sin((t / 12) * TAU + i * 1.3) * 0.55;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tumble);
      ctx.scale(1, Math.cos((t / 12) * TAU + i * 0.7) * 0.35 + 0.65);
      ctx.globalAlpha = a * 0.92;
      ctx.shadowColor = 'rgba(46,58,23,0.26)';
      ctx.shadowBlur = 7 * s;
      ctx.shadowOffsetY = 3 * s;
      // Two-lobed petal with a soft notch at the tip.
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.52);
      ctx.bezierCurveTo(size * 0.46, -size * 0.3, size * 0.5, size * 0.3, size * 0.08, size * 0.56);
      ctx.quadraticCurveTo(0, size * 0.4, -size * 0.08, size * 0.56);
      ctx.bezierCurveTo(-size * 0.5, size * 0.3, -size * 0.46, -size * 0.3, 0, -size * 0.52);
      ctx.closePath();
      ctx.fillStyle = PETAL_COLORS[i % PETAL_COLORS.length];
      ctx.fill();
      // Crease line.
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(60,36,20,0.22)';
      ctx.lineWidth = Math.max(0.8, 0.045 * size);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.32);
      ctx.quadraticCurveTo(size * 0.05, 0, 0, size * 0.34);
      ctx.stroke();
      ctx.restore();
    }

    // Daisies + kaleidoscope glasses.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a;
      inFace(ctx, scene, (fc) => {
        drawDaisyCrown(fc);
        drawRoundGlasses(fc);
      });
      ctx.restore();
    }

    drawVignette(ctx, W, H, '46,40,20', 0.2 * a, 0.5, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.22 * a);
  },
};

/* ------------------------------------------------------------------ */
/* Film Club — Kodak Gold contact frame                                */
/* ------------------------------------------------------------------ */

function drawFilmClubProps(
  ctx: CanvasRenderingContext2D,
  scene: RenderScene,
  rect: { x: number; y: number; w: number; h: number },
  k: number,
) {
  inMappedRect(ctx, scene, rect, k, 0, 0, () => {
    if (!scene.face) return;
    inFace(ctx, scene, (c) => {
      // Black beret sitting on the crown of the head, tilted a touch.
      c.save();
      c.translate(0, -0.06);
      c.rotate(-0.11);
      const path = () => {
        c.beginPath();
        c.moveTo(-1.04, -1.08);
        c.bezierCurveTo(-1.22, -1.6, -0.62, -1.94, 0.04, -1.9);
        c.bezierCurveTo(0.68, -1.86, 1.2, -1.56, 1.06, -1.1);
        c.bezierCurveTo(0.9, -0.98, 0.62, -1.03, 0.5, -1.12);
        c.bezierCurveTo(0.1, -0.94, -0.6, -0.94, -1.04, -1.08);
        c.closePath();
      };
      const g = c.createLinearGradient(-0.8, -1.9, 0.6, -1.0);
      g.addColorStop(0, '#28231C');
      g.addColorStop(0.55, '#15120E');
      g.addColorStop(1, '#0C0A08');
      path();
      c.fillStyle = g;
      c.fill();
      // Soft rim light on the upper-left curve.
      c.strokeStyle = 'rgba(255,226,180,0.22)';
      c.lineWidth = 0.05;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-0.92, -1.36);
      c.bezierCurveTo(-0.76, -1.66, -0.38, -1.82, 0.02, -1.84);
      c.stroke();
      // Headband shadow.
      c.strokeStyle = 'rgba(0,0,0,0.42)';
      c.lineWidth = 0.05;
      c.beginPath();
      c.moveTo(-0.98, -1.06);
      c.quadraticCurveTo(-0.1, -0.9, 0.96, -1.08);
      c.stroke();
      // Little stalk.
      c.fillStyle = '#1A1612';
      c.beginPath();
      c.ellipse(0.08, -1.9, 0.05, 0.08, 0.2, 0, TAU);
      c.fill();
      c.restore();
    });
  });
}

const filmClub: FilterDef = {
  id: 'film-club',
  name: 'Film Club',
  category: 'retro',
  categoryLabel: 'Retro',
  description: 'Kodak Gold contact frame: 35mm gate, edge codes, soft halation, a black beret.',
  tags: ['35mm', 'beret', 'warm film'],
  swatch: { bg: '#F2A73B', accent: '#16302E', ink: '#0E0D0B' },
  grade: { brightness: 1.05, contrast: 1.08, saturate: 1.05, sepia: 0.05, hueRotate: -3 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s } = scene;
    const step = Math.floor(t * 8);

    // Halation of the graded frame (before the film border goes on).
    bloom(ctx, scene, 18, 0.18 * a, '#ffb468', 'screen');

    // Film base.
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#0E0D0B';
    ctx.fillRect(0, 0, W, H);

    // Gate weave: stepped 8fps drift of ±1px.
    const wx = (randAt(41, step) - 0.5) * 2.2 * s;
    const wy = (randAt(43, step) - 0.5) * 2.2 * s;
    const sideM = 56 * s;
    const topM = 34 * s;
    const gate = { x: sideM + wx, y: topM + wy, w: W - sideM * 2, h: H - topM * 2 };
    const gateR = 9 * s;

    // Reframed photograph inside the gate.
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(gate.x, gate.y, gate.w, gate.h, gateR);
    ctx.clip();
    const k = baseInRect(ctx, scene, gate);
    drawFilmClubProps(ctx, scene, gate, k);
    // Warm light leak in the top-right of the gate.
    lightWash(ctx, W, H, gate.x + gate.w, gate.y, Math.max(W, H) * 0.5, '255,176,92', 0.16, 'screen');
    drawVignette(ctx, W, H, '10,7,5', 0.3, 0.5, 1);
    ctx.restore();

    // Fine inner edge around the gate.
    ctx.strokeStyle = 'rgba(244,236,216,0.16)';
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.beginPath();
    ctx.roundRect(gate.x, gate.y, gate.w, gate.h, gateR);
    ctx.stroke();

    // Two sprocket rows along the black top and bottom borders.
    ctx.fillStyle = 'rgba(244,236,216,0.8)';
    const holeW = 20 * s;
    const holeH = 15 * s;
    const gap = 15 * s;
    const startX = sideM + 18 * s;
    const endX = W - sideM - 18 * s;
    for (let x = startX; x + holeW <= endX; x += holeW + gap) {
      ctx.beginPath();
      ctx.roundRect(x, (topM - holeH) / 2, holeW, holeH, 3 * s);
      ctx.roundRect(x, H - topM + (topM - holeH) / 2, holeW, holeH, 3 * s);
      ctx.fill();
    }

    // Mono edge codes on the film rebate.
    ctx.fillStyle = 'rgba(244,236,216,0.86)';
    setFont(ctx, 500, 11.5 * s, MONO, 2.2 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(sideM * 0.5, H * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('MUG 400 · 12A', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(W - sideM * 0.5, H * 0.5);
    ctx.rotate(Math.PI / 2);
    ctx.fillText('▸ 06A  MUG 400', 0, 0);
    ctx.restore();

    // Dust specks (stepped at 8fps) and two fine scratches.
    for (let i = 0; i < 14; i++) {
      const dx = randAt(100 + step, i) * W;
      const dy = randAt(200 + step, i) * H;
      const r = (0.8 + randAt(step + 7, i) * 1.9) * s;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(10,8,6,0.55)' : 'rgba(255,244,220,0.4)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, r * (1 + randAt(step, i + 5)), r, 0, 0, TAU);
      ctx.fill();
    }
    ctx.lineWidth = Math.max(0.8, 1.2 * s);
    ctx.strokeStyle = 'rgba(255,240,214,0.16)';
    ctx.beginPath();
    const sx1 = W * 0.31 + Math.sin(t * 0.9) * 2 * s;
    ctx.moveTo(sx1, H * 0.06);
    ctx.lineTo(sx1 + 3 * s, H * 0.94);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,214,0.1)';
    ctx.beginPath();
    const sx2 = W * 0.72 + Math.sin(t * 0.6 + 1.2) * 2 * s;
    ctx.moveTo(sx2, H * 0.12);
    ctx.lineTo(sx2 - 2 * s, H * 0.86);
    ctx.stroke();
    ctx.restore();

    drawGrain(ctx, W, H, step / 8, 0.2 * a);
  },
};

export const RETRO_FILTERS: FilterDef[] = [discoNap, flowerPower, filmClub];
