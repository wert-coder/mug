import type { FilterDef } from '../../types';
import { TAU } from '../draw';
import { bloom, cloudShape, lensFlare, sunRays } from '../fx';
import {
  drawGrain,
  drawVignette,
  inFace,
  lightWash,
  linearWash,
  randAt,
} from './helpers';

/** Deterministic, reduced-motion-safe still frame for grain shimmer. */
const grainTick = (t: number) => Math.floor(t * 12) / 12;

/* ------------------------------------------------------------------ */
/* Off Duty — clean studio portrait                                    */
/* ------------------------------------------------------------------ */

const offDuty: FilterDef = {
  id: 'off-duty',
  name: 'Off Duty',
  category: 'everyday',
  categoryLabel: 'Clean',
  description: 'A quiet studio portrait. Warm window light, soft halation, nothing added.',
  tags: ['clean', 'natural', 'soft focus'],
  swatch: { bg: '#F3EDE1', accent: '#D9CDBB', ink: '#3B2E26' },
  grade: { brightness: 1.03, contrast: 1.02, saturate: 0.98, sepia: 0.02, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, amount: a } = scene;
    const t = grainTick(scene.t);

    // Warm highlight halation, as if shot through a slightly hazy lens.
    bloom(ctx, scene, 14, 0.2 * a, '#ffe9d2', 'screen');

    // Window light falling from the upper-left corner.
    linearWash(
      ctx,
      W,
      H,
      0.04,
      0.0,
      0.78,
      1.0,
      [
        [0, 'rgba(255,242,218,0.34)'],
        [0.45, 'rgba(255,236,214,0.08)'],
        [1, 'rgba(52,36,22,0.12)'],
      ],
      'soft-light',
      0.9 * a,
    );
    lightWash(ctx, W, H, W * 0.08, H * 0.02, Math.max(W, H) * 0.74, '255,229,190', 0.09 * a, 'screen');

    drawVignette(ctx, W, H, '58,40,26', 0.16 * a, 0.5, 1);
    drawGrain(ctx, W, H, t, 0.1 * a);
  },
};

/* ------------------------------------------------------------------ */
/* Golden Hour — backlit last light                                    */
/* ------------------------------------------------------------------ */

