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
  makeCanvas,
  rr,
  sparkle,
  starPath,
} from '../draw';
import { baseInRect, bloom, inMappedRect, type Ctx, type Rect } from '../fx';
import { MONO, SANS, SERIF, inFace, randAt, setFont } from './helpers';

/* ------------------------------------------------------------------ */
/* Doodle Bug                                                          */
/* ------------------------------------------------------------------ */

const DOODLE_INK = '#201B1A';
const BINDER_X = 34;

function drawWashiTape(
  c: Ctx,
  cx: number,
  cy: number,
  len: number,
  wid: number,
  rot: number,
  base: string,
  stripe: string,
  s: number,
) {
  const hw = len / 2;
  const hh = wid / 2;
  const tooth = 5 * s;
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(-hw, -hh);
  c.lineTo(hw, -hh);
  for (let i = 1; i <= 4; i++) {
    c.lineTo(hw - (i % 2 === 1 ? tooth : 0), -hh + (wid * i) / 4);
  }
  c.lineTo(-hw, hh);
  for (let i = 3; i >= 1; i--) {
    c.lineTo(-hw + (i % 2 === 1 ? tooth : 0), -hh + (wid * i) / 4);
  }
  c.closePath();
  c.save();
  c.shadowColor = 'rgba(40,26,12,0.24)';
  c.shadowBlur = 8 * s;
  c.shadowOffsetY = 2 * s;
  c.globalAlpha = 0.9;
  c.fillStyle = base;
  c.fill();
  c.restore();
  // Diagonal stripes inside the tape.
  c.save();
  c.clip();
  c.strokeStyle = stripe;
  c.lineWidth = 5 * s;
  for (let x = -hw - wid; x < hw + wid; x += 16 * s) {
    c.beginPath();
    c.moveTo(x, -hh);
    c.lineTo(x + wid, hh);
    c.stroke();
  }
  // Glossy highlight along the top edge.
  const sheen = c.createLinearGradient(0, -hh, 0, hh);
  sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.06)');
  c.fillStyle = sheen;
  c.fillRect(-hw - 2, -hh, len + 4, wid);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.4)';
  c.lineWidth = 1 * s;
  c.stroke();
  c.restore();
}

