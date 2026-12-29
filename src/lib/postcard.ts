import type { FilterDef } from '../types';
import { TAU, clamp, fillHeart, makeCanvas, rng, rr, sparkle } from './draw';

export type ShareStyle = 'snap' | 'postcard' | 'polaroid' | 'showbill';
export type CardStyle = Exclude<ShareStyle, 'snap'>;

export const CARD_W = 1080;
export const CARD_H = 1350;
export const CAPTION_MAX = 64;
export const DEFAULT_CAPTION = 'Wish you were here';

export interface CardInput {
  image: CanvasImageSource;
  imageW: number;
  imageH: number;
  style: CardStyle;
  filterName: string;
  categoryLabel: string;
  swatch: FilterDef['swatch'];
  caption: string;
  dateLabel: string;
  serial: string;
}

/* ------------------------------------------------------------------ */
/* Fonts & text primitives                                             */
/* ------------------------------------------------------------------ */

const SERIF = '"Instrument Serif", "Iowan Old Style", Georgia, "Times New Roman", serif';
const SANS =
  '"Bricolage Grotesque Variable", "Bricolage Grotesque", "Avenir Next", "Segoe UI", system-ui, sans-serif';
const MONO = '"DM Mono", ui-monospace, "SFMono-Regular", Menlo, "Courier New", monospace';

type Family = 'serif' | 'sans' | 'mono';
type FontStyle = 'normal' | 'italic';
type Align = 'left' | 'center' | 'right';

function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number) {
  try {
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = px
      ? `${px}px`
      : '0px';
  } catch {
    /* Engines without ctx.letterSpacing simply draw untracked text. */
  }
}

/** Set family, size, weight, style, tracking and a predictable baseline/alignment. */
function setFont(
  ctx: CanvasRenderingContext2D,
  weight: number | string,
  size: number,
  family: Family,
  spacing = 0,
  style: FontStyle = 'normal',
) {
  const stack = family === 'serif' ? SERIF : family === 'mono' ? MONO : SANS;
  ctx.font = `${style === 'italic' ? 'italic ' : ''}${weight} ${size}px ${stack}`;
  setLetterSpacing(ctx, spacing);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function textWidth(ctx: CanvasRenderingContext2D, text: string) {
  return ctx.measureText(text).width;
}

/** Fill text with explicit geometric alignment (independent of textAlign quirks). */
function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: Align = 'left',
) {
  const w = textWidth(ctx, text);
  const dx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.textAlign = 'left';
  ctx.fillText(text, dx, y);
  return w;
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  let out = text;
  const fits = (s: string) => ctx.measureText(s).width <= maxWidth;
  if (fits(`${out}…`)) return `${out}…`;
  while (out.length > 1 && !fits(`${out}…`)) out = out.slice(0, -1);
  return `${out.replace(/\s+$/u, '')}…`;
}

/** Wrap words to at most `maxLines`, trimming with an ellipsis when it overflows. */
function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/u).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || ctx.measureText(candidate).width <= maxWidth) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) {
    return lines.map((line) =>
      ctx.measureText(line).width > maxWidth ? ellipsize(ctx, line, maxWidth) : line,
    );
  }
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  for (;;) {
    const trimmed = last.replace(/[\s,;:.!?\-–—]+$/u, '');
    const candidate = `${trimmed}…`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      kept[maxLines - 1] = candidate;
      break;
    }
    const cut = trimmed.lastIndexOf(' ');
    if (cut <= 0) {
      kept[maxLines - 1] = ellipsize(ctx, trimmed || last, maxWidth);
      break;
    }
    last = trimmed.slice(0, cut);
  }
  return kept;
}

/** Shrink tracking/size for a row of mono texts so two footer columns never collide. */
function fitFooterFont(
  ctx: CanvasRenderingContext2D,
  leftText: string,
  rightText: string,
  maxWidth: number,
  size = 21,
  spacing = 3.0,
): number {
  setFont(ctx, 500, size, 'mono', spacing);
  const total = textWidth(ctx, leftText) + textWidth(ctx, rightText) + 48;
  if (total > maxWidth) {
    const k = clamp(maxWidth / total, 0.6, 1);
    size = Math.floor(size * k * 10) / 10;
    spacing = Math.max(1.2, Math.floor(spacing * k * 10) / 10);
  }
  setFont(ctx, 500, size, 'mono', spacing);
  return size;
}

/** Shrink a single line of type until it fits maxWidth. Returns the chosen size. */
function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number | string,
  family: Family,
  style: FontStyle,
  maxSize: number,
  maxWidth: number,
  minSize: number,
) {
  setFont(ctx, weight, maxSize, family, 0, style);
  const w = ctx.measureText(text).width;
  if (w <= maxWidth) return maxSize;
  const size = Math.max(minSize, Math.floor(((maxSize * maxWidth) / w) * 10) / 10);
  setFont(ctx, weight, size, family, 0, style);
  return size;
}

