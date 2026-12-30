import type { FilterDef, HandPose, Pt } from '../../types';
import { TAU, clamp, lerp, rr } from '../draw';
import { bloom } from '../fx';
import { handSignBeat, type HandSignId } from '../reactive';
import { drawGrain, drawScanlines, drawVignette, lightWash, linearWash, setFont, MONO, SANS } from './helpers';
import { popText } from './popText';

/* ------------------------------------------------------------------ */
/* High Five — arcade hand-sign scanner                                */
/* ------------------------------------------------------------------ */

const INK = '#140B38';
const PAPER = '#FFF6EE';
const CREASE = 'rgba(20,11,56,0.30)';
const CYAN = '#4FE8FF';

interface SignStyle {
  caption: string;
  accent: string;
  soft: string;
  /** Accent channels as `r,g,b` for canvas gradients. */
  rgb: string;
}

const SIGNS: Record<HandSignId, SignStyle> = {
  palm: { caption: 'HI-FIVE!', accent: '#4FE8FF', soft: '#D2FBFF', rgb: '79,232,255' },
  peace: { caption: 'PEACE!', accent: '#9DF2C6', soft: '#E4FFF1', rgb: '157,242,198' },
  rock: { caption: 'ROCK ON!', accent: '#FF5BCB', soft: '#FFD5F4', rgb: '255,91,203' },
  'thumbs-up': { caption: 'THUMBS UP!', accent: '#FFD86B', soft: '#FFF2C7', rgb: '255,216,107' },
  point: { caption: 'ON POINT!', accent: '#B8F26D', soft: '#E8FFCA', rgb: '184,242,109' },
  fist: { caption: 'FIST BUMP!', accent: '#FF8A6B', soft: '#FFD8CA', rgb: '255,138,107' },
};

const DEMO_ORDER: HandSignId[] = ['palm', 'peace', 'rock', 'thumbs-up', 'point', 'fist'];

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface HFState {
  box: Box | null;
  tip: Pt | null;
  lastT: number;
}

const hfStates = new WeakMap<HTMLCanvasElement, HFState>();

function easeOutCubic(p: number) {
  const q = clamp(p, 0, 1);
  return 1 - Math.pow(1 - q, 3);
}

function easeOutBack(p: number, s = 1.35) {
  const q = clamp(p, 0, 1);
  const c3 = s + 1;
  return 1 + c3 * Math.pow(q - 1, 3) + s * Math.pow(q - 1, 2);
}

function lerpBox(prev: Box | null, next: Box, k: number): Box {
  if (!prev) return { ...next };
  return {
    x: lerp(prev.x, next.x, k),
    y: lerp(prev.y, next.y, k),
    w: lerp(prev.w, next.w, k),
    h: lerp(prev.h, next.h, k),
  };
}

function lerpPt(prev: Pt | null, next: Pt, k: number): Pt {
  if (!prev) return { ...next };
  return { x: lerp(prev.x, next.x, k), y: lerp(prev.y, next.y, k) };
}

function handBox(hand: HandPose): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of hand.pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const pad = hand.size * 0.16;
  let x = minX - pad;
  let y = minY - pad;
  let w = maxX - minX + pad * 2;
  let h = maxY - minY + pad * 2;
  const minSide = hand.size * 1.08;
  if (w < minSide) {
    x -= (minSide - w) / 2;
    w = minSide;
  }
  if (h < minSide) {
    y -= (minSide - h) / 2;
    h = minSide;
  }
  return { x, y, w, h };
}

