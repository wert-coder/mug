import type { FilterDef } from '../../types';
import { highFive } from './highFive';
import {
  clamp,
  drawGrain,
  drawScanlines,
  drawVignette,
  formatMonoTime,
  formatVhsDate,
  rng,
  rr,
} from '../draw';
import { bloom, glitchScan } from '../fx';
import { MONO, inFace, linearWash, setFont } from './helpers';

/* ------------------------------------------------------------------ */
/* Neon Arcade — 1984 arcade cabinet CRT                               */
/* ------------------------------------------------------------------ */

const NEON_CYCLE = 3.8;
const NEON_BURST = 0.18;

function drawNeonFloor(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  horizon: number,
  t: number,
  s: number,
  a: number,
) {
  ctx.save();
  ctx.globalAlpha = a;

  // Deep dusk over the floor.
  const dusk = ctx.createLinearGradient(0, horizon, 0, H);
  dusk.addColorStop(0, 'rgba(24,12,88,0.72)');
  dusk.addColorStop(0.45, 'rgba(10,8,52,0.8)');
  dusk.addColorStop(1, 'rgba(6,5,30,0.9)');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, horizon, W, H - horizon);

  // Soft horizon bloom: cool halo behind the vanishing point.
  ctx.globalCompositeOperation = 'screen';
  const halo = ctx.createLinearGradient(0, horizon - 46 * s, 0, horizon + 34 * s);
  halo.addColorStop(0, 'rgba(91,43,224,0)');
  halo.addColorStop(0.42, 'rgba(255,46,154,0.34)');
  halo.addColorStop(0.56, 'rgba(35,229,240,0.3)');
  halo.addColorStop(1, 'rgba(35,229,240,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, horizon - 46 * s, W, 80 * s);

  // Perspective rails from the vanishing point to the bottom edge.
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(35,229,240,0.8)';
  ctx.shadowBlur = 8 * s;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.strokeStyle = 'rgba(35,229,240,0.5)';
  const vpX = W * 0.5;
  ctx.beginPath();
  for (let i = -10; i <= 10; i++) {
    ctx.moveTo(vpX + i * W * 0.014, horizon);
    ctx.lineTo(vpX + i * W * 0.24, H * 1.01);
  }
  ctx.stroke();

  // Cross lines rushing toward the camera on a seamless 2.4s loop.
  ctx.shadowColor = 'rgba(255,46,154,0.85)';
  ctx.strokeStyle = 'rgba(255,96,190,0.66)';
  const phase = (((t / 2.4) % 1) + 1) % 1;
  const rows = 8;
  const depth = H - horizon;
  for (let i = 0; i < rows; i++) {
    const p = Math.pow((i + phase) / rows, 2.2);
    const y = horizon + p * depth * 1.02;
    const fade = clamp(p * 3.2, 0, 1);
    ctx.globalAlpha = a * fade;
    ctx.lineWidth = Math.max(0.8, (0.8 + p * 2.4) * s);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.globalAlpha = a;

  // Crisp horizon line: cyan at the shoulders melting to a hot pink core.
  ctx.shadowColor = 'rgba(255,46,154,0.9)';
  ctx.shadowBlur = 14 * s;
  const line = ctx.createLinearGradient(0, 0, W, 0);
  line.addColorStop(0, 'rgba(35,229,240,0)');
  line.addColorStop(0.16, 'rgba(35,229,240,0.85)');
  line.addColorStop(0.5, '#FFD8F2');
  line.addColorStop(0.84, 'rgba(255,46,154,0.85)');
  line.addColorStop(1, 'rgba(255,46,154,0)');
  ctx.fillStyle = line;
  const lineH = Math.max(1.6, 2.6 * s);
  ctx.fillRect(W * 0.04, horizon - lineH / 2, W * 0.92, lineH);

  ctx.restore();
}

function drawHoloVisor(ctx: CanvasRenderingContext2D, t: number, s: number) {
  const vx = -0.96;
  const vy = -0.25;
  const vw = 1.92;
  const vh = 0.5;
  const vr = 0.21;

  // Side arms tucked toward the temples.
  ctx.save();
  ctx.strokeStyle = 'rgba(35,229,240,0.82)';
  ctx.lineWidth = 0.042;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 0.9, -0.06);
    ctx.lineTo(side * 1.2, -0.12);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(35,229,240,0.88)';
  ctx.shadowBlur = 22 * s;
  rr(ctx, vx, vy, vw, vh, vr);
  const glass = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
  glass.addColorStop(0, 'rgba(255,46,154,0.74)');
  glass.addColorStop(0.38, 'rgba(91,43,224,0.6)');
  glass.addColorStop(0.72, 'rgba(35,180,240,0.56)');
  glass.addColorStop(1, 'rgba(35,229,240,0.74)');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // Clipped reflections and a slow shimmer sweep.
  ctx.save();
  rr(ctx, vx, vy, vw, vh, vr);
  ctx.clip();
  const sheen = ctx.createLinearGradient(vx, vy, vx + vw * 0.5, vy + vh);
  sheen.addColorStop(0, 'rgba(243,240,255,0.32)');
  sheen.addColorStop(0.3, 'rgba(243,240,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(vx, vy, vw, vh);

  const sweep = (((t / 3.2) % 1) + 1) % 1;
  const sx = vx - 0.4 + sweep * (vw + 0.8);
  const shimmer = ctx.createLinearGradient(sx - 0.24, 0, sx + 0.24, 0);
  shimmer.addColorStop(0, 'rgba(243,240,255,0)');
  shimmer.addColorStop(0.5, 'rgba(243,240,255,0.44)');
  shimmer.addColorStop(1, 'rgba(243,240,255,0)');
  ctx.fillStyle = shimmer;
  ctx.beginPath();
  ctx.moveTo(sx + 0.12, vy);
  ctx.lineTo(sx + 0.38, vy);
  ctx.lineTo(sx - 0.1, vy + vh);
  ctx.lineTo(sx - 0.36, vy + vh);
  ctx.closePath();
  ctx.fill();

  // Fine display raster inside the glass.
  ctx.strokeStyle = 'rgba(243,240,255,0.13)';
  ctx.lineWidth = 0.012;
  ctx.beginPath();
  for (let i = 1; i < 6; i++) {
    const y = vy + (vh * i) / 6;
    ctx.moveTo(vx, y);
    ctx.lineTo(vx + vw, y);
  }
  ctx.stroke();
  ctx.restore();

  // Luminous cyan / magenta rim.
  ctx.shadowColor = 'rgba(35,229,240,0.85)';
  ctx.shadowBlur = 12 * s;
  rr(ctx, vx, vy, vw, vh, vr);
  const rim = ctx.createLinearGradient(vx, vy, vx + vw, vy);
  rim.addColorStop(0, '#FF7CC4');
  rim.addColorStop(0.35, '#C48BFF');
  rim.addColorStop(0.7, '#23E5F0');
  rim.addColorStop(1, '#B9FBFF');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.05;
  ctx.stroke();
  ctx.shadowBlur = 0;
  rr(ctx, vx + 0.045, vy + 0.045, vw - 0.09, vh - 0.09, vr - 0.035);
  ctx.strokeStyle = 'rgba(243,240,255,0.26)';
  ctx.lineWidth = 0.014;
  ctx.stroke();
  ctx.restore();
}

const neonArcade: FilterDef = {
  id: 'neon-arcade',
  name: 'Neon Arcade',
  category: 'cool',
  categoryLabel: 'Cool',
  description: 'Midnight CRT, a synthwave grid floor and a glass visor with a slow shimmer.',
  tags: ['crt', 'synthwave', 'visor'],
  swatch: { bg: '#0A0A2E', accent: '#23E5F0', ink: '#F3F0FF' },
  grade: { brightness: 0.98, contrast: 1.16, saturate: 1.2, sepia: 0, hueRotate: -10 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;

    // Periodic 180ms tear burst every 3.8s.
    const cycle = Math.floor(t / NEON_CYCLE);
    const bt = ((t % NEON_CYCLE) + NEON_CYCLE) % NEON_CYCLE;
    const burst = bt < NEON_BURST ? Math.sin((bt / NEON_BURST) * Math.PI) : 0;
    const tears: Array<[number, number, number]> = [];
    if (burst > 0.02) {
      const tick = Math.floor(t * 24);
      const tearRand = rng(cycle * 131 + tick * 7919 + 17);
      for (let i = 0; i < 6; i++) {
        tears.push([
          tearRand() * H,
          Math.max(2, Math.floor((5 + tearRand() * 30) * s)),
          (tearRand() * 2 - 1) * 54 * s * burst,
        ]);
      }
    }

    // Slight chromatic split, opening up into torn strips during the burst.
    glitchScan(ctx, scene, {
      dx: (1.4 + burst * 13) * s,
      dy: (0.35 + burst * 2) * s,
      strips: tears.length ? 72 : 1,
      offsetAt: tears.length
        ? (y) => {
            let off = 0;
            for (const [ty, th, tdx] of tears) {
              if (y >= ty && y <= ty + th) off += tdx;
            }
            return off;
          }
        : undefined,
    });

    // Cyan halation picking out highlights.
    bloom(ctx, scene, 22, 0.3 * a, '#23e5f0', 'screen');

    // Night settles over the frame (after bloom so the sky stays midnight).
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0,
      1,
      [
        [0, 'rgba(8,8,42,0.86)'],
        [0.34, 'rgba(18,14,84,0.52)'],
        [0.6, 'rgba(52,28,144,0.36)'],
        [1, 'rgba(8,8,36,0.62)'],
      ],
      'multiply',
      a,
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
        [0, 'rgba(35,229,240,0.24)'],
        [0.5, 'rgba(91,43,224,0.16)'],
        [1, 'rgba(255,46,154,0.26)'],
      ],
      'soft-light',
      a,
    );

    // Synthwave horizon + floor, parked below the chin when a face is tracked.
    const horizon = face
      ? clamp(face.eyeMid.y + face.eyeDist * 1.98, H * 0.64, H * 0.88)
      : H * 0.74;
    drawNeonFloor(ctx, W, H, horizon, t, s, a);

    // Holographic visor.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a;
      inFace(ctx, scene, (fc) => drawHoloVisor(fc, t, s));
      ctx.restore();
    }

    drawScanlines(ctx, W, H, 0.14 * a);
    drawVignette(ctx, W, H, '5,4,26', 0.35 * a, 0.5, 1, 0.5, 0.46);
  },
};

