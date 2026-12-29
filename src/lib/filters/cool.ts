import type { FilterDef } from '../../types';
import {
  TAU,
  clamp,
  drawGrain,
  drawScanlines,
  drawVignette,
  formatVhsDate,
  lightWash,
  linearWash,
  rng,
  rr,
} from '../draw';
import { MONO, inFace, setFont } from './helpers';

/* ------------------------------------------------------------------ */
/* Neon Arcade                                                         */
/* ------------------------------------------------------------------ */

const NEON_EDGES: Array<[number, number]> = [
  // jaw contour
  [234, 93], [93, 132], [132, 58], [58, 172], [172, 136], [136, 150],
  [150, 149], [149, 176], [176, 148], [148, 377], [377, 400], [400, 378],
  [378, 379], [379, 365], [365, 397], [397, 454],
  // left cheek web
  [234, 50], [50, 101], [101, 36], [36, 142], [142, 203], [203, 58],
  [132, 36], [132, 142], [203, 116], [116, 50], [116, 36], [33, 50],
  // right cheek web
  [454, 280], [280, 330], [330, 266], [266, 371], [371, 421], [421, 379],
  [365, 266], [365, 371], [421, 345], [345, 280], [345, 266], [362, 280],
  // left eye double ring
  [33, 7], [7, 163], [163, 144], [144, 145], [145, 153], [153, 154], [154, 155], [155, 133],
  [33, 246], [246, 161], [161, 160], [160, 159], [159, 158], [158, 157], [157, 173], [173, 155],
  // right eye double ring
  [362, 382], [382, 381], [381, 380], [380, 374], [374, 373], [373, 390], [390, 249], [249, 263],
  [263, 466], [466, 388], [388, 387], [387, 386], [386, 385], [385, 384], [384, 398], [398, 362],
  // brows
  [70, 63], [63, 105], [105, 66], [66, 107], [46, 53], [53, 52], [52, 65], [65, 55],
  [300, 296], [296, 334], [334, 293], [293, 336], [276, 283], [283, 282], [282, 295], [295, 285],
  // nose + forehead
  [10, 168], [168, 6], [6, 197], [197, 195], [195, 5], [5, 4], [4, 1], [1, 2],
  [168, 8], [8, 151], [151, 9], [9, 10],
  [129, 98], [98, 2], [2, 327], [327, 358], [98, 97], [97, 2], [2, 326], [326, 327],
  [4, 98], [4, 327], [168, 133], [168, 362], [133, 197], [362, 197], [197, 105], [197, 334],
];

const NEON_ACCENTS: Array<[number, number]> = [
  [234, 50], [50, 101], [454, 280], [280, 330], [33, 7], [145, 153],
  [263, 249], [373, 390], [98, 2], [327, 2], [70, 105], [300, 334],
];

const NEON_NODES = [33, 133, 362, 263, 1, 2, 98, 327, 10, 151, 152, 234, 454, 50, 280];