/** Rounded scanner corner brackets around `box`. */
function drawBrackets(ctx: CanvasRenderingContext2D, box: Box, color: string, alpha: number, width: number) {
  if (alpha <= 0.005) return;
  const min = Math.min(box.w, box.h);
  const r = min * 0.17;
  const len = min * 0.2;
  const x0 = box.x;
  const y0 = box.y;
  const x1 = box.x + box.w;
  const y1 = box.y + box.h;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // top-left
  ctx.moveTo(x0, y0 + len);
  ctx.lineTo(x0, y0 + r);
  ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
  ctx.lineTo(x0 + len, y0);
  // top-right
  ctx.moveTo(x1 - len, y0);
  ctx.lineTo(x1 - r, y0);
  ctx.quadraticCurveTo(x1, y0, x1, y0 + r);
  ctx.lineTo(x1, y0 + len);
  // bottom-right
  ctx.moveTo(x1, y1 - len);
  ctx.lineTo(x1, y1 - r);
  ctx.quadraticCurveTo(x1, y1, x1 - r, y1);
  ctx.lineTo(x1 - len, y1);
  // bottom-left
  ctx.moveTo(x0 + len, y1);
  ctx.lineTo(x0 + r, y1);
  ctx.quadraticCurveTo(x0, y1, x0, y1 - r);
  ctx.lineTo(x0, y1 - len);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Hand glyph — flat capsule icon, one clean silhouette per sign       */
/* ------------------------------------------------------------------ */

const FINGER_X = [-0.17, -0.055, 0.06, 0.175];
const FINGER_LEN = [0.33, 0.42, 0.37, 0.27];

/** Extra horizontal nudge so protruding thumbs keep the glyph balanced. */
function glyphShift(sign: HandSignId) {
  if (sign === 'palm') return 0.12;
  if (sign === 'thumbs-up') return 0.06;
  return 0;
}

/** Index fingertip in glyph-local units (used for the point reticle). */
function glyphTipLocal(sign: HandSignId) {
  if (sign === 'point') return { x: FINGER_X[0], y: -0.395 };
  return { x: FINGER_X[0], y: -FINGER_LEN[0] };
}

function drawSignGlyph(
  ctx: CanvasRenderingContext2D,
  sign: HandSignId,
  cx: number,
  cy: number,
  u: number,
  accent: string,
  alpha: number,
) {
  if (alpha <= 0.005) return;
  const fw = 0.105 * u;
  const xs = FINGER_X.map((v) => v * u);
  const len = FINGER_LEN.map((v) => v * u);
  const ext = [
    sign === 'palm' || sign === 'peace' || sign === 'rock' || sign === 'point',
    sign === 'palm' || sign === 'peace',
    sign === 'palm',
    sign === 'palm' || sign === 'rock',
  ];
  // Finger tip positions (base is the knuckle inside the palm).
  const tips: Pt[] = xs.map((x, i) => ({ x, y: 0.1 * u - len[i] }));
  if (sign === 'peace') {
    tips[0] = { x: -0.235 * u, y: -0.31 * u };
    tips[1] = { x: 0.055 * u, y: -0.4 * u };
  } else if (sign === 'rock') {
    tips[0] = { x: -0.245 * u, y: -0.31 * u };
    tips[3] = { x: 0.245 * u, y: -0.26 * u };
  }
  const palm = { x: -0.265 * u, y: 0.01 * u, w: 0.53 * u, h: 0.45 * u, r: 0.16 * u };
  const crease: Record<HandSignId, [number, number, number, number] | null> = {
    palm: null,
    'thumbs-up': null,
    peace: [-0.225, 0.255, 0.1, 0.2],
    rock: [-0.215, 0.185, 0.1, 0.135],
    point: [-0.23, 0.235, 0.09, 0.165],
    fist: [-0.225, 0.305, 0.115, 0.255],
  };

  const paint = (color: string, shadow: string, blur: number, offsetY: number) => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = shadow;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = offsetY;

    // Thumb sticking out to the side (open palm).
    if (sign === 'palm') {
      ctx.lineWidth = fw * 1.12;
      ctx.beginPath();
      ctx.moveTo(-0.18 * u, 0.31 * u);
      ctx.lineTo(-0.43 * u, 0.09 * u);
      ctx.stroke();
    }
    // Extended fingers.
    ctx.lineWidth = fw;
    for (let i = 0; i < 4; i++) {
      if (!ext[i]) continue;
      ctx.beginPath();
      ctx.moveTo(xs[i], 0.1 * u);
      ctx.lineTo(tips[i].x, tips[i].y);
      ctx.stroke();
    }
    // Curled fingers: short rounded knuckles along the top edge.
    ctx.lineWidth = fw * 1.04;
    for (let i = 0; i < 4; i++) {
      if (ext[i]) continue;
      ctx.beginPath();
      ctx.moveTo(xs[i], 0.06 * u);
      ctx.lineTo(xs[i], 0.0);
      ctx.stroke();
    }
    // Palm.
    rr(ctx, palm.x, palm.y, palm.w, palm.h, palm.r);
    ctx.fill();
    // Thumb standing up beside the fist (thumbs up).
    if (sign === 'thumbs-up') {
      ctx.lineWidth = fw * 1.2;
      ctx.beginPath();
      ctx.moveTo(-0.13 * u, 0.31 * u);
      ctx.lineTo(-0.285 * u, -0.2 * u);
      ctx.stroke();
    }
    ctx.restore();

    // Folded thumb resting across the palm, as a soft ink crease.
    const c = crease[sign];
    if (c) {
      ctx.save();
      ctx.strokeStyle = CREASE;
      ctx.lineWidth = fw * 0.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c[0] * u, c[1] * u);
      ctx.lineTo(c[2] * u, c[3] * u);
      ctx.stroke();
      ctx.restore();
    }
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx + glyphShift(sign) * u, cy);
  // Accent halo behind the white glyph.
  ctx.save();
  ctx.globalAlpha = alpha;
  paint(accent, accent, u * 0.2, 0);
  ctx.restore();
  // Crisp warm-white silhouette with a faint ink lift.
  paint(PAPER, 'rgba(12,5,44,0.4)', u * 0.075, u * 0.03);
  ctx.restore();
}

function monoLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  px: number,
  color: string,
  alpha: number,
) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  setFont(ctx, 500, px, MONO, px * 0.14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function accentGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rgb: string,
  alpha: number,
) {
  if (alpha <= 0.004) return;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.34})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** One expanding ring that plays once when a sign locks. */
function ringOut(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  elapsed: number,
  delay: number,
  dur: number,
  color: string,
  width: number,
  L: number,
  alpha: number,
) {
  const p = (elapsed - delay) / dur;
  if (p < 0 || p >= 1) return;
  const e = easeOutCubic(p);
  ctx.save();
  ctx.globalAlpha = L * alpha * Math.pow(1 - p, 1.35);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, width * (1 - p * 0.45));
  ctx.shadowColor = color;
  ctx.shadowBlur = width * 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, lerp(r0, r1, e), 0, TAU);
  ctx.stroke();
  ctx.restore();
}

const BOLT: Array<[number, number]> = [
  [0.1, -0.88],
  [-0.36, -0.02],
  [-0.07, 0.05],
  [-0.18, 0.88],
  [0.36, -0.12],
  [0.07, -0.19],
];

/** Short impact ticks to the left and right of a fist. */
function bumpTicks(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, elapsed: number, L: number, st: SignStyle) {
  const pop = easeOutBack(clamp(elapsed / 0.3, 0, 1), 1.2);
  if (pop <= 0.01) return;
  const g = clamp(pop, 0, 1.08);
  const r0 = R * 1.14;
  ctx.save();
  ctx.globalAlpha = L * clamp(pop * 1.4, 0, 1);
  ctx.strokeStyle = st.accent;
  ctx.lineWidth = R * 0.075;
  ctx.lineCap = 'round';
  ctx.shadowColor = st.accent;
  ctx.shadowBlur = R * 0.16;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    for (const off of [-0.16, 0.16]) {
      const ang = (side > 0 ? 0 : Math.PI) + off;
      const len = (Math.abs(off) < 0.1 ? 0.3 : 0.24) * R;
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * (r0 + len * g), cy + Math.sin(ang) * (r0 + len * g));
    }
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The sign's one simple accent, drawn behind the scanner frame. `R` is half
 * the scanner frame; `behind` is true for the demo glyph (the hand is painted
 * on top, so solid motifs sit beneath it) and false for live tracking.
 */
