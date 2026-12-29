import type { FilterDef, Pt } from '../../types';
import { TAU, formatMonoTime, lightWash, linearWash, sparkle, starPath } from '../draw';
import {
  MONO,
  SERIF,
  drawGrain,
  drawVignette,
  inFace,
  localToScreen,
  puffyCloud,
  randAt,
  setFont,
} from './helpers';

/* ------------------------------------------------------------------ */
/* Off Duty — clean, quiet, natural                                    */
/* ------------------------------------------------------------------ */

const offDuty: FilterDef = {
  id: 'off-duty',
  name: 'Off Duty',
  category: 'everyday',
  categoryLabel: 'Clean',
  description: 'Just you. A whisper of polish, a little warm light, zero fuss.',
  tags: ['clean', 'you but better', 'subtle'],
  swatch: { bg: '#F4E5BE', accent: '#FFD86B', ink: '#171512' },
  grade: { brightness: 1.035, contrast: 1.035, saturate: 1.06, sepia: 0.02, hueRotate: 0 },
  glow: { blur: 8, alpha: 0.07 },
  draw(ctx, scene) {
    const { W, H, t, amount: a } = scene;
    ctx.save();
    ctx.globalAlpha = a;
    lightWash(ctx, W, H, W * 0.14, H * 0.08, Math.max(W, H) * 0.7, '255,214,164', 0.22, 'screen');
    lightWash(ctx, W, H, W * 0.9, H * 0.95, Math.max(W, H) * 0.48, '255,196,188', 0.12, 'screen');
    drawVignette(ctx, W, H, '28,18,12', 0.2, 0.5, 1);
    drawGrain(ctx, W, H, t, 0.16);
    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Golden Hour                                                         */
/* ------------------------------------------------------------------ */

const GOLDEN_SPOTS: Array<[number, number, number]> = [
  [-1.48, -1.12, 15],
  [1.42, -1.02, 18],
  [-1.24, 0.28, 10],
  [1.28, 0.4, 12],
  [-0.4, -0.22, 8],
  [0.38, 0.78, 10],
  [-1.62, 0.74, 7],
  [1.65, 0.82, 8],
  [0.1, -1.38, 12],
  [-0.82, 0.96, 8],
  [0.86, -0.34, 6],
];

const goldenHour: FilterDef = {
  id: 'golden-hour',
  name: 'Golden Hour',
  category: 'dreamy',
  categoryLabel: 'Dreamy',
  description: 'Sun-kissed glow, a floating halo, and main-character light on tap.',
  tags: ['glow', 'halo', 'soft focus'],
  swatch: { bg: '#FFD181', accent: '#FF9C43', ink: '#3A210B' },
  grade: { brightness: 1.075, contrast: 1.025, saturate: 1.14, sepia: 0.1, hueRotate: -4 },
  glow: { blur: 16, alpha: 0.24 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Warm directional light + honeyed edges.
    lightWash(ctx, W, H, W * 0.92, H * 0.02, W * 0.86, '255,166,74', 0.44, 'screen');
    lightWash(ctx, W, H, W * 0.04, H * 0.96, W * 0.56, '255,108,92', 0.18, 'screen');
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.4,
      1,
      [
        [0, 'rgba(255,196,98,0.34)'],
        [0.55, 'rgba(255,140,90,0.12)'],
        [1, 'rgba(70,24,50,0.22)'],
      ],
      'soft-light',
    );

    // Skin-warming cheek glow.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.6;
      ctx.globalCompositeOperation = 'soft-light';
      for (const cheek of [face.cheekL, face.cheekR]) {
        const g = ctx.createRadialGradient(cheek.x, cheek.y, 1, cheek.x, cheek.y, face.eyeDist * 0.8);
        g.addColorStop(0, 'rgba(255,142,92,0.62)');
        g.addColorStop(1, 'rgba(255,142,92,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cheek.x - face.eyeDist, cheek.y - face.eyeDist, face.eyeDist * 2, face.eyeDist * 2);
      }
      ctx.restore();
    }

    // Halo.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.96;
      inFace(ctx, scene, (c) => {
        const bob = Math.sin(t * 1.35) * 0.035;
        c.save();
        c.translate(0, -1.7 + bob);
        c.rotate(Math.sin(t * 0.7) * 0.025);

        // Halo bloom.
        c.save();
        c.shadowColor = 'rgba(255,193,86,0.98)';
        c.shadowBlur = 34 * s;
        c.strokeStyle = 'rgba(255,214,124,0.36)';
        c.lineWidth = 0.24;
        c.beginPath();
        c.ellipse(0, 0, 0.92, 0.235, 0, 0, TAU);
        c.stroke();
        c.restore();

        const rim = c.createLinearGradient(-0.86, 0, 0.86, 0);
        rim.addColorStop(0, '#FFE6A0');
        rim.addColorStop(0.24, '#FFFBE2');
        rim.addColorStop(0.52, '#FFC252');
        rim.addColorStop(0.8, '#FFF3C8');
        rim.addColorStop(1, '#FFD275');
        c.strokeStyle = rim;
        c.lineWidth = 0.105;
        c.beginPath();
        c.ellipse(0, 0, 0.84, 0.2, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,244,0.75)';
        c.lineWidth = 0.024;
        c.beginPath();
        c.ellipse(0, -0.028, 0.8, 0.15, 0, 0, TAU);
        c.stroke();
        c.restore();
      });
      ctx.restore();
    }

    // Twinkles around the face.
    const twinkle = (lx: number, ly: number, i: number): Pt => {
      if (face) {
        const p = localToScreen(face, lx, ly + Math.sin(t * 1.1 + i * 0.8) * 0.05);
        return { x: p.x, y: p.y };
      }
      return { x: W * (0.5 + lx * 0.115), y: H * (0.52 + ly * 0.2) };
    };
    GOLDEN_SPOTS.forEach(([lx, ly, size], i) => {
      const pulse = 0.3 + 0.7 * Math.pow(Math.abs(Math.sin(t * 1.65 + i * 1.27)), 1.6);
      const p = twinkle(lx, ly, i);
      ctx.save();
      ctx.globalAlpha = a * pulse;
      ctx.shadowColor = 'rgba(255,214,124,0.95)';
      ctx.shadowBlur = 16 * s;
      ctx.fillStyle = i % 3 === 0 ? '#FFFDF0' : '#FFE199';
      sparkle(ctx, p.x, p.y, size * s * (0.8 + pulse * 0.35), ctx.fillStyle as string, i * 0.35 + t * 0.2);
      ctx.restore();
    });

    // A few warm bokeh orbs.
    for (let i = 0; i < 6; i++) {
      const bx = W * (0.09 + randAt(4, i) * 0.84);
      const by = H * (0.1 + randAt(9, i) * 0.65) + Math.sin(t * 0.4 + i) * 8 * s;
      const br = (12 + randAt(11, i) * 28) * s;
      ctx.save();
      ctx.globalAlpha = a * (0.12 + 0.1 * Math.sin(t * 0.7 + i * 2));
      ctx.fillStyle = '#FFE6A8';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    drawVignette(ctx, W, H, '42,20,8', 0.38, 0.44, 1, 0.5, 0.46);
    drawGrain(ctx, W, H, t, 0.26);

    ctx.save();
    ctx.globalAlpha = a * 0.86;
    ctx.fillStyle = '#FFF4D8';
    setFont(ctx, 500, 14 * s, MONO, 2.6 * s);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(70,30,0,0.6)';
    ctx.shadowBlur = 8 * s;
    ctx.fillText(`${formatMonoTime(new Date())}  ·  GOLDEN HOUR`, W - 40 * s, H - 34 * s);
    ctx.restore();

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Cloud Nine                                                          */
/* ------------------------------------------------------------------ */

const CLOUD_SPOTS: Array<[number, number, number]> = [
  [-2.08, -1.34, 0.46],
  [2.02, -1.22, 0.5],
  [-2.3, 0.56, 0.36],
  [2.2, 0.62, 0.4],
  [0.06, -2.12, 0.28],
];

const cloudNine: FilterDef = {
  id: 'cloud-nine',
  name: 'Cloud Nine',
  category: 'dreamy',
  categoryLabel: 'Dreamy',
  description: 'Pastel skies, fluffy clouds, and your head firmly in the clouds.',
  tags: ['pastel', 'dreamy', 'floating'],
  swatch: { bg: '#FFD3E6', accent: '#C9B6FF', ink: '#3C2B59' },
  grade: { brightness: 1.085, contrast: 0.95, saturate: 1.05, sepia: 0.03, hueRotate: 0 },
  glow: { blur: 22, alpha: 0.33 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Cotton-candy atmosphere.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.7,
      1,
      [
        [0, 'rgba(255,182,222,0.58)'],
        [0.48, 'rgba(206,186,255,0.5)'],
        [1, 'rgba(160,224,255,0.55)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.86, H * 0.04, W * 0.66, '255,170,214', 0.34, 'screen');
    lightWash(ctx, W, H, W * 0.14, H * 0.95, W * 0.7, '171,214,255', 0.3, 'screen');
    if (face) {
      lightWash(ctx, W, H, face.eyeMid.x, face.eyeMid.y - face.eyeDist, face.eyeDist * 5.5, '255,246,252', 0.32, 'screen');
    }

    // Rosy cheeks.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.72;
      ctx.globalCompositeOperation = 'screen';
      for (const cheek of [face.cheekL, face.cheekR]) {
        const r = face.eyeDist * 0.62;
        const g = ctx.createRadialGradient(cheek.x, cheek.y + r * 0.1, 1, cheek.x, cheek.y + r * 0.1, r);
        g.addColorStop(0, 'rgba(255,148,186,0.55)');
        g.addColorStop(1, 'rgba(255,148,186,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cheek.x - r, cheek.y - r, r * 2, r * 2);
      }
      ctx.restore();
    }

    // Fluffy clouds orbiting the head.
    const drawCloudAt = (x: number, y: number, scale: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      puffyCloud(ctx, '#FFFDFB', 'rgba(148,121,203,0.25)');
      ctx.globalAlpha *= 0.6;
      ctx.fillStyle = '#EADFFF';
      ctx.beginPath();
      ctx.ellipse(-0.25, 0.28, 0.42, 0.1, 0, 0, TAU);
      ctx.ellipse(0.44, 0.3, 0.3, 0.08, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    };
    if (face) {
      CLOUD_SPOTS.forEach(([lx, ly, size], i) => {
        const p = localToScreen(face, lx + Math.sin(t * 0.55 + i * 1.4) * 0.04, ly + Math.sin(t * 0.9 + i) * 0.05);
        const sc = size * face.eyeDist * 0.66;
        ctx.save();
        ctx.globalAlpha = a * (i === 4 ? 0.75 : 0.94);
        drawCloudAt(p.x, p.y, sc);
        ctx.restore();
      });
    } else {
      const fallback: Array<[number, number, number]> = [
        [0.13, 0.25, 0.2],
        [0.85, 0.3, 0.22],
        [0.16, 0.74, 0.17],
        [0.83, 0.75, 0.18],
      ];
      fallback.forEach(([nx, ny, f], i) => {
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        drawCloudAt(W * nx + Math.sin(t * 0.5 + i) * 6 * s, H * ny, f * Math.min(W, H) * 0.66);
        ctx.restore();
      });
    }

    // Pearly bubbles.
    const bubbleSpots: Array<[number, number, number]> = [
      [-1.75, -0.45, 0.14],
      [1.72, -0.2, 0.1],
      [-1.25, 0.92, 0.11],
      [1.48, 1.05, 0.15],
      [0.6, -1.7, 0.09],
      [-0.6, -1.62, 0.07],
      [1.05, 0.36, 0.06],
    ];
    bubbleSpots.forEach(([lx, ly, radius], i) => {
      const rise = ((t * 0.1 + i * 0.17) % 1) * 0.4 - 0.2;
      const p = face
        ? localToScreen(face, lx + Math.sin(t * 0.8 + i) * 0.07, ly + rise)
        : { x: W * (0.5 + lx * 0.11), y: H * (0.5 + (ly + rise) * 0.17) };
      const r = radius * (face ? face.eyeDist : 120 * s);
      const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.05, p.x, p.y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.7)');
      g.addColorStop(0.35, 'rgba(255,235,250,0.14)');
      g.addColorStop(0.8, 'rgba(201,224,255,0.18)');
      g.addColorStop(1, 'rgba(255,255,255,0.6)');
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.62)';
      ctx.lineWidth = Math.max(1, 1.8 * s);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(p.x - r * 0.34, p.y - r * 0.38, r * 0.16, 0, TAU);
      ctx.fill();
      ctx.restore();
    });

    // Stars + twinkles.
    const starSpots: Array<[number, number, number]> = [
      [-1.52, -1.58, 16],
      [1.48, -1.5, 13],
      [-1.98, -0.32, 9],
      [1.96, -0.15, 11],
      [0.42, -1.96, 10],
      [-0.74, -1.12, 8],
      [1.28, 0.08, 7],
    ];
    starSpots.forEach(([lx, ly, size], i) => {
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i * 1.7));
      const p = face
        ? localToScreen(face, lx, ly)
        : { x: W * (0.5 + lx * 0.11), y: H * (0.5 + ly * 0.18) };
      ctx.save();
      ctx.globalAlpha = a * pulse;
      ctx.shadowColor = 'rgba(255,236,170,0.95)';
      ctx.shadowBlur = 14 * s;
      ctx.fillStyle = i % 2 === 0 ? '#FFF8D7' : '#FFFFFF';
      sparkle(ctx, p.x, p.y, size * s, ctx.fillStyle as string, 0.2 + i * 0.3 + t * 0.15);
      ctx.restore();
    });

    // Dreamy floating orbs in the corners.
    for (let i = 0; i < 5; i++) {
      const px = W * (0.08 + randAt(6, i) * 0.84);
      const py = H * (0.12 + randAt(21, i) * 0.7) + Math.sin(t * 0.7 + i * 1.8) * 6 * s;
      const pr = (20 + randAt(31, i) * 44) * s;
      const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255,190,226,0.34)' : 'rgba(194,186,255,0.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Pastel vignette clouds in the corners.
    drawVignette(ctx, W, H, '73,49,120', 0.3, 0.52, 1);
    drawGrain(ctx, W, H, t, 0.12);

    ctx.save();
    ctx.globalAlpha = a * 0.92;
    setFont(ctx, 400, 31 * s, SERIF, 0, 'italic');
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFF9FE';
    ctx.shadowColor = 'rgba(108,72,161,0.65)';
    ctx.shadowBlur = 12 * s;
    ctx.fillText('head in the clouds', W - 40 * s, H - 34 * s);
    ctx.restore();

    // Tiny framing stars in the corners.
    ctx.save();
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = '#FFF7D4';
    for (const [nx, ny, r] of [
      [0.055, 0.11, 10],
      [0.95, 0.09, 8],
      [0.93, 0.9, 7],
    ] as Array<[number, number, number]>) {
      ctx.save();
      starPath(ctx, W * nx, H * ny, r * s, r * 0.44 * s, 4, 0.3);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    ctx.restore();
  },
};

export const DREAMY_FILTERS: FilterDef[] = [offDuty, goldenHour, cloudNine];