const goldenHour: FilterDef = {
  id: 'golden-hour',
  name: 'Golden Hour',
  category: 'dreamy',
  categoryLabel: 'Dreamy',
  description: 'Last light spilling in from the corner. Amber grade, long rays, a thin halo.',
  tags: ['backlit', 'amber', 'halo'],
  swatch: { bg: '#FFB45A', accent: '#FFD79A', ink: '#3A2030' },
  grade: { brightness: 1.05, contrast: 1.04, saturate: 1.12, sepia: 0.12, hueRotate: -6 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;

    // Honeyed bloom so the highlights bleed like a backlit lens.
    bloom(ctx, scene, 44, 0.42 * a, '#ffd196', 'screen');

    const sunX = W * 0.9;
    const sunY = H * 0.04;
    const breath = Math.sin((t / 6) * TAU);

    // Plum shadow + amber light across the frame.
    linearWash(
      ctx,
      W,
      H,
      0.88,
      0.0,
      0.18,
      1.0,
      [
        [0, 'rgba(255,190,98,0.54)'],
        [0.5, 'rgba(244,128,72,0.2)'],
        [1, 'rgba(58,28,48,0.46)'],
      ],
      'soft-light',
      0.94 * a,
    );
    lightWash(ctx, W, H, sunX, sunY, Math.max(W, H) * 0.95, '255,164,78', 0.3 * a, 'screen');

    // Seven long soft rays, breathing slowly over six seconds.
    sunRays(ctx, sunX, sunY, {
      count: 7,
      len: Math.max(W, H) * 1.24 * (1 + 0.08 * breath),
      rgb: '255,196,118',
      alpha: (0.34 + 0.05 * breath) * a,
      phase: 0.32,
      duty: 0.26,
      seed: 11,
    });

    // Sun core, anamorphic streak and two ghosts.
    lensFlare(ctx, sunX, sunY, 40 * s * (1 + 0.05 * breath), {
      rgb: '255,202,124',
      alpha: 0.6 * a,
      streak: 3.6,
      angle: 0.2,
      ghosts: [
        { pos: 0.62, r: 0.12, rgb: '255,170,120' },
        { pos: 1.16, r: 0.07, rgb: '255,214,150' },
      ],
    });

    // Eight dust motes drifting up through the light (seamless 9s loop).
    for (let i = 0; i < 8; i++) {
      const progress = ((t / 9 + randAt(13, i)) % 1 + 1) % 1;
      const bx = W * (0.12 + randAt(4, i) * 0.76);
      const x = bx + Math.sin((t / 9) * TAU + i * 1.7) * (24 + randAt(3, i) * 22) * s;
      const y = H * 1.06 - progress * H * 1.12;
      const r = (2.4 + randAt(17, i) * 3.4) * s;
      const fade = Math.sin(progress * Math.PI);
      lightWash(ctx, W, H, x, y, r * 5.5, '255,226,176', 0.5 * fade * a, 'screen');
      ctx.save();
      ctx.globalAlpha = a * fade * 0.85;
      ctx.fillStyle = '#FFF3D2';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.55, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Thin halo, tracked above the head.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a;
      inFace(ctx, scene, (c) => {
        const bob = Math.sin((t / 6) * TAU + 1.2) * 0.035;
        c.translate(0, -1.7 + bob);
        c.rotate(Math.sin((t / 6) * TAU) * 0.02);
        const rim = c.createLinearGradient(-0.86, 0, 0.86, 0);
        rim.addColorStop(0, '#FFE7A6');
        rim.addColorStop(0.3, '#FFFBE6');
        rim.addColorStop(0.55, '#FFC252');
        rim.addColorStop(0.82, '#FFF1C2');
        rim.addColorStop(1, '#FFD275');
        c.save();
        c.shadowColor = 'rgba(255,190,92,0.9)';
        c.shadowBlur = 16 * s;
        c.strokeStyle = rim;
        c.lineWidth = 0.075;
        c.lineCap = 'round';
        c.beginPath();
        c.ellipse(0, 0, 0.84, 0.19, 0, 0, TAU);
        c.stroke();
        c.restore();
        c.strokeStyle = 'rgba(255,255,246,0.7)';
        c.lineWidth = 0.022;
        c.beginPath();
        c.ellipse(0, -0.022, 0.8, 0.145, 0, 0, TAU);
        c.stroke();
      });
      ctx.restore();
    }

    drawVignette(ctx, W, H, '52,24,26', 0.38 * a, 0.44, 1, 0.48, 0.48);
    drawGrain(ctx, W, H, grainTick(t), 0.14 * a);
  },
};

/* ------------------------------------------------------------------ */
/* Cloud Nine — pastel hour, head in the clouds                        */
/* ------------------------------------------------------------------ */