const doodleBug: FilterDef = {
  id: 'doodle-bug',
  name: 'Doodle Bug',
  category: 'cute',
  categoryLabel: 'Cute',
  description: 'A pasted-in notebook photo: washi tape, ruled paper, marker cat ears and scribbles.',
  tags: ['hand-drawn', 'cat', 'notebook'],
  swatch: { bg: '#FFF2D9', accent: '#FF8FB3', ink: '#1D1B2D' },
  grade: { brightness: 1.04, contrast: 0.99, saturate: 0.96, sepia: 0.04, hueRotate: 0 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Notebook page.
    ctx.fillStyle = '#FBF4E4';
    ctx.fillRect(0, 0, W, H);
    const paperSheen = ctx.createLinearGradient(0, 0, W, H);
    paperSheen.addColorStop(0, 'rgba(255,255,255,0.5)');
    paperSheen.addColorStop(0.5, 'rgba(255,246,226,0)');
    paperSheen.addColorStop(1, 'rgba(238,214,178,0.36)');
    ctx.fillStyle = paperSheen;
    ctx.fillRect(0, 0, W, H);

    // Ruled lines + red margin + binder holes on the paper.
    ctx.save();
    ctx.strokeStyle = 'rgba(104,158,214,0.5)';
    ctx.lineWidth = 1.6 * s;
    for (let y = 28 * s; y < H; y += 26 * s) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,115,132,0.7)';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(84 * s, 0);
    ctx.lineTo(84 * s, H);
    ctx.stroke();
    for (let y = 54 * s; y < H - 20 * s; y += 78 * s) {
      ctx.fillStyle = '#2C3255';
      ctx.beginPath();
      ctx.arc(BINDER_X * s, y, 8.5 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(252,246,232,0.94)';
      ctx.beginPath();
      ctx.arc(BINDER_X * s + 1.2 * s, y + 1 * s, 5 * s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,178,156,0.9)';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.arc(BINDER_X * s, y, 8.5 * s, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    // Pasted photo rect.
    const left = 122 * s;
    const top = 54 * s;
    const right = 48 * s;
    const bottom = 70 * s;
    const rect: Rect = { x: left, y: top, w: W - left - right, h: H - top - bottom };
    const rad = 14 * s;

    // Drop shadow under the photo print.
    ctx.save();
    ctx.shadowColor = 'rgba(52,32,14,0.36)';
    ctx.shadowBlur = 26 * s;
    ctx.shadowOffsetY = 11 * s;
    ctx.shadowOffsetX = 4 * s;
    ctx.fillStyle = '#FFFDF6';
    rr(ctx, rect.x - 8 * s, rect.y - 8 * s, rect.w + 16 * s, rect.h + 16 * s, rad + 4 * s);
    ctx.fill();
    ctx.restore();

    // Photo area: base frame + cat kit, all clipped to the print.
    ctx.save();
    rr(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.clip();
    ctx.fillStyle = '#EFE3CE';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    const k = baseInRect(ctx, scene, rect, 0, 0);
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      1,
      1,
      [
        [0, 'rgba(255,242,216,0.34)'],
        [0.55, 'rgba(255,214,224,0.16)'],
        [1, 'rgba(190,220,255,0.24)'],
      ],
      'soft-light',
      1,
    );
    lightWash(ctx, W, H, W * 0.12, H * 0.08, W * 0.62, '255,234,196', 0.24, 'screen');

    if (face) {
      inMappedRect(ctx, scene, rect, k, 0, 0, () => {
        inFace(ctx, scene, (c) => {
          const wiggle = Math.sin(t * 1.4) * 0.012;

          // Cat ears.
          for (const side of [-1, 1] as const) {
            c.save();
            c.scale(side, 1);
            c.rotate(wiggle * side);
            c.beginPath();
            c.moveTo(-1.06, -1.0);
            c.quadraticCurveTo(-1.08, -1.46, -0.9, -1.76 + wiggle);
            c.quadraticCurveTo(-0.84, -1.86 + wiggle, -0.74, -1.77 + wiggle);
            c.quadraticCurveTo(-0.56, -1.52, -0.36, -1.27);
            c.closePath();
            c.fillStyle = 'rgba(252,245,232,0.95)';
            c.fill();
            c.strokeStyle = DOODLE_INK;
            c.lineWidth = 0.078;
            c.lineJoin = 'round';
            c.lineCap = 'round';
            c.stroke();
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

          // Whiskers with a little wiggle.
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
      });
    }

    // Handwritten note tucked into the photo corner.
    ctx.save();
    ctx.translate(rect.x + 46 * s, rect.y + rect.h - 34 * s);
    ctx.rotate(-0.07 + Math.sin(t * 1.2) * 0.01);
    setFont(ctx, 600, 34 * s, SERIF, 0, 'italic');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(30,24,22,0.82)';
    ctx.lineWidth = 6 * s;
    ctx.strokeText('meow!', 0, 0);
    ctx.fillStyle = '#FFFDF6';
    ctx.fillText('meow!', 0, 0);
    ctx.restore();

    drawVignette(ctx, W, H, '60,36,20', 0.3, 0.48, 1);
    ctx.restore();

    // Photo print rim.
    ctx.save();
    rr(ctx, rect.x - 8 * s, rect.y - 8 * s, rect.w + 16 * s, rect.h + 16 * s, rad + 4 * s);
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 9 * s;
    ctx.stroke();
    rr(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.strokeStyle = 'rgba(32,27,26,0.42)';
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();
    ctx.restore();

    // Washi tape holding the print down.
    drawWashiTape(ctx, rect.x + 34 * s, rect.y - 4 * s, 122 * s, 28 * s, -0.58, '#FFE08A', '#FFF4C8', s);
    drawWashiTape(
      ctx,
      rect.x + rect.w - 28 * s,
      rect.y + 2 * s,
      116 * s,
      27 * s,
      0.5,
      '#FFB3CC',
      '#FFE3EE',
      s,
    );
    drawWashiTape(ctx, rect.x + 22 * s, rect.y + rect.h - 4 * s, 108 * s, 26 * s, 0.46, '#B9E8D0', '#E2F7EC', s);

    // Speech bubble.
    ctx.save();
    ctx.translate(rect.x + rect.w - 118 * s, rect.y + 96 * s);
    ctx.rotate(0.03 + Math.sin(t * 1.2) * 0.012);
    ctx.fillStyle = '#FFFDF6';
    ctx.strokeStyle = DOODLE_INK;
    ctx.lineWidth = 4.2 * s;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-54 * s, 20 * s);
    ctx.lineTo(-82 * s, 48 * s);
    ctx.lineTo(-34 * s, 25 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-60 * s, -28 * s, 120 * s, 54 * s, 22 * s);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-50 * s, 21 * s);
    ctx.lineTo(-73 * s, 41 * s);
    ctx.strokeStyle = '#FFFDF6';
    ctx.lineWidth = 6 * s;
    ctx.stroke();
    setFont(ctx, 400, 31 * s, SERIF, 0, 'italic');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = DOODLE_INK;
    ctx.fillText('hiii!', 0, 1 * s);
    ctx.restore();

    // Margin doodles: small doodled icons on the notebook paper.
    const margins: Array<{ kind: 'heart' | 'star' | 'flower'; x: number; y: number; r: number; color: string; rot: number }> = [
      { kind: 'heart', x: 102 * s, y: H * 0.28, r: 9 * s, color: '#FF8FB3', rot: -0.2 },
      { kind: 'star', x: 102 * s, y: H * 0.52, r: 10 * s, color: '#FFD64F', rot: 0.1 },
      { kind: 'flower', x: 102 * s, y: H * 0.76, r: 10 * s, color: '#9CCBFF', rot: 0 },
      { kind: 'heart', x: W * 0.43, y: top * 0.58, r: 9 * s, color: '#FF8FB3', rot: -0.18 },
      { kind: 'star', x: W * 0.47, y: top * 0.62, r: 9 * s, color: '#FFD64F', rot: 0.16 },
      { kind: 'flower', x: W * 0.51, y: top * 0.56, r: 10 * s, color: '#C9F26C', rot: 0.1 },
      { kind: 'star', x: W - 196 * s, y: H - bottom * 0.52, r: 10 * s, color: '#FF8FB3', rot: 0.2 },
      { kind: 'heart', x: W - 164 * s, y: H - bottom * 0.46, r: 11 * s, color: '#9CCBFF', rot: 0.14 },
      { kind: 'flower', x: W - 130 * s, y: H - bottom * 0.54, r: 10 * s, color: '#FFD64F', rot: 0 },
    ];
    for (const [i, d] of margins.entries()) {
      const wob = Math.sin(t * 1.3 + i * 1.4) * 1.6 * s;
      ctx.save();
      ctx.translate(d.x + wob, d.y + Math.cos(t * 1.1 + i) * 1.4 * s);
      ctx.rotate(d.rot + Math.sin(t * 0.8 + i) * 0.08);
      ctx.strokeStyle = DOODLE_INK;
      ctx.lineWidth = Math.max(2, 3.6 * s);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (d.kind === 'heart') {
        heartPath(ctx, 0, 0, d.r * 1.3);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.stroke();
      } else if (d.kind === 'star') {
        starPath(ctx, 0, 0, d.r * 1.1, d.r * 0.5, 5, -Math.PI / 2);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.stroke();
      } else {
        daisy(ctx, 0, 0, d.r * 1.15, d.color, '#FFF3B0', 6, 0.3, { color: DOODLE_INK, width: Math.max(2, 3.2 * s) });
      }
      ctx.restore();
    }

    // Header + footer lettering.
    ctx.save();
    setFont(ctx, 800, 27 * s, SANS, 1.4 * s);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = DOODLE_INK;
    ctx.fillText('DOODLE BUG', left, top * 0.72);
    const titleW = ctx.measureText('DOODLE BUG').width;
    // Scribbled underline.
    ctx.strokeStyle = '#FF8FB3';
    ctx.lineWidth = 4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(left, top * 0.72 + 7 * s);
    ctx.quadraticCurveTo(left + titleW * 0.5, top * 0.72 + 12 * s, left + titleW, top * 0.72 + 6 * s);
    ctx.stroke();
    setFont(ctx, 500, 14 * s, MONO, 2.4 * s);
    ctx.fillStyle = 'rgba(32,27,26,0.7)';
    ctx.textAlign = 'right';
    ctx.fillText('NOTEBOOK  ·  NO. 07', W - right, top * 0.68);

    setFont(ctx, 600, 22 * s, SERIF, 0, 'italic');
    ctx.textAlign = 'left';
    ctx.fillStyle = DOODLE_INK;
    ctx.fillText('so comfy. so curious. so cat.', left, H - bottom * 0.38 + 8 * s);
    setFont(ctx, 500, 13 * s, MONO, 2.6 * s);
    ctx.fillStyle = 'rgba(32,27,26,0.72)';
    ctx.textAlign = 'right';
    ctx.fillText('P. 07', W - right, H - bottom * 0.4 + 8 * s);
    ctx.restore();

    drawGrain(ctx, W, H, t, 0.22);

    ctx.restore();
  },
};

/* ------------------------------------------------------------------ */
/* Bear Hug                                                            */
/* ------------------------------------------------------------------ */

const HEART_COLORS = ['#FF7E97', '#FFB4C6', '#FFF0F3', '#F25776'];

const ginghamCache = new Map<string, HTMLCanvasElement>();
function ginghamTile(color: string, bg: string, size: number) {
  const key = `${color}|${bg}|${size}`;
  let tile = ginghamCache.get(key);
  if (!tile) {
    tile = makeCanvas(size, size);
    const c = tile.getContext('2d')!;
    c.fillStyle = bg;
    c.fillRect(0, 0, size, size);
    const half = size / 2;
    c.globalAlpha = 0.56;
    c.fillStyle = color;
    c.fillRect(0, 0, half, size);
    c.fillRect(0, 0, size, half);
    c.globalAlpha = 0.52;
    c.fillRect(0, 0, half, half);
    ginghamCache.set(key, tile);
  }
  return tile;
}

function drawBearPaw(ctx: Ctx, cx: number, cy: number, unit: number, side: -1 | 1, t: number) {
  const squeeze = 1 + Math.sin(t * 1.9) * 0.022;
  const shift = Math.sin(t * 1.9) * 3.5 * (unit / 118);
  ctx.save();
  // Soft contact shadow under the paw.
  const sh = ctx.createRadialGradient(cx + side * 8 * (unit / 118), cy + 16 * (unit / 118), 5, cx + side * 8, cy + 22 * (unit / 118), unit * 1.5);
  sh.addColorStop(0, 'rgba(64,28,12,0.34)');
  sh.addColorStop(1, 'rgba(64,28,12,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(cx - unit * 2.4, cy - unit * 1.6, unit * 4.8, unit * 3.2);
  ctx.restore();

  ctx.save();
  ctx.translate(cx - side * shift, cy);
  // Local +x points toward the centre of the frame for both paws.
  ctx.scale(side === -1 ? unit : -unit, unit);
  ctx.scale(squeeze, squeeze);
  ctx.rotate(side * -0.05);

  // Foreleg reaching in from off-frame.
  const arm = ctx.createLinearGradient(0, -0.62, 0, 0.62);
  arm.addColorStop(0, '#C79263');
  arm.addColorStop(0.5, '#A9714A');
  arm.addColorStop(1, '#7A4C2C');
  ctx.fillStyle = arm;
  ctx.beginPath();
  ctx.roundRect(-3.0, -0.56, 2.9, 1.12, 0.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,32,16,0.4)';
  ctx.lineWidth = 0.045;
  ctx.stroke();
  // Arm fur ticks.
  ctx.strokeStyle = 'rgba(255,236,208,0.22)';
  ctx.lineWidth = 0.05;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const ax = -2.3 + i * 0.36;
    ctx.beginPath();
    ctx.moveTo(ax, -0.34 + (i % 2) * 0.08);
    ctx.quadraticCurveTo(ax + 0.14, 0, ax, 0.3 - (i % 2) * 0.06);
    ctx.stroke();
  }

  // Fluffy outline: tufts around the paw.
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * TAU + 0.08;
    const rx = 0.82;
    const ry = 0.74;
    const tx = Math.cos(ang) * rx;
    const ty = Math.sin(ang) * ry;
    const r = 0.13 + randAt(3.7, i) * 0.07;
    const g = ctx.createRadialGradient(tx - r * 0.3, ty - r * 0.3, 0.01, tx, ty, r);
    const lightSide = ty < 0;
    g.addColorStop(0, lightSide ? '#D8A576' : '#B67F52');
    g.addColorStop(1, lightSide ? '#B47B4F' : '#8D5A36');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tx + Math.sin(i * 2.1) * 0.03, ty + Math.cos(i * 1.7) * 0.03, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,32,16,0.34)';
    ctx.lineWidth = 0.03;
    ctx.stroke();
  }

  // Paw body.
  const fur = ctx.createRadialGradient(0.18, -0.3, 0.08, 0, 0, 0.9);
  fur.addColorStop(0, '#E3B384');
  fur.addColorStop(0.55, '#BC8457');
  fur.addColorStop(1, '#8B5734');
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.84, 0.75, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,32,16,0.42)';
  ctx.lineWidth = 0.045;
  ctx.stroke();

  // Toes.
  const toes: Array<[number, number]> = [
    [0.56, -0.5],
    [0.82, -0.17],
    [0.82, 0.19],
    [0.56, 0.52],
  ];
  for (const [tx, ty] of toes) {
    const toe = ctx.createRadialGradient(tx - 0.06, ty - 0.08, 0.02, tx, ty, 0.24);
    toe.addColorStop(0, '#E8BC8E');
    toe.addColorStop(0.62, '#C28A5C');
    toe.addColorStop(1, '#98623D');
    ctx.fillStyle = toe;
    ctx.beginPath();
    ctx.arc(tx, ty, 0.215, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,32,16,0.45)';
    ctx.lineWidth = 0.04;
    ctx.stroke();
    // Toe pad.
    const pad = ctx.createRadialGradient(tx + 0.03, ty - 0.02, 0.01, tx + 0.04, ty, 0.13);
    pad.addColorStop(0, '#7A4B35');
    pad.addColorStop(1, '#48261A');
    ctx.fillStyle = pad;
    ctx.beginPath();
    ctx.ellipse(tx + 0.055, ty, 0.12, 0.098, Math.atan2(ty, 1) * 0.5, 0, TAU);
    ctx.fill();
    // Claw.
    ctx.save();
    ctx.translate(tx + 0.15, ty * 1.02);
    ctx.rotate(Math.atan2(ty, 0.9) * 0.8);
    ctx.beginPath();
    ctx.moveTo(-0.03, -0.06);
    ctx.quadraticCurveTo(0.2, -0.045, 0.24, 0);
    ctx.quadraticCurveTo(0.19, 0.05, -0.03, 0.06);
    ctx.closePath();
    ctx.fillStyle = '#FFF2DB';
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,42,20,0.55)';
    ctx.lineWidth = 0.028;
    ctx.stroke();
    ctx.restore();
  }

  // Big palm pad (bean-shaped).
  const padG = ctx.createRadialGradient(0.12, -0.12, 0.02, 0.16, 0, 0.46);
  padG.addColorStop(0, '#86563B');
  padG.addColorStop(0.55, '#5C3524');
  padG.addColorStop(1, '#3B2015');
  ctx.fillStyle = padG;
  ctx.beginPath();
  ctx.moveTo(-0.16, -0.3);
  ctx.bezierCurveTo(0.08, -0.44, 0.42, -0.32, 0.46, -0.04);
  ctx.bezierCurveTo(0.5, 0.22, 0.24, 0.4, -0.02, 0.36);
  ctx.bezierCurveTo(-0.28, 0.32, -0.38, 0.08, -0.3, -0.12);
  ctx.bezierCurveTo(-0.27, -0.22, -0.22, -0.26, -0.16, -0.3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,14,8,0.5)';
  ctx.lineWidth = 0.035;
  ctx.stroke();
  // Pad sheen + creases.
  ctx.fillStyle = 'rgba(255,226,200,0.22)';
  ctx.beginPath();
  ctx.ellipse(0.06, -0.14, 0.2, 0.09, -0.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,14,8,0.34)';
  ctx.lineWidth = 0.03;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0.1, -0.1);
  ctx.quadraticCurveTo(0.16, 0.06, 0.08, 0.22);
  ctx.stroke();

  // Fluffy highlight wisps on the paw back.
  ctx.strokeStyle = 'rgba(255,240,218,0.34)';
  ctx.lineWidth = 0.045;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-0.08, -0.06, 0.52, Math.PI * 1.06, Math.PI * 1.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-0.16, 0.02, 0.36, Math.PI * 1.12, Math.PI * 1.36);
  ctx.stroke();

  ctx.restore();
}

