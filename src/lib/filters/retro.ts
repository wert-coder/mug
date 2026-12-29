import type { FilterDef, Pt } from '../../types';
import { TAU, daisy, drawGrain, drawVignette, leaf, lightWash, linearWash, sparkle } from '../draw';
import { MONO, SANS, SERIF, inFace, localToScreen, randAt, setFont } from './helpers';

/* ------------------------------------------------------------------ */
/* Disco Nap                                                           */
/* ------------------------------------------------------------------ */

function drawDiscoLens(c: CanvasRenderingContext2D, glow: number) {
  // One right-hand lens; mirrored with scale(-1, 1) for the left.
  c.save();
  c.shadowColor = 'rgba(255,186,88,0.62)';
  c.shadowBlur = glow;
  c.beginPath();
  c.moveTo(0.12, -0.24);
  c.quadraticCurveTo(0.5, -0.37, 0.97, -0.24);
  c.bezierCurveTo(1.05, -0.07, 1.01, 0.17, 0.85, 0.34);
  c.bezierCurveTo(0.71, 0.49, 0.39, 0.48, 0.2, 0.26);
  c.quadraticCurveTo(0.07, 0.13, 0.12, -0.24);
  c.closePath();
  const lens = c.createLinearGradient(0, -0.3, 0, 0.46);
  lens.addColorStop(0, 'rgba(255,134,54,0.95)');
  lens.addColorStop(0.34, 'rgba(198,56,98,0.94)');
  lens.addColorStop(0.7, 'rgba(68,28,66,0.95)');
  lens.addColorStop(1, 'rgba(255,174,72,0.92)');
  c.fillStyle = lens;
  c.fill();
  c.shadowColor = 'transparent';
  c.shadowBlur = 0;

  // Reflected sunset + sheen, clipped to the lens.
  c.save();
  c.clip();
  c.fillStyle = 'rgba(255,220,128,0.42)';
  c.beginPath();
  c.arc(0.56, 0.3, 0.27, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(255,124,64,0.38)';
  c.fillRect(0.06, 0.26, 1, 0.08);
  c.fillRect(0.06, 0.37, 1, 0.06);
  c.fillStyle = 'rgba(255,255,255,0.26)';
  c.beginPath();
  c.moveTo(0.2, -0.34);
  c.lineTo(0.42, -0.4);
  c.lineTo(0.16, 0.22);
  c.lineTo(0.02, 0.18);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.14)';
  c.beginPath();
  c.moveTo(0.52, -0.4);
  c.lineTo(0.62, -0.4);
  c.lineTo(0.34, 0.22);
  c.lineTo(0.27, 0.22);
  c.closePath();
  c.fill();
  c.restore();

  // Gold frame.
  const gold = c.createLinearGradient(0, -0.32, 0, 0.45);
  gold.addColorStop(0, '#FFF0B6');
  gold.addColorStop(0.32, '#D9A033');
  gold.addColorStop(0.58, '#FFF3C4');
  gold.addColorStop(0.82, '#B87A21');
  gold.addColorStop(1, '#F1C55F');
  c.strokeStyle = gold;
  c.lineWidth = 0.062;
  c.lineJoin = 'round';
  c.stroke();
  c.restore();
}