/** Draw glyphs along a circular arc (baseline on the circle). */
function drawArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centerAngle: number,
  clockwise: boolean,
  extraSpacing = 0,
) {
  const chars = Array.from(text);
  if (!chars.length) return;
  setLetterSpacing(ctx, 0);
  const advances = chars.map((ch) => ctx.measureText(ch).width + extraSpacing);
  const total = advances.reduce((a, b) => a + b, 0);
  const dir = clockwise ? 1 : -1;
  let angle = centerAngle - (dir * (total / radius)) / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < chars.length; i++) {
    const adv = advances[i];
    const a = angle + (dir * (adv / 2)) / radius;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.rotate(a + (dir * Math.PI) / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    angle += dir * (adv / radius);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Colour utilities                                                    */
/* ------------------------------------------------------------------ */

type RGB = [number, number, number];

function parseColor(input: string | undefined, fallback: RGB = [255, 135, 99]): RGB {
  if (!input) return fallback;
  const s = input.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/iu.exec(s);
  if (hex) {
    const h = hex[1];
    if (h.length === 3) {
      return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
    }
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const fn = /^rgba?\(([^)]+)\)$/iu.exec(s);
  if (fn) {
    const parts = fn[1].split(/[,\s/]+/u).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.slice(0, 3).every((n) => Number.isFinite(n))) {
      return [clamp(parts[0], 0, 255), clamp(parts[1], 0, 255), clamp(parts[2], 0, 255)];
    }
  }
  return fallback;
}

function toHex([r, g, b]: RGB) {
  const h = (v: number) =>
    Math.round(clamp(v, 0, 255))
      .toString(16)
      .padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function rgba(color: string | RGB, alpha: number) {
  const [r, g, b] = typeof color === 'string' ? parseColor(color) : color;
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${clamp(alpha)})`;
}

function mix(a: string | RGB, b: string | RGB, t: number): RGB {
  const ca = typeof a === 'string' ? parseColor(a) : a;
  const cb = typeof b === 'string' ? parseColor(b) : b;
  const k = clamp(t);
  return [ca[0] + (cb[0] - ca[0]) * k, ca[1] + (cb[1] - ca[1]) * k, ca[2] + (cb[2] - ca[2]) * k];
}

function channelLum(v: number) {
  const s = clamp(v, 0, 255) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(c: RGB) {
  return 0.2126 * channelLum(c[0]) + 0.7152 * channelLum(c[1]) + 0.0722 * channelLum(c[2]);
}

function contrast(a: RGB, b: RGB) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Pick a legible ink for `panel`, preferring the look's own ink when it reads well. */
function legibleInk(panel: RGB, preferred: RGB): RGB {
  const light: RGB = [255, 247, 236];
  const dark: RGB = [42, 26, 34];
  const options = [preferred, light, dark];
  let best = options[0];
  let bestRatio = contrast(panel, best);
  for (const c of options) {
    const ratio = contrast(panel, c);
    // Give the look's ink a small head start so swatch personality survives.
    const weighted = c === preferred ? ratio * 1.12 : ratio;
    if (weighted > bestRatio) {
      bestRatio = weighted;
      best = c;
    }
  }
  return best;
}

function upper(text: string, fallback = ''): string {
  const t = text.trim();
  return (t || fallback).toUpperCase();
}

/* ------------------------------------------------------------------ */
/* Paper grain                                                         */
/* ------------------------------------------------------------------ */

let grainTile: HTMLCanvasElement | null = null;

function getGrainTile(): HTMLCanvasElement | null {
  if (grainTile) return grainTile;
  if (typeof document === 'undefined') return null;
  const size = 160;
  const tile = makeCanvas(size, size);
  const g = tile.getContext('2d');
  if (!g) return null;
  const rand = rng(0x51a7c0de);
  const img = g.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    // Approach a triangular distribution around neutral grey for organic tooth.
    const n = (rand() + rand() + rand()) / 3;
    const v = clamp(Math.round(128 + (n - 0.5) * 255 * 1.75), 0, 255);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainTile = tile;
  return tile;
}

function drawGrain(
  ctx: CanvasRenderingContext2D,
  alpha: number,
  mode: GlobalCompositeOperation = 'overlay',
) {
  if (alpha <= 0) return;
  const tile = getGrainTile();
  if (!tile) return;
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Photo window                                                        */
/* ------------------------------------------------------------------ */

const FOCUS_X = 0.54;
const FOCUS_Y = 0.45;

/** Draw `image` cover-cropped into a rectangle, biased toward the subject focus. */
function drawCover(
  ctx: CanvasRenderingContext2D,
  input: CardInput,
  x: number,
  y: number,
  w: number,
  h: number,
  focusX = FOCUS_X,
  focusY = FOCUS_Y,
) {
  const iw = input.imageW > 0 ? input.imageW : 1;
  const ih = input.imageH > 0 ? input.imageH : 1;
  const srcAspect = iw / ih;
  const dstAspect = w / h;
  let sw = iw;
  let sh = ih;
  let sx = 0;
  let sy = 0;
  if (srcAspect > dstAspect) {
    sw = ih * dstAspect;
    sx = (iw - sw) * clamp(focusX);
  } else if (srcAspect < dstAspect) {
    sh = iw / dstAspect;
    sy = (ih - sh) * clamp(focusY);
  }
  ctx.drawImage(input.image, sx, sy, sw, sh, x, y, w, h);
}

interface PhotoOpts {
  radii: number | [number, number, number, number];
  focusX?: number;
  focusY?: number;
  /** Strength of the gentle edge vignette baked over the photo. */
  vignette?: number;
  /** Inner hairline ink (alpha via rgba string). */
  hairline?: string;
}

/** Rounded, clipped, cover-cropped photo with a soft finish. */
function drawPhotoWindow(
  ctx: CanvasRenderingContext2D,
  input: CardInput,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: PhotoOpts,
) {
  ctx.save();
  rr(ctx, x, y, w, h, opts.radii);
  ctx.clip();
  ctx.fillStyle = '#D9C7B6';
  ctx.fillRect(x, y, w, h);
  drawCover(ctx, input, x, y, w, h, opts.focusX ?? FOCUS_X, opts.focusY ?? FOCUS_Y);

  // Gentle finishing light: warm top-left lift, soft bottom falloff.
  const light = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);
  light.addColorStop(0, 'rgba(255,242,224,0.10)');
  light.addColorStop(0.4, 'rgba(255,242,224,0)');
  light.addColorStop(1, 'rgba(28,14,10,0.16)');
  ctx.fillStyle = light;
  ctx.fillRect(x, y, w, h);

  const vig = opts.vignette ?? 0.14;
  if (vig > 0) {
    const r = Math.hypot(w, h) / 2;
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, r * 0.52, x + w / 2, y + h / 2, r);
    g.addColorStop(0, 'rgba(24,12,10,0)');
    g.addColorStop(1, `rgba(24,12,10,${vig})`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  // Inner hairline (stroke clipped to the inside half).
  rr(ctx, x, y, w, h, opts.radii);
  ctx.strokeStyle = opts.hairline ?? 'rgba(34,18,12,0.20)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Shared decorative bits                                              */
/* ------------------------------------------------------------------ */

function safeSwatch(swatch: FilterDef['swatch'] | undefined) {
  return {
    bg: parseColor(swatch?.bg, [255, 180, 90]),
    accent: parseColor(swatch?.accent, [255, 135, 99]),
    ink: parseColor(swatch?.ink, [58, 32, 48]),
  };
}

type Sw = { bg: RGB; accent: RGB; ink: RGB };

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  rotation = 0,
) {
  ctx.save();
  sparkle(ctx, x, y, r, color, rotation);
  ctx.restore();
}

/*
 * Backdrops (paper stock, washes, frames, grain, vignettes) depend only on the
 * style and swatch, never on the photo or caption. They are painted once into an
 * offscreen layer and blitted on every keystroke so preview redraws stay quick.
 */
const backdropCache = new Map<string, HTMLCanvasElement>();

function withBackdrop(
  ctx: CanvasRenderingContext2D,
  key: string,
  render: (g: CanvasRenderingContext2D) => void,
) {
  let layer = backdropCache.get(key);
  if (!layer) {
    const canvas = makeCanvas(CARD_W, CARD_H);
    const g = canvas.getContext('2d');
    if (!g) {
      render(ctx);
      return;
    }
    render(g);
    layer = canvas;
    if (backdropCache.size >= 3) {
      const oldest = backdropCache.keys().next().value;
      if (oldest) backdropCache.delete(oldest);
    }
    backdropCache.set(key, layer);
  } else {
    // Refresh LRU position.
    backdropCache.delete(key);
    backdropCache.set(key, layer);
  }
  ctx.drawImage(layer, 0, 0);
}

/** Soft radial "bokeh" blob fading to nothing. */
function softBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string | RGB,
  alpha: number,
  mode: GlobalCompositeOperation = 'source-over',
) {
  if (alpha <= 0) return;
  const c = typeof color === 'string' ? parseColor(color) : color;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, alpha));
  g.addColorStop(0.45, rgba(c, alpha * 0.6));
  g.addColorStop(1, rgba(c, 0));
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function drawStar4(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  rotation = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.3;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 1. POSTCARD                                                         */
/* ------------------------------------------------------------------ */

const stampCache = new Map<string, HTMLCanvasElement>();
const STAMP_W = 178;
const STAMP_H = 222;

/** Build (and memoise) the perforated postage stamp artwork. */
function getStamp(sw: { bg: RGB; accent: RGB; ink: RGB }, serial: string): HTMLCanvasElement {
  const key = `${toHex(sw.bg)}|${toHex(sw.accent)}|${toHex(sw.ink)}|${serial}`;
  const cached = stampCache.get(key);
  if (cached) return cached;

  const W = STAMP_W;
  const H = STAMP_H;
  const stamp = makeCanvas(W, H);
  const s = stamp.getContext('2d');
  if (!s) return stamp;

  // White stamp body.
  rr(s, 0, 0, W, H, 3);
  s.fillStyle = '#FFFDF8';
  s.fill();

  // Punch perforation notches along all four edges.
  s.save();
  s.globalCompositeOperation = 'destination-out';
  s.fillStyle = '#000';
  const holeR = 4.25;
  const punch = (x: number, y: number) => {
    s.beginPath();
    s.arc(x, y, holeR, 0, TAU);
    s.fill();
  };
  const cols = 12;
  for (let i = 0; i <= cols; i++) {
    const x = (i / cols) * W;
    punch(x, 0);
    punch(x, H);
  }
  const rows = 15;
  for (let j = 1; j < rows; j++) {
    const y = (j / rows) * H;
    punch(0, y);
    punch(W, y);
  }
  s.restore();

  // Inner art panel.
  const px = 13;
  const py = 13;
  const pw = W - px * 2;
  const ph = H - py * 2;
  const panelMid = mix(sw.bg, sw.accent, 0.28);
  const glyph = legibleInk(panelMid, sw.ink);
  const glyphColor = toHex(glyph);

  s.save();
  rr(s, px, py, pw, ph, 4);
  s.clip();
  const base = s.createLinearGradient(px, py, px + pw * 0.35, py + ph);
  base.addColorStop(0, toHex(mix(sw.bg, '#FFFFFF', 0.16)));
  base.addColorStop(0.46, toHex(sw.bg));
  base.addColorStop(1, toHex(mix(sw.bg, sw.accent, 0.52)));
  s.fillStyle = base;
  s.fillRect(px, py, pw, ph);

  // Soft radial lift behind the mug.
  const lift = s.createRadialGradient(W / 2 - 16, py + 84, 6, W / 2, py + 96, 96);
  lift.addColorStop(0, rgba(glyph, 0.16));
  lift.addColorStop(1, rgba(glyph, 0));
  s.fillStyle = lift;
  s.fillRect(px, py, pw, ph);

  // Quiet concentric aura rings.
  s.strokeStyle = rgba(glyph, 0.13);
  s.lineWidth = 1.4;
  s.beginPath();
  s.arc(W / 2, py + 94, 57, 0, TAU);
  s.stroke();
  s.beginPath();
  s.arc(W / 2, py + 94, 43, 0, TAU);
  s.stroke();

  // Corner pips.
  s.fillStyle = rgba(glyph, 0.4);
  for (const [dx, dy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    s.beginPath();
    s.arc(W / 2 + dx * 63, py + ph / 2 + dy * 86, 1.9, 0, TAU);
    s.fill();
  }
  s.restore();

  // Inner keyline.
  s.save();
  rr(s, px + 5.5, py + 5.5, pw - 11, ph - 11, 2.5);
  s.strokeStyle = rgba(glyph, 0.3);
  s.lineWidth = 1.2;
  s.stroke();
  s.restore();

  // Top label.
  s.save();
  s.fillStyle = glyphColor;
  setFont(s, 500, 13, 'mono', 2.6);
  drawText(s, 'MUG POST', W / 2, py + 31, 'center');
  s.restore();

  // Mug mascot.
  s.save();
  s.strokeStyle = glyphColor;
  s.fillStyle = glyphColor;
  s.lineCap = 'round';
  s.lineJoin = 'round';
  // Handle.
  s.lineWidth = 7;
  s.beginPath();
  s.arc(114, py + 95, 15, -1.22, 1.32);
  s.stroke();
  // Steam curls.
  s.lineWidth = 4.2;
  s.globalAlpha = 0.78;
  for (const sx of [72, 95]) {
    s.beginPath();
    s.moveTo(sx, py + 67);
    s.bezierCurveTo(sx - 6.5, py + 61, sx + 6.5, py + 56, sx, py + 49);
    s.stroke();
  }
  s.globalAlpha = 1;
  // Body.
  rr(s, 53, py + 74, 63, 57, [5, 5, 17, 17]);
  s.fill();
  // Sheen strip.
  rr(s, 60, py + 82, 6, 34, 3);
  s.fillStyle = rgba(mix(sw.bg, '#FFFFFF', 0.6), 0.34);
  s.fill();
  // Face cut-outs.
  s.fillStyle = toHex(mix(sw.bg, sw.accent, 0.14));
  s.beginPath();
  s.arc(73, py + 101, 2.5, 0, TAU);
  s.arc(90.5, py + 101, 2.5, 0, TAU);
  s.fill();
  s.strokeStyle = toHex(mix(sw.bg, sw.accent, 0.14));
  s.lineWidth = 2.2;
  s.beginPath();
  s.arc(81.8, py + 106, 5.2, 0.2 * Math.PI, 0.8 * Math.PI);
  s.stroke();
  s.restore();

  // Serial between two tiny stars.
  s.save();
  s.fillStyle = glyphColor;
  setFont(s, 500, 19, 'mono', 3.2);
  drawText(s, serial, W / 2, py + 172, 'center');
  s.restore();
  drawStar4(s, 46, py + 165, 4.6, rgba(glyph, 0.8));
  drawStar4(s, W - 46, py + 165, 4.6, rgba(glyph, 0.8));

  if (stampCache.size >= 6) stampCache.clear();
  stampCache.set(key, stamp);
  return stamp;
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rotation: number,
  sw: { bg: RGB; accent: RGB; ink: RGB },
  serial: string,
) {
  const stamp = getStamp(sw, serial);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.save();
  ctx.shadowColor = 'rgba(74,42,26,0.30)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 7;
  ctx.shadowOffsetX = 2;
  ctx.drawImage(stamp, -STAMP_W / 2, -STAMP_H / 2);
  ctx.restore();
  // Very subtle paper edge.
  rr(ctx, -STAMP_W / 2, -STAMP_H / 2, STAMP_W, STAMP_H, 3);
  ctx.strokeStyle = 'rgba(96,64,46,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawPostmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dateLabel: string,
  ink: string,
  alpha: number,
) {
  const rOuter = 62;
  const rInner = 45;
  const parts = dateLabel.trim().split(/\s+/u).filter(Boolean);
  const line1 = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0] ?? '';
  const line2 = parts.length > 1 ? parts[parts.length - 1] : '';

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  // Wavy cancellation lines running from the ring across the stamp.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.3;
  const waveStart = cx + rOuter - 2;
  const waveEnd = 1006;
  const wavelength = 38;
  const amp = 4;
  for (const dy of [-18, 0, 18]) {
    ctx.beginPath();
    for (let x = waveStart; x <= waveEnd; x += 3) {
      const y = cy + dy + Math.sin(((x - waveStart) / wavelength) * TAU) * amp;
      if (x === waveStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Double ring.
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, rInner, 0, TAU);
  ctx.stroke();

  // Arced lettering in the band.
  ctx.fillStyle = ink;
  setFont(ctx, 500, 10.5, 'mono', 0);
  drawArcText(ctx, 'MUG STUDIO', cx, cy, 49.6, -Math.PI / 2, true, 1.5);
  setFont(ctx, 500, 10.5, 'mono', 0);
  drawArcText(ctx, '· POST ·', cx, cy, 58.2, Math.PI / 2, false, 1.3);

  // Date block.
  setFont(ctx, 500, 14, 'mono', 1.0);
  drawText(ctx, line1, cx, cy + (line2 ? -2 : 5), 'center');
  if (line2) {
    setFont(ctx, 500, 12.5, 'mono', 2.4);
    drawText(ctx, line2, cx, cy + 16, 'center');
  }
  ctx.restore();
}

function renderPostcardBackdrop(g: CanvasRenderingContext2D, sw: Sw) {
  /* Paper stock */
  const base = g.createLinearGradient(60, 0, CARD_W - 40, CARD_H);
  base.addColorStop(0, '#FEF8EF');
  base.addColorStop(0.42, '#FDF6EC');
  base.addColorStop(1, '#F4E6D5');
  g.fillStyle = base;
  g.fillRect(0, 0, CARD_W, CARD_H);

  // Warm ambient corner tint from the look's palette.
  softBlob(g, CARD_W - 20, 40, 620, sw.bg, 0.3);
  softBlob(g, 10, CARD_H - 10, 480, sw.accent, 0.2);
  softBlob(g, 900, 980, 340, sw.bg, 0.16);
  softBlob(g, 150, 80, 420, '#FFFFFF', 0.38);

  // Faint paper fibres.
  g.save();
  const rand = rng(0x0c0ffee);
  g.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const x = rand() * CARD_W;
    const y = rand() * CARD_H;
    const len = 4 + rand() * 13;
    const light = rand() > 0.45;
    g.strokeStyle = light
      ? `rgba(255,255,255,${0.12 + rand() * 0.14})`
      : `rgba(120,82,56,${0.035 + rand() * 0.05})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + len, y + (rand() - 0.5) * 3);
    g.stroke();
  }
  g.restore();

  // Double hairline frame.
  g.save();
  g.strokeStyle = 'rgba(59,42,36,0.28)';
  g.lineWidth = 1.6;
  rr(g, 34, 34, CARD_W - 68, CARD_H - 68, 28);
  g.stroke();
  g.strokeStyle = 'rgba(59,42,36,0.11)';
  g.lineWidth = 1;
  rr(g, 45, 45, CARD_W - 90, CARD_H - 90, 19);
  g.stroke();
  g.restore();

  // Soft edge burn + paper grain.
  const vig = g.createRadialGradient(540, 620, 380, 540, 650, 900);
  vig.addColorStop(0, 'rgba(120,76,48,0)');
  vig.addColorStop(0.7, 'rgba(120,76,48,0.05)');
  vig.addColorStop(1, 'rgba(120,76,48,0.14)');
  g.fillStyle = vig;
  g.fillRect(0, 0, CARD_W, CARD_H);
  drawGrain(g, 0.34, 'overlay');
}