function drawRibbonBow(ctx: Ctx, cx: number, cy: number, size: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.rotate(Math.sin(t * 1.4) * 0.03);
  // Tails.
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(0.08, 0.1);
    ctx.quadraticCurveTo(0.3, 0.42, 0.56, 0.62);
    ctx.lineTo(0.4, 0.68);
    ctx.lineTo(0.46, 0.84);
    ctx.quadraticCurveTo(0.2, 0.56, 0.02, 0.22);
    ctx.closePath();
    const tail = ctx.createLinearGradient(0, 0.1, 0.5, 0.8);
    tail.addColorStop(0, '#E8607A');
    tail.addColorStop(1, '#B83A56');
    ctx.fillStyle = tail;
    ctx.fill();
    ctx.strokeStyle = 'rgba(92,26,38,0.6)';
    ctx.lineWidth = 0.045;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
  // Loops.
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(0.04, 0.02);
    ctx.bezierCurveTo(0.2, -0.42, 0.74, -0.52, 0.86, -0.2);
    ctx.bezierCurveTo(0.96, 0.1, 0.5, 0.34, 0.04, 0.16);
    ctx.closePath();
    const loop = ctx.createLinearGradient(0.1, -0.4, 0.8, 0.3);
    loop.addColorStop(0, '#F58CA2');
    loop.addColorStop(0.45, '#E25B77');
    loop.addColorStop(1, '#B83753');
    ctx.fillStyle = loop;
    ctx.shadowColor = 'rgba(70,20,14,0.35)';
    ctx.shadowBlur = 0.16;
    ctx.shadowOffsetY = 0.06;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(92,26,38,0.65)';
    ctx.lineWidth = 0.05;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Fold lines.
    ctx.strokeStyle = 'rgba(110,30,44,0.45)';
    ctx.lineWidth = 0.04;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.18, 0.0);
    ctx.quadraticCurveTo(0.44, -0.08, 0.64, -0.18);
    ctx.moveTo(0.18, 0.1);
    ctx.quadraticCurveTo(0.42, 0.12, 0.6, 0.06);
    ctx.stroke();
    ctx.restore();
  }
  // Knot.
  const knot = ctx.createRadialGradient(-0.04, -0.05, 0.01, 0, 0, 0.2);
  knot.addColorStop(0, '#FFC0CE');
  knot.addColorStop(0.5, '#E6607C');
  knot.addColorStop(1, '#B13550');
  ctx.fillStyle = knot;
  ctx.beginPath();
  ctx.roundRect(-0.14, -0.15, 0.28, 0.3, 0.12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(92,26,38,0.7)';
  ctx.lineWidth = 0.05;
  ctx.stroke();
  ctx.restore();
}