const cloudNine: FilterDef = {
  id: 'cloud-nine',
  name: 'Cloud Nine',
  category: 'dreamy',
  categoryLabel: 'Dreamy',
  description: 'Pastel fog, soft cloud banks and a few soap bubbles. Lighter than air.',
  tags: ['pastel', 'clouds', 'floating'],
  swatch: { bg: '#F6D7DA', accent: '#C9B8E8', ink: '#3E3357' },
  grade: { brightness: 1.06, contrast: 0.94, saturate: 0.92, sepia: 0.04, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s } = scene;

    // Pastel bloom, lifted.
    bloom(ctx, scene, 30, 0.28 * a, '#ffe6f2', 'screen');

    // Pastel-hour wash: lilac to blush to sky.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.85,
      1,
      [
        [0, 'rgba(186,164,242,0.72)'],
        [0.5, 'rgba(255,204,218,0.5)'],
        [1, 'rgba(168,208,248,0.66)'],
      ],
      'soft-light',
      1 * a,
    );
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.6,
      1,
      [
        [0, 'rgba(201,184,232,0.34)'],
        [0.5, 'rgba(246,215,218,0.24)'],
        [1, 'rgba(220,232,245,0.32)'],
      ],
      'screen',
      1 * a,
    );
    // Milky fog at the top and bottom edges.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0,
      1,
      [
        [0, 'rgba(255,246,250,0.38)'],
        [0.22, 'rgba(255,246,250,0.0)'],
        [0.78, 'rgba(255,240,236,0.0)'],
        [1, 'rgba(255,238,232,0.36)'],
      ],
      'screen',
      1 * a,
    );

    const cloudAt = (
      x: number,
      y: number,
      sc: number,
      rot: number,
      alpha: number,
      top: string,
      bottom: string,
      shade: string,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(sc, sc);
      ctx.globalAlpha = a * alpha;
      cloudShape(ctx, { top, bottom, shade });
      ctx.restore();
    };

    const drift = (period: number, phase: number, amp: number) =>
      Math.sin((t / period) * TAU + phase) * amp * s;

    // Bottom-left bank (slow drift, 20s).
    {
      const dx = drift(20, 0.4, 14);
      cloudAt(W * 0.05 + dx, H * 1.03, W * 0.16, 0.04, 0.98, '#FFF9F3', '#E7D6EE', 'rgba(120,96,150,0.16)');
      cloudAt(W * 0.25 + dx * 0.7, H * 1.07, W * 0.12, -0.05, 0.96, '#FFF4F7', '#F1D3E2', 'rgba(120,96,150,0.14)');
      cloudAt(W * -0.03 + dx * 1.2, H * 0.9, W * 0.11, 0.02, 0.95, '#FFFBF6', '#EADBF2', 'rgba(120,96,150,0.14)');
    }
    // Bottom-right bank (17s).
    {
      const dx = drift(17, 2.1, 12);
      cloudAt(W * 0.95 + dx, H * 1.04, W * 0.16, -0.03, 0.98, '#FFF8F4', '#E5D5EF', 'rgba(120,96,150,0.16)');
      cloudAt(W * 0.76 + dx * 0.8, H * 1.08, W * 0.12, 0.05, 0.96, '#FFF2F6', '#F2D2E4', 'rgba(120,96,150,0.14)');
      cloudAt(W * 1.03 + dx * 1.1, H * 0.9, W * 0.11, 0.03, 0.95, '#FFFAF7', '#E8DBF2', 'rgba(120,96,150,0.14)');
    }
    // Top corners (23s).
    {
      const dx = drift(23, 1.1, 10);
      cloudAt(W * 0.06 + dx, H * 0.02, W * 0.125, 0.03, 0.96, '#FFFFFF', '#EFDCEF', 'rgba(120,96,150,0.12)');
      cloudAt(W * 0.95 + dx * 0.8, H * 0.01, W * 0.125, -0.03, 0.96, '#FFFBF8', '#EBDCF3', 'rgba(120,96,150,0.12)');
    }

    // Three iridescent soap bubbles rising on a 9s loop.
    const bubbles: Array<[number, number, number, number]> = [
      [0.17, 0.6, 36, 0.0],
      [0.86, 0.46, 26, 0.34],
      [0.72, 0.78, 19, 0.68],
    ];
    bubbles.forEach(([bx, by, radius, off], i) => {
      const progress = ((t / 9 + off) % 1 + 1) % 1;
      const x = W * bx + Math.sin((t / 9) * TAU + i * 2.1) * 10 * s;
      const y = H * by - progress * H * 0.3;
      const r = radius * s * (0.92 + 0.08 * Math.sin((t / 9) * TAU + i));
      const fade = 0.35 + 0.65 * Math.sin(progress * Math.PI);
      ctx.save();
      ctx.globalAlpha = a * fade * 0.9;
      const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.36, r * 0.05, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.26, 'rgba(255,206,232,0.26)');
      g.addColorStop(0.56, 'rgba(190,176,250,0.32)');
      g.addColorStop(0.82, 'rgba(152,226,248,0.44)');
      g.addColorStop(1, 'rgba(255,255,255,0.85)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = Math.max(1, 1.2 * s);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = Math.max(1, 1.8 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.68, Math.PI * 1.08, Math.PI * 1.36);
      ctx.stroke();
      ctx.restore();
    });

    drawVignette(ctx, W, H, '107,91,149', 0.16 * a, 0.56, 1);
    drawGrain(ctx, W, H, grainTick(t), 0.08 * a);
  },
};

export const DREAMY_FILTERS: FilterDef[] = [offDuty, goldenHour, cloudNine];
