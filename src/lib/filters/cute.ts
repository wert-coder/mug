import type { FilterDef } from '../../types';
import { sayCheese } from './sayCheese';
import { TAU, starPath } from '../draw';
import { baseInRect, bloom, inMappedRect } from '../fx';
import {
  MONO,
  drawGrain,
  drawVignette,
  inFace,
  linearWash,
  setFont,
} from './helpers';

/* ------------------------------------------------------------------ */
/* Doodle Bug — pasted into a real notebook page                       */
/* ------------------------------------------------------------------ */

function drawDoodleProps(c: CanvasRenderingContext2D) {
  const ink = '#23211E';
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Marker cat ears, one per side.
  for (const side of [-1, 1] as const) {
    c.save();
    c.scale(side, 1);
    // Outer ear.
    c.beginPath();
    c.moveTo(-1.08, -0.92);
    c.quadraticCurveTo(-1.18, -1.42, -1.02, -1.78);
    c.quadraticCurveTo(-0.68, -1.62, -0.34, -1.26);
    c.closePath();
    c.fillStyle = 'rgba(252,247,238,0.5)';
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 0.085;
    c.stroke();
    // Pink inner ear.
    c.beginPath();
    c.moveTo(-0.94, -1.04);
    c.quadraticCurveTo(-1.0, -1.38, -0.95, -1.56);
    c.quadraticCurveTo(-0.76, -1.46, -0.56, -1.22);
    c.closePath();
    c.fillStyle = 'rgba(244,166,160,0.88)';
    c.fill();
    c.restore();
  }

  // Whiskers.
  c.strokeStyle = ink;
  c.lineWidth = 0.052;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 3; i++) {
      const y0 = 0.58 + i * 0.12;
      const x0 = side * (1.05 + i * 0.02);
      const x1 = side * (1.44 + i * 0.02);
      const y1 = y0 - (1 - i) * 0.11 + 0.05;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + side * 0.02, x1, y1);
      c.stroke();
    }
  }

  // Blush hatch marks.
  c.strokeStyle = 'rgba(232,138,134,0.82)';
  c.lineWidth = 0.055;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 3; i++) {
      const bx = side * (0.62 + i * 0.11);
      c.beginPath();
      c.moveTo(bx, 0.52);
      c.lineTo(bx - side * 0.07, 0.7);
      c.stroke();
    }
  }

  // Round glasses drawn in marker.
  c.fillStyle = 'rgba(255,255,255,0.1)';
  c.strokeStyle = ink;
  c.lineWidth = 0.072;
  for (const side of [-1, 1] as const) {
    c.beginPath();
    c.arc(side * 0.52, 0.02, 0.42, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.lineWidth = 0.065;
  c.beginPath();
  c.moveTo(-0.11, -0.02);
  c.quadraticCurveTo(0, -0.16, 0.11, -0.02);
  c.moveTo(-0.94, -0.02);
  c.lineTo(-1.12, -0.08);
  c.moveTo(0.94, -0.02);
  c.lineTo(1.12, -0.08);
  c.stroke();

  // Little whisker freckles.
  c.fillStyle = 'rgba(35,33,30,0.6)';
  for (const side of [-1, 1] as const) {
    for (const [dx, dy] of [
      [0.08, 0.0],
      [0.14, 0.08],
      [0.05, 0.12],
    ] as Array<[number, number]>) {
      c.beginPath();
      c.arc(side * (0.24 + dx), -0.06 + dy, 0.022, 0, TAU);
      c.fill();
    }
  }
}

function washiTape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  rot: number,
  color: string,
  alpha: number,
  s: number,
) {
  const jag = 3.4 * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - jag, -h / 2);
  ctx.lineTo(w / 2 + jag, -h / 2);
  ctx.lineTo(w / 2, -h / 4);
  ctx.lineTo(w / 2 + jag, 0);
  ctx.lineTo(w / 2, h / 4);
  ctx.lineTo(w / 2 + jag, h / 2);
  ctx.lineTo(-w / 2 - jag, h / 2);
  ctx.lineTo(-w / 2, h / 4);
  ctx.lineTo(-w / 2 - jag, 0);
  ctx.lineTo(-w / 2, -h / 4);
  ctx.closePath();
  ctx.fill();
  // Woven stripes.
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = Math.max(0.8, 1.6 * s);
  for (const fy of [-0.2, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4 * s, h * fy);
    ctx.lineTo(w / 2 - 4 * s, h * fy);
    ctx.stroke();
  }
  ctx.restore();
}

