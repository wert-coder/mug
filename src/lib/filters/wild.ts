import type { FilterDef, Pt } from '../../types';
import {
  TAU,
  drawGrain,
  drawVignette,
  heartPath,
  lightWash,
  linearWash,
  sparkle,
  starPath,
} from '../draw';
import {
  MONO,
  SANS,
  SERIF,
  drawHalftone,
  inFace,
  puffyCloud,
  randAt,
  setFont,
} from './helpers';

/* ------------------------------------------------------------------ */
/* Paper Riot                                                          */
/* ------------------------------------------------------------------ */

const INK = '#17130F';
const PAPER = '#F4EAD3';

function tornEdge(rand: () => number, x0: number, x1: number, y: number, variance: number, steps: number, flip = 1) {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = x1 + ((x0 - x1) * i) / steps;
    const yj = y + (i % 2 === 0 ? -1 : 1) * variance * (0.45 + rand() * 0.55) * flip;
    pts.push({ x, y: yj });
  }
  return pts;
}

function poly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string, stroke?: string, lineWidth = 1) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function zineSeeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const paperRiot: FilterDef = {
  id: 'paper-riot',
  name: 'Paper Riot',
  category: 'wild',
  categoryLabel: 'Wild',
  description: 'Torn zines, a cut-paper crown, and DIY punk attitude.',
  tags: ['zine', 'punk', 'collage'],
  swatch: { bg: '#F4E7CD', accent: '#FF5436', ink: '#17130F' },
  grade: { brightness: 1.03, contrast: 1.2, saturate: 0.86, sepia: 0.05, hueRotate: -12 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Poster-print colour cast + photocopy dots.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      1,
      1,
      [
        [0, 'rgba(255,212,74,0.45)'],
        [0.5, 'rgba(255,116,70,0.22)'],
        [1, 'rgba(56,92,255,0.28)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.9, H * 0.05, W * 0.6, '255,220,110', 0.22, 'screen');
    drawHalftone(ctx, W, H, 0.32, '#16120E', 10, 1.75, 'multiply');

    // Face-tracked paper crown + stickers.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.98;
      inFace(ctx, scene, (c) => {
        const bob = Math.sin(t * 1.2) * 0.012;
        const crown = (dx: number, dy: number) => {
          c.save();
          c.translate(dx, dy + bob);
          c.rotate(0.025 + Math.sin(t * 0.7) * 0.01);
          c.beginPath();
          c.moveTo(-1.2, -1.18);
          c.lineTo(-1.36, -1.82);
          c.lineTo(-0.84, -1.52);
          c.lineTo(-0.55, -1.93);
          c.lineTo(-0.26, -1.57);
          c.lineTo(0, -2.0);
          c.lineTo(0.26, -1.57);
          c.lineTo(0.55, -1.93);
          c.lineTo(0.84, -1.52);
          c.lineTo(1.36, -1.82);
          c.lineTo(1.2, -1.18);
          c.closePath();
          c.restore();
        };
        // Misregistered pink print layer.
        c.save();
        crown(0.065, -0.04);
        c.fillStyle = '#FF6F9A';
        c.fill();
        c.restore();
        // Main paper crown.
        crown(0, 0);
        const gold = c.createLinearGradient(0, -2, 0, -1.15);
        gold.addColorStop(0, '#FFEA66');
        gold.addColorStop(0.55, '#FFC943');
        gold.addColorStop(1, '#FF9F30');
        c.fillStyle = gold;
        c.shadowColor = 'rgba(15,10,5,0.4)';
        c.shadowBlur = 12 * s;
        c.shadowOffsetY = 4 * s;
        c.fill();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
        c.strokeStyle = INK;
        c.lineWidth = 0.06;
        c.lineJoin = 'round';
        c.stroke();
        // Fold/band line + cut-paper gems.
        c.strokeStyle = 'rgba(80,42,8,0.36)';
        c.lineWidth = 0.028;
        c.beginPath();
        c.moveTo(-1.16, -1.31);
        c.lineTo(1.16, -1.31);
        c.stroke();
        const gems = ['#FF4D36', '#3E5CFF', '#FFEE7A', '#FF6F9A', '#6CD46A'];
        for (let i = 0; i < 7; i++) {
          const gx = -0.96 + i * 0.32;
          c.beginPath();
          c.arc(gx, -1.32, 0.062, 0, TAU);
          c.fillStyle = gems[i % gems.length];
          c.fill();
          c.strokeStyle = INK;
          c.lineWidth = 0.024;
          c.stroke();
        }
        // Pom-poms on the peaks.
        const poms: Array<[number, number, string]> = [
          [-1.36, -1.86, '#FF5A3C'],
          [-0.55, -1.97, '#3E5CFF'],
          [0, -2.04, '#FF6F9A'],
          [0.55, -1.97, '#6CD46A'],
          [1.36, -1.86, '#FFD84D'],
        ];
        for (const [px, py, color] of poms) {
          c.beginPath();
          c.arc(px, py, 0.085, 0, TAU);
          c.fillStyle = color;
          c.fill();
          c.strokeStyle = INK;
          c.lineWidth = 0.03;
          c.stroke();
        }
        // Hand-cut highlight scratches.
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = 0.022;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-0.98, -1.46);
        c.lineTo(-0.7, -1.58);
        c.moveTo(0.22, -1.78);
        c.lineTo(0.42, -1.62);
        c.stroke();

        // Lightning-bolt cheek sticker.
        c.save();
        c.translate(-0.96, 0.46);
        c.rotate(-0.2 + Math.sin(t * 1.6) * 0.03);
        c.beginPath();
        c.moveTo(0.06, -0.3);
        c.lineTo(-0.17, 0.03);
        c.lineTo(-0.02, 0.03);
        c.lineTo(-0.11, 0.32);
        c.lineTo(0.17, -0.06);
        c.lineTo(0.02, -0.06);
        c.closePath();
        c.fillStyle = '#4567FF';
        c.fill();
        c.strokeStyle = PAPER;
        c.lineWidth = 0.075;
        c.lineJoin = 'round';
        c.stroke();
        c.strokeStyle = INK;
        c.lineWidth = 0.035;
        c.stroke();
        c.restore();

        // Star cheek sticker.
        c.save();
        c.translate(0.93, 0.4);
        c.rotate(0.2 + Math.sin(t * 1.4 + 1) * 0.04);
        starPath(c, 0, 0, 0.25, 0.11, 5, -Math.PI / 2);
        c.fillStyle = '#FFE052';
        c.fill();
        c.strokeStyle = PAPER;
        c.lineWidth = 0.075;
        c.lineJoin = 'round';
        c.stroke();
        c.strokeStyle = INK;
        c.lineWidth = 0.035;
        c.stroke();
        c.restore();
      });
      ctx.restore();
    }

    // Paper-scrap confetti.
    const scrapColors = ['#FF5A3A', '#3E5CFF', '#FFD84D', '#FF9BC0', '#F4EAD3'];
    for (let i = 0; i < 14; i++) {
      const bx = W * (0.06 + randAt(31.4, i) * 0.88);
      const by = H * (0.12 + randAt(8.8, i) * 0.76) + Math.sin(t * 0.7 + i * 1.8) * 11 * s;
      const drift = Math.sin(t * 0.45 + i * 2.1) * 16 * s;
      const size = (7 + randAt(2.2, i) * 9) * s;
      ctx.save();
      ctx.translate(bx + drift, by);
      ctx.rotate(t * (0.25 + randAt(4.4, i) * 0.4) + i);
      ctx.beginPath();
      const shape = i % 3;
      if (shape === 0) {
        ctx.moveTo(-size, size * 0.8);
        ctx.lineTo(size, size * 0.5);
        ctx.lineTo(-size * 0.2, -size);
        ctx.closePath();
      } else if (shape === 1) {
        ctx.rect(-size * 0.8, -size * 0.55, size * 1.6, size * 1.1);
      } else {
        ctx.moveTo(-size, 0);
        ctx.lineTo(size, -size * 0.35);
        ctx.lineTo(size * 0.8, size * 0.35);
        ctx.closePath();
      }
      ctx.fillStyle = scrapColors[i % scrapColors.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(23,19,15,0.75)';
      ctx.lineWidth = Math.max(1.2, 2 * s);
      ctx.stroke();
      ctx.restore();
    }

    // Torn-paper zine frame.
    const topH = 64 * s;
    const botH = 46 * s;
    const edge = 16 * s;
    const topRand = zineSeeded(41);
    const botRand = zineSeeded(97);

    // Misregistered colour blocks peeking out from behind the paper strips.
    poly(
      ctx,
      [
        { x: 0, y: 0 },
        { x: W * 0.34, y: 0 },
        { x: W * 0.31, y: topH * 1.25 },
        { x: 0, y: topH * 1.55 },
      ],
      '#FF5A3A',
    );
    poly(
      ctx,
      [
        { x: W * 0.7, y: 0 },
        { x: W, y: 0 },
        { x: W, y: topH * 1.35 },
        { x: W * 0.73, y: topH * 1.12 },
      ],
      '#3E5CFF',
    );
    poly(
      ctx,
      [
        { x: W * 0.55, y: H },
        { x: W, y: H },
        { x: W, y: H - botH * 1.4 },
        { x: W * 0.6, y: H - botH * 1.15 },
      ],
      '#FFD84D',
    );
    poly(
      ctx,
      [
        { x: 0, y: H },
        { x: W * 0.27, y: H },
        { x: W * 0.24, y: H - botH * 1.18 },
        { x: 0, y: H - botH * 1.42 },
      ],
      '#3E5CFF',
    );

    // Left + right ragged strips.
    for (const side of [0, 1]) {
      const w = edge;
      const xInner = side === 0 ? w : W - w;
      const steps = 22;
      const pts: Pt[] = side === 0
        ? [{ x: 0, y: 0 }, { x: w, y: 0 }]
        : [{ x: W - w, y: 0 }, { x: W, y: 0 }];
      for (let i = 0; i <= steps; i++) {
        const y = (H * i) / steps;
        const x = xInner + (side === 0 ? 1 : -1) * (2.5 + topRand() * 4.5) * s;
        pts.push({ x, y });
      }
      pts.push(side === 0 ? { x: 0, y: H } : { x: W, y: H });
      poly(ctx, pts, PAPER, INK, 2.2 * s);
    }

    // Top torn strip.
    const topPts: Pt[] = [{ x: 0, y: 0 }, { x: W, y: 0 }];
    topPts.push(...tornEdge(topRand, 0, W, topH, 5.5 * s, 34, 1));
    poly(ctx, topPts, PAPER, INK, 3.5 * s);
    // Bottom torn strip.
    const botPts: Pt[] = [{ x: 0, y: H }, { x: W, y: H }];
    botPts.push(...tornEdge(botRand, 0, W, H - botH, 5 * s, 34, -1));
    poly(ctx, botPts, PAPER, INK, 3.5 * s);

    // Top-strip typography.
    ctx.save();
    setFont(ctx, 900, 48 * s, SANS, -1.5 * s);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FF5A3A';
    ctx.fillText('RIOT!', 28 * s + 4 * s, topH * 0.69 + 4 * s);
    ctx.fillStyle = INK;
    ctx.fillText('RIOT!', 28 * s, topH * 0.69);
    const riotWidth = ctx.measureText('RIOT!').width;

    // Pink cut-out sticker.
    ctx.save();
    ctx.translate(28 * s + riotWidth + 42 * s, topH * 0.47);
    ctx.rotate(-0.045);
    ctx.fillStyle = '#FF9BC0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.roundRect(-78 * s, -17 * s, 164 * s, 34 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
    setFont(ctx, 700, 13 * s, MONO, 1.6 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.fillText('FACE ISSUE 04', 4 * s, 1 * s);
    ctx.restore();

    // Right-hand label.
    setFont(ctx, 500, 13 * s, MONO, 2.6 * s);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = INK;
    ctx.fillText('CUT · PASTE · REPEAT', W - 34 * s, topH * 0.64);
    ctx.restore();

    // Bottom-strip text.
    ctx.save();
    setFont(ctx, 600, 13 * s, MONO, 2.8 * s);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = INK;
    ctx.fillText('YOUR FACE, OUR RULES', 34 * s, H - 16 * s);
    ctx.textAlign = 'right';
    ctx.fillText('100% RECYCLED PAPER', W - 34 * s, H - 16 * s);
    ctx.restore();

    drawVignette(ctx, W, H, '20,14,8', 0.28, 0.5, 1);
    drawGrain(ctx, W, H, t, 0.4, 'overlay');
    drawHalftone(ctx, W, H, 0.14, '#16120E', 10, 1.75, 'multiply');

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Cosmic Kid                                                          */
/* ------------------------------------------------------------------ */

const COSMIC_COLORS = ['#FFFFFF', '#FFE68A', '#8EF4FF', '#FF9BEA', '#C7B8FF'];

const cosmicKid: FilterDef = {
  id: 'cosmic-kid',
  name: 'Cosmic Kid',
  category: 'wild',
  categoryLabel: 'Wild',
  description: 'Springy antennae, a bubble helmet, and your third eye wide open.',
  tags: ['alien', 'space', 'third eye'],
  swatch: { bg: '#6B4CFF', accent: '#B9FF66', ink: '#140B38' },
  grade: { brightness: 0.97, contrast: 1.1, saturate: 1.22, sepia: 0, hueRotate: 8 },
  glow: { blur: 18, alpha: 0.15 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Deep-space colour grade.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.8,
      1,
      [
        [0, 'rgba(96,64,255,0.5)'],
        [0.5, 'rgba(30,20,110,0.36)'],
        [1, 'rgba(10,64,160,0.5)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.18, H * 0.16, W * 0.62, '128,74,255', 0.36, 'screen');
    lightWash(ctx, W, H, W * 0.84, H * 0.24, W * 0.58, '255,82,190', 0.26, 'screen');
    lightWash(ctx, W, H, W * 0.74, H * 0.9, W * 0.66, '40,186,255', 0.28, 'screen');

    // Star field.
    for (let i = 0; i < 96; i++) {
      const x = W * randAt(1.71, i) + Math.sin(t * 0.25 + i) * 4 * s;
      const y = H * randAt(9.23, i);
      const r = (0.8 + randAt(3.7, i) * 2.3) * s;
      const pulse = 0.36 + 0.64 * Math.abs(Math.sin(t * (0.5 + randAt(7.1, i) * 1.6) + i * 1.37));
      ctx.save();
      ctx.globalAlpha = a * pulse;
      ctx.fillStyle = COSMIC_COLORS[i % COSMIC_COLORS.length];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Face-tracked alien kit.
    if (face) {
      // Third eye + antennae + bubble helmet.
      ctx.save();
      ctx.globalAlpha = a * 0.97;
      inFace(ctx, scene, (c) => {
        // Antennae (springy, alive).
        for (const side of [-1, 1] as const) {
          const sway = Math.sin(t * 2.1 + side * 1.3) * 0.07;
          const baseX = side * 0.56;
          const baseY = -1.12;
          const tipX = side * (0.96 + sway * 0.5);
          const tipY = -1.96 + Math.cos(t * 2.3 + side) * 0.045;
          c.save();
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(baseX, baseY);
          c.bezierCurveTo(
            side * 0.78,
            -1.36,
            side * (0.58 + sway),
            -1.72,
            tipX,
            tipY,
          );
          c.strokeStyle = '#23124A';
          c.lineWidth = 0.12;
          c.stroke();
          c.strokeStyle = '#C8FF68';
          c.lineWidth = 0.075;
          c.stroke();
          c.strokeStyle = 'rgba(255,255,255,0.45)';
          c.lineWidth = 0.022;
          c.stroke();

          // Glowing orb.
          const orb = c.createRadialGradient(tipX - 0.06, tipY - 0.07, 0.02, tipX, tipY, 0.26);
          orb.addColorStop(0, '#FFFDE0');
          orb.addColorStop(0.35, '#DFFF7E');
          orb.addColorStop(0.75, '#35E6C8');
          orb.addColorStop(1, '#6440FF');
          c.shadowColor = 'rgba(164,255,122,0.95)';
          c.shadowBlur = 25 * s;
          c.fillStyle = orb;
          c.beginPath();
          c.arc(tipX, tipY, 0.23, 0, TAU);
          c.fill();
          c.shadowColor = 'transparent';
          c.shadowBlur = 0;
          c.strokeStyle = '#23124A';
          c.lineWidth = 0.035;
          c.stroke();
          c.fillStyle = 'rgba(255,255,255,0.82)';
          c.beginPath();
          c.ellipse(tipX - 0.075, tipY - 0.09, 0.055, 0.032, -0.6, 0, TAU);
          c.fill();
          c.restore();
        }

        // Bubble helmet rim.
        c.save();
        c.translate(0, 0.26);
        const rim = c.createLinearGradient(-2, -1.7, 2, 2);
        rim.addColorStop(0, 'rgba(168,248,255,0.88)');
        rim.addColorStop(0.3, 'rgba(255,255,255,0.28)');
        rim.addColorStop(0.62, 'rgba(255,124,240,0.64)');
        rim.addColorStop(1, 'rgba(120,244,255,0.82)');
        c.strokeStyle = rim;
        c.lineWidth = 0.052;
        c.shadowColor = 'rgba(105,236,255,0.85)';
        c.shadowBlur = 18 * s;
        c.beginPath();
        c.arc(0, 0, 2.04, 0, TAU);
        c.stroke();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
        // Glass reflections.
        c.strokeStyle = 'rgba(255,255,255,0.58)';
        c.lineWidth = 0.095;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(0, 0, 1.88, Math.PI * 1.07, Math.PI * 1.32);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.34)';
        c.lineWidth = 0.045;
        c.beginPath();
        c.arc(0, 0, 1.84, Math.PI * 0.18, Math.PI * 0.3);
        c.stroke();
        c.restore();

        // Third eye on the forehead.
        c.save();
        c.translate(0, -0.74 + Math.sin(t * 1.5) * 0.008);
        const blink = 1 - 0.5 * Math.pow(Math.max(0, Math.sin(t * 0.55 - 0.6)), 12);
        c.scale(1, blink);
        c.shadowColor = 'rgba(197,128,255,0.95)';
        c.shadowBlur = 20 * s;
        c.beginPath();
        c.moveTo(-0.27, 0);
        c.quadraticCurveTo(0, -0.25, 0.27, 0);
        c.quadraticCurveTo(0, 0.25, -0.27, 0);
        c.closePath();
        c.fillStyle = 'rgba(46,15,92,0.92)';
        c.fill();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
        const iris = c.createRadialGradient(0, 0, 0.01, 0, 0, 0.135);
        iris.addColorStop(0, '#FFF8B6');
        iris.addColorStop(0.45, '#57F3E0');
        iris.addColorStop(1, '#9A5CFF');
        c.fillStyle = iris;
        c.beginPath();
        c.arc(0, 0, 0.13, 0, TAU);
        c.fill();
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.ellipse(-0.045, -0.045, 0.035, 0.027, -0.5, 0, TAU);
        c.fill();
        c.strokeStyle = '#EAD9FF';
        c.lineWidth = 0.032;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-0.27, 0);
        c.quadraticCurveTo(0, -0.25, 0.27, 0);
        c.quadraticCurveTo(0, 0.25, -0.27, 0);
        c.closePath();
        c.stroke();
        // Three tiny lashes.
        c.lineWidth = 0.024;
        c.lineCap = 'round';
        for (const lx of [-0.15, 0, 0.15]) {
          c.beginPath();
          c.moveTo(lx, -0.13 + Math.abs(lx) * 0.3);
          c.lineTo(lx * 1.25, -0.22 + Math.abs(lx) * 0.35);
          c.stroke();
        }
        c.restore();

        // Star stickers on the cheeks.
        c.save();
        c.shadowColor = 'rgba(255,222,106,0.85)';
        c.shadowBlur = 10 * s;
        starPath(c, -0.82, 0.45, 0.16, 0.065, 4, 0.2 + Math.sin(t * 1.3) * 0.15);
        c.fillStyle = '#FFE66D';
        c.fill();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
        starPath(c, 0.8, 0.4, 0.125, 0.052, 4, -0.15 + Math.sin(t * 1.5 + 1) * 0.15);
        c.fillStyle = '#FF8AD8';
        c.fill();
        c.restore();
      });
      ctx.restore();

      // Ringed planet bobbing nearby.
      ctx.save();
      ctx.globalAlpha = a * 0.95;
      inFace(ctx, scene, (c) => {
        c.save();
        c.translate(2.14, -1.36 + Math.sin(t * 1.1) * 0.05);
        c.rotate(-0.32 + Math.sin(t * 0.5) * 0.08);
        const planet = c.createRadialGradient(-0.1, -0.1, 0.02, 0, 0, 0.31);
        planet.addColorStop(0, '#FFE4A6');
        planet.addColorStop(0.55, '#FF8E7E');
        planet.addColorStop(1, '#B84CC9');
        c.fillStyle = planet;
        c.beginPath();
        c.arc(0, 0, 0.27, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(255,226,128,0.95)';
        c.lineWidth = 0.055;
        c.beginPath();
        c.ellipse(0, 0.02, 0.47, 0.13, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.35)';
        c.lineWidth = 0.018;
        c.beginPath();
        c.ellipse(0, 0.02, 0.47, 0.13, 0, 0.2, 2.2);
        c.stroke();
        c.restore();
      });
      ctx.restore();
    }

    // Bright foreground twinkles.
    const brightSpots: Array<[number, number, number]> = [
      [0.1, 0.22, 15],
      [0.9, 0.16, 12],
      [0.08, 0.78, 11],
      [0.93, 0.82, 14],
      [0.22, 0.52, 7],
      [0.82, 0.56, 8],
      [0.32, 0.1, 7],
      [0.68, 0.9, 8],
    ];
    brightSpots.forEach(([nx, ny, size], i) => {
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i * 1.7));
      ctx.save();
      ctx.globalAlpha = a * pulse;
      ctx.shadowColor = 'rgba(150,224,255,0.9)';
      ctx.shadowBlur = 14 * s;
      sparkle(ctx, W * nx, H * ny, size * s, i % 2 === 0 ? '#E9FBFF' : '#FFE18C', 0.2 + i * 0.3);
      ctx.restore();
    });

    drawVignette(ctx, W, H, '7,4,34', 0.58, 0.42, 1);
    drawGrain(ctx, W, H, t, 0.18);

    ctx.save();
    ctx.globalAlpha = a * 0.9;
    setFont(ctx, 500, 14 * s, MONO, 3.2 * s);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#B9FFF2';
    ctx.shadowColor = 'rgba(72,35,180,0.9)';
    ctx.shadowBlur = 8 * s;
    ctx.fillText('SPACE CADET // SECTOR 09', 38 * s, H - 34 * s);
    ctx.restore();

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Royal Mess                                                          */
/* ------------------------------------------------------------------ */

function drawBaroqueFrame(ctx: CanvasRenderingContext2D, W: number, H: number, s: number) {
  const inset = 4 * s;
  const thick = 22 * s;
  const outerR = 18 * s;
  const innerR = 14 * s;

  ctx.save();
  // Gilded bar.
  ctx.beginPath();
  ctx.roundRect(inset, inset, W - inset * 2, H - inset * 2, outerR);
  ctx.roundRect(inset + thick, inset + thick, W - (inset + thick) * 2, H - (inset + thick) * 2, innerR);
  const gold = ctx.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#8A5B1B');
  gold.addColorStop(0.16, '#F7DD8A');
  gold.addColorStop(0.33, '#B77E28');
  gold.addColorStop(0.52, '#FFEFB4');
  gold.addColorStop(0.7, '#B27923');
  gold.addColorStop(0.86, '#F3D27B');
  gold.addColorStop(1, '#805115');
  ctx.fillStyle = gold;
  ctx.fill('evenodd');

  // Outer + inner ink lines.
  ctx.strokeStyle = '#2A1608';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.roundRect(inset, inset, W - inset * 2, H - inset * 2, outerR);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,241,190,0.55)';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.roundRect(inset + thick + 6 * s, inset + thick + 6 * s, W - (inset + thick + 6 * s) * 2, H - (inset + thick + 6 * s) * 2, innerR + 2 * s);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42,22,8,0.45)';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.roundRect(inset + thick - 2 * s, inset + thick - 2 * s, W - (inset + thick - 2 * s) * 2, H - (inset + thick - 2 * s) * 2, innerR);
  ctx.stroke();

  // Pearl beading down the middle of the bar.
  const mid = inset + thick / 2;
  const step = 54 * s;
  const insetCorner = 58 * s;
  for (let x = insetCorner; x <= W - insetCorner; x += step) {
    for (const y of [mid, H - mid]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2 * s, 0, TAU);
      ctx.fillStyle = '#FFF4CC';
      ctx.fill();
      ctx.strokeStyle = 'rgba(58,33,10,0.65)';
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();
    }
  }
  for (let y = insetCorner; y <= H - insetCorner; y += step) {
    for (const x of [mid, W - mid]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2 * s, 0, TAU);
      ctx.fillStyle = '#FFF4CC';
      ctx.fill();
      ctx.strokeStyle = 'rgba(58,33,10,0.65)';
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();
    }
  }

  // Corner medallions with tiny sunbursts.
  const corners: Array<[number, number]> = [
    [inset + 20 * s, inset + 20 * s],
    [W - inset - 20 * s, inset + 20 * s],
    [inset + 20 * s, H - inset - 20 * s],
    [W - inset - 20 * s, H - inset - 20 * s],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16 * s, 0, TAU);
    ctx.fillStyle = '#2B160A';
    ctx.fill();
    ctx.strokeStyle = '#FFE8A1';
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    starPath(ctx, 0, 0, 9.5 * s, 3.8 * s, 8, Math.PI / 8);
    ctx.fillStyle = '#FFE8A1';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 2.3 * s, 0, TAU);
    ctx.fillStyle = '#D6533C';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

const royalMess: FilterDef = {
  id: 'royal-mess',
  name: 'Royal Mess',
  category: 'wild',
  categoryLabel: 'Wild',
  description: 'A baroque wig, a hefty crown, and a museum-worthy frame.',
  tags: ['baroque', 'crown', 'dramatic'],
  swatch: { bg: '#5B2B2E', accent: '#F2C65A', ink: '#2B160D' },
  grade: { brightness: 1.0, contrast: 1.15, saturate: 1.06, sepia: 0.22, hueRotate: -4 },
  glow: { blur: 18, alpha: 0.13 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Oil-painting light.
    lightWash(ctx, W, H, W * 0.5, H * 0.26, W * 0.62, '255,206,118', 0.24, 'screen');
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.4,
      1,
      [
        [0, 'rgba(255,208,128,0.38)'],
        [0.55, 'rgba(124,65,24,0.24)'],
        [1, 'rgba(24,10,4,0.56)'],
      ],
      'soft-light',
    );

    if (face) {
      // Rosy painterly cheeks.
      ctx.save();
      ctx.globalAlpha = a * 0.65;
      ctx.globalCompositeOperation = 'soft-light';
      for (const cheek of [face.cheekL, face.cheekR]) {
        const r = face.eyeDist * 0.7;
        const g = ctx.createRadialGradient(cheek.x, cheek.y, 1, cheek.x, cheek.y, r);
        g.addColorStop(0, 'rgba(224,70,64,0.55)');
        g.addColorStop(1, 'rgba(224,70,64,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cheek.x - r, cheek.y - r, r * 2, r * 2);
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = a * 0.98;
      inFace(ctx, scene, (c) => {
        // Powdered wig in three fluffy tiers per side.
        for (const side of [-1, 1] as const) {
          const tiers: Array<[number, number, number]> = [
            [1.44, -0.12, 0.46],
            [1.4, 0.48, 0.49],
            [1.24, 1.08, 0.43],
            [1.06, 1.52, 0.3],
          ];
          tiers.forEach(([tx, ty, sc], i) => {
            const breathe = Math.sin(t * 1.1 + i * 0.9 + side) * 0.012;
            c.save();
            c.translate(side * tx, ty + breathe);
            c.scale(side * sc, sc);
            const wig = c.createLinearGradient(0, -0.6, 0, 0.45);
            wig.addColorStop(0, '#FCF7EC');
            wig.addColorStop(0.55, '#EFE5D2');
            wig.addColorStop(1, '#C9B99C');
            puffyCloud(c, wig, 'rgba(39,21,8,0.36)');
            // Sculpted curls.
            c.strokeStyle = 'rgba(112,92,66,0.55)';
            c.lineWidth = 0.055;
            c.lineCap = 'round';
            c.beginPath();
            c.arc(-0.42, 0.02, 0.24, -0.4, 2.1);
            c.stroke();
            c.beginPath();
            c.arc(0.16, -0.02, 0.27, 0.5, 3.0);
            c.stroke();
            c.beginPath();
            c.arc(0.56, 0.1, 0.2, 1.1, 3.7);
            c.stroke();
            c.strokeStyle = 'rgba(255,255,255,0.65)';
            c.lineWidth = 0.04;
            c.beginPath();
            c.arc(-0.24, -0.18, 0.26, 3.55, 4.65);
            c.stroke();
            c.restore();
          });
        }

        // Crown.
        c.save();
        c.translate(0, -1.21 + Math.sin(t * 0.9) * 0.012);
        c.rotate(-0.025 + Math.sin(t * 0.6) * 0.01);
        // Velvet cap showing through the arches.
        const cap = c.createLinearGradient(0, -0.55, 0, 0.1);
        cap.addColorStop(0, '#A5263F');
        cap.addColorStop(1, '#5A1024');
        c.fillStyle = cap;
        c.beginPath();
        c.ellipse(0, -0.26, 1.16, 0.3, 0, Math.PI, TAU);
        c.lineTo(1.16, -0.26);
        c.quadraticCurveTo(0, -0.08, -1.16, -0.26);
        c.closePath();
        c.fill();
        c.strokeStyle = 'rgba(42,16,10,0.55)';
        c.lineWidth = 0.035;
        c.stroke();
        // Main gold silhouette.
        c.beginPath();
        c.moveTo(-1.26, 0);
        c.lineTo(-1.42, -0.72);
        c.lineTo(-0.86, -0.44);
        c.lineTo(-0.56, -0.83);
        c.lineTo(-0.26, -0.47);
        c.lineTo(0, -0.9);
        c.lineTo(0.26, -0.47);
        c.lineTo(0.56, -0.83);
        c.lineTo(0.86, -0.44);
        c.lineTo(1.42, -0.72);
        c.lineTo(1.26, 0);
        c.closePath();
        const gold = c.createLinearGradient(0, -0.95, 0, 0.05);
        gold.addColorStop(0, '#9E6B1C');
        gold.addColorStop(0.22, '#FFEB9C');
        gold.addColorStop(0.48, '#D9A13B');
        gold.addColorStop(0.7, '#FFF2B7');
        gold.addColorStop(1, '#AE7826');
        c.fillStyle = gold;
        c.shadowColor = 'rgba(12,6,2,0.55)';
        c.shadowBlur = 16 * s;
        c.shadowOffsetY = 5 * s;
        c.fill();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
        c.strokeStyle = '#3B2208';
        c.lineWidth = 0.055;
        c.lineJoin = 'round';
        c.stroke();

        // Band + engraving.
        c.strokeStyle = 'rgba(72,40,8,0.45)';
        c.lineWidth = 0.03;
        c.beginPath();
        c.moveTo(-1.22, -0.22);
        c.lineTo(1.22, -0.22);
        c.stroke();
        c.strokeStyle = 'rgba(255,251,220,0.55)';
        c.lineWidth = 0.022;
        c.beginPath();
        c.moveTo(-1.12, -0.07);
        c.lineTo(-0.4, -0.07);
        c.moveTo(0.24, -0.07);
        c.lineTo(1.06, -0.07);
        c.stroke();

        // Jewels on the band.
        const jewels: Array<[number, string, number]> = [
          [0, '#D6374A', 0.115],
          [-0.44, '#2E8B78', 0.08],
          [0.44, '#2E8B78', 0.08],
          [-0.86, '#3D5CCB', 0.07],
          [0.86, '#3D5CCB', 0.07],
        ];
        for (const [jx, color, r] of jewels) {
          c.beginPath();
          c.arc(jx, -0.12, r, 0, TAU);
          const jewel = c.createRadialGradient(jx - r * 0.3, -0.12 - r * 0.3, 0.01, jx, -0.12, r);
          jewel.addColorStop(0, '#FFFFFF');
          jewel.addColorStop(0.25, color);
          jewel.addColorStop(1, '#26120C');
          c.fillStyle = jewel;
          c.fill();
          c.strokeStyle = '#3B2208';
          c.lineWidth = 0.028;
          c.stroke();
        }

        // Gold pearls on the points.
        const points: Array<[number, number]> = [
          [-1.42, -0.74],
          [-0.56, -0.86],
          [0, -0.94],
          [0.56, -0.86],
          [1.42, -0.74],
          [-0.86, -0.46],
          [0.86, -0.46],
        ];
        for (const [px, py] of points) {
          c.beginPath();
          c.arc(px, py, 0.072, 0, TAU);
          c.fillStyle = '#FFF7DC';
          c.fill();
          c.strokeStyle = '#3B2208';
          c.lineWidth = 0.026;
          c.stroke();
        }
        c.restore();

        // Heart-shaped beauty mark.
        c.save();
        c.translate(0.76, 0.4);
        c.rotate(0.18);
        heartPath(c, 0, 0, 0.16);
        c.fillStyle = '#321A13';
        c.fill();
        c.restore();
      });
      ctx.restore();
    }

    // Floating gold dust.
    for (let i = 0; i < 12; i++) {
      const pulse = 0.25 + 0.75 * Math.abs(Math.sin(t * 0.9 + i * 1.6));
      const x = W * (0.08 + randAt(15.2, i) * 0.84);
      const y = H * (0.12 + randAt(6.4, i) * 0.76) + Math.sin(t * 0.5 + i) * 12 * s;
      ctx.save();
      ctx.globalAlpha = a * pulse * 0.85;
      ctx.shadowColor = 'rgba(255,208,110,0.9)';
      ctx.shadowBlur = 12 * s;
      sparkle(ctx, x, y, (4 + randAt(3.1, i) * 6) * s, '#FFE9A8', t * 0.2 + i);
      ctx.restore();
    }

    drawVignette(ctx, W, H, '20,10,4', 0.72, 0.35, 1);
    drawGrain(ctx, W, H, t, 0.33);

    drawBaroqueFrame(ctx, W, H, s);

    // Museum plaque.
    ctx.save();
    ctx.globalAlpha = a * 0.96;
    setFont(ctx, 400, 38 * s, SERIF, 7 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 12 * s;
    ctx.shadowOffsetY = 2 * s;
    ctx.fillStyle = '#FBE7AF';
    ctx.fillText('ROYAL MESS', W / 2 + 3 * s, H - 56 * s);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(251,231,175,0.85)';
    starPath(ctx, W / 2 - 168 * s, H - 67 * s, 7 * s, 2.8 * s, 4, 0.2);
    ctx.fill();
    starPath(ctx, W / 2 + 168 * s, H - 67 * s, 7 * s, 2.8 * s, 4, 0.2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  },
};

export const WILD_FILTERS: FilterDef[] = [paperRiot, cosmicKid, royalMess];