function drawSpell(
  ctx: CanvasRenderingContext2D,
  sign: HandSignId,
  cx: number,
  cy: number,
  R: number,
  tip: Pt,
  elapsed: number,
  L: number,
  st: SignStyle,
  behind: boolean,
  flip: boolean,
) {
  if (sign === 'palm') {
    accentGlow(ctx, cx, cy, R * 2.05, st.rgb, 0.2 * L);
    ringOut(ctx, cx, cy, R * 1.14, R * 1.62, elapsed, 0, 0.72, st.accent, R * 0.06, L, 0.95);
    // Five rays fanned off one edge of the frame, one per finger.
    const pop = easeOutBack(clamp(elapsed / 0.34, 0, 1), 1.1);
    const grow = clamp(pop, 0, 1.08);
    if (grow <= 0.01) return;
    const lens = [0.62, 0.86, 1, 0.86, 0.62];
    const base = flip ? Math.PI / 2 : -Math.PI / 2;
    ctx.save();
    ctx.globalAlpha = L * clamp(pop * 1.5, 0, 1);
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = R * 0.06;
    ctx.lineCap = 'round';
    ctx.shadowColor = st.accent;
    ctx.shadowBlur = R * 0.14;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = base + (i - 2) * 0.3;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      // Start just clear of the square frame's edge, then fan outward.
      const r0 = (R * 1.06) / Math.max(Math.abs(dx), Math.abs(dy));
      const r1 = r0 + R * 0.3 * lens[i] * grow;
      ctx.moveTo(cx + dx * r0, cy + dy * r0);
      ctx.lineTo(cx + dx * r1, cy + dy * r1);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (sign === 'peace') {
    accentGlow(ctx, cx, cy, R * 1.9, st.rgb, 0.16 * L);
    const g = clamp(easeOutBack(clamp(elapsed / 0.42, 0, 1), 1.0), 0, 1.06);
    const ax = cx;
    const ay = cy + R * 0.92;
    const tx = R * 1.0;
    const ty = cy - R * 1.1;
    ctx.save();
    ctx.globalAlpha = L * 0.86;
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = R * 0.095;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = st.accent;
    ctx.shadowBlur = R * 0.2;
    ctx.beginPath();
    ctx.moveTo(lerp(ax, cx - tx, g), lerp(ay, ty, g));
    ctx.lineTo(ax, ay);
    ctx.lineTo(lerp(ax, cx + tx, g), lerp(ay, ty, g));
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (sign === 'rock') {
    accentGlow(ctx, cx, cy, R * 1.9, st.rgb, 0.2 * L);
    const pop = easeOutBack(clamp(elapsed / 0.3, 0, 1), 1.2);
    const g = clamp(pop, 0, 1.08);
    if (g <= 0.01) return;
    ctx.save();
    if (behind) {
      // One expanding diamond echo behind the badge.
      const p = clamp(elapsed / 0.68, 0, 1);
      if (p < 1) {
        const e = easeOutCubic(p);
        const r = R * lerp(0.86, 1.5, e);
        ctx.save();
        ctx.globalAlpha = L * Math.pow(1 - p, 1.3) * 0.85;
        ctx.strokeStyle = st.accent;
        ctx.lineWidth = Math.max(1, R * 0.045 * (1 - p * 0.5));
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        rr(ctx, -r, -r, r * 2, r * 2, R * 0.18);
        ctx.stroke();
        ctx.restore();
      }
      // Solid bolt sitting behind the white hand.
      ctx.globalAlpha = L * clamp(pop * 1.4, 0, 1) * 0.96;
      ctx.translate(cx, cy);
      ctx.scale(g, g);
      ctx.fillStyle = st.accent;
      ctx.shadowColor = st.accent;
      ctx.shadowBlur = R * 0.22;
      ctx.beginPath();
      BOLT.forEach(([bx, by], i) => {
        if (i === 0) ctx.moveTo(bx * R * 1.58, by * R * 0.96);
        else ctx.lineTo(bx * R * 1.58, by * R * 0.96);
      });
      ctx.closePath();
      ctx.fill();
    } else {
      // Live: a glowing outline bolt framing the real hand.
      ctx.globalAlpha = L * clamp(pop * 1.4, 0, 1) * 0.92;
      ctx.translate(cx, cy);
      ctx.scale(g, g);
      ctx.strokeStyle = st.accent;
      ctx.lineWidth = R * 0.075;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = st.accent;
      ctx.shadowBlur = R * 0.2;
      ctx.beginPath();
      BOLT.forEach(([bx, by], i) => {
        if (i === 0) ctx.moveTo(bx * R * 1.45, by * R * 1.08);
        else ctx.lineTo(bx * R * 1.45, by * R * 1.08);
      });
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (sign === 'thumbs-up') {
    accentGlow(ctx, cx, cy, R * 1.9, st.rgb, 0.16 * L);
    // Three slow approval chevrons rising above the frame.
    const intro = clamp(elapsed / 0.24, 0, 1);
    const chevW = R * 0.34;
    const chevH = R * 0.17;
    ctx.save();
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = R * 0.075;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = st.accent;
    ctx.shadowBlur = R * 0.14;
    for (let i = 0; i < 3; i++) {
      const phase = (((elapsed * 0.8 + i / 3) % 1) + 1) % 1;
      const alpha = L * intro * Math.pow(Math.sin(Math.PI * phase), 0.75);
      if (alpha <= 0.01) continue;
      const y = flip ? cy + R * (1.66 - phase * 0.4) : cy - R * (1.2 + phase * 0.55);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(cx - chevW, y + chevH);
      ctx.lineTo(cx, y - chevH * 0.5);
      ctx.lineTo(cx + chevW, y + chevH);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (sign === 'point') {
    accentGlow(ctx, tip.x, tip.y, R * 1.15, st.rgb, 0.24 * L);
    // One ping out from the fingertip.
    const ping = clamp(elapsed / 0.62, 0, 1);
    if (ping < 1) {
      const e = easeOutCubic(ping);
      ctx.save();
      ctx.globalAlpha = L * Math.pow(1 - ping, 1.25) * 0.9;
      ctx.strokeStyle = st.accent;
      ctx.lineWidth = Math.max(1, R * 0.055 * (1 - ping * 0.5));
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, lerp(R * 0.45, R * 1.05, e), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // Target lock around the index fingertip.
    const pop = clamp(easeOutBack(clamp(elapsed / 0.28, 0, 1), 1.2), 0, 1.08);
    const vis = L * clamp(elapsed / 0.12, 0, 1);
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.scale(pop, pop);
    ctx.globalAlpha = vis;
    ctx.strokeStyle = st.accent;
    ctx.lineCap = 'round';
    ctx.shadowColor = st.accent;
    ctx.shadowBlur = R * 0.18;
    ctx.lineWidth = R * 0.07;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.4, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = vis * 0.65;
    ctx.lineWidth = R * 0.038;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.22, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = vis;
    ctx.lineWidth = R * 0.07;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      ctx.moveTo(Math.cos(ang) * R * 0.52, Math.sin(ang) * R * 0.52);
      ctx.lineTo(Math.cos(ang) * R * 0.68, Math.sin(ang) * R * 0.68);
    }
    ctx.stroke();
    ctx.fillStyle = st.soft;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.075, 0, TAU);
    ctx.fill();
    ctx.restore();
    return;
  }

  // fist
  accentGlow(ctx, cx, cy, R * 1.9, st.rgb, 0.2 * L);
  if (behind) {
    // Solid accent disc behind the white fist, popped in with a bounce.
    const pop = clamp(easeOutBack(clamp(elapsed / 0.3, 0, 1), 1.25), 0, 1.1);
    if (pop > 0.01) {
      ctx.save();
      ctx.globalAlpha = L * clamp(elapsed / 0.1, 0, 1) * 0.96;
      ctx.translate(cx, cy);
      ctx.scale(pop, pop);
      ctx.fillStyle = st.accent;
      ctx.shadowColor = st.accent;
      ctx.shadowBlur = R * 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.75, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ringOut(ctx, cx, cy, R * 0.8, R * 1.38, elapsed, 0, 0.58, st.accent, R * 0.095, L, 0.95);
  }
  bumpTicks(ctx, cx, cy, R, elapsed, L, st);
}

/** Empty scanner slot on the live stage when no hand is in view. */
function drawIdleSlot(ctx: CanvasRenderingContext2D, W: number, H: number, minDim: number, a: number, t: number) {
  const side = minDim * 0.25;
  const right = W - Math.max(W * 0.055, minDim * 0.07);
  const cx = right - side / 2;
  const cy = H * 0.47;
  const box: Box = { x: cx - side / 2, y: cy - side / 2, w: side, h: side };
  const breathe = 0.55 + 0.05 * Math.sin(t * 1.5);
  const lw = Math.max(1.6, Math.min(4.5, minDim * 0.004));
  drawBrackets(ctx, box, CYAN, a * breathe, lw);
  const gh = side * 0.56;
  drawSignGlyph(ctx, 'palm', cx, cy, gh, CYAN, a * 0.62);
  const px = clamp(W * 0.0098, 10, 14);
  monoLabel(ctx, 'SHOW A SIGN', cx, box.y + box.h + px * 2, px, PAPER, a * (breathe + 0.08));
}

const CAPTION_SPACING = 0.035;

interface CaptionLayout {
  size: number;
  pillW: number;
  pillH: number;
  cx: number;
  cy: number;
  /** True when the pill had to sit above the scanner frame. */
  above: boolean;
}

/** Pick where the caption pill goes: under the frame, or above if it must. */
function layoutCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  box: Box,
  u: number,
  W: number,
  H: number,
  minDim: number,
): CaptionLayout {
  let size = clamp(u * 0.34, minDim * 0.052, H * 0.105);
  setFont(ctx, 800, size, SANS, CAPTION_SPACING * size);
  let textW = ctx.measureText(text).width;
  const padX = size * 0.64;
  const maxW = W * 0.86;
  if (textW + padX * 2 > maxW) {
    size *= maxW / (textW + padX * 2);
    setFont(ctx, 800, size, SANS, CAPTION_SPACING * size);
    textW = ctx.measureText(text).width;
  }
  const pillW = textW + size * 0.64 * 2;
  const pillH = size * 1.7;
  const gap = size * 0.44;
  const cx = clamp(box.x + box.w / 2, pillW / 2 + W * 0.035, W - pillW / 2 - W * 0.035);
  const minCy = pillH / 2 + H * 0.1;
  const maxCy = H - pillH / 2 - H * 0.105;
  let cy = box.y + box.h + gap + pillH / 2;
  let above = false;
  if (cy > maxCy) {
    cy = box.y - gap - pillH / 2;
    above = true;
  }
  cy = clamp(cy, minCy, maxCy);
  return { size, pillW, pillH, cx, cy, above };
}

/** Accent pill caption, popped in under (or above) the scanner frame. */
function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  layout: CaptionLayout,
  elapsed: number,
  L: number,
  st: SignStyle,
) {
  const { size, pillW, pillH, cx, cy } = layout;
  const spacing = CAPTION_SPACING;
  ctx.save();

  const pop = easeOutBack(clamp(elapsed / 0.26, 0, 1), 1.2);
  const scale = 0.62 + 0.38 * clamp(pop, 0, 1.08);
  ctx.globalAlpha = L;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Pill plate with a soft drop shadow and a thin inner highlight.
  const hw = pillW / 2;
  const hh = pillH / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(6,2,24,0.5)';
  ctx.shadowBlur = size * 0.6;
  ctx.shadowOffsetY = size * 0.18;
  const fill = ctx.createLinearGradient(0, -hh, 0, hh);
  fill.addColorStop(0, st.soft);
  fill.addColorStop(0.55, st.accent);
  fill.addColorStop(1, st.accent);
  ctx.fillStyle = fill;
  rr(ctx, -hw, -hh, pillW, pillH, hh);
  ctx.fill();
  ctx.restore();

  const hi = Math.max(1, size * 0.03);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = hi;
  rr(ctx, -hw + hi * 1.2, -hh + hi * 1.2, pillW - hi * 2.4, pillH - hi * 2.4, hh - hi * 1.2);
  ctx.stroke();

  popText(ctx, text, 0, size * 0.02, size, {
    fill: INK,
    weight: 800,
    spacing,
  });
  ctx.restore();
}

const highFive: FilterDef = {
  id: 'high-five',
  name: 'High Five',
  category: 'cool',
  categoryLabel: 'Cool',
  description:
    'A neon arcade hand scanner: flash a palm, peace, rock, thumbs up, point or fist and it stamps the matching sign.',
  tags: ['hand signs', 'neon', 'hand tracking'],
  swatch: { bg: '#1B1250', accent: '#FF4FCB', ink: '#E9F7FF' },
  grade: { brightness: 0.99, contrast: 1.1, saturate: 1.14, sepia: 0, hueRotate: -6 },
  needsBase: true,
  needsHands: true,
  gestureHint: 'show a palm, peace, rock, thumbs up, point or fist',
  draw(ctx, scene) {
    const { W, H, t, amount: a, face, live } = scene;
    const minDim = Math.min(W, H);
    const beat = handSignBeat(ctx, scene, { order: DEMO_ORDER, beat: 1.9, dwell: 0.12, release: 0.2 });
    const style = beat.sign === 'none' ? null : SIGNS[beat.sign];
    const L = clamp(beat.level, 0, 1) * a;
    const active = beat.sign !== 'none' && style !== null && L > 0.004;

    /* --------------------------- indigo arcade room ------------------- */
    linearWash(
      ctx,
      W,
      H,
      0.08,
      0,
      0.92,
      1,
      [
        [0, 'rgba(92,82,224,0.95)'],
        [0.5, 'rgba(92,44,164,0.9)'],
        [1, 'rgba(22,62,148,0.95)'],
      ],
      'multiply',
      0.5 * a,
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
        [0, 'rgba(70,205,255,0.2)'],
        [0.55, 'rgba(150,90,255,0.1)'],
        [1, 'rgba(255,80,190,0.22)'],
      ],
      'screen',
      0.8 * a,
    );
    lightWash(ctx, W, H, W * 0.1, H * 0.08, Math.max(W, H) * 0.52, '84,208,255', 0.18 * a, 'screen');
    lightWash(ctx, W, H, W * 0.92, H * 0.94, Math.max(W, H) * 0.48, '255,86,196', 0.16 * a, 'screen');
    bloom(ctx, scene, 12, 0.13 * a, '#93d8ff', 'screen');
    drawScanlines(ctx, W, H, 0.08 * a, 4);

    /* --------------------------- where is the hand? ------------------- */
    let box: Box | null = null;
    let anchor: Pt | null = null;
    let tip: Pt | null = null;
    let glyphHs = 0;

    if (live) {
      let st = hfStates.get(ctx.canvas);
      if (!st) {
        st = { box: null, tip: null, lastT: t };
        hfStates.set(ctx.canvas, st);
      }
      const dt = clamp(t - st.lastT, 0, 0.1);
      st.lastT = t;
      if (scene.hand) {
        const target = handBox(scene.hand);
        const k = scene.reducedMotion || !st.box || dt === 0 ? 1 : 1 - Math.exp(-dt * 18);
        st.box = lerpBox(st.box, target, k);
        st.tip = lerpPt(st.tip, scene.hand.pts[8], k);
      } else if (!active) {
        st.box = null;
        st.tip = null;
      }
      box = st.box;
      tip = st.tip;
      if (box) anchor = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    } else {
      // Camera off: the badge sits beside the portrait, or low in the corner
      // on tall crops (deck thumbnails) where there is no room beside the face.
      const narrow = W / H < 1.22;
      glyphHs = minDim * (narrow ? 0.18 : 0.23);
      const sideBox = glyphHs * 1.56;
      let demoX: number;
      let demoY: number;
      if (narrow) {
        demoX = clamp(W - sideBox / 2 - W * 0.07, sideBox / 2 + W * 0.04, W - sideBox / 2 - W * 0.04);
        demoY = clamp(H * 0.63, sideBox / 2 + H * 0.12, H - sideBox / 2 - H * 0.2);
      } else {
        const fh = face ? face.faceH : minDim * 0.46;
        const ew = face ? face.eyeDist : fh * 0.22;
        const faceCx = face ? face.eyeMid.x : W * 0.5;
        const side = faceCx < W * 0.5 ? 1 : -1;
        demoX = clamp(
          faceCx + side * Math.max(W * 0.22, ew * 3.4),
          sideBox / 2 + W * 0.05,
          W - sideBox / 2 - W * 0.05,
        );
        demoY = clamp(H * 0.53, sideBox / 2 + H * 0.11, H - sideBox / 2 - H * 0.19);
      }
      box = { x: demoX - sideBox / 2, y: demoY - sideBox / 2, w: sideBox, h: sideBox };
      anchor = { x: demoX, y: demoY };
    }

    /* --------------------------- sign burst --------------------------- */
    let spellR = box ? box.w / 2 : minDim * 0.15;
    let capU = glyphHs;
    if (active && style && box && live) {
      spellR = Math.min(Math.max(box.w, box.h) / 2, minDim * 0.28);
      capU = spellR * 1.5;
    }
    const caption = active && style && box ? layoutCaption(ctx, style.caption, box, capU, W, H, minDim) : null;
    if (active && style && anchor && box) {
      const sign = beat.sign as HandSignId;
      const spellTip = live
        ? tip ?? anchor
        : {
            x: anchor.x + (glyphShift(sign) + glyphTipLocal(sign).x) * glyphHs,
            y: anchor.y + glyphTipLocal(sign).y * glyphHs,
          };
      if (live) lightWash(ctx, W, H, anchor.x, anchor.y, Math.max(W, H) * 0.44, style.rgb, 0.12 * L, 'screen');
      // If the caption had to sit above the frame, move top accents below it.
      drawSpell(ctx, sign, anchor.x, anchor.y, spellR, spellTip, beat.elapsed, L, style, !live, live && caption !== null && caption.above);
    }

    /* --------------------------- scanner frame ------------------------ */
    const lw = Math.max(1.6, Math.min(4.5, minDim * 0.004));
    if (live) {
      if (box && anchor) {
        const color = active && style ? style.accent : CYAN;
        drawBrackets(ctx, box, color, a * (active ? 0.5 + 0.4 * L : 0.62), lw);
        if (!active) {
          const px = clamp(W * 0.0098, 10, 14);
          monoLabel(ctx, 'SHOW A SIGN', box.x + box.w / 2, box.y + box.h + px * 2, px, PAPER, a * 0.8);
        }
      } else if (!active) {
        drawIdleSlot(ctx, W, H, minDim, a, t);
      }
    } else if (box && anchor) {
      const color = active && style ? style.accent : CYAN;
      drawBrackets(ctx, box, color, a * (0.4 + 0.5 * L), lw);
      if (active && style) {
        const sign = beat.sign as HandSignId;
        const pop = easeOutBack(clamp(beat.elapsed / 0.26, 0, 1), 1.1);
        const g = clamp(pop, 0, 1.08);
        ctx.save();
        ctx.globalAlpha = L;
        const scale = 0.92 + 0.08 * g;
        ctx.translate(anchor.x, anchor.y + (1 - clamp(pop, 0, 1)) * glyphHs * 0.05);
        ctx.scale(scale, scale);
        drawSignGlyph(ctx, sign, 0, 0, glyphHs, style.accent, 1);
        ctx.restore();
      }
    }

    /* --------------------------- caption ------------------------------ */
    if (active && style && caption) {
      drawCaption(ctx, style.caption, caption, beat.elapsed, L, style);
    }

    /* --------------------------- frame + finish ----------------------- */
    const inset = Math.max(10, minDim * 0.028);
    ctx.save();
    ctx.globalAlpha = a * 0.24;
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = Math.max(1, 1.6 * (W / 1280));
    rr(ctx, inset, inset, W - inset * 2, H - inset * 2, Math.max(10, inset * 0.85));
    ctx.stroke();
    ctx.restore();

    drawVignette(ctx, W, H, '8,4,34', 0.3 * a, 0.5, 1);
    drawGrain(ctx, W, H, Math.floor(t * 12) / 12, 0.055 * a);
  },
};

export { highFive };
