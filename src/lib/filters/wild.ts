import type { FilterDef } from '../../types';
import { rippleRoom } from './rippleRoom';
import { mindBlown } from './mindBlown';
import { TAU, fillStar, sparkle } from '../draw';
import { bloom, chromaSplit, sphere } from '../fx';
import {
  drawGrain,
  drawHalftone,
  drawVignette,
  inFace,
  lightWash,
  linearWash,
  randAt,
} from './helpers';

/* ------------------------------------------------------------------ */
/* Paper Riot — two-colour riso protest print                          */
/* ------------------------------------------------------------------ */

function burstRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  holeRx: number,
  holeRy: number,
  holeCy: number,
) {
  const points = 36; // 18 uneven spikes
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const ang = -Math.PI / 2 + (i / points) * TAU + 0.05;
    const rad = i % 2 === 0 ? R * (0.9 + randAt(19, i) * 0.24) : R * (0.64 + randAt(23, i) * 0.05);
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad * 0.93;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.moveTo(cx + holeRx, cy + holeCy);
  ctx.ellipse(cx, cy + holeCy, holeRx, holeRy, 0, 0, TAU, true);
  ctx.closePath();
}

function tornCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rotation: number,
  len: number,
  depth: number,
  seed: number,
  s: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.shadowColor = 'rgba(20,16,14,0.28)';
  ctx.shadowBlur = 10 * s;
  ctx.shadowOffsetY = 3 * s;
  ctx.fillStyle = '#F4EDE0';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-len, 0);
  const N = 9;
  for (let i = 1; i <= N; i++) {
    const f = i / N;
    const px = -len + f * len;
    const py = depth * (0.45 + 0.55 * f) + (randAt(seed, i) - 0.5) * depth * 0.42;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function registrationMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.beginPath();
  ctx.arc(x, y, 7 * s, 0, TAU);
  ctx.moveTo(x - 13 * s, y);
  ctx.lineTo(x + 13 * s, y);
  ctx.moveTo(x, y - 13 * s);
  ctx.lineTo(x, y + 13 * s);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 1.9 * s, 0, TAU);
  ctx.fill();
  ctx.restore();
}