function drawPostcard(ctx: CanvasRenderingContext2D, input: CardInput) {
  const sw = safeSwatch(input.swatch);
  const { bg } = sw;
  const ink = '#3B2A24';
  const inkSoft = '#6A4E43';
  const category = upper(input.categoryLabel, 'LOOK');
  const lookName = input.filterName.trim() || 'Untitled Look';
  const caption = input.caption.trim() || DEFAULT_CAPTION;
  const dateLabel = input.dateLabel.trim() || '—';
  const serial = input.serial.trim() || '0000';

  withBackdrop(ctx, `postcard|${toHex(sw.bg)}|${toHex(sw.accent)}`, (g) =>
    renderPostcardBackdrop(g, sw),
  );

  /* Photo mat */
  const mat = { x: 84, y: 92, w: 912, h: 664, r: 30 };
  ctx.save();
  ctx.shadowColor = 'rgba(86,52,32,0.26)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = '#FFFDF9';
  rr(ctx, mat.x, mat.y, mat.w, mat.h, mat.r);
  ctx.fill();
  ctx.shadowColor = 'rgba(86,52,32,0.15)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  rr(ctx, mat.x, mat.y, mat.w, mat.h, mat.r);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const mg = ctx.createLinearGradient(mat.x, mat.y, mat.x, mat.y + mat.h);
  mg.addColorStop(0, '#FFFFFF');
  mg.addColorStop(0.55, '#FFFDF9');
  mg.addColorStop(1, '#FBF3E8');
  rr(ctx, mat.x, mat.y, mat.w, mat.h, mat.r);
  ctx.fillStyle = mg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.4;
  rr(ctx, mat.x + 0.8, mat.y + 0.8, mat.w - 1.6, mat.h - 1.6, mat.r - 0.8);
  ctx.stroke();
  ctx.restore();

  const pad = 26;
  const px = mat.x + pad;
  const py = mat.y + pad;
  const pw = mat.w - pad * 2;
  const ph = mat.h - pad * 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(59,42,36,0.10)';
  ctx.lineWidth = 1.4;
  rr(ctx, px - 1.2, py - 1.2, pw + 2.4, ph + 2.4, 22);
  ctx.stroke();
  ctx.restore();
  drawPhotoWindow(ctx, input, px, py, pw, ph, { radii: 20, vignette: 0.13 });

  /* Stamp + cancellation */
  drawStamp(ctx, 898, 950, 0.062, sw, serial);
  drawPostmark(ctx, 752, 884, dateLabel, '#42302A', 0.72);

  /* Type block */
  const left = 94;
  const accentInk = toHex(mix(bg, '#E8664A', 0.5));
  ctx.save();
  // Eyebrow with a tiny swatch-tinted sparkle.
  const eyebrow = `MUG POSTCARD · ${category}`;
  drawSparkle(ctx, left + 8, 851, 11, accentInk, 0.14);
  setFont(ctx, 500, 21, 'mono', 4.2);
  ctx.fillStyle = 'rgba(59,42,36,0.63)';
  drawText(ctx, eyebrow, left + 26, 858, 'left');

  // Look name.
  fitFontSize(ctx, lookName, 400, 'serif', 'normal', 92, 590, 54);
  const nameText = textWidth(ctx, lookName) > 590 ? ellipsize(ctx, lookName, 590) : lookName;
  ctx.fillStyle = ink;
  drawText(ctx, nameText, left - 3, 956, 'left');

  // Caption.
  setFont(ctx, 400, 42, 'serif', 0, 'italic');
  ctx.fillStyle = inkSoft;
  const lines = wrapLines(ctx, caption, 592, 2);
  lines.forEach((line, i) => {
    drawText(ctx, line, left, 1026 + i * 52, 'left');
  });

  // A quiet fleuron closes the message block.
  const ornY = 1120 + (lines.length - 1) * 4;
  ctx.strokeStyle = 'rgba(59,42,36,0.28)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(left + 2, ornY);
  ctx.lineTo(left + 42, ornY);
  ctx.moveTo(left + 64, ornY);
  ctx.lineTo(left + 104, ornY);
  ctx.stroke();
  drawSparkle(ctx, left + 53, ornY, 10, accentInk, 0.12);
  ctx.restore();

  /* Footer */
  ctx.save();
  ctx.strokeStyle = 'rgba(59,42,36,0.2)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(left, 1216);
  ctx.lineTo(CARD_W - left + 2, 1216);
  ctx.stroke();

  const footerL = `MUG POST · NO. ${serial}`;
  const footerR = `SENT ON ${dateLabel}`;
  fitFooterFont(ctx, footerL, footerR, CARD_W - left * 2, 21, 3.4);
  ctx.fillStyle = 'rgba(59,42,36,0.72)';
  drawText(ctx, footerL, left, 1258, 'left');
  drawText(ctx, footerR, CARD_W - left + 2, 1258, 'right');
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 2. POLAROID                                                         */
/* ------------------------------------------------------------------ */

function tapePath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  teeth: number,
  depth: number,
) {
  const hw = w / 2;
  const hh = h / 2;
  const steps = teeth * 2;
  ctx.beginPath();
  ctx.moveTo(-hw + depth, -hh);
  ctx.lineTo(hw - depth, -hh);
  for (let i = 1; i <= steps; i++) {
    const y = -hh + (i / steps) * h;
    ctx.lineTo(i % 2 === 1 ? hw : hw - depth, y);
  }
  ctx.lineTo(-hw + depth, hh);
  for (let i = steps - 1; i >= 0; i--) {
    const y = -hh + (i / steps) * h;
    ctx.lineTo(i % 2 === 1 ? -hw : -hw + depth, y);
  }
  ctx.closePath();
}