const discoNap: FilterDef = {
  id: 'disco-nap',
  name: 'Disco Nap',
  category: 'retro',
  categoryLabel: 'Retro',
  description: 'Oversized aviators, a 1974 sunset, and absolutely zero chill.',
  tags: ['70s', 'groovy', 'aviators'],
  swatch: { bg: '#FFB24D', accent: '#E24B7A', ink: '#3A160C' },
  grade: { brightness: 1.035, contrast: 1.06, saturate: 1.34, sepia: 0.12, hueRotate: -8 },
  glow: { blur: 14, alpha: 0.16 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    lightWash(ctx, W, H, W * 0.96, H * 0.02, W * 0.9, '255,142,58', 0.46, 'screen');
    lightWash(ctx, W, H, W * 0.08, H * 0.98, W * 0.68, '255,64,132', 0.28, 'screen');
    linearWash(
      ctx,
      W,
      H,
      0.2,
      0,
      0.8,
      1,
      [
        [0, 'rgba(255,178,70,0.5)'],
        [0.45, 'rgba(220,72,110,0.32)'],
        [1, 'rgba(44,22,104,0.42)'],
      ],
      'soft-light',
    );

    // Rotating 70s sunburst.
    const bx = face ? face.eyeMid.x : W * 0.6;
    const by = face ? face.eyeMid.y - face.eyeDist * 0.45 : H * 0.3;
    const rays = 16;
    const outer = Math.max(W, H) * 0.9;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(t * 0.06);
    ctx.fillStyle = 'rgba(255,225,138,0.15)';
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * TAU;
      const a1 = a0 + (TAU / rays) * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * outer, Math.sin(a0) * outer);
      ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Aviators.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.97;
      inFace(ctx, scene, (c) => {
        const glow = 14 * s;
        // Arms first.
        c.save();
        c.strokeStyle = '#D9A033';
        c.lineWidth = 0.055;
        c.lineCap = 'round';
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(side * 0.95, -0.15);
          c.lineTo(side * 1.26, -0.05);
          c.stroke();
        }
        c.restore();
        for (const side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          drawDiscoLens(c, glow);
          c.restore();
        }
        // Bridges.
        c.strokeStyle = '#F4CC6A';
        c.lineCap = 'round';
        c.lineWidth = 0.06;
        c.beginPath();
        c.moveTo(-0.13, -0.08);
        c.quadraticCurveTo(0, -0.255, 0.13, -0.08);
        c.stroke();
        c.lineWidth = 0.04;
        c.beginPath();
        c.moveTo(-0.14, -0.22);
        c.quadraticCurveTo(0, -0.32, 0.14, -0.22);
        c.stroke();
      });
      ctx.restore();

      // Groovy hoops, gently swinging.
      ctx.save();
      ctx.globalAlpha = a * 0.95;
      inFace(ctx, scene, (c) => {
        for (const side of [-1, 1]) {
          const swing = Math.sin(t * 2 + side * 1.1) * 0.15;
          c.save();
          c.translate(side * 1.27, 0.48);
          c.rotate(swing);
          c.shadowColor = 'rgba(255,190,80,0.7)';
          c.shadowBlur = 10 * s;
          c.strokeStyle = '#FFD876';
          c.lineWidth = 0.055;
          c.beginPath();
          c.ellipse(0, 0.19, 0.115, 0.22, 0, 0, TAU);
          c.stroke();
          c.shadowBlur = 0;
          c.strokeStyle = 'rgba(255,248,214,0.75)';
          c.lineWidth = 0.018;
          c.beginPath();
          c.ellipse(-0.015, 0.19, 0.095, 0.19, 0, Math.PI * 0.85, Math.PI * 1.55);
          c.stroke();
          c.restore();
        }
      });
      ctx.restore();
    }

    // Floating flowers.
    const flowers: Array<[number, number, number, string, string]> = [
      [-1.95, -1.18, 0.3, '#FFF0D2', '#FF8A3D'],
      [1.9, -1.04, 0.26, '#FF9AB8', '#FFD45E'],
      [-1.82, 1.02, 0.24, '#FF9AB8', '#FFD45E'],
      [1.86, 1.16, 0.22, '#FFF0D2', '#FF8A3D'],
    ];
    flowers.forEach(([lx, ly, size, petal, center], i) => {
      const p: Pt = face
        ? localToScreen(face, lx + Math.sin(t * 0.7 + i * 1.7) * 0.04, ly + Math.sin(t * 0.9 + i) * 0.05)
        : { x: W * (0.5 + lx * 0.115), y: H * (0.52 + ly * 0.22) };
      const r = size * (face ? face.eyeDist : 130 * s);
      ctx.save();
      ctx.globalAlpha = a * 0.92;
      daisy(ctx, p.x, p.y, r, petal, center, 8, t * 0.16 + i, {
        color: 'rgba(70,27,12,0.55)',
        width: Math.max(1.2, 2.2 * s),
      });
      ctx.restore();
    });

    // Little sparkle bursts.
    for (let i = 0; i < 5; i++) {
      const pulse = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.4 + i * 1.9));
      const p = face
        ? localToScreen(face, [-1.5, 1.5, -1.14, 1.22, 0.42][i], [-1.5, -1.42, 0.1, 0.06, -1.82][i])
        : { x: W * (0.15 + i * 0.17), y: H * (0.16 + (i % 2) * 0.7) };
      ctx.save();
      ctx.globalAlpha = a * pulse * 0.9;
      ctx.fillStyle = '#FFF0BA';
      sparkle(ctx, p.x, p.y, (8 + (i % 3) * 4) * s, '#FFF0BA', i * 0.4);
      ctx.restore();
    }

    drawVignette(ctx, W, H, '38,12,8', 0.44, 0.42, 1);
    drawGrain(ctx, W, H, t, 0.28);

    // Retro frame + type.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,218,140,0.9)';
    ctx.lineWidth = 6 * s;
    ctx.beginPath();
    ctx.roundRect(18 * s, 18 * s, W - 36 * s, H - 36 * s, 26 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,238,196,0.45)';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.roundRect(26 * s, 26 * s, W - 52 * s, H - 52 * s, 20 * s);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(48 * s, H - 46 * s);
    ctx.rotate(-0.025);
    setFont(ctx, 800, 36 * s, SANS, 0.5 * s);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#36170E';
    ctx.lineWidth = 7 * s;
    ctx.strokeText("FEELIN' GROOVY", 0, 0);
    ctx.fillStyle = '#FFD66B';
    ctx.fillText("FEELIN' GROOVY", 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(W - 46 * s, 62 * s);
    ctx.rotate(0.03);
    setFont(ctx, 500, 14 * s, MONO, 4 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFE8BA';
    ctx.shadowColor = 'rgba(50,18,8,0.6)';
    ctx.shadowBlur = 6 * s;
    ctx.fillText('EST. 1974', 0, 0);
    ctx.restore();

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Flower Power                                                        */
/* ------------------------------------------------------------------ */

const CROWN_COLORS: Array<[string, string]> = [
  ['#FFF6DF', '#FFC83D'],
  ['#FF6F9F', '#FFE06B'],
  ['#FF9A3D', '#FFF1B8'],
  ['#FFF6DF', '#FFC83D'],
  ['#FF9A3D', '#FFF1B8'],
  ['#FF6F9F', '#FFE06B'],
  ['#FFF6DF', '#FFC83D'],
];

function drawKaleidoLens(c: CanvasRenderingContext2D, side: number) {
  c.save();
  c.scale(side, 1);
  // Tinted glass.
  c.save();
  c.beginPath();
  c.arc(0.5, 0, 0.35, 0, TAU);
  c.clip();
  c.fillStyle = 'rgba(38,10,64,0.46)';
  c.fillRect(0.1, -0.4, 0.8, 0.8);
  const rings: Array<[number, number, string]> = [
    [0.335, 0.115, '#FFD23F'],
    [0.262, 0.09, '#FF8A3D'],
    [0.196, 0.075, '#FF5C8A'],
    [0.136, 0.06, '#B66BFF'],
    [0.082, 0.048, '#53C8FF'],
  ];
  for (const [radius, width, color] of rings) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(0.5, 0, radius, 0, TAU);
    c.stroke();
  }
  c.fillStyle = '#FFF5B8';
  c.beginPath();
  c.arc(0.5, 0, 0.035, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.3)';
  c.beginPath();
  c.moveTo(0.26, -0.38);
  c.lineTo(0.44, -0.4);
  c.lineTo(0.22, 0.04);
  c.lineTo(0.12, -0.08);
  c.closePath();
  c.fill();
  c.restore();

  // Frames.
  c.strokeStyle = '#3A165E';
  c.lineWidth = 0.115;
  c.beginPath();
  c.arc(0.5, 0, 0.355, 0, TAU);
  c.stroke();
  c.strokeStyle = '#FFE6A0';
  c.lineWidth = 0.05;
  c.beginPath();
  c.arc(0.5, 0, 0.355, 0, TAU);
  c.stroke();
  c.restore();
}

const flowerPower: FilterDef = {
  id: 'flower-power',
  name: 'Flower Power',
  category: 'retro',
  categoryLabel: 'Retro',
  description: 'A daisy crown and kaleidoscope shades for peaceful, powerful energy.',
  tags: ['daisy', 'rainbow', 'peace'],
  swatch: { bg: '#FF8FB6', accent: '#FFD84A', ink: '#451A62' },
  grade: { brightness: 1.03, contrast: 1.08, saturate: 1.48, sepia: 0.02, hueRotate: -10 },
  glow: { blur: 16, alpha: 0.16 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Tie-dye wash radiating from the face.
    const cx = face ? face.eyeMid.x : W * 0.5;
    const cy = face ? face.eyeMid.y : H * 0.46;
    const tie = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.74);
    tie.addColorStop(0, 'rgba(255,226,110,0.38)');
    tie.addColorStop(0.26, 'rgba(255,128,170,0.34)');
    tie.addColorStop(0.52, 'rgba(156,110,255,0.34)');
    tie.addColorStop(0.76, 'rgba(66,222,202,0.28)');
    tie.addColorStop(1, 'rgba(255,132,70,0.44)');
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = tie;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    lightWash(ctx, W, H, W * 0.94, H * 0.04, W * 0.65, '255,196,84', 0.36, 'screen');
    lightWash(ctx, W, H, W * 0.05, H * 0.95, W * 0.68, '255,110,186', 0.24, 'screen');
    lightWash(ctx, W, H, W * 0.5, H * 0.02, W * 0.5, '117,232,255', 0.14, 'screen');

    // Face-tracked flower crown + kaleidoscope specs.
    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.96;
      inFace(ctx, scene, (c) => {
        // Vine + leaves behind the blossoms.
        c.save();
        c.strokeStyle = '#3F8E58';
        c.lineWidth = 0.06;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-1.15, -1.36);
        c.quadraticCurveTo(0, -1.74, 1.15, -1.36);
        c.stroke();
        for (let i = 0; i < 7; i++) {
          const u = i / 3 - 1;
          const x = u * 1.2;
          const y = -1.42 - (1 - u * u) * 0.28;
          const sway = Math.sin(t * 1.1 + i * 0.9) * 0.07;
          leaf(c, x, y, 0.42, 0.105, -Math.PI / 2 + u * 1.25 + sway, '#62BD70');
          leaf(c, x, y, 0.32, 0.085, -Math.PI / 2 + u * 1.55 + 0.55 + sway, '#8ED77D');
        }
        c.restore();

        // Blossoms.
        c.save();
        c.shadowColor = 'rgba(54,12,66,0.42)';
        c.shadowBlur = 12 * s;
        c.shadowOffsetY = 3 * s;
        for (let i = 0; i < 7; i++) {
          const u = i / 3 - 1;
          const x = u * 1.13 + Math.sin(t * 0.9 + i * 1.7) * 0.015;
          const y = -1.32 - (1 - u * u) * 0.28 + Math.sin(t * 1.4 + i * 1.1) * 0.026;
          const radius = 0.245 + (i === 3 ? 0.035 : 0) + (i % 2 === 0 ? 0.012 : 0);
          const [petal, center] = CROWN_COLORS[i];
          daisy(c, x, y, radius, petal, center, 8, (i - 3) * 0.33 + Math.sin(t * 0.6 + i) * 0.1, {
            color: 'rgba(54,22,80,0.5)',
            width: 0.014,
          });
        }
        c.restore();

        // Hair tuck: a couple of floating petals for movement.
        for (let i = 0; i < 4; i++) {
          const px = -1.55 + i * 1.03 + Math.sin(t * 0.8 + i * 2) * 0.08;
          const py = -1.74 + Math.sin(t * 1.6 + i) * 0.12 - (1 - i / 3) * 0.04;
          c.save();
          c.translate(px, py);
          c.rotate(t * 0.6 + i * 1.4);
          c.fillStyle = ['#FFF2C9', '#FF8FB6', '#FFD45E', '#C7A6FF'][i];
          c.beginPath();
          c.ellipse(0, 0, 0.085, 0.04, 0, 0, TAU);
          c.fill();
          c.restore();
        }

        // Glasses arms + bridge.
        c.strokeStyle = '#3A165E';
        c.lineWidth = 0.055;
        c.lineCap = 'round';
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(side * 0.86, -0.02);
          c.lineTo(side * 1.14, -0.11);
          c.stroke();
        }
        c.beginPath();
        c.moveTo(-0.15, -0.04);
        c.quadraticCurveTo(0, -0.16, 0.15, -0.04);
        c.stroke();
        drawKaleidoLens(c, -1);
        drawKaleidoLens(c, 1);
      });
      ctx.restore();
    }

    // Floating daisies.
    const floaters: Array<[number, number, number, string, string]> = [
      [-2.15, -1.3, 0.32, '#FFF6DF', '#FFC83D'],
      [2.1, -1.2, 0.28, '#FF6F9F', '#FFE06B'],
      [-2.2, 0.98, 0.27, '#FF9A3D', '#FFF1B8'],
      [2.2, 1.06, 0.24, '#C7A6FF', '#FFD45E'],
    ];
    floaters.forEach(([lx, ly, size, petal, center], i) => {
      const p: Pt = face
        ? localToScreen(face, lx + Math.sin(t * 0.65 + i * 1.4) * 0.05, ly + Math.sin(t * 0.95 + i) * 0.06)
        : { x: W * (0.5 + lx * 0.11), y: H * (0.52 + ly * 0.21) };
      const r = size * (face ? face.eyeDist : 125 * s);
      ctx.save();
      ctx.globalAlpha = a * 0.92;
      daisy(ctx, p.x, p.y, r, petal, center, 8, t * 0.14 + i * 0.8, {
        color: 'rgba(61,20,95,0.5)',
        width: Math.max(1.2, 2.2 * s),
      });
      ctx.restore();
    });

    drawVignette(ctx, W, H, '44,10,68', 0.34, 0.46, 1);
    drawGrain(ctx, W, H, t, 0.18);

    // Rainbow frame.
    const rainbow = ctx.createLinearGradient(0, 0, W, H);
    rainbow.addColorStop(0, '#FF9A3D');
    rainbow.addColorStop(0.25, '#FF5C8A');
    rainbow.addColorStop(0.5, '#B66BFF');
    rainbow.addColorStop(0.75, '#53C8FF');
    rainbow.addColorStop(1, '#7FE57A');
    ctx.save();
    ctx.globalAlpha = a * 0.95;
    ctx.strokeStyle = rainbow;
    ctx.lineWidth = 11 * s;
    ctx.beginPath();
    ctx.roundRect(14 * s, 14 * s, W - 28 * s, H - 28 * s, 30 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,235,0.75)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.roundRect(24 * s, 24 * s, W - 48 * s, H - 48 * s, 22 * s);
    ctx.stroke();
    ctx.restore();

    // Psychedelic title.
    ctx.save();
    ctx.translate(52 * s, 74 * s);
    ctx.rotate(-0.03);
    setFont(ctx, 800, 35 * s, SANS, 0.2 * s);
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3D145F';
    ctx.lineWidth = 8 * s;
    ctx.strokeText('FLOWER POWER', 0, 0);
    ctx.fillStyle = '#FFF7DA';
    ctx.fillText('FLOWER POWER', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = a * 0.95;
    setFont(ctx, 400, 28 * s, SERIF, 0, 'italic');
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFF9EA';
    ctx.shadowColor = 'rgba(54,14,86,0.65)';
    ctx.shadowBlur = 10 * s;
    ctx.fillText('peace, love & good lighting', W - 44 * s, H - 42 * s);
    ctx.restore();

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Film Club                                                           */
/* ------------------------------------------------------------------ */

const filmClub: FilterDef = {
  id: 'film-club',
  name: 'Film Club',
  category: 'retro',
  categoryLabel: 'Retro',
  description: 'A beret, round frames, and gritty 35mm glamour. Très chic.',
  tags: ['35mm', 'french', 'grain'],
  swatch: { bg: '#C9B695', accent: '#E3B25C', ink: '#2B2117' },
  grade: { brightness: 0.975, contrast: 1.13, saturate: 0.67, sepia: 0.32, hueRotate: -6 },
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Olive shadows, amber highlights.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0,
      1,
      [
        [0, 'rgba(255,202,124,0.42)'],
        [0.5, 'rgba(164,152,108,0.2)'],
        [1, 'rgba(36,58,58,0.46)'],
      ],
      'soft-light',
    );
    lightWash(ctx, W, H, W * 0.78, H * 0.08, W * 0.7, '255,190,110', 0.22, 'screen');

    if (face) {
      ctx.save();
      ctx.globalAlpha = a * 0.97;
      inFace(ctx, scene, (c) => {
        // Beret.
        c.save();
        c.translate(0.02, -1.48 + Math.sin(t * 0.8) * 0.008);
        c.rotate(-0.085 + Math.sin(t * 0.6) * 0.012);
        const beret = c.createLinearGradient(0, -0.5, 0, 0.32);
        beret.addColorStop(0, '#3A3633');
        beret.addColorStop(0.55, '#25211F');
        beret.addColorStop(1, '#141211');
        c.fillStyle = beret;
        c.shadowColor = 'rgba(0,0,0,0.45)';
        c.shadowBlur = 16 * s;
        c.shadowOffsetY = 5 * s;
        c.beginPath();
        c.moveTo(-1.04, 0.21);
        c.bezierCurveTo(-1.1, -0.12, -0.74, -0.4, -0.16, -0.45);
        c.bezierCurveTo(0.38, -0.5, 0.86, -0.36, 1.04, -0.05);
        c.bezierCurveTo(1.13, 0.11, 1.0, 0.25, 0.76, 0.27);
        c.bezierCurveTo(0.34, 0.32, -0.4, 0.32, -0.8, 0.28);
        c.quadraticCurveTo(-0.98, 0.27, -1.04, 0.21);
        c.closePath();
        c.fill();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;

        // Band.
        c.strokeStyle = 'rgba(0,0,0,0.45)';
        c.lineWidth = 0.045;
        c.beginPath();
        c.moveTo(-0.96, 0.14);
        c.quadraticCurveTo(0, 0.34, 0.98, 0.11);
        c.stroke();
        c.strokeStyle = 'rgba(255,241,214,0.16)';
        c.lineWidth = 0.03;
        c.beginPath();
        c.moveTo(-0.72, -0.2);
        c.quadraticCurveTo(-0.28, -0.42, 0.22, -0.4);
        c.stroke();
        // Little stalk.
        c.strokeStyle = '#221E1C';
        c.lineWidth = 0.055;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(0.1, -0.44);
        c.quadraticCurveTo(0.14, -0.57, 0.24, -0.57);
        c.stroke();
        c.restore();

        // A single poppy tucked into the beret.
        daisy(c, -0.76, -1.62, 0.13, '#D54B35', '#2B1712', 5, 0.2, {
          color: 'rgba(28,14,8,0.45)',
          width: 0.014,
        });

        // Round wire glasses.
        const frame = '#2B2018';
        for (const side of [-1, 1]) {
          c.save();
          c.translate(side * 0.5, 0);
          const lens = c.createRadialGradient(-0.12, -0.14, 0.03, 0, 0, 0.36);
          lens.addColorStop(0, 'rgba(255,248,232,0.18)');
          lens.addColorStop(1, 'rgba(255,237,208,0.03)');
          c.fillStyle = lens;
          c.beginPath();
          c.arc(0, 0, 0.335, 0, TAU);
          c.fill();
          c.strokeStyle = frame;
          c.lineWidth = 0.058;
          c.stroke();
          c.strokeStyle = 'rgba(255,240,212,0.6)';
          c.lineWidth = 0.02;
          c.lineCap = 'round';
          c.beginPath();
          c.arc(0, 0, 0.305, Math.PI * 1.08, Math.PI * 1.42);
          c.stroke();
          c.restore();
        }
        c.strokeStyle = frame;
        c.lineWidth = 0.052;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-0.17, -0.04);
        c.quadraticCurveTo(0, -0.14, 0.17, -0.04);
        c.stroke();
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(side * 0.83, -0.07);
          c.lineTo(side * 1.1, -0.16);
          c.stroke();
        }
      });
      ctx.restore();
    }

    // Old-film scratches + dust.
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const x = W * (0.16 + randAt(5.3, i) * 0.68) + Math.sin(t * 0.4 + i * 2) * 12 * s;
      ctx.strokeStyle = `rgba(255,241,214,${0.05 + 0.05 * Math.abs(Math.sin(t * 0.7 + i))})`;
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + Math.sin(t * 0.3 + i) * 8 * s, H);
      ctx.stroke();
    }
    const tick = Math.floor(t * 12);
    ctx.fillStyle = 'rgba(255,242,218,0.42)';
    for (let i = 0; i < 7; i++) {
      const dx = W * randAt(tick * 0.71, i);
      const dy = H * randAt(tick * 1.37, i + 11);
      ctx.beginPath();
      ctx.arc(dx, dy, (1 + randAt(tick, i) * 1.8) * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    drawVignette(ctx, W, H, '24,15,8', 0.62, 0.32, 1);
    drawGrain(ctx, W, H, t, 0.44);

    // Letterbox.
    const bar = H * 0.08;
    ctx.save();
    ctx.fillStyle = '#0E0C0A';
    ctx.fillRect(0, 0, W, bar);
    ctx.fillRect(0, H - bar, W, bar);

    ctx.fillStyle = 'rgba(246,228,196,0.68)';
    setFont(ctx, 500, 12 * s, MONO, 5 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A MUG PICTURE  ·  35MM  ·  COLOR', W / 2, bar / 2 + 1 * s);

    setFont(ctx, 500, 17 * s, MONO, 2 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,146,74,0.92)';
    ctx.fillText("'26  12  29", W - 32 * s, H - bar / 2 + 1 * s);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(246,228,196,0.68)';
    setFont(ctx, 500, 13 * s, MONO, 3 * s);
    ctx.fillText('ROLL 07  ·  TAKE 03', 32 * s, H - bar / 2 + 1 * s);
    ctx.restore();

    // Subtitle.
    ctx.save();
    ctx.globalAlpha = a * 0.96;
    setFont(ctx, 400, 40 * s, SERIF, 0, 'italic');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF4DE';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 10 * s;
    ctx.shadowOffsetY = 2 * s;
    ctx.fillText('— c’est magnifique.', W / 2, H - bar - 26 * s);
    ctx.restore();

    // A soft light leak on the right edge.
    lightWash(ctx, W, H, W * 0.98, H * 0.24, W * 0.32, '255,150,82', 0.22, 'screen');

    ctx.restore();
  },
};

export const RETRO_FILTERS: FilterDef[] = [discoNap, flowerPower, filmClub];