const paperRiot: FilterDef = {
  id: 'paper-riot',
  name: 'Paper Riot',
  category: 'wild',
  categoryLabel: 'Wild',
  description: 'Two-colour riso print: a cut-paper starburst behind your head, slightly off-register.',
  tags: ['riso', 'cut paper', 'protest print'],
  swatch: { bg: '#FF4E8A', accent: '#2B4ED6', ink: '#15161A' },
  grade: { brightness: 1.03, contrast: 1.06, saturate: 1.04, sepia: 0.02, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;

    // Riso misregistration fringe baked into the frame.
    chromaSplit(ctx, scene, 2.4 * s, 0.9 * s, 0.7);

    // Blue shadow plate + paper highlight + halftone screen.
    linearWash(
      ctx,
      W,
      H,
      1,
      1,
      0.2,
      0.15,
      [
        [0, 'rgba(43,78,214,0.34)'],
        [0.55, 'rgba(43,78,214,0.05)'],
        [1, 'rgba(255,245,230,0)'],
      ],
      'multiply',
      a,
    );
    lightWash(ctx, W, H, W * 0.92, H * 0.04, W * 0.85, '255,242,224', 0.2 * a, 'screen');
    drawHalftone(ctx, W, H, 0.2 * a, '#1c2f7a', Math.max(6, Math.round(7 * s)), Math.max(1.1, 1.5 * s), 'multiply');

    // Corner registration marks and torn-paper strips.
    ctx.save();
    ctx.globalAlpha = a * 0.9;
    registrationMark(ctx, 46 * s, 46 * s, s, '#2B4ED6');
    registrationMark(ctx, W - 46 * s, H - 46 * s, s, '#FF4E8A');
    ctx.restore();

    // Cut-paper starburst ring on the face centre.
    const cx = face ? face.eyeMid.x : W * 0.5;
    const cy = face ? face.eyeMid.y + face.eyeDist * 0.12 : H * 0.46;
    const R = face ? face.eyeDist * 3.15 : Math.min(W, H) * 0.43;
    const holeRx = face ? face.eyeDist * 1.62 : Math.min(W, H) * 0.2;
    const holeRy = face ? face.eyeDist * 2.05 : Math.min(W, H) * 0.25;
    const holeCy = face ? face.eyeDist * 0.14 : 0;

    // Registration jitter: pink plate nudges, then settles, every 4.5s.
    const jt = ((t % 4.5) + 4.5) % 4.5;
    const jitter = jt < 0.6 ? Math.sin((jt / 0.6) * Math.PI) : 0;

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    // Blue plate.
    ctx.save();
    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = '#2B4ED6';
    ctx.translate(-2.6 * s - jitter * 1.8 * s, 2 * s + jitter * 0.6 * s);
    burstRing(ctx, cx, cy, R, holeRx, holeRy, holeCy);
    ctx.fill('evenodd');
    ctx.restore();
    // Pink plate.
    ctx.save();
    ctx.globalAlpha = a * 0.94;
    ctx.fillStyle = '#FF4E8A';
    ctx.translate(2.6 * s + jitter * 3.2 * s, -2 * s - jitter * 1.6 * s);
    burstRing(ctx, cx, cy, R, holeRx, holeRy, holeCy);
    ctx.fill('evenodd');
    ctx.restore();
    ctx.restore();

    // Tiny cut-paper cheek marks.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      ctx.globalCompositeOperation = 'multiply';
      inFace(ctx, scene, (c) => {
        c.fillStyle = '#FF4E8A';
        fillStar(c, -0.74, 0.5, 0.17, 0.068, '#FF4E8A', 4, 0.35);
        c.fillStyle = '#2B4ED6';
        c.beginPath();
        c.moveTo(0.87, 0.36);
        c.lineTo(0.99, 0.36);
        c.lineTo(0.9, 0.51);
        c.lineTo(0.99, 0.51);
        c.lineTo(0.79, 0.72);
        c.lineTo(0.85, 0.56);
        c.lineTo(0.76, 0.56);
        c.closePath();
        c.fill();
      });
      ctx.restore();
    }

    // Torn paper strips on opposite corners.
    ctx.save();
    ctx.globalAlpha = a;
    tornCorner(ctx, W, 0, 0, 150 * s, 34 * s, 31, s);
    tornCorner(ctx, 0, H, Math.PI, 120 * s, 28 * s, 47, s);
    ctx.restore();

    drawVignette(ctx, W, H, '20,18,28', 0.12 * a, 0.55, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.12 * a);
  },
};

/* ------------------------------------------------------------------ */
/* Cosmic Kid — deep-field portrait                                    */
/* ------------------------------------------------------------------ */

function drawPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.38);
  // Back half of the ring.
  ctx.strokeStyle = 'rgba(238,203,158,0.74)';
  ctx.lineWidth = r * 0.13;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.82, r * 0.52, 0, Math.PI, TAU);
  ctx.stroke();
  // Planet body.
  sphere(ctx, 0, 0, r, '#FFE7BE', '#F2B06B', '#8F4E3A');
  // Front half of the ring (drawn again over the lower hemisphere).
  ctx.strokeStyle = '#F7DFBC';
  ctx.lineWidth = r * 0.15;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.82, r * 0.52, 0, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.82, r * 0.52, 0, 0.12, Math.PI - 0.12);
  ctx.stroke();
  void s;
  ctx.restore();
}

