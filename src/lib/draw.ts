export const TAU = Math.PI * 2;

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Deterministic pseudo-random in [0, 1) sampled by seed + index. */
export function randAt(seed: number, i: number) {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Small deterministic RNG so animated details never flicker randomly between frames. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
}

export function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number],
) {
  const radii = typeof r === 'number' ? [r, r, r, r] : r;
  const [tl, tr, br, bl] = radii.map((v) => Math.min(v, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

export function starPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
  points = 5,
  rotation = -Math.PI / 2,
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / points;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function fillStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
  color: string | CanvasGradient,
  points = 5,
  rotation = -Math.PI / 2,
) {
  ctx.save();
  starPath(ctx, x, y, outer, inner, points, rotation);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Four-point twinkle with gently curved arms. */
export function sparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color = '#fff7dc',
  rotation = 0,
) {
  const inner = r * 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? r : inner;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const prevA = ((i - 1) * Math.PI) / 4;
      ctx.quadraticCurveTo(
        Math.cos(prevA + Math.PI / 8) * r * 0.24,
        Math.sin(prevA + Math.PI / 8) * r * 0.24,
        px,
        py,
      );
    }
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.38);
  ctx.bezierCurveTo(x - s * 0.62, y + s * 0.02, x - s * 0.56, y - s * 0.52, x - s * 0.24, y - s * 0.5);
  ctx.bezierCurveTo(x - s * 0.08, y - s * 0.49, x, y - s * 0.36, x, y - s * 0.22);
  ctx.bezierCurveTo(x, y - s * 0.36, x + s * 0.08, y - s * 0.49, x + s * 0.24, y - s * 0.5);
  ctx.bezierCurveTo(x + s * 0.56, y - s * 0.52, x + s * 0.62, y + s * 0.02, x, y + s * 0.38);
  ctx.closePath();
}

export function fillHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string | CanvasGradient,
) {
  ctx.save();
  heartPath(ctx, x, y, size);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function daisy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  petalColor: string,
  centerColor: string,
  petals = 8,
  rotation = 0,
  outline?: { color: string; width: number },
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * TAU);
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.62, radius * 0.28, radius * 0.5, 0, 0, TAU);
    ctx.fillStyle = petalColor;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline.color;
      ctx.lineWidth = outline.width;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.32, 0, TAU);
  ctx.fillStyle = centerColor;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
  }
  ctx.restore();
}

export function cloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  fill: string | CanvasGradient,
  shadow?: string,
) {
  const puffs: Array<[number, number, number]> = [
    [-0.82, 0.1, 0.34],
    [-0.42, -0.18, 0.48],
    [0.06, -0.34, 0.58],
    [0.55, -0.12, 0.46],
    [0.88, 0.14, 0.32],
    [0.25, 0.16, 0.5],
    [-0.3, 0.18, 0.42],
  ];
  ctx.save();
  ctx.translate(x, y);
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(4, 0.44 * s, 1.18 * s, 0.22 * s, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(-1.16 * s, 0.06 * s, 2.3 * s, 0.38 * s, 0.2 * s);
  for (const [px, py, pr] of puffs) {
    ctx.moveTo((px + pr) * s, py * s);
    ctx.arc(px * s, py * s, pr * s, 0, TAU);
  }
  ctx.fill();
  ctx.restore();
}

export function leaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  width: number,
  rotation: number,
  fill: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.5, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.5, width, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Reusable textures & washes                                          */
/* ------------------------------------------------------------------ */

let noiseTiles: HTMLCanvasElement[] | null = null;

function getNoiseTile(index: number) {
  if (!noiseTiles) {
    noiseTiles = [];
    for (let k = 0; k < 3; k++) {
      const tile = makeCanvas(180, 180);
      const tctx = tile.getContext('2d')!;
      const rand = rng(7331 + k * 977);
      const img = tctx.createImageData(180, 180);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = rand();
        const shade = v > 0.52 ? 255 : 0;
        img.data[i] = shade;
        img.data[i + 1] = shade;
        img.data[i + 2] = shade;
        img.data[i + 3] = Math.floor(rand() * 64);
      }
      tctx.putImageData(img, 0, 0);
      noiseTiles.push(tile);
    }
  }
  return noiseTiles[index % noiseTiles.length];
}