const neonArcade: FilterDef = {
  id: 'neon-arcade',
  name: 'Neon Arcade',
  category: 'cool',
  categoryLabel: 'Cool',
  description: 'Glowing wireframe, a hologram visor, and full sci-fi HUD.',
  tags: ['cyber', 'neon', 'glitch'],
  swatch: { bg: '#1A1042', accent: '#53F4FF', ink: '#E9FBFF' },
  grade: { brightness: 0.98, contrast: 1.17, saturate: 1.22, sepia: 0, hueRotate: -14 },
  glow: { blur: 14, alpha: 0.18 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      1,
      1,
      [
        [0, 'rgba(30,72,255,0.52)'],
        [0.48, 'rgba(66,18,152,0.42)'],
        [1, 'rgba(255,32,150,0.42)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.88, H * 0.1, W * 0.6, '62,241,255', 0.3, 'screen');
    lightWash(ctx, W, H, W * 0.08, H * 0.92, W * 0.6, '255,46,176', 0.3, 'screen');

    if (face) {
      const pts = face.pts;

      // Cyan wireframe.
      ctx.save();
      ctx.globalAlpha = a * 0.52;
      ctx.strokeStyle = '#6FF7FF';
      ctx.lineWidth = Math.max(1.1, 1.3 * s);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = '#3DE9FF';
      ctx.shadowBlur = 8 * s;
      ctx.beginPath();
      for (const [i, j] of NEON_EDGES) {
        const p = pts[i];
        const q = pts[j];
        if (!p || !q) continue;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
      ctx.restore();

      // Magenta accent lines.
      ctx.save();
      ctx.globalAlpha = a * 0.7;
      ctx.strokeStyle = '#FF5BD8';
      ctx.lineWidth = Math.max(1.3, 1.7 * s);
      ctx.shadowColor = '#FF3ACB';
      ctx.shadowBlur = 10 * s;
      ctx.beginPath();
      for (const [i, j] of NEON_ACCENTS) {
        const p = pts[i];
        const q = pts[j];
        if (!p || !q) continue;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
      ctx.restore();

      // Bright tracking nodes.
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = '#EBFEFF';
      ctx.shadowColor = '#63F5FF';
      ctx.shadowBlur = 9 * s;
      for (const idx of NEON_NODES) {
        const p = pts[idx];
        if (!p) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6 * s, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // Iris target rings.
      ctx.save();
      ctx.globalAlpha = a * 0.82;
      ctx.strokeStyle = '#FF62DA';
      ctx.lineWidth = 2 * s;
      ctx.shadowColor = '#FF3ECF';
      ctx.shadowBlur = 10 * s;
      for (const idx of [468, 473]) {
        const p = pts[idx];
        if (!p) continue;
        const r = face.eyeDist * 0.14;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.28, 0, TAU);
        ctx.fillStyle = '#FFF2FF';
        ctx.fill();
      }
      ctx.restore();

      // Hologram visor.
      ctx.save();
      ctx.globalAlpha = a * 0.96;
      inFace(ctx, scene, (c) => {
        const vx = -0.9;
        const vy = -0.26;
        const vw = 1.8;
        const vh = 0.52;
        const vr = 0.23;
        const grad = c.createLinearGradient(vx, 0, vx + vw, 0);
        grad.addColorStop(0, 'rgba(255,54,196,0.72)');
        grad.addColorStop(0.42, 'rgba(122,82,255,0.62)');
        grad.addColorStop(0.74, 'rgba(64,196,255,0.58)');
        grad.addColorStop(1, 'rgba(64,246,255,0.76)');
        // Side arms.
        c.save();
        c.strokeStyle = 'rgba(118,244,255,0.8)';
        c.lineWidth = 0.04;
        c.lineCap = 'round';
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(side * 0.86, -0.04);
          c.lineTo(side * 1.14, -0.1);
          c.stroke();
        }
        c.restore();

        c.save();
        c.shadowColor = 'rgba(78,238,255,0.95)';
        c.shadowBlur = 24 * s;
        rr(c, vx, vy, vw, vh, vr);
        c.fillStyle = grad;
        c.fill();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;

        // Clipped glass sheen + scanning line.
        c.save();
        rr(c, vx, vy, vw, vh, vr);
        c.clip();
        const sheen = c.createLinearGradient(vx, vy, vx + vw * 0.55, vy + vh);
        sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
        sheen.addColorStop(0.28, 'rgba(255,255,255,0.04)');
        sheen.addColorStop(0.5, 'rgba(255,255,255,0.16)');
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sheen;
        c.fillRect(vx, vy, vw, vh);
        const scanX = vx + ((t * 0.55) % 1) * (vw + 0.3) - 0.15;
        c.fillStyle = 'rgba(255,255,255,0.28)';
        c.beginPath();
        c.moveTo(scanX, vy);
        c.lineTo(scanX + 0.12, vy);
        c.lineTo(scanX - 0.02, vy + vh);
        c.lineTo(scanX - 0.14, vy + vh);
        c.closePath();
        c.fill();
        // Fine horizontal display lines.
        c.strokeStyle = 'rgba(255,255,255,0.13)';
        c.lineWidth = 0.011;
        for (let i = 1; i < 6; i++) {
          const y = vy + (vh * i) / 6;
          c.beginPath();
          c.moveTo(vx, y);
          c.lineTo(vx + vw, y);
          c.stroke();
        }
        c.restore();

        // Rim + HUD ticks.
        const rim = c.createLinearGradient(vx, vy, vx + vw, vy + vh);
        rim.addColorStop(0, '#FFB7F3');
        rim.addColorStop(0.45, '#A5A8FF');
        rim.addColorStop(1, '#C9FDFF');
        c.save();
        c.shadowColor = 'rgba(84,238,255,0.9)';
        c.shadowBlur = 16 * s;
        rr(c, vx, vy, vw, vh, vr);
        c.strokeStyle = rim;
        c.lineWidth = 0.055;
        c.stroke();
        c.shadowBlur = 0;
        rr(c, vx + 0.05, vy + 0.05, vw - 0.1, vh - 0.1, vr - 0.04);
        c.strokeStyle = 'rgba(255,255,255,0.3)';
        c.lineWidth = 0.016;
        c.stroke();

        c.strokeStyle = 'rgba(255,255,255,0.78)';
        c.lineWidth = 0.02;
        c.lineCap = 'round';
        c.beginPath();
        // Center reticle.
        c.moveTo(-0.11, 0);
        c.lineTo(-0.032, 0);
        c.moveTo(0.032, 0);
        c.lineTo(0.11, 0);
        c.moveTo(0, -0.095);
        c.lineTo(0, -0.03);
        c.moveTo(0, 0.03);
        c.lineTo(0, 0.095);
        // Edge ticks.
        for (const side of [-1, 1]) {
          c.moveTo(side * 0.7, -0.075);
          c.lineTo(side * 0.7, 0.075);
          c.moveTo(side * 0.76, -0.04);
          c.lineTo(side * 0.76, 0.04);
        }
        c.stroke();
        c.restore();
        c.restore();
      });
      ctx.restore();
    }

    // Edge colour fringing, darkness, then glitch bursts.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const fringeL = ctx.createLinearGradient(0, 0, W * 0.12, 0);
    fringeL.addColorStop(0, 'rgba(63,236,255,0.24)');
    fringeL.addColorStop(1, 'rgba(63,236,255,0)');
    ctx.fillStyle = fringeL;
    ctx.fillRect(0, 0, W * 0.12, H);
    const fringeR = ctx.createLinearGradient(W, 0, W * 0.88, 0);
    fringeR.addColorStop(0, 'rgba(255,52,196,0.24)');
    fringeR.addColorStop(1, 'rgba(255,52,196,0)');
    ctx.fillStyle = fringeR;
    ctx.fillRect(W * 0.88, 0, W * 0.12, H);
    ctx.restore();

    drawVignette(ctx, W, H, '10,4,42', 0.56, 0.46, 1);

    // Occasional horizontal glitch tears.
    const burst = Math.max(0, Math.sin(t * 1.9 + 0.4) * Math.cos(t * 0.71 + 1.3));
    if (burst > 0.62) {
      const strength = clamp((burst - 0.62) / 0.38, 0, 1);
      const tick = Math.floor(t * 14);
      const r = rng(tick * 7919 + 17);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const cw = ctx.canvas.width;
      const ch = ctx.canvas.height;
      for (let i = 0; i < 5; i++) {
        const y = Math.floor(r() * ch);
        const h = Math.max(2, Math.floor((4 + r() * 22) * s));
        const dx = (r() * 2 - 1) * 48 * s * strength;
        ctx.drawImage(ctx.canvas, 0, y, cw, h, dx, y, cw, h);
        const gapX = dx > 0 ? 0 : cw + dx;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,58,204,0.28)' : 'rgba(72,241,255,0.26)';
        ctx.fillRect(gapX, y, Math.abs(dx) + 1, h);
      }
      ctx.restore();
    }

    // HUD corner brackets + microcopy.
    ctx.save();
    ctx.globalAlpha = a * 0.85;
    ctx.strokeStyle = 'rgba(111,247,255,0.7)';
    ctx.lineWidth = 2.6 * s;
    ctx.lineCap = 'square';
    const inset = 24 * s;
    const len = 32 * s;
    for (const [x, y, sx, sy] of [
      [inset, inset, 1, 1],
      [W - inset, inset, -1, 1],
      [inset, H - inset, 1, -1],
      [W - inset, H - inset, -1, -1],
    ] as Array<[number, number, number, number]>) {
      ctx.beginPath();
      ctx.moveTo(x + sx * len, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * len);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = a * 0.92;
    setFont(ctx, 500, 14 * s, MONO, 2.6 * s);
    ctx.fillStyle = 'rgba(153,247,255,0.92)';
    ctx.shadowColor = 'rgba(44,225,255,0.7)';
    ctx.shadowBlur = 8 * s;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText('NEON ARCADE // SYS.ONLINE', 48 * s, 64 * s);
    ctx.textAlign = 'right';
    ctx.fillText('SIGNAL 100%', W - 48 * s, 64 * s);
    ctx.textAlign = 'left';
    ctx.fillText('> SUBJECT: ICONIC', 48 * s, H - 48 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,155,233,0.92)';
    ctx.shadowColor = 'rgba(255,72,207,0.7)';
    ctx.fillText('CH.09 // 144HZ', W - 48 * s, H - 48 * s);
    ctx.restore();

    drawScanlines(ctx, W, H, 0.2);
    drawGrain(ctx, W, H, t, 0.16);

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Static FM                                                           */
/* ------------------------------------------------------------------ */

function drawVhsText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  s: number,
  ghost = true,
) {
  ctx.save();
  if (ghost) {
    ctx.fillStyle = 'rgba(255,62,194,0.62)';
    ctx.fillText(value, x - 3.2 * s, y);
    ctx.fillStyle = 'rgba(76,226,255,0.62)';
    ctx.fillText(value, x + 3.2 * s, y);
  }
  ctx.fillStyle = '#FFFDF4';
  ctx.fillText(value, x, y);
  ctx.restore();
}

const staticFm: FilterDef = {
  id: 'static-fm',
  name: 'Static FM',
  category: 'cool',
  categoryLabel: 'Cool',
  description: 'Found-footage VHS, tracking wobble, and a timestamp to prove it.',
  tags: ['vhs', 'glitch', 'retro-tech'],
  swatch: { bg: '#25206B', accent: '#FF5C9E', ink: '#F7F1FF' },
  grade: { brightness: 0.985, contrast: 1.06, saturate: 0.82, sepia: 0.12, hueRotate: -6 },
  glow: { blur: 16, alpha: 0.22 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Faded tape colour.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      1,
      1,
      [
        [0, 'rgba(86,92,255,0.4)'],
        [0.5, 'rgba(255,104,190,0.24)'],
        [1, 'rgba(60,232,218,0.34)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.94, H * 0.08, W * 0.62, '112,72,255', 0.24, 'screen');

    // Self-referential tape glitches.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;

    // Rolling tracking band.
    const bandH = Math.max(40, 86 * s);
    const bandY = ((t * 0.052) % 1) * (ch + bandH * 2) - bandH * 1.5;
    if (bandY + bandH > 0 && bandY < ch) {
      const y0 = Math.max(0, Math.floor(bandY));
      const y1 = Math.min(ch, Math.ceil(bandY + bandH));
      const bh = y1 - y0;
      if (bh > 4) {
        const shift = Math.sin(t * 11) * 12 * s + Math.sin(t * 4.3) * 7 * s;
        const sub = Math.max(1, Math.round(bh / 3));
        for (let i = 0; i < 3; i++) {
          const sy = y0 + i * sub;
          const sh = Math.min(sub, ch - sy);
          if (sh <= 0) continue;
          const dx = shift * (1 - i * 0.22) + Math.sin(t * 17 + i * 2.2) * 4 * s;
          ctx.drawImage(ctx.canvas, 0, sy, cw, sh, dx, sy, cw, sh);
        }
        ctx.fillStyle = 'rgba(248,242,255,0.16)';
        ctx.fillRect(0, y0, cw, bh);
        ctx.fillStyle = 'rgba(8,4,26,0.16)';
        ctx.fillRect(0, y0 + bh * 0.32, cw, bh * 0.3);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(0, y0 + bh * 0.88, cw, Math.max(1, 2 * s));
      }
    }

    // Sudden tracking tears.
    const wave = Math.pow(Math.max(0, Math.sin(t * 1.05 + 0.4)), 10);
    if (wave > 0.08) {
      const tick = Math.floor(t * 12);
      const r = rng(tick * 104729 + 7);
      const count = 3 + Math.floor(wave * 3);
      for (let i = 0; i < count; i++) {
        const y = Math.floor(r() * ch);
        const h = Math.max(2, Math.floor((3 + r() * 26) * s));
        const dx = (r() * 2 - 1) * 58 * s * (0.45 + wave);
        ctx.drawImage(ctx.canvas, 0, y, cw, Math.min(h, ch - y), dx, y, cw, Math.min(h, ch - y));
        const gapX = dx > 0 ? 0 : cw + dx;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,72,198,0.3)' : 'rgba(94,238,255,0.28)';
        ctx.fillRect(gapX, y, Math.abs(dx) + 1, Math.min(h, ch - y));
      }
    }
    ctx.restore();

    // Tape fringing + vignette.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const fl = ctx.createLinearGradient(0, 0, W * 0.11, 0);
    fl.addColorStop(0, 'rgba(86,236,255,0.2)');
    fl.addColorStop(1, 'rgba(86,236,255,0)');
    ctx.fillStyle = fl;
    ctx.fillRect(0, 0, W * 0.11, H);
    const fr = ctx.createLinearGradient(W, 0, W * 0.89, 0);
    fr.addColorStop(0, 'rgba(255,58,186,0.2)');
    fr.addColorStop(1, 'rgba(255,58,186,0)');
    ctx.fillStyle = fr;
    ctx.fillRect(W * 0.89, 0, W * 0.11, H);
    ctx.restore();

    drawVignette(ctx, W, H, '10,6,30', 0.54, 0.44, 1);
    // VHS chroma noise + scanlines over the whole picture.
    for (let i = 0; i < 2; i++) {
      const y = H * (0.2 + randBand(t, i));
      const g = ctx.createLinearGradient(0, y - 6 * s, 0, y + 6 * s);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.12)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 6 * s, W, 12 * s);
    }
    drawScanlines(ctx, W, H, 0.28);
    drawGrain(ctx, W, H, t, 0.5, 'overlay');

    // OSD: PLAY ▶
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.moveTo(48 * s + 3 * s, 40 * s + 4 * s);
    ctx.lineTo(48 * s + 3 * s, 68 * s + 4 * s);
    ctx.lineTo(72 * s + 3 * s, 54 * s + 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFDF4';
    ctx.beginPath();
    ctx.moveTo(48 * s, 40 * s);
    ctx.lineTo(48 * s, 68 * s);
    ctx.lineTo(72 * s, 54 * s);
    ctx.closePath();
    ctx.fill();
    setFont(ctx, 600, 30 * s, MONO, 2.4 * s);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowOffsetX = 3 * s;
    ctx.shadowOffsetY = 3 * s;
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFDF4';
    ctx.fillText('PLAY', 84 * s, 64 * s);
    ctx.restore();

    // OSD: SP badge.
    ctx.save();
    ctx.strokeStyle = '#FFFDF4';
    ctx.lineWidth = 3.2 * s;
    ctx.fillStyle = 'rgba(16,10,44,0.32)';
    rr(ctx, W - 112 * s, 36 * s, 66 * s, 38 * s, 6 * s);
    ctx.fill();
    ctx.stroke();
    setFont(ctx, 600, 20 * s, MONO, 2 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFDF4';
    ctx.fillText('SP', W - 77 * s, 56 * s);
    ctx.restore();

    // OSD: channel.
    ctx.save();
    setFont(ctx, 500, 23 * s, MONO, 2.4 * s);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowOffsetX = 3 * s;
    ctx.shadowOffsetY = 3 * s;
    drawVhsText(ctx, 'CH 03', 46 * s, H - 42 * s, s);
    ctx.restore();

    // OSD: live timestamp.
    const now = new Date();
    const dateLine = formatVhsDate(now);
    const timeLine = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(15,10,80,0.85)';
    ctx.shadowBlur = 8 * s;
    setFont(ctx, 500, 21 * s, MONO, 2.2 * s);
    drawVhsText(ctx, dateLine, W - 46 * s, H - 70 * s, s);
    setFont(ctx, 500, 27 * s, MONO, 2 * s);
    drawVhsText(ctx, timeLine, W - 46 * s, H - 36 * s, s);
    ctx.restore();

    // Faint safety line.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.roundRect(14 * s, 14 * s, W - 28 * s, H - 28 * s, 18 * s);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  },
};

function randBand(t: number, i: number) {
  const tick = Math.floor(t * 2.2 + i * 0.37);
  const v = Math.sin(tick * 127.1 + i * 311.7) * 43758.5453;
  return 0.2 + (v - Math.floor(v)) * 0.6;
}

export const COOL_FILTERS: FilterDef[] = [neonArcade, staticFm];
