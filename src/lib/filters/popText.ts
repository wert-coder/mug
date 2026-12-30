import { setFont, SANS } from './helpers';

export interface PopTextStyle {
  fill: string | CanvasGradient;
  /** Outline drawn behind the fill, in size-relative width. */
  stroke?: string;
  strokeW?: number;
  /** Offset drop shadow / extruded ink block behind everything. */
  ink?: string;
  inkDx?: number;
  inkDy?: number;
  /** Neon glow around the letterforms. */
  glow?: string;
  glowBlur?: number;
  rot?: number;
  weight?: number;
  family?: string;
  spacing?: number;
  alpha?: number;
  align?: CanvasTextAlign;
}

/** Chunky sticker lettering with outline, offset ink shadow and optional glow. */
export function popText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  style: PopTextStyle,
) {
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(style.rot ?? 0);
  ctx.globalAlpha *= style.alpha ?? 1;
  setFont(ctx, style.weight ?? 800, size, style.family ?? SANS, (style.spacing ?? 0.01) * size);
  ctx.textAlign = style.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (style.ink) {
    const dx = (style.inkDx ?? 0.07) * size;
    const dy = (style.inkDy ?? 0.07) * size;
    ctx.fillStyle = style.ink;
    ctx.strokeStyle = style.ink;
    if (style.stroke && style.strokeW) {
      ctx.lineWidth = style.strokeW * size * 2;
      ctx.strokeText(text, dx, dy);
    } else {
      ctx.fillText(text, dx, dy);
    }
  }
  if (style.glow) {
    ctx.shadowColor = style.glow;
    ctx.shadowBlur = style.glowBlur ?? size * 0.4;
  }
  if (style.stroke && style.strokeW) {
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = style.strokeW * size * 2;
    ctx.strokeText(text, 0, 0);
  }
  ctx.fillStyle = style.fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
