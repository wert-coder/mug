import type { RenderScene } from '../types';
import { clamp, randAt, smooth } from './draw';

export type TriggerKind = 'jaw-drop' | 'smile' | 'palm';

export interface TriggerOptions {
  kind: TriggerKind;
  /** Demo ghost loop: seconds per cycle and seconds held per cycle. */
  period?: number;
  hold?: number;
  /** Live hysteresis + dwell (seconds above `on` before the effect fires). */
  on?: number;
  off?: number;
  dwell?: number;
}

export interface TriggerFrame {
  /** True while the gesture is held (or the demo ghost is in its active beat). */
  active: boolean;
  /** Smoothed 0..1 reaction level (fast attack, softer release). */
  level: number;
  /** Seconds since the reaction engaged this beat (0 when idle). */
  elapsed: number;
  /** Raw 0..1 signal for hints and meters. */
  raw: number;
}

interface TriggerState {
  level: number;
  active: boolean;
  elapsed: number;
  aboveSince: number | null;
  lastT: number;
  raw: number;
}

const states = new WeakMap<HTMLCanvasElement, Map<TriggerKind, TriggerState>>();

function liveSignal(scene: RenderScene, kind: TriggerKind): number {
  if (kind === 'palm') return scene.hand ? scene.hand.openPalm : 0;
  if (!scene.gesture) return 0;
  return kind === 'jaw-drop' ? scene.gesture.jawOpen : scene.gesture.smile;
}

/** Eased 0..1 envelope for a repeating ghost beat, active from `start` for `hold` seconds. */
function ghostBeat(local: number, start: number, hold: number, ramp = 0.18): number {
  if (local < start || local > start + hold + ramp) return 0;
  if (local < start + ramp) return smooth((local - start) / ramp);
  if (local <= start + hold) return 1;
  return 1 - smooth((local - start - hold) / ramp);
}

/**
 * Stateful gesture gate shared by reactive looks. State lives per canvas so
 * deck thumbnails never disturb the stage.
 *
 * - Live: real signal with threshold + hysteresis + dwell, smoothed level.
 * - Demo (camera off): a canned "ghost" beat loops so the look still performs
 *   on the illustrated portrait during the auto reel.
 * - Still thumbnails and reduced-motion frames: the triggered pose, frozen.
 */
export function trigger(ctx: CanvasRenderingContext2D, scene: RenderScene, options: TriggerOptions): TriggerFrame {
  const { kind, period = 3.8, hold = 1.35, on = 0.5, off = 0.3, dwell = 0.08 } = options;
  const t = scene.t;

  // Deck thumbnails and reduced-motion frames show the popped pose, frozen.
  if (scene.still || scene.reducedMotion) {
    return { active: true, level: 1, elapsed: 0.24, raw: 1 };
  }

  let byKind = states.get(ctx.canvas);
  if (!byKind) {
    byKind = new Map();
    states.set(ctx.canvas, byKind);
  }
  let st = byKind.get(kind);
  if (!st) {
    st = { level: 0, active: false, elapsed: 0, aboveSince: null, lastT: t, raw: 0 };
    byKind.set(kind, st);
  }
  const dt = clamp(t - st.lastT, 0, 0.1);
  st.lastT = t;

  let raw = 0;
  if (scene.live) {
    raw = clamp(liveSignal(scene, kind), 0, 1);
    if (!st.active) {
      if (raw >= on) {
        if (st.aboveSince === null) st.aboveSince = t;
        if (t - st.aboveSince >= dwell) {
          st.active = true;
          st.elapsed = 0;
        }
      } else {
        st.aboveSince = null;
      }
    } else if (raw < off) {
      st.active = false;
      st.aboveSince = null;
    }
  } else {
    // Demo reel: a canned beat, offset per look so thumbnails and stages vary.
    const start = 0.45;
    const local = ((t % period) + period) % period;
    raw = ghostBeat(local, start, hold);
    const next = raw > 0.5;
    if (next && !st.active) st.elapsed = 0;
    st.active = next;
  }
  st.raw = raw;

  if (st.active) st.elapsed += dt;
  const target = st.active ? 1 : 0;
  const rate = st.active ? 10 : 4.5;
  st.level += clamp(target - st.level, -rate * dt, rate * dt);
  return { active: st.active, level: clamp(st.level, 0, 1), elapsed: st.elapsed, raw: st.raw };
}

/** Small deterministic jitter that stays frozen at a given time. */
export function wobble(t: number, seed = 1): number {
  return (randAt(seed, Math.floor(t * 14) % 97) - 0.5) * 2;
}