const doodleBug: FilterDef = {
  id: 'doodle-bug',
  name: 'Doodle Bug',
  category: 'cute',
  categoryLabel: 'Cute',
  description: 'Pasted into a ruled notebook page and doodled on with a fat marker. Holds still.',
  tags: ['notebook', 'doodle', 'cat ears'],
  swatch: { bg: '#F3EEDF', accent: '#F08A6E', ink: '#23211E' },
  grade: { brightness: 1.03, contrast: 1.0, saturate: 1.02, sepia: 0.03, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, amount: a, scale: s, face } = scene;
    const wide = W / H > 1.2;
    const marginX = W * (wide ? 0.115 : 0.12);

    /* ----------------------------- notebook page ---------------------- */
    ctx.save();
    ctx.globalAlpha = a;

    const paper = ctx.createLinearGradient(0, 0, W, H);
    paper.addColorStop(0, '#F7F2E5');
    paper.addColorStop(1, '#ECE4D1');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    // Ruled lines.
    const spacing = 46 * s;
    ctx.strokeStyle = 'rgba(124,164,198,0.56)';
    ctx.lineWidth = Math.max(1, 1.4 * s);
    for (let y = 96 * s; y < H - 6 * s; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Red margin rule.
    ctx.strokeStyle = 'rgba(217,106,90,0.62)';
    ctx.lineWidth = Math.max(1.4, 1.8 * s);
    ctx.beginPath();
    ctx.moveTo(marginX, 0);
    ctx.lineTo(marginX, H);
    ctx.stroke();

    // Three punched holes.
    for (const fy of [0.2, 0.5, 0.8]) {
      const hx = marginX * 0.42;
      const hy = H * fy;
      ctx.fillStyle = '#D6C9B4';
      ctx.beginPath();
      ctx.arc(hx, hy, 14 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(66,52,34,0.24)';
      ctx.lineWidth = Math.max(1, 2 * s);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,240,0.42)';
      ctx.lineWidth = Math.max(0.8, 1.2 * s);
      ctx.beginPath();
      ctx.arc(hx, hy, 12.4 * s, Math.PI * 0.85, Math.PI * 1.6);
      ctx.stroke();
    }

    // Printed page header.
    setFont(ctx, 500, 10.5 * s, MONO, 2 * s);
    ctx.fillStyle = 'rgba(35,33,30,0.58)';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText('MUG NOTEBOOK', marginX + 18 * s, 48 * s);
    ctx.textAlign = 'right';
    ctx.fillText('NO. 06', W - 34 * s, 48 * s);
    ctx.strokeStyle = 'rgba(35,33,30,0.34)';
    ctx.lineWidth = Math.max(0.8, 1.1 * s);
    ctx.beginPath();
    ctx.moveTo(marginX + 18 * s, 57 * s);
    ctx.lineTo(W - 34 * s, 57 * s);
    ctx.stroke();

    /* ----------------------------- taped print ------------------------- */
    const bw = 12 * s;
    // In portrait stages the print keeps the stage's aspect so the face is never cropped.
    const gw = wide ? W * 0.46 : W * 0.6;
    const gh = wide ? H * 0.68 : gw * (H / W);
    const pcx = wide ? W * 0.565 : W * 0.555;
    const pcy = H * 0.52;
    const matW = gw + bw * 2;
    const matH = gh + bw * 2;

    ctx.translate(pcx, pcy);
    ctx.rotate(-0.0244); // -1.4° tilt

    // Photo mat with a soft cast shadow.
    ctx.save();
    ctx.shadowColor = 'rgba(44,32,18,0.3)';
    ctx.shadowBlur = 22 * s;
    ctx.shadowOffsetY = 8 * s;
    ctx.fillStyle = '#FCF9F2';
    ctx.beginPath();
    ctx.roundRect(-matW / 2, -matH / 2, matW, matH, 2 * s);
    ctx.fill();
    ctx.restore();

    // The photograph, cover-fitted inside the mat.
    const localRect = { x: -gw / 2, y: -gh / 2, w: gw, h: gh };
    ctx.save();
    ctx.beginPath();
    ctx.rect(localRect.x, localRect.y, localRect.w, localRect.h);
    ctx.clip();
    // Cover-fit with the tracked face centred, so portrait crops never slice the subject.
    const kFit = Math.max(localRect.w / W, localRect.h / H);
    const focusX = face ? face.eyeMid.x / W : 0.5;
    const dx = (0.5 - focusX) * W * kFit;
    const k = baseInRect(ctx, scene, localRect, dx, 0);
    if (face) {
      inMappedRect(ctx, scene, localRect, k, dx, 0, () => {
        inFace(ctx, scene, (fc) => drawDoodleProps(fc));
      });
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(0,0,0,0.09)';
    ctx.lineWidth = Math.max(0.8, 1 * s);
    ctx.strokeRect(localRect.x, localRect.y, localRect.w, localRect.h);

    // Washi tape at two opposite corners.
    washiTape(ctx, -matW / 2 + 14 * s, -matH / 2 + 10 * s, 96 * s, 25 * s, 0.82, '#F08A6E', 0.84, s);
    washiTape(ctx, matW / 2 - 14 * s, matH / 2 - 10 * s, 88 * s, 24 * s, 0.82, '#E8B84B', 0.84, s);

    // Back to page space for the margin doodles.
    ctx.restore();

    /* ----------------------------- margin doodles ---------------------- */
    ctx.save();
    ctx.globalAlpha = a * 0.82;
    ctx.strokeStyle = '#23211E';
    ctx.lineWidth = Math.max(1.6, 2.4 * s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const starX = W * (wide ? 0.265 : 0.15);
    const starY = H * (wide ? 0.27 : 0.845);
    const starR = 19 * s;
    starPath(ctx, starX, starY, starR, starR * 0.45, 5, -Math.PI / 2 + 0.22);
    ctx.stroke();

    // Hand-drawn underline squiggle under the print.
    const sqY = H * (wide ? 0.9 : 0.895);
    const sqX0 = W * (wide ? 0.37 : 0.3);
    const sqX1 = W * (wide ? 0.63 : 0.8);
    ctx.beginPath();
    const humps = 5;
    for (let i = 0; i <= humps * 4; i++) {
      const f = i / (humps * 4);
      const x = sqX0 + (sqX1 - sqX0) * f;
      const y = sqY + Math.sin(f * humps * TAU) * 4.5 * s;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    drawGrain(ctx, W, H, 0, 0.1 * a);
  },
};

/* ------------------------------------------------------------------ */
/* Bear Hug — picnic-blanket warmth                                    */
/* ------------------------------------------------------------------ */

function fuzzyPaw(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  r: number,
  a: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(0.28);
  ctx.globalAlpha = a;

  // Soft contact shadow.
  const sh = ctx.createRadialGradient(r * 0.2, r * 0.5, r * 0.1, r * 0.2, r * 0.5, r * 1.6);
  sh.addColorStop(0, 'rgba(60,34,22,0.34)');
  sh.addColorStop(1, 'rgba(60,34,22,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(r * 0.2, r * 0.5, r * 1.6, 0, TAU);
  ctx.fill();

  // Toes.
  const toes: Array<[number, number, number, number]> = [
    [-0.92, -0.44, 0.3, 0.38],
    [-0.34, -0.82, 0.33, 0.42],
    [0.34, -0.82, 0.33, 0.42],
    [0.92, -0.44, 0.3, 0.38],
  ];
  // Main pad (bean).
  const fur = ctx.createLinearGradient(-r, -r, r, r);
  fur.addColorStop(0, '#D9A468');
  fur.addColorStop(0.5, '#B87840');
  fur.addColorStop(1, '#8A562C');
  const furOne = ctx.createLinearGradient(0, -r * 1.2, 0, -r * 0.2);
  furOne.addColorStop(0, '#CFA06A');
  furOne.addColorStop(1, '#96602F');

  ctx.fillStyle = furOne;
  for (const [tx, ty, rw, rh] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx * r, ty * r, rw * r, rh * r, tx * 0.16, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(-r * 1.06, r * 0.1);
  ctx.bezierCurveTo(-r * 1.16, -r * 0.5, -r * 0.6, -r * 0.72, 0, -r * 0.62);
  ctx.bezierCurveTo(r * 0.6, -r * 0.72, r * 1.16, -r * 0.5, r * 1.06, r * 0.1);
  ctx.bezierCurveTo(r * 0.98, r * 0.82, r * 0.42, r * 0.92, 0, r * 0.88);
  ctx.bezierCurveTo(-r * 0.42, r * 0.92, -r * 0.98, r * 0.82, -r * 1.06, r * 0.1);
  ctx.closePath();
  ctx.fill();

  // Cream pads.
  ctx.fillStyle = '#F7EDDC';
  for (const [tx, ty, rw, rh] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx * r, ty * r + r * 0.04, rw * r * 0.58, rh * r * 0.6, tx * 0.16, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-r * 0.54, r * 0.2);
  ctx.bezierCurveTo(-r * 0.62, -r * 0.1, -r * 0.28, -r * 0.34, 0, -r * 0.28);
  ctx.bezierCurveTo(r * 0.28, -r * 0.34, r * 0.62, -r * 0.1, r * 0.54, r * 0.2);
  ctx.bezierCurveTo(r * 0.48, r * 0.5, r * 0.22, r * 0.56, 0, r * 0.54);
  ctx.bezierCurveTo(-r * 0.22, r * 0.56, -r * 0.48, r * 0.5, -r * 0.54, r * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBearFace(c: CanvasRenderingContext2D, s: number) {
  // Round fuzzy ears at the top corners of the head.
  for (const side of [-1, 1] as const) {
    const ex = side * 0.99;
    const ey = -1.03;
    const er = 0.46;
    const g = c.createRadialGradient(ex - 0.14, ey - 0.16, 0.04, ex, ey, er * 1.08);
    g.addColorStop(0, '#E4B47C');
    g.addColorStop(0.55, '#B87840');
    g.addColorStop(1, '#89552B');
    c.fillStyle = g;
    c.beginPath();
    c.arc(ex, ey, er, 0, TAU);
    c.fill();
    // Scalloped fur edge around the top of the ear.
    for (let k = 0; k < 5; k++) {
      const th = -Math.PI * 0.5 + (side > 0 ? 0.5 : -0.5) + (k - 2) * 0.42;
      c.beginPath();
      c.arc(ex + Math.cos(th) * er * 0.94, ey + Math.sin(th) * er * 0.94, er * 0.2, 0, TAU);
      c.fill();
    }
    // Soft inner ear.
    const ig = c.createRadialGradient(ex, ey + 0.04, 0.02, ex, ey + 0.04, er * 0.66);
    ig.addColorStop(0, '#F8D2C0');
    ig.addColorStop(0.72, '#E8B19B');
    ig.addColorStop(1, 'rgba(232,177,155,0)');
    c.fillStyle = ig;
    c.beginPath();
    c.ellipse(ex, ey + 0.05, er * 0.64, er * 0.6, 0, 0, TAU);
    c.fill();
    // Fur strokes at the ear base.
    c.strokeStyle = 'rgba(120,72,36,0.42)';
    c.lineWidth = 0.045;
    c.lineCap = 'round';
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const bx = ex + (k - 1) * 0.16;
      c.moveTo(bx, ey + er * 0.72);
      c.lineTo(bx + side * 0.03, ey + er * 0.98);
    }
    c.stroke();
  }

  // Soft cream muzzle.
  c.save();
  c.translate(0, 0.62);
  c.scale(1, 0.66);
  const mz = c.createRadialGradient(0, 0, 0.04, 0, 0, 0.54);
  mz.addColorStop(0, 'rgba(252,244,230,0.92)');
  mz.addColorStop(0.7, 'rgba(250,240,224,0.5)');
  mz.addColorStop(1, 'rgba(250,240,224,0)');
  c.fillStyle = mz;
  c.beginPath();
  c.arc(0, 0, 0.54, 0, TAU);
  c.fill();
  c.restore();

  // Nose.
  const nose = c.createLinearGradient(0, 0.26, 0, 0.5);
  nose.addColorStop(0, '#553628');
  nose.addColorStop(1, '#2C1A12');
  c.fillStyle = nose;
  c.beginPath();
  c.moveTo(-0.17, 0.31);
  c.quadraticCurveTo(0, 0.22, 0.17, 0.31);
  c.quadraticCurveTo(0.18, 0.42, 0, 0.53);
  c.quadraticCurveTo(-0.18, 0.42, -0.17, 0.31);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.34)';
  c.beginPath();
  c.ellipse(-0.045, 0.33, 0.055, 0.026, -0.25, 0, TAU);
  c.fill();

  // Small bear smile.
  c.strokeStyle = '#3E261C';
  c.lineWidth = 0.048;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0.53);
  c.lineTo(0, 0.63);
  c.moveTo(0, 0.63);
  c.quadraticCurveTo(-0.11, 0.77, -0.25, 0.66);
  c.moveTo(0, 0.63);
  c.quadraticCurveTo(0.11, 0.77, 0.25, 0.66);
  c.stroke();

  // Soft pink cheeks.
  for (const side of [-1, 1] as const) {
    c.save();
    c.translate(side * 0.86, 0.5);
    c.scale(1, 0.72);
    const ck = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.36);
    ck.addColorStop(0, 'rgba(236,128,140,0.46)');
    ck.addColorStop(1, 'rgba(236,128,140,0)');
    c.fillStyle = ck;
    c.beginPath();
    c.arc(0, 0, 0.36, 0, TAU);
    c.fill();
    c.restore();
  }
  void s;
}

const bearHug: FilterDef = {
  id: 'bear-hug',
  name: 'Bear Hug',
  category: 'cute',
  categoryLabel: 'Cute',
  description: 'A gingham quilt border, two fuzzy paws squeezing in, bear ears and a soft muzzle.',
  tags: ['picnic', 'gingham', 'fuzzy'],
  swatch: { bg: '#E3A15B', accent: '#C4515A', ink: '#4A2E22' },
  grade: { brightness: 1.04, contrast: 0.98, saturate: 1.06, sepia: 0.04, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;

    // Soft warm bloom + cream lift.
    bloom(ctx, scene, 22, 0.22 * a, '#ffe0c0', 'screen');
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.6,
      1,
      [
        [0, 'rgba(255,232,198,0.2)'],
        [0.55, 'rgba(255,224,190,0.04)'],
        [1, 'rgba(74,46,34,0.18)'],
      ],
      'soft-light',
      a,
    );

    /* ----------------------------- gingham border ---------------------- */
    const bw = 44 * s;
    const rad = 14 * s;
    const ix = bw;
    const iy = bw;
    const iw = W - bw * 2;
    const ih = H - bw * 2;

    // Clip to the border ring (outer frame minus inner window).
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.roundRect(ix, iy, iw, ih, rad);
    ctx.clip('evenodd');

    // Cream cloth base.
    ctx.fillStyle = '#F7EDDC';
    ctx.fillRect(0, 0, W, H);

    // Woven gingham stripes (overlapping alphas make the darker checks).
    const period = 26 * s;
    const band = 13 * s;
    ctx.fillStyle = 'rgba(196,81,90,0.34)';
    for (let x = 0; x < W + period; x += period) {
      ctx.fillRect(x, 0, band, H);
    }
    for (let y = 0; y < H + period; y += period) {
      ctx.fillRect(0, y, W, band);
    }
    // Subtle weave highlight.
    ctx.strokeStyle = 'rgba(255,246,232,0.16)';
    ctx.lineWidth = Math.max(0.8, 1.2 * s);
    for (let y = 0; y < H + period; y += period) {
      ctx.beginPath();
      ctx.moveTo(0, y + 1);
      ctx.lineTo(W, y + 1);
      ctx.stroke();
    }
    ctx.restore();

    /* ----------------------------- inner shadow + piping ---------------- */
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.roundRect(ix, iy, iw, ih, rad);
    ctx.clip();
    const shade = 34 * s;
    const top = ctx.createLinearGradient(0, iy, 0, iy + shade);
    top.addColorStop(0, 'rgba(74,46,34,0.32)');
    top.addColorStop(1, 'rgba(74,46,34,0)');
    ctx.fillStyle = top;
    ctx.fillRect(ix, iy, iw, shade);
    const bottom = ctx.createLinearGradient(0, iy + ih, 0, iy + ih - shade);
    bottom.addColorStop(0, 'rgba(74,46,34,0.28)');
    bottom.addColorStop(1, 'rgba(74,46,34,0)');
    ctx.fillStyle = bottom;
    ctx.fillRect(ix, iy + ih - shade, iw, shade);
    const left = ctx.createLinearGradient(ix, 0, ix + shade, 0);
    left.addColorStop(0, 'rgba(74,46,34,0.3)');
    left.addColorStop(1, 'rgba(74,46,34,0)');
    ctx.fillStyle = left;
    ctx.fillRect(ix, iy, shade, ih);
    const right = ctx.createLinearGradient(ix + iw, 0, ix + iw - shade, 0);
    right.addColorStop(0, 'rgba(74,46,34,0.26)');
    right.addColorStop(1, 'rgba(74,46,34,0)');
    ctx.fillStyle = right;
    ctx.fillRect(ix + iw - shade, iy, shade, ih);

    /* ----------------------------- sewn fabric tag --------------------- */
    const tagW = 66 * s;
    const tagH = 26 * s;
    const tagX = ix + iw - tagW - 20 * s;
    const tagY = iy + ih - tagH - 16 * s;
    ctx.save();
    ctx.translate(tagX + tagW / 2, tagY + tagH / 2);
    ctx.rotate(-0.05);
    ctx.fillStyle = '#F7EDDC';
    ctx.strokeStyle = 'rgba(74,46,34,0.6)';
    ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.setLineDash([4 * s, 3.5 * s]);
    ctx.beginPath();
    ctx.roundRect(-tagW / 2, -tagH / 2, tagW, tagH, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    setFont(ctx, 500, 10.5 * s, MONO, 1.6 * s);
    ctx.fillStyle = '#4A2E22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MUG', 0, 0.5 * s);
    ctx.restore();

    /* ----------------------------- squeezing paws ---------------------- */
    const squeeze = Math.sin((t / 3.6) * TAU) * 6 * s;
    const pawR = 46 * s;
    const pawY = H * (H > W ? 0.72 : 0.68);
    fuzzyPaw(ctx, ix + pawR * 0.7 + squeeze, pawY, 1, pawR, a);
    fuzzyPaw(ctx, ix + iw - pawR * 0.7 - squeeze, pawY, -1, pawR, a);

    /* ----------------------------- bear face --------------------------- */
    if (face) {
      ctx.save();
      ctx.globalAlpha = a;
      inFace(ctx, scene, (fc) => drawBearFace(fc, s));
      ctx.restore();
    }

    ctx.restore(); // inner window clip

    // Piping around the inner window.
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgba(74,46,34,0.34)';
    ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.beginPath();
    ctx.roundRect(ix - 2 * s, iy - 2 * s, iw + 4 * s, ih + 4 * s, rad + 2 * s);
    ctx.stroke();
    ctx.strokeStyle = '#FBF3E4';
    ctx.lineWidth = Math.max(2, 3.2 * s);
    ctx.beginPath();
    ctx.roundRect(ix + 1.5 * s, iy + 1.5 * s, iw - 3 * s, ih - 3 * s, rad - 1.5 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(74,46,34,0.26)';
    ctx.lineWidth = Math.max(0.8, 1.2 * s);
    ctx.beginPath();
    ctx.roundRect(ix + 5 * s, iy + 5 * s, iw - 10 * s, ih - 10 * s, rad - 4 * s);
    ctx.stroke();
    ctx.restore();

    drawVignette(ctx, W, H, '74,46,34', 0.18 * a, 0.55, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.1 * a);
  },
};

export const CUTE_FILTERS: FilterDef[] = [doodleBug, bearHug, sayCheese];