const cosmicKid: FilterDef = {
  id: 'cosmic-kid',
  name: 'Cosmic Kid',
  category: 'wild',
  categoryLabel: 'Wild',
  description: 'Deep-field portrait in midnight indigo: a bubble helmet, antennae, a small ringed planet.',
  tags: ['space', 'indigo', 'helmet'],
  swatch: { bg: '#5B3BB5', accent: '#A9E4FF', ink: '#0B0E2A' },
  grade: { brightness: 1.02, contrast: 1.08, saturate: 1.12, sepia: 0, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, face } = scene;
    const u = Math.min(W, H) / 720;

    // Deep-space multiply wash — tinted blue rather than crushed to black.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      1,
      1,
      [
        [0, 'rgba(72,84,224,0.78)'],
        [0.45, 'rgba(150,104,236,0.32)'],
        [0.78, 'rgba(70,86,214,0.52)'],
        [1, 'rgba(48,58,170,0.72)'],
      ],
      'multiply',
      a,
    );

    // Violet-cyan bloom after the wash so highlights still glow.
    bloom(ctx, scene, 26, 0.24 * a, '#8f8cff', 'screen');

    // Milky Way diagonal band.
    ctx.save();
    ctx.translate(W * 0.5, H * 0.46);
    ctx.rotate(-0.52);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = a;
    const band = ctx.createLinearGradient(0, -H * 0.24, 0, H * 0.24);
    band.addColorStop(0, 'rgba(190,172,255,0)');
    band.addColorStop(0.42, 'rgba(196,180,255,0.2)');
    band.addColorStop(0.5, 'rgba(226,218,255,0.32)');
    band.addColorStop(0.58, 'rgba(168,214,255,0.2)');
    band.addColorStop(1, 'rgba(168,214,255,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-W * 1.2, -H * 0.24, W * 2.4, H * 0.48);
    const core = ctx.createLinearGradient(0, -H * 0.06, 0, H * 0.06);
    core.addColorStop(0, 'rgba(255,244,250,0)');
    core.addColorStop(0.5, 'rgba(255,246,252,0.16)');
    core.addColorStop(1, 'rgba(255,244,250,0)');
    ctx.fillStyle = core;
    ctx.fillRect(-W * 1.2, -H * 0.06, W * 2.4, H * 0.12);
    ctx.restore();

    // Starlight bouncing back onto the face.
    if (face) {
      const r = face.eyeDist * 3.4;
      const g = ctx.createRadialGradient(face.eyeMid.x, face.eyeMid.y, face.eyeDist * 0.2, face.eyeMid.x, face.eyeMid.y, r);
      g.addColorStop(0, `rgba(255,240,228,${0.5 * a})`);
      g.addColorStop(0.6, `rgba(255,226,220,${0.18 * a})`);
      g.addColorStop(1, 'rgba(255,226,220,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = g;
      ctx.fillRect(face.eyeMid.x - r, face.eyeMid.y - r, r * 2, r * 2);
      ctx.restore();
    }

    // Two starfields: fine dust and a few bright ones.
    for (const [count, seed, maxR, alpha, twinkle, rect] of [
      [110, 31, 1.6, 0.8, 0.8, [0, 0, 1, 1]],
      [26, 57, 3.4, 0.92, 1.3, [0, 0, 1, 1]],
    ] as Array<[number, number, number, number, number, [number, number, number, number]]>) {
      ctx.save();
      ctx.fillStyle = '#EEF1FF';
      for (let i = 0; i < count; i++) {
        const x = W * (rect[0] + randAt(seed, i) * (rect[2] - rect[0]));
        const y = H * (rect[1] + randAt(seed + 2, i) * (rect[3] - rect[1]));
        const r = (0.5 + Math.pow(randAt(seed + 5, i), 2.2) * maxR) * u;
        const pulse = 0.5 + 0.5 * Math.abs(Math.sin(t * twinkle + randAt(seed + 9, i) * TAU));
        ctx.globalAlpha = a * alpha * pulse * (0.45 + 0.55 * randAt(seed + 7, i));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Ringed planet, top-right.
    const planetR = Math.min(W, H) * 0.06;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.shadowColor = 'rgba(242,176,107,0.55)';
    ctx.shadowBlur = 22 * u;
    drawPlanet(ctx, W * 0.87, H * 0.15, planetR, u);
    ctx.restore();

    // One shooting star every seven seconds.
    const su = ((t % 7) + 7) % 7;
    if (su < 1.35) {
      const f = su / 1.35;
      const hx = W * 0.1 + f * W * 0.3;
      const hy = H * 0.07 + f * H * 0.11;
      const tx = hx - W * 0.11;
      const ty = hy - H * 0.04;
      const fade = Math.sin(f * Math.PI);
      const g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, 'rgba(210,238,255,0)');
      g.addColorStop(0.7, `rgba(214,240,255,${0.7 * fade * a})`);
      g.addColorStop(1, `rgba(255,255,255,${0.95 * fade * a})`);
      ctx.save();
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.4 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${fade * a})`;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.6 * u, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Helmet, antennae, third eye.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a;
      inFace(ctx, scene, (c) => {
        // Glass dome.
        const dome = c.createRadialGradient(0, 0.02, 1.2, 0, 0.02, 2.16);
        dome.addColorStop(0, 'rgba(160,205,255,0)');
        dome.addColorStop(0.82, 'rgba(150,196,255,0.04)');
        dome.addColorStop(1, 'rgba(170,220,255,0.2)');
        c.fillStyle = dome;
        c.beginPath();
        c.arc(0, 0.02, 2.12, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(198,232,255,0.62)';
        c.lineWidth = 0.05;
        c.beginPath();
        c.arc(0, 0.02, 2.12, 0, TAU);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.3)';
        c.lineWidth = 0.018;
        c.beginPath();
        c.arc(0, 0.02, 2.07, 0, TAU);
        c.stroke();
        // Curved reflection highlight.
        c.strokeStyle = 'rgba(255,255,255,0.62)';
        c.lineWidth = 0.11;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(0, 0.02, 1.86, Math.PI * 1.08, Math.PI * 1.35);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.36)';
        c.lineWidth = 0.055;
        c.beginPath();
        c.arc(0, 0.02, 1.8, Math.PI * 1.42, Math.PI * 1.55);
        c.stroke();

        // Antennae springing out from the upper sides of the dome.
        for (const side of [-1, 1] as const) {
          const tipX = side * 1.76;
          const tipY = -1.86;
          c.strokeStyle = '#C4DCFF';
          c.lineWidth = 0.07;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(side * 1.02, -1.7);
          c.bezierCurveTo(side * 1.4, -2.06, side * 1.66, -2.02, tipX, tipY);
          c.stroke();
          const halo = c.createRadialGradient(tipX, tipY, 0, tipX, tipY, 0.44);
          halo.addColorStop(0, 'rgba(150,235,255,0.82)');
          halo.addColorStop(1, 'rgba(150,235,255,0)');
          c.fillStyle = halo;
          c.beginPath();
          c.arc(tipX, tipY, 0.44, 0, TAU);
          c.fill();
          sphere(c, tipX, tipY, 0.12, '#F2FEFF', '#7FE9FF', '#3B7BE0');
        }

        // Third eye on the forehead.
        const eyeY = -0.74;
        c.save();
        c.translate(0, eyeY);
        c.fillStyle = 'rgba(232,245,255,0.94)';
        c.beginPath();
        c.moveTo(-0.2, 0);
        c.quadraticCurveTo(0, -0.2, 0.2, 0);
        c.quadraticCurveTo(0, 0.16, -0.2, 0);
        c.closePath();
        c.fill();
        c.strokeStyle = 'rgba(190,230,255,0.8)';
        c.lineWidth = 0.026;
        c.stroke();
        const iris = c.createRadialGradient(0, -0.03, 0.01, 0, -0.02, 0.1);
        iris.addColorStop(0, '#9BF6FF');
        iris.addColorStop(0.6, '#5C7BFF');
        iris.addColorStop(1, '#4B2AB0');
        c.fillStyle = iris;
        c.beginPath();
        c.arc(0, -0.02, 0.095, 0, TAU);
        c.fill();
        c.fillStyle = '#0B0E2A';
        c.beginPath();
        c.arc(0, -0.02, 0.042, 0, TAU);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.9)';
        c.beginPath();
        c.arc(-0.032, -0.05, 0.02, 0, TAU);
        c.fill();
        c.restore();
      });
      ctx.restore();
    }

    drawVignette(ctx, W, H, '4,4,18', 0.34 * a, 0.5, 1, 0.5, 0.46);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.1 * a);
  },
};

/* ------------------------------------------------------------------ */
/* Royal Mess — old-master portrait, tongue in cheek                   */
/* ------------------------------------------------------------------ */

function drawCurl(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x - r * 0.34, y - r * 0.38, r * 0.08, x, y, r * 1.05);
  g.addColorStop(0, '#FBF5E8');
  g.addColorStop(0.55, '#E8DCC4');
  g.addColorStop(1, '#B29C7B');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(72,54,36,0.34)';
  c.lineWidth = 0.022;
  c.stroke();
  // Rolled curl lines.
  c.strokeStyle = 'rgba(128,104,74,0.55)';
  c.lineWidth = 0.038;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r * 0.62, 0.5, 4.2);
  c.stroke();
  c.beginPath();
  c.arc(x + r * 0.06, y + r * 0.04, r * 0.34, 2.2, 5.6);
  c.stroke();
}

function drawRoyalAttire(c: CanvasRenderingContext2D, s: number, t: number) {
  // Powdered wig: stacked ivory rolls flanking the face.
  for (const side of [-1, 1] as const) {
    drawCurl(c, side * 1.32, -0.66, 0.44);
    drawCurl(c, side * 1.43, 0.02, 0.47);
    drawCurl(c, side * 1.35, 0.7, 0.43);
    drawCurl(c, side * 1.2, 1.3, 0.36);
  }

  // Five-arch gold crown.
  const peaks = [
    [-0.64, -2.02],
    [-0.32, -2.16],
    [0, -2.28],
    [0.32, -2.16],
    [0.64, -2.02],
  ] as Array<[number, number]>;
  const valleys = [
    [-0.8, -1.42],
    [-0.48, -1.74],
    [-0.16, -1.8],
    [0.16, -1.8],
    [0.48, -1.74],
    [0.8, -1.42],
  ] as Array<[number, number]>;
  const gold = c.createLinearGradient(0, -2.3, 0, -1.2);
  gold.addColorStop(0, '#FFEBAE');
  gold.addColorStop(0.45, '#E4BE4E');
  gold.addColorStop(1, '#9C761E');
  c.fillStyle = gold;
  c.strokeStyle = 'rgba(86,60,10,0.6)';
  c.lineWidth = 0.028;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(valleys[0][0], valleys[0][1]);
  for (let i = 0; i < 5; i++) {
    const L = valleys[i];
    const T = peaks[i];
    const R = valleys[i + 1];
    c.quadraticCurveTo(L[0] + (T[0] - L[0]) * 0.45, T[1], T[0], T[1]);
    c.quadraticCurveTo(R[0] - (R[0] - T[0]) * 0.45, T[1], R[0], R[1]);
  }
  c.lineTo(0.8, -1.38);
  c.lineTo(-0.8, -1.38);
  c.closePath();
  c.fill();
  c.stroke();

  // Gold balls on every tip, with a soft sheen.
  for (const [px, py] of peaks) {
    const bg = c.createRadialGradient(px - 0.025, py - 0.03, 0.005, px, py, 0.085);
    bg.addColorStop(0, '#FFF6CF');
    bg.addColorStop(0.55, '#E4BE4E');
    bg.addColorStop(1, '#8A6616');
    c.fillStyle = bg;
    c.beginPath();
    c.arc(px, py - 0.01, 0.078, 0, TAU);
    c.fill();
  }

  // Band + jewels.
  c.fillStyle = gold;
  c.beginPath();
  c.roundRect(-0.82, -1.5, 1.64, 0.28, 0.06);
  c.fill();
  c.stroke();
  c.fillStyle = 'rgba(255,246,205,0.5)';
  c.fillRect(-0.76, -1.46, 1.52, 0.035);
  const jewels: Array<[number, string, string, string]> = [
    [-0.46, '#FF9AAE', '#C4314B', '#5E1222'],
    [0, '#8FE0B8', '#2E7D5B', '#103A27'],
    [0.46, '#9DB7FF', '#3454C4', '#131F5C'],
  ];
  for (const [jx, hi, mid, dark] of jewels) {
    const jg = c.createRadialGradient(jx - 0.025, -1.385, 0.005, jx, -1.36, 0.1);
    jg.addColorStop(0, hi);
    jg.addColorStop(0.55, mid);
    jg.addColorStop(1, dark);
    c.fillStyle = jg;
    c.beginPath();
    c.ellipse(jx, -1.36, 0.082, 0.1, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.arc(jx - 0.028, -1.398, 0.02, 0, TAU);
    c.fill();
  }

  // Ermine collar draped on the shoulders.
  const fur = c.createLinearGradient(0, 1.4, 0, 2.25);
  fur.addColorStop(0, '#F8F2E6');
  fur.addColorStop(1, '#D7C9B1');
  c.fillStyle = fur;
  c.strokeStyle = 'rgba(84,68,48,0.38)';
  c.lineWidth = 0.026;
  c.beginPath();
  c.moveTo(-1.62, 1.48);
  c.bezierCurveTo(-1.24, 2.04, -0.56, 2.22, 0, 2.22);
  c.bezierCurveTo(0.56, 2.22, 1.24, 2.04, 1.62, 1.48);
  c.lineTo(1.16, 1.3);
  c.bezierCurveTo(0.82, 1.78, 0.36, 1.96, 0, 1.96);
  c.bezierCurveTo(-0.36, 1.96, -0.82, 1.78, -1.16, 1.3);
  c.closePath();
  c.fill();
  c.stroke();

  // Ermine tail markings.
  const tails: Array<[number, number, number]> = [
    [-1.34, 1.6, -0.5],
    [-0.98, 1.86, -0.25],
    [-0.58, 2.03, -0.1],
    [-0.2, 2.12, 0],
    [0.2, 2.12, 0],
    [0.58, 2.03, 0.1],
    [0.98, 1.86, 0.25],
    [1.34, 1.6, 0.5],
  ];
  c.fillStyle = '#241A16';
  for (const [tx, ty, rot] of tails) {
    c.save();
    c.translate(tx, ty);
    c.rotate(rot);
    c.beginPath();
    c.moveTo(0, -0.075);
    c.quadraticCurveTo(0.055, -0.01, 0.03, 0.06);
    c.lineTo(-0.03, 0.06);
    c.quadraticCurveTo(-0.055, -0.01, 0, -0.075);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(-0.032, 0.045, 0.022, 0, TAU);
    c.arc(0.032, 0.045, 0.022, 0, TAU);
    c.fill();
    c.restore();
  }

  // Ruby brooch pinning the collar.
  const bezel = c.createLinearGradient(-0.18, 1.84, 0.18, 2.2);
  bezel.addColorStop(0, '#FFEBAE');
  bezel.addColorStop(0.5, '#D9B23A');
  bezel.addColorStop(1, '#8A6616');
  c.fillStyle = bezel;
  c.beginPath();
  c.arc(0, 2.02, 0.175, 0, TAU);
  c.fill();
  const ruby = c.createRadialGradient(-0.04, 1.97, 0.01, 0, 2.02, 0.14);
  ruby.addColorStop(0, '#FFB0BC');
  ruby.addColorStop(0.45, '#C4314B');
  ruby.addColorStop(1, '#55101E');
  c.fillStyle = ruby;
  c.beginPath();
  c.ellipse(0, 2.02, 0.105, 0.135, 0, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.72)';
  c.beginPath();
  c.arc(-0.036, 1.975, 0.026, 0, TAU);
  c.fill();

  // Occasional glint on the crown (6s cycle).
  const gu = ((t % 6) + 6) % 6;
  if (gu < 1.0) {
    const g = Math.sin((gu / 1.0) * Math.PI);
    const start = peaks[0];
    const tip = { x: start[0] * 1.0, y: start[1] - 0.04 };
    c.save();
    c.globalAlpha *= g;
    sparkle(c, tip.x, tip.y, 0.26, '#FFF6D6', 0.1);
    sparkle(c, tip.x, tip.y, 0.42, 'rgba(255,240,190,0.45)', 0.1);
    c.restore();
  }
  void s;
}

const royalMess: FilterDef = {
  id: 'royal-mess',
  name: 'Royal Mess',
  category: 'wild',
  categoryLabel: 'Wild',
  description: 'Old-master lighting, a powdered wig, a five-arch crown, candle bokeh. Regal nonsense.',
  tags: ['baroque', 'crown', 'candlelight'],
  swatch: { bg: '#4A1420', accent: '#C9A227', ink: '#F2E9D8' },
  grade: { brightness: 1.0, contrast: 1.1, saturate: 0.95, sepia: 0.1, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    const u = Math.min(W, H) / 720;

    // Warm gallery bloom.
    bloom(ctx, scene, 30, 0.26 * a, '#ffd9a0', 'screen');

    // Chiaroscuro: burgundy shadow settles over the studio paper, weighted low-right.
    linearWash(
      ctx,
      W,
      H,
      0.1,
      0.0,
      0.95,
      1.0,
      [
        [0, 'rgba(122,76,44,0.34)'],
        [0.4, 'rgba(88,42,38,0.44)'],
        [0.76, 'rgba(54,19,28,0.64)'],
        [1, 'rgba(26,8,16,0.8)'],
      ],
      'multiply',
      1 * a,
    );
    // Key light raking in from the upper-left.
    linearWash(
      ctx,
      W,
      H,
      0.04,
      0.0,
      0.88,
      1.0,
      [
        [0, 'rgba(255,226,170,0.52)'],
        [0.44, 'rgba(255,196,120,0.1)'],
        [1, 'rgba(28,8,16,0.5)'],
      ],
      'soft-light',
      a,
    );
    lightWash(ctx, W, H, W * 0.36, H * 0.3, Math.max(W, H) * 0.55, '255,214,160', 0.3 * a, 'soft-light');

    // Five candle bokeh orbs, flickering on a 5s loop.
    const orbs: Array<[number, number, number]> = [
      [0.85, 0.22, 26],
      [0.925, 0.38, 38],
      [0.825, 0.54, 20],
      [0.945, 0.67, 32],
      [0.865, 0.84, 22],
    ];
    orbs.forEach(([fx, fy, r], i) => {
      const flick = 0.68 + 0.32 * Math.sin((t / 5) * TAU + i * 1.9);
      const x = W * fx;
      const y = H * fy;
      const radius = r * u;
      ctx.save();
      ctx.globalAlpha = a * flick;
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, 'rgba(255,226,160,0.56)');
      g.addColorStop(0.58, 'rgba(255,184,96,0.42)');
      g.addColorStop(0.86, 'rgba(255,150,62,0.7)');
      g.addColorStop(1, 'rgba(255,150,62,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
      ctx.restore();
    });

    // Slim antique-gold double frame with corner flourishes.
    ctx.save();
    ctx.globalAlpha = a * 0.94;
    ctx.strokeStyle = '#D2A930';
    const inset = 16 * s;
    ctx.lineWidth = Math.max(1.4, 2.6 * s);
    ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
    ctx.strokeStyle = 'rgba(240,213,124,0.82)';
    ctx.lineWidth = Math.max(0.8, 1.1 * s);
    const inset2 = inset + 7 * s;
    ctx.strokeRect(inset2, inset2, W - inset2 * 2, H - inset2 * 2);
    // Corner curls.
    ctx.strokeStyle = '#D9B23A';
    ctx.lineWidth = Math.max(1.1, 1.8 * s);
    ctx.lineCap = 'round';
    const K = 30 * s;
    for (const [x, y, sx, sy] of [
      [inset2, inset2, 1, 1],
      [W - inset2, inset2, -1, 1],
      [inset2, H - inset2, 1, -1],
      [W - inset2, H - inset2, -1, -1],
    ] as Array<[number, number, number, number]>) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, K);
      ctx.bezierCurveTo(0, K * 0.35, K * 0.35, 0, K, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(K * 0.62, K * 0.62, K * 0.24, Math.PI * 0.2, Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#E3C45A';
      ctx.beginPath();
      ctx.arc(K * 0.16, K * 0.16, Math.max(1.2, 2.2 * s), 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    if (face) {
      ctx.save();
      ctx.globalAlpha = a;
      inFace(ctx, scene, (fc) => drawRoyalAttire(fc, s, t));
      ctx.restore();
    }

    drawVignette(ctx, W, H, '18,8,12', 0.42 * a, 0.42, 1, 0.5, 0.46);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.14 * a);
  },
};

export const WILD_FILTERS: FilterDef[] = [paperRiot, cosmicKid, royalMess, rippleRoom, mindBlown];