function drawWashiTape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rotation: number,
  sw: Sw,
  label: string,
) {
  const tw = 232;
  const th = 52;
  const teeth = 3;
  const depth = 9;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Shadow-casting base.
  ctx.save();
  ctx.shadowColor = 'rgba(74,38,28,0.30)';
  ctx.shadowBlur = 13;
  ctx.shadowOffsetY = 6;
  tapePath(ctx, tw, th, teeth, depth);
  ctx.fillStyle = toHex(mix(sw.bg, '#FFF4E8', 0.22));
  ctx.fill();
  ctx.restore();

  // Washi art.
  ctx.save();
  tapePath(ctx, tw, th, teeth, depth);
  ctx.clip();
  const tg = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
  tg.addColorStop(0, toHex(mix(sw.bg, '#FFF6EC', 0.2)));
  tg.addColorStop(0.5, toHex(sw.bg));
  tg.addColorStop(1, toHex(mix(sw.bg, sw.accent, 0.55)));
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = tg;
  ctx.fillRect(-tw / 2, -th / 2, tw, th);

  // Diagonal white stripes.
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 6;
  for (let x = -tw / 2 - 64; x < tw / 2 + 64; x += 23) {
    ctx.beginPath();
    ctx.moveTo(x, th / 2 + 2);
    ctx.lineTo(x + th + 4, -th / 2 - 2);
    ctx.stroke();
  }

  // Soft sheen so the tape reads as translucent.
  ctx.globalAlpha = 1;
  const sheen = ctx.createLinearGradient(0, -th / 2, 0, th / 2);
  sheen.addColorStop(0, 'rgba(255,255,255,0.30)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(1, 'rgba(46,22,22,0.12)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-tw / 2, -th / 2, tw, th);

  // Look name printed across the tape like a custom stationery label.
  const tapeMid = mix(mix(sw.bg, '#FFF4E8', 0.18), sw.accent, 0.26);
  const tapeInk = legibleInk(tapeMid, sw.ink);
  ctx.save();
  const fullLabel = upper(label, 'MUG');
  const labelText = fullLabel.length > 22 ? `${fullLabel.slice(0, 21)}…` : fullLabel;
  let labelSpacing = 2.6;
  let labelSize = 13;
  setFont(ctx, 500, labelSize, 'mono', labelSpacing);
  // Shrink long look names so the label always sits inside the tape with margins.
  const labelMax = tw - 64;
  const lw = textWidth(ctx, labelText);
  if (lw > labelMax) {
    const k = labelMax / lw;
    labelSize = Math.max(9.5, Math.floor(labelSize * k * 10) / 10);
    labelSpacing = Math.max(1.2, Math.floor(labelSpacing * k * 10) / 10);
    setFont(ctx, 500, labelSize, 'mono', labelSpacing);
  }
  // A faint frosted slip behind the lettering keeps it readable over stripes.
  const textBoxW = Math.min(labelMax + 26, textWidth(ctx, labelText) + 30);
  rr(ctx, -textBoxW / 2, -13.5, textBoxW, 27, 13.5);
  ctx.fillStyle = 'rgba(255,250,243,0.46)';
  ctx.fill();
  ctx.fillStyle = rgba(tapeInk, 0.9);
  drawText(ctx, labelText, 0, 4.6, 'center');
  ctx.restore();
  ctx.restore();

  // Faint edge light.
  ctx.save();
  tapePath(ctx, tw, th, teeth, depth);
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawSquiggle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  amp: number,
  waves: number,
  color: string,
  lineWidth: number,
  rotation = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  const steps = Math.round(waves * 2);
  for (let i = 1; i <= steps; i++) {
    const px = -length / 2 + (i / steps) * length;
    const py = (i % 2 === 0 ? 0 : 1) * amp * 2 - amp;
    const prevX = -length / 2 + ((i - 0.5) / steps) * length;
    ctx.quadraticCurveTo(prevX, i % 2 === 0 ? -amp : amp, px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function renderPolaroidBackdrop(g: CanvasRenderingContext2D, sw: Sw) {
  /* Pastel backdrop */
  const base = g.createLinearGradient(0, 0, CARD_W, CARD_H);
  base.addColorStop(0, '#FCE8DF');
  base.addColorStop(0.46, '#F8D5C6');
  base.addColorStop(1, '#E1D0EE');
  g.fillStyle = base;
  g.fillRect(0, 0, CARD_W, CARD_H);

  // The look's hue folded into a soft pastel so dark swatches never go muddy.
  const swTint = mix(sw.bg, '#FFC1AB', 0.58);

  // Bokeh washes.
  softBlob(g, 900, 130, 430, '#C9B8E8', 0.5);
  softBlob(g, 110, 250, 380, swTint, 0.36);
  softBlob(g, 980, 1130, 420, '#FFF3E2', 0.62);
  softBlob(g, 90, 1180, 400, '#FFC2A6', 0.55);
  softBlob(g, 540, 700, 620, '#FFEFE4', 0.3);

  // A few out-of-focus light discs for depth.
  const discs: Array<[number, number, number, string | RGB, number]> = [
    [836, 742, 78, '#FFFFFF', 0.16],
    [1010, 512, 46, '#C9B8E8', 0.22],
    [62, 742, 58, mix(swTint, '#FF9E8A', 0.25), 0.34],
    [238, 96, 34, '#FFFFFF', 0.25],
  ];
  for (const [x, y, r, c, a] of discs) {
    const cg = g.createRadialGradient(x, y, r * 0.55, x, y, r);
    cg.addColorStop(0, rgba(c, a));
    cg.addColorStop(0.85, rgba(c, a * 0.8));
    cg.addColorStop(1, rgba(c, 0));
    g.fillStyle = cg;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  // Fine grain baked into the backdrop stock.
  drawGrain(g, 0.42, 'soft-light');
}

function drawPolaroid(ctx: CanvasRenderingContext2D, input: CardInput) {
  const sw = safeSwatch(input.swatch);
  const category = upper(input.categoryLabel, 'LOOK');
  const lookName = input.filterName.trim() || 'Untitled Look';
  const caption = input.caption.trim() || DEFAULT_CAPTION;
  const dateLabel = input.dateLabel.trim() || '—';

  withBackdrop(ctx, `polaroid|${toHex(sw.bg)}|${toHex(sw.accent)}`, (g) =>
    renderPolaroidBackdrop(g, sw),
  );

  /* Instant print card */
  const CW = 760;
  const CH = 900;
  const cx = 540;
  const cy = 660;
  const tilt = (-2.6 * Math.PI) / 180;
  const photo = { x: 44, y: 44, w: 672, h: 640, r: 10 };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.translate(-CW / 2, -CH / 2);

  // Deep warm shadow, layered.
  ctx.save();
  ctx.shadowColor = 'rgba(80,40,32,0.36)';
  ctx.shadowBlur = 70;
  ctx.shadowOffsetY = 36;
  ctx.fillStyle = '#FFFDF8';
  rr(ctx, 0, 0, CW, CH, 18);
  ctx.fill();
  ctx.shadowColor = 'rgba(80,40,32,0.18)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  rr(ctx, 0, 0, CW, CH, 18);
  ctx.fill();
  ctx.restore();

  // Card stock.
  ctx.save();
  const cardG = ctx.createLinearGradient(0, 0, CW * 0.35, CH);
  cardG.addColorStop(0, '#FFFFFF');
  cardG.addColorStop(0.5, '#FFFDF8');
  cardG.addColorStop(1, '#F9F1E6');
  rr(ctx, 0, 0, CW, CH, 18);
  ctx.fillStyle = cardG;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,56,40,0.10)';
  ctx.lineWidth = 1.5;
  rr(ctx, 0.75, 0.75, CW - 1.5, CH - 1.5, 17.25);
  ctx.stroke();
  ctx.restore();

  // Slight inner border around the print window so it sits "in" the paper.
  ctx.save();
  rr(ctx, photo.x - 1, photo.y - 1, photo.w + 2, photo.h + 2, photo.r + 1);
  ctx.strokeStyle = 'rgba(90,56,40,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  drawPhotoWindow(ctx, input, photo.x, photo.y, photo.w, photo.h, {
    radii: photo.r,
    vignette: 0.15,
    hairline: 'rgba(34,18,12,0.26)',
  });

  // Handwritten-feeling caption.
  ctx.save();
  setFont(ctx, 400, 52, 'serif', 0, 'italic');
  ctx.fillStyle = '#3A2822';
  const lines = wrapLines(ctx, caption, photo.w, 2);
  const firstBaseline = lines.length > 1 ? 760 : 768;
  lines.forEach((line, i) => {
    drawText(ctx, line, photo.x, firstBaseline + i * 58, 'left');
  });
  ctx.restore();

  // Meta strip.
  ctx.save();
  setFont(ctx, 500, 16, 'mono', 2);
  ctx.fillStyle = 'rgba(59,42,36,0.6)';
  drawText(ctx, `${category} · MUG STUDIO · ${dateLabel}`, photo.x, 868, 'left');

  setFont(ctx, 500, 16, 'mono', 2.4);
  ctx.fillStyle = 'rgba(59,42,36,0.82)';
  const right = photo.x + photo.w;
  const mugW = drawText(ctx, 'MUG', right, 868, 'right');
  const dotX = right - mugW - 14;
  const dot = ctx.createLinearGradient(dotX - 7, 858, dotX + 7, 870);
  dot.addColorStop(0, toHex(sw.bg));
  dot.addColorStop(1, toHex(mix(sw.bg, sw.accent, 0.65)));
  ctx.fillStyle = dot;
  ctx.beginPath();
  ctx.arc(dotX, 862.5, 6.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(59,42,36,0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Washi tape biting over the top edge, tilted a touch off-axis.
  drawWashiTape(ctx, CW / 2 + 4, 3, 0.065, sw, lookName);
  ctx.restore();

  /* Playful doodles in the margins */
  const coral = '#FF7E62';
  const lavender = '#B49BE6';
  const cream = '#FFF8EC';

  // Top-left sparkle cluster.
  drawSparkle(ctx, 103, 136, 24, coral, -0.12);
  drawSparkle(ctx, 161, 86, 11, lavender, 0.3);
  drawStar4(ctx, 60, 202, 5, cream);
  ctx.fillStyle = 'rgba(255,126,98,0.85)';
  ctx.beginPath();
  ctx.arc(190, 148, 4, 0, TAU);
  ctx.fill();

  // Top-right heart.
  ctx.save();
  ctx.translate(962, 142);
  ctx.rotate(0.24);
  fillHeart(ctx, 0, 0, 48, coral);
  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-15, -8);
  ctx.quadraticCurveTo(-11, -15, -4, -15.5);
  ctx.stroke();
  ctx.restore();
  drawStar4(ctx, 1017, 236, 8, cream, 0.2);
  drawStar4(ctx, 914, 88, 13, coral, -0.1);

  // Bottom-left: big lavender twinkle + coral squiggle.
  drawSparkle(ctx, 102, 1214, 31, lavender, 0.08);
  drawSparkle(ctx, 164, 1148, 11, cream, 0.3);
  drawSquiggle(ctx, 128, 1286, 122, 7, 2.5, 'rgba(255,126,98,0.9)', 5, -0.06);
  ctx.fillStyle = 'rgba(180,155,230,0.9)';
  ctx.beginPath();
  ctx.arc(64, 1136, 5, 0, TAU);
  ctx.fill();

  // Bottom-right: small twinkle, ring + dots.
  drawSparkle(ctx, 982, 1182, 21, coral, -0.15);
  ctx.save();
  ctx.strokeStyle = lavender;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(1004, 1246, 13, 0.3, TAU - 0.5);
  ctx.stroke();
  ctx.restore();
  drawStar4(ctx, 942, 1270, 7, cream, 0.25);
  ctx.fillStyle = 'rgba(255,126,98,0.9)';
  ctx.beginPath();
  ctx.arc(1027, 1126, 4, 0, TAU);
  ctx.fill();
}

/* ------------------------------------------------------------------ */
/* 3. SHOWBILL                                                         */
/* ------------------------------------------------------------------ */

function drawSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  sw: { bg: RGB; accent: RGB; ink: RGB },
  serial: string,
) {
  const panel = mix(sw.bg, sw.accent, 0.24);
  const glyph = legibleInk(panel, sw.ink);
  const glyphColor = toHex(glyph);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Disc with soft drop shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(6,3,8,0.5)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = toHex(sw.bg);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.fill();
  ctx.restore();

  const disc = ctx.createLinearGradient(-radius * 0.6, -radius, radius * 0.5, radius);
  disc.addColorStop(0, toHex(mix(sw.bg, '#FFFFFF', 0.18)));
  disc.addColorStop(0.5, toHex(sw.bg));
  disc.addColorStop(1, toHex(mix(sw.bg, sw.accent, 0.3)));
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.fill();

  // Edge highlight + rings.
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 1.4, Math.PI * 1.05, Math.PI * 1.72);
  ctx.stroke();

  ctx.strokeStyle = rgba(glyph, 0.9);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 7, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = rgba(glyph, 0.42);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 11.5, 0, TAU);
  ctx.stroke();

  // Arced legend.
  ctx.fillStyle = glyphColor;
  setFont(ctx, 500, 11, 'mono', 0);
  drawArcText(ctx, 'MUG POST', 0, 0, radius * 0.645, -Math.PI / 2, true, 1.6);
  setFont(ctx, 500, 10, 'mono', 0);
  drawArcText(ctx, 'STUDIO', 0, 0, radius * 0.805, Math.PI / 2, false, 1.9);

  // Serial centrepiece.
  setFont(ctx, 400, radius * 0.56, 'serif', 0, 'normal');
  drawText(ctx, serial, 0, radius * 0.18, 'center');

  // Two little side pips.
  ctx.fillStyle = rgba(glyph, 0.75);
  for (const a of [0, Math.PI]) {
    drawStar4(ctx, Math.cos(a) * radius * 0.7, Math.sin(a) * radius * 0.7, 4, rgba(glyph, 0.72));
  }
  ctx.restore();
}