const bearHug: FilterDef = {
  id: 'bear-hug',
  name: 'Bear Hug',
  category: 'cute',
  categoryLabel: 'Cute',
  description: 'Cozy honey bloom, gingham ribbon trim, and two fuzzy bear paws hugging the frame.',
  tags: ['cozy', 'bear', 'hearts'],
  swatch: { bg: '#F4CFAE', accent: '#F58AA0', ink: '#55301C' },
  grade: { brightness: 1.05, contrast: 0.97, saturate: 1.1, sepia: 0.06, hueRotate: 2 },
  needsBase: true,
  draw(ctx, scene) {
    const { W, H, t, amount: a, scale: s, face } = scene;
    ctx.save();
    ctx.globalAlpha = a;

    // Warm milky diffusion.
    bloom(ctx, scene, 28, 0.3 * a, '#ffd6b8', 'screen');

    // Soft honey-rose wash.
    linearWash(
      ctx,
      W,
      H,
      0,
      0,
      0.7,
      1,
      [
        [0, 'rgba(255,221,186,0.5)'],
        [0.5, 'rgba(255,192,204,0.32)'],
        [1, 'rgba(255,170,196,0.36)'],
      ],
      'soft-light',
      a,
    );
    lightWash(ctx, W, H, W * 0.82, H * 0.12, W * 0.72, '255,224,190', 0.34 * a, 'screen');
    lightWash(ctx, W, H, W * 0.12, H * 0.9, W * 0.6, '255,184,210', 0.22 * a, 'screen');
    if (face) {
      lightWash(
        ctx,
        W,
        H,
        face.eyeMid.x,
        face.eyeMid.y - face.eyeDist * 0.4,
        face.eyeDist * 5,
        '255,244,228',
        0.22 * a,
        'screen',
      );
    }

    // Bear kit.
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
        ? 0.74 + randAt(21.7, i) * 0.2
        : 0.06 + randAt(21.7, i + 9) * 0.2;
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
      [0.19, 0.14, 10],
      [0.8, 0.2, 8],
      [0.14, 0.84, 8],
      [0.88, 0.84, 10],
      [0.3, 0.76, 6],
      [0.72, 0.66, 6],
    ];
    spots.forEach(([nx, ny, size], i) => {
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + i * 1.4));
      ctx.save();
      ctx.globalAlpha = a * pulse;
      sparkle(ctx, W * nx, H * ny, size * s, '#FFF5E6', 0.3 + i * 0.25);
      ctx.restore();
    });

    drawVignette(ctx, W, H, '74,38,22', 0.26, 0.5, 1);
    drawGrain(ctx, W, H, t, 0.14, 'soft-light');

    // Gingham ribbon border.
    const outer = 6 * s;
    const band = 30 * s;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(outer, outer, W - outer * 2, H - outer * 2, 26 * s);
    ctx.roundRect(outer + band, outer + band, W - (outer + band) * 2, H - (outer + band) * 2, 18 * s);
    ctx.clip('evenodd');
    const tile = ginghamTile('#E8607A', '#FFF4EC', Math.max(8, Math.round(22 * s)));
    const pat = ctx.createPattern(tile, 'repeat');
    ctx.fillStyle = pat ?? '#FBE3E4';
    ctx.fillRect(0, 0, W, H);
    // Gentle fold shading on the ribbon.
    const fold = ctx.createLinearGradient(0, 0, W, H);
    fold.addColorStop(0, 'rgba(255,255,255,0.22)');
    fold.addColorStop(0.5, 'rgba(120,40,40,0.08)');
    fold.addColorStop(1, 'rgba(255,255,255,0.14)');
    ctx.fillStyle = fold;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Ribbon edges + stitching.
    ctx.save();
    const inner = outer + band;
    ctx.strokeStyle = 'rgba(120,36,44,0.55)';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.roundRect(outer, outer, W - outer * 2, H - outer * 2, 26 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(inner, inner, W - inner * 2, H - inner * 2, 18 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,240,0.85)';
    ctx.lineWidth = 2 * s;
    ctx.lineCap = 'round';
    ctx.setLineDash([7 * s, 6 * s]);
    const midOut = outer + 4 * s;
    ctx.beginPath();
    ctx.roundRect(midOut, midOut, W - midOut * 2, H - midOut * 2, 23 * s);
    ctx.stroke();
    const midIn = inner - 4 * s;
    ctx.beginPath();
    ctx.roundRect(midIn, midIn, W - midIn * 2, H - midIn * 2, 20 * s);
    ctx.stroke();
    ctx.setLineDash([]);
    // Soft inner shadow just inside the ribbon (keeps the frame sitting on the photo).
    const sh = ctx.createLinearGradient(0, inner, 0, inner + 22 * s);
    sh.addColorStop(0, 'rgba(70,30,16,0.22)');
    sh.addColorStop(1, 'rgba(70,30,16,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(inner + 10 * s, inner, W - (inner + 10 * s) * 2, 22 * s);
    ctx.restore();

    // Fuzzy paws hugging the left + right edges.
    const unit = 118 * s;
    const pawY = H * 0.57;
    drawBearPaw(ctx, 6 * s, pawY, unit, -1, t);
    drawBearPaw(ctx, W - 6 * s, pawY, unit, 1, t);

    // Ribbon bow at top centre.
    drawRibbonBow(ctx, W / 2, outer + band * 0.5, 40 * s, t);

    // Stitched tag at bottom right.
    ctx.save();
    ctx.globalAlpha = a * 0.96;
    ctx.translate(W - 74 * s, H - 92 * s);
    ctx.rotate(-0.018);
    setFont(ctx, 400, 28 * s, SERIF, 0, 'italic');
    const label = 'bear hugs only';
    const tw = ctx.measureText(label).width;
    const pw = tw + 46 * s;
    const ph = 48 * s;
    ctx.fillStyle = 'rgba(255,248,238,0.96)';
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