/* ------------------------------------------------------------------ */
/* Static FM — VHS tape paused on a good frame                         */
/* ------------------------------------------------------------------ */

const FM_CYCLE = 2.9;
const FM_BURST = 0.16;
const FM_BAND = 4.2;

const staticFm: FilterDef = {
  id: 'static-fm',
  name: 'Static FM',
  category: 'cool',
  categoryLabel: 'Cool',
  description: 'Washed VHS with a rolling tracking band, camcorder OSD and the real clock.',
  tags: ['vhs', 'osd', 'tape'],
  swatch: { bg: '#0C0C10', accent: '#9BD0FF', ink: '#EDEAE2' },
  grade: { brightness: 1.06, contrast: 0.92, saturate: 1.08, sepia: 0, hueRotate: 4 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s } = scene;

    // Tracking band climbing from bottom to top on a 4.2s loop.
    const bandH = Math.max(46, 96 * s);
    const bandPhase = (((t / FM_BAND) % 1) + 1) % 1;
    const bandY = H + bandH - bandPhase * (H + bandH * 2);

    // Short tear slivers every 2.9s.
    const cycle = Math.floor(t / FM_CYCLE);
    const bt = ((t % FM_CYCLE) + FM_CYCLE) % FM_CYCLE;
    const burst = bt < FM_BURST ? Math.sin((bt / FM_BURST) * Math.PI) : 0;
    const tears: Array<[number, number, number]> = [];
    if (burst > 0.02) {
      const tr = rng(cycle * 977 + 41);
      for (let i = 0; i < 3; i++) {
        tears.push([
          tr() * H,
          Math.max(2, Math.floor((3 + tr() * 16) * s)),
          (tr() * 2 - 1) * 46 * s * burst,
        ]);
      }
    }

    // Chroma split + micro wobble + rolling band, resliced in 64 strips.
    glitchScan(ctx, scene, {
      dx: 4 * s,
      dy: 0.8 * s,
      strips: 64,
      offsetAt: (y, _hh, sc) => {
        let off =
          Math.sin(y * 0.045 + t * 3.1) * 1.5 * sc +
          Math.sin(y * 0.011 - t * 1.6) * 2.6 * sc;
        const db = y - bandY;
        if (Math.abs(db) < bandH * 0.5) {
          const f = Math.cos((db / bandH) * Math.PI);
          off += Math.sin(t * 13 + y * 0.085) * 20 * sc * f * f + 9 * sc * f;
        }
        for (const [ty, th, tdx] of tears) {
          if (y >= ty && y <= ty + th) off += tdx;
        }
        return off;
      },
    });

    // Tape-coloured fringes over the resliced edges.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const ef = 14 * s;
    const lf = ctx.createLinearGradient(0, 0, ef, 0);
    lf.addColorStop(0, 'rgba(99,183,176,0.5)');
    lf.addColorStop(1, 'rgba(99,183,176,0)');
    ctx.fillStyle = lf;
    ctx.fillRect(0, 0, ef, H);
    const rf = ctx.createLinearGradient(W, 0, W - ef, 0);
    rf.addColorStop(0, 'rgba(217,119,168,0.5)');
    rf.addColorStop(1, 'rgba(217,119,168,0)');
    ctx.fillStyle = rf;
    ctx.fillRect(W - ef, 0, ef, H);
    ctx.restore();

    // Washed tape colour: teal corner, magenta corner, lifted blacks.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      1,
      1,
      [
        [0, 'rgba(99,183,176,0.4)'],
        [0.48, 'rgba(217,168,198,0.14)'],
        [1, 'rgba(217,119,168,0.42)'],
      ],
      'soft-light',
      a,
    );
    linearWash(
      ctx,
      W,
      H,
      0,
      1,
      1,
      0,
      [
        [0, 'rgba(237,234,226,0.14)'],
        [1, 'rgba(237,234,226,0.04)'],
      ],
      'screen',
      a,
    );

    // Tape halation.
    bloom(ctx, scene, 18, 0.22 * a, '#d9a6c8', 'screen');

    // Band artefacts: a pale smear and a hard scan line where the tape rolls.
    if (bandY + bandH > 0 && bandY < H) {
      const y0 = Math.max(0, bandY - bandH * 0.5);
      const y1 = Math.min(H, bandY + bandH * 0.5);
      const bh = y1 - y0;
      if (bh > 2) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = 'rgba(237,234,226,0.12)';
        ctx.fillRect(0, y0, W, bh);
        ctx.restore();
        ctx.fillStyle = 'rgba(12,12,16,0.16)';
        ctx.fillRect(0, y0 + bh * 0.34, W, bh * 0.26);
        ctx.fillStyle = 'rgba(237,234,226,0.34)';
        ctx.fillRect(0, y0 + bh * 0.86, W, Math.max(1, 2 * s));
      }
    }

    // Tape-coloured slivers where the torn strips slid apart.
    if (tears.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < tears.length; i++) {
        const [ty, th, tdx] = tears[i];
        const gapW = Math.abs(tdx) + 2;
        const gapX = tdx > 0 ? 0 : W - gapW;
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(217,119,168,${0.42 * burst})`
            : `rgba(99,183,176,${0.38 * burst})`;
        ctx.fillRect(gapX, ty, gapW, th);
      }
      ctx.restore();
    }

    drawScanlines(ctx, W, H, 0.2 * a);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.16 * a);
    drawVignette(ctx, W, H, '8,8,14', 0.3 * a, 0.48, 1);

    /* ----------------------------- camcorder OSD --------------------- */
    const m = Math.min(W, H);
    const fs = m * 0.046;
    const pad = m * 0.058;
    const osd = '#9BD0FF';

    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = osd;
    ctx.strokeStyle = osd;
    ctx.shadowColor = 'rgba(6,10,26,0.82)';
    ctx.shadowOffsetX = fs * 0.07;
    ctx.shadowOffsetY = fs * 0.07;
    ctx.shadowBlur = fs * 0.1;

    // PLAY + drawn play triangle, top-left.
    setFont(ctx, 500, fs, MONO, fs * 0.14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const playBase = pad + fs * 0.82;
    ctx.fillText('PLAY', pad, playBase);
    const wordW = ctx.measureText('PLAY').width;
    const triX = pad + wordW + fs * 0.42;
    const triH = fs * 0.66;
    const triY = playBase - fs * 0.62;
    ctx.beginPath();
    ctx.moveTo(triX, triY);
    ctx.lineTo(triX, triY + triH);
    ctx.lineTo(triX + triH * 0.86, triY + triH / 2);
    ctx.closePath();
    ctx.fill();

    // Real date + time, bottom-left.
    const now = new Date();
    const dateLine = formatVhsDate(now);
    const timeLine = formatMonoTime(now);
    const timeSize = fs * 0.94;
    const dateSize = fs * 0.7;
    const timeBase = H - pad;
    const dateBase = timeBase - timeSize * 0.98;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 500, dateSize, MONO, dateSize * 0.1);
    ctx.fillText(dateLine, pad, dateBase);
    setFont(ctx, 500, timeSize, MONO, timeSize * 0.08);
    ctx.fillText(timeLine, pad, timeBase);
    ctx.restore();
  },
};

export const COOL_FILTERS: FilterDef[] = [neonArcade, staticFm, highFive];