function showbillGlow(sw: Sw) {
  const bgLum = luminance(sw.bg);
  return mix(sw.bg, sw.accent, bgLum < 0.16 ? 0.62 : 0.12);
}

function showbillStarTint(sw: Sw) {
  const accentLum = luminance(sw.accent);
  return toHex(mix(sw.accent, '#FFECD9', accentLum < 0.3 ? 0.68 : 0.28));
}

function renderShowbillBackdrop(g: CanvasRenderingContext2D, sw: Sw) {
  const bgLum = luminance(sw.bg);
  const accentLum = luminance(sw.accent);
  const glowColor = showbillGlow(sw);
  const starTint = showbillStarTint(sw);

  /* Deep plum room */
  const base = g.createLinearGradient(120, 0, CARD_W - 80, CARD_H);
  base.addColorStop(0, '#251620');
  base.addColorStop(0.48, '#1D1219');
  base.addColorStop(1, '#130B11');
  g.fillStyle = base;
  g.fillRect(0, 0, CARD_W, CARD_H);

  // Look-tinted stage glow, kept tight enough that aubergine stays at the edges.
  const glowAlpha = 0.22 + 0.24 * (1 - clamp(bgLum));
  softBlob(g, 540, 270, 590, glowColor, glowAlpha, 'screen');
  softBlob(g, 790, 560, 400, sw.accent, 0.11 + 0.07 * clamp(accentLum), 'screen');
  softBlob(g, 140, 880, 330, sw.accent, 0.08, 'screen');
  softBlob(g, 540, 1340, 440, sw.bg, 0.09, 'screen');

  // Dust of tiny stars in the haze.
  const dust: Array<[number, number, number, number]> = [
    [178, 196, 7, 0.5],
    [892, 148, 6, 0.45],
    [980, 300, 10, 0.4],
    [88, 430, 9, 0.36],
    [836, 436, 5, 0.4],
    [236, 548, 5, 0.3],
    [1024, 652, 5, 0.34],
    [64, 712, 4, 0.3],
    [948, 866, 6, 0.26],
    [132, 268, 4, 0.36],
  ];
  for (const [x, y, r, a] of dust) drawStar4(g, x, y, r, rgba(starTint, a));

  // Deep vignette.
  const vig = g.createRadialGradient(540, 600, 330, 540, 640, 940);
  vig.addColorStop(0, 'rgba(8,4,10,0)');
  vig.addColorStop(0.62, 'rgba(8,4,10,0.22)');
  vig.addColorStop(1, 'rgba(8,4,10,0.62)');
  g.fillStyle = vig;
  g.fillRect(0, 0, CARD_W, CARD_H);

  /* Hairline frame */
  g.save();
  g.strokeStyle = 'rgba(251,241,230,0.30)';
  g.lineWidth = 1.6;
  rr(g, 34, 34, CARD_W - 68, CARD_H - 68, 28);
  g.stroke();
  g.strokeStyle = 'rgba(251,241,230,0.10)';
  g.lineWidth = 1;
  rr(g, 45, 45, CARD_W - 90, CARD_H - 90, 19);
  g.stroke();
  g.restore();

  /* Film grain */
  drawGrain(g, 0.38, 'soft-light');
  drawGrain(g, 0.1, 'overlay');
}