/** Organic film grain. strength ~0.2-0.6 is plenty. */
export function drawGrain(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  strength: number,
  mode: GlobalCompositeOperation = 'overlay',
) {
  if (strength <= 0) return;
  const tile = getNoiseTile(Math.floor(t * 14));
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha *= clamp(strength, 0, 1);
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

let scanTile: HTMLCanvasElement | null = null;
export function drawScanlines(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  strength: number,
  period = 4,
  color = '0,0,0',
) {
  if (strength <= 0) return;
  if (!scanTile) {
    scanTile = makeCanvas(4, 4);
    const tctx = scanTile.getContext('2d')!;
    tctx.fillStyle = 'rgba(0,0,0,0.7)';
    tctx.fillRect(0, 2, 4, 2);
  }
  const pattern = ctx.createPattern(scanTile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha *= clamp(strength, 0, 1);
  ctx.fillStyle = pattern;
  if (period !== 4) {
    ctx.scale(1, period / 4);
  }
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, W, H / (period / 4));
  ctx.restore();
  void color;
}

const halftoneCache = new Map<string, HTMLCanvasElement>();
export function drawHalftone(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  strength: number,
  color = '#0d0b09',
  size = 11,
  dot = 1.7,
  mode: GlobalCompositeOperation = 'multiply',
) {
  if (strength <= 0) return;
  const s = Math.max(6, Math.round(size));
  const key = `${color}-${s}-${dot.toFixed(2)}`;
  let tile = halftoneCache.get(key);
  if (!tile) {
    tile = makeCanvas(s, s);
    const c = tile.getContext('2d')!;
    c.fillStyle = color;
    c.beginPath();
    c.arc(s * 0.25, s * 0.25, dot, 0, TAU);
    c.arc(s * 0.75, s * 0.75, dot, 0, TAU);
    c.fill();
    halftoneCache.set(key, tile);
  }
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha *= clamp(strength, 0, 1);
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function drawVignette(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  rgb: string,
  strength: number,
  inner = 0.42,
  outer = 1,
  cx = 0.5,
  cy = 0.48,
) {
  if (strength <= 0) return;
  const r = Math.hypot(W, H) * 0.66 * outer;
  const g = ctx.createRadialGradient(W * cx, H * cy, Math.min(W, H) * inner, W * cx, H * cy, r);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.62, `rgba(${rgb},${strength * 0.28})`);
  g.addColorStop(1, `rgba(${rgb},${strength})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Soft light leak / colour wash from a corner. */
export function lightWash(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  alpha: number,
  mode: GlobalCompositeOperation = 'screen',
) {
  if (alpha <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function linearWash(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>,
  mode: GlobalCompositeOperation = 'soft-light',
  alpha = 1,
) {
  if (alpha <= 0) return;
  const g = ctx.createLinearGradient(x0 * W, y0 * H, x1 * W, y1 * H);
  for (const [p, c] of stops) g.addColorStop(p, c);
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha *= clamp(alpha, 0, 1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Hand-drawn wobbly stroke between two points. */
export function sketchLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  wobble = 2,
  rand: () => number = Math.random,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (x1 + x2) / 2 + nx * (rand() - 0.5) * wobble * 2;
  const my = (y1 + y2) / 2 + ny * (rand() - 0.5) * wobble * 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
}

export function formatMonoTime(date: Date) {
  const hours24 = date.getHours();
  const h12 = hours24 % 12 || 12;
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  return `${h12}:${mm} ${ampm}`;
}

export function formatVhsDate(date: Date) {
  const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  return `${month} ${day} ${year}`;
}