function drawShowbill(ctx: CanvasRenderingContext2D, input: CardInput) {
  const sw = safeSwatch(input.swatch);
  const ink = '#FBF1E6';
  const category = upper(input.categoryLabel, 'LOOK');
  const lookName = input.filterName.trim() || 'Untitled Look';
  const caption = input.caption.trim() || DEFAULT_CAPTION;
  const dateLabel = input.dateLabel.trim() || '—';
  const serial = input.serial.trim() || '0000';
  const glowColor = showbillGlow(sw);
  const starTint = showbillStarTint(sw);

  withBackdrop(ctx, `showbill|${toHex(sw.bg)}|${toHex(sw.accent)}`, (g) =>
    renderShowbillBackdrop(g, sw),
  );

  /* Eyebrow */
  ctx.save();
  setFont(ctx, 500, 23, 'mono', 6.4);
  ctx.fillStyle = 'rgba(246,224,208,0.92)';
  const eyebrow = 'MUG STUDIO PRESENTS';
  const ebW = drawText(ctx, eyebrow, 540, 120, 'center');
  drawSparkle(ctx, 540 - ebW / 2 - 36, 111, 13, starTint, 0.1);
  drawSparkle(ctx, 540 + ebW / 2 + 34, 111, 13, starTint, -0.08);
  ctx.fillStyle = 'rgba(246,224,208,0.62)';
  ctx.beginPath();
  ctx.arc(540 - ebW / 2 - 60, 111, 2.7, 0, TAU);
  ctx.arc(540 + ebW / 2 + 58, 111, 2.7, 0, TAU);
  ctx.fill();
  ctx.restore();

  /* Title */
  ctx.save();
  const size = fitFontSize(ctx, lookName, 400, 'serif', 'normal', 150, 940, 74);
  const titleText = textWidth(ctx, lookName) > 940 ? ellipsize(ctx, lookName, 940) : lookName;
  ctx.fillStyle = ink;
  ctx.shadowColor = 'rgba(8,4,10,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  drawText(ctx, titleText, 540, 150 + size * 0.7, 'center');
  ctx.restore();

  /* Arched photo */
  const arch = { x: 220, y: 332, w: 640, h: 700 };
  const mat = { x: arch.x - 14, y: arch.y - 14, w: arch.w + 28, h: arch.h + 28 };
  const matRadii: [number, number, number, number] = [mat.w / 2, mat.w / 2, 42, 42];

  // Mat shadow: tinted halo + grounding dark pass.
  ctx.save();
  ctx.shadowColor = rgba(glowColor, 0.55);
  ctx.shadowBlur = 74;
  ctx.shadowOffsetY = 22;
  ctx.fillStyle = '#F2E3D2';
  rr(ctx, mat.x, mat.y, mat.w, mat.h, matRadii);
  ctx.fill();
  ctx.shadowColor = 'rgba(5,2,7,0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 14;
  rr(ctx, mat.x, mat.y, mat.w, mat.h, matRadii);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const mg = ctx.createLinearGradient(mat.x, mat.y, mat.x + mat.w * 0.25, mat.y + mat.h);
  mg.addColorStop(0, toHex(mix('#FCF3E9', sw.bg, 0.06)));
  mg.addColorStop(0.55, toHex(mix('#F5E7D8', sw.bg, 0.08)));
  mg.addColorStop(1, toHex(mix('#E7D2BF', sw.bg, 0.14)));
  rr(ctx, mat.x, mat.y, mat.w, mat.h, matRadii);
  ctx.fillStyle = mg;
  ctx.fill();
  // Soft top light on the frame.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.6;
  rr(ctx, mat.x + 1, mat.y + 1, mat.w - 2, mat.h - 2, [mat.w / 2 - 1, mat.w / 2 - 1, 41, 41]);
  ctx.stroke();
  ctx.restore();

  drawPhotoWindow(ctx, input, arch.x, arch.y, arch.w, arch.h, {
    radii: [arch.w / 2, arch.w / 2, 28, 28],
    focusX: FOCUS_X,
    focusY: FOCUS_Y,
    vignette: 0.22,
    hairline: 'rgba(29,18,25,0.32)',
  });

  /* Seal overlapping the arch corner */
  drawSeal(ctx, 896, 998, 60, -0.21, sw, serial);

  /* Caption */
  ctx.save();
  setFont(ctx, 400, 47, 'serif', 0, 'italic');
  ctx.fillStyle = '#F8DFCE';
  const lines = wrapLines(ctx, caption, 800, 2);
  const firstBaseline = lines.length > 1 ? 1098 : 1114;
  lines.forEach((line, i) => {
    drawText(ctx, line, 540, firstBaseline + i * 55, 'center');
  });
  ctx.restore();

  /* Footer */
  ctx.save();
  ctx.strokeStyle = 'rgba(251,241,230,0.18)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(100, 1206);
  ctx.lineTo(CARD_W - 100, 1206);
  ctx.stroke();

  const footerL = `NOW SHOWING · ${category}`;
  const footerR = `${dateLabel} · NO. ${serial}`;
  fitFooterFont(ctx, footerL, footerR, CARD_W - 200, 21, 2.6);
  ctx.fillStyle = 'rgba(251,241,230,0.8)';
  drawText(ctx, footerL, 100, 1252, 'left');
  drawText(ctx, footerR, CARD_W - 100, 1252, 'right');
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** Draws the full card into ctx (assumed 1080×1350). Leaves no leaked canvas state. */
export function drawCard(ctx: CanvasRenderingContext2D, input: CardInput): void {
  ctx.save();
  try {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 10;
    ctx.setLineDash([]);
    setLetterSpacing(ctx, 0);

    switch (input.style) {
      case 'polaroid':
        drawPolaroid(ctx, input);
        break;
      case 'showbill':
        drawShowbill(ctx, input);
        break;
      case 'postcard':
      default:
        drawPostcard(ctx, input);
        break;
    }
  } finally {
    ctx.restore();
  }
}

/** '29 DEC 2026' style uppercase day label for a timestamp in milliseconds. */
export function formatCardDate(ts: number): string {
  const d = new Date(Number.isFinite(ts) ? ts : 0);
  const months = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ];
  const day = String(d.getDate()).padStart(2, '0');
  return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** Deterministic 4-digit serial derived from a timestamp in milliseconds. */
export function formatCardSerial(ts: number): string {
  const n = Number.isFinite(ts) ? Math.abs(Math.floor(ts)) : 0;
  return String(n % 10000).padStart(4, '0');
}
