import type { HandSign, RenderScene } from '../types';
import { clamp, randAt, smooth } from './draw';

export type TriggerKind = 'jaw-drop' | 'smile';

/** Hand signs the look can read, without the idle `none` state. */
export type HandSignId = Exclude<HandSign, 'none'>;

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

/* ------------------------------------------------------------------ */
/* Hand sign gate — High Five                                          */
/* ------------------------------------------------------------------ */

export interface HandSignOptions {
  /** Signs cycled on the demo ghost beat; the first is also the frozen still pose. */
  order: HandSignId[];
  /** Demo beat length in seconds (one sign per beat). */
  beat?: number;
  /** Seconds a live sign must stay steady before it locks. */
  dwell?: number;
  /** Grace period before a lost or unclear hand releases the locked sign. */
  release?: number;
}

export interface HandSignFrame {
  /** Active sign, or `none` when idle. */
  sign: HandSign;
  /** Smoothed 0..1 reaction level (fast attack, softer release). */
  level: number;
  /** Seconds since the active sign locked (or entered its demo beat). */
  elapsed: number;
  /** True while the locked sign is still being held. */
  held: boolean;
}

interface HandSignState {
  active: HandSign;
  activeSince: number;
  level: number;
  lastT: number;
  candidate: HandSignId | 'none';
  candidateSince: number;
  noneSince: number | null;
  releasing: boolean;
}

const handStates = new WeakMap<HTMLCanvasElement, HandSignState>();

/**
 * Stateful gesture gate for the hand-sign look. Mirrors `trigger()`:
 * - Still thumbnails and reduced-motion demo frames show the first sign frozen.
 * - Camera off cycles through the sign order on a ghost beat.
 * - Live locks a sign only after it holds steady for `dwell`; switching dips the
 *   envelope so the new sign pops in fresh. Losing the hand releases after a
 *   short grace period.
 */
export function handSignBeat(ctx: CanvasRenderingContext2D, scene: RenderScene, options: HandSignOptions): HandSignFrame {
  const { order, beat = 1.9, dwell = 0.12, release = 0.2 } = options;
  const t = scene.t;
  const first = order[0] ?? 'palm';

  if (scene.still || (!scene.live && scene.reducedMotion)) {
    return { sign: first, level: 1, elapsed: 0.24, held: true };
  }
  if (scene.live && scene.reducedMotion) {
    const s = scene.hand?.sign ?? 'none';
    if (s === 'none') return { sign: 'none', level: 0, elapsed: 0, held: false };
    return { sign: s, level: 1, elapsed: 0.24, held: true };
  }
  if (!scene.live) {
    const cycle = beat * order.length;
    const local = ((t % cycle) + cycle) % cycle;
    const index = Math.min(order.length - 1, Math.floor(local / beat));
    const inBeat = local - index * beat;
    const rise = 0.18;
    const hold = beat - 0.4;
    const fall = 0.2;
    let level = 0;
    if (inBeat < rise) level = smooth(inBeat / rise);
    else if (inBeat <= hold) level = 1;
    else if (inBeat < hold + fall) level = 1 - smooth((inBeat - hold) / fall);
    return { sign: order[index], level, elapsed: inBeat, held: level > 0 };
  }

  let st = handStates.get(ctx.canvas);
  if (!st) {
    st = {
      active: 'none',
      activeSince: t,
      level: 0,
      lastT: t,
      candidate: 'none',
      candidateSince: t,
      noneSince: null,
      releasing: false,
    };
    handStates.set(ctx.canvas, st);
  }
  const dt = clamp(t - st.lastT, 0, 0.1);
  st.lastT = t;

  const raw = scene.hand?.sign ?? 'none';
  if (raw !== 'none') {
    st.noneSince = null;
    st.releasing = false;
    if (raw === st.active) {
      st.candidate = raw;
      st.candidateSince = t;
    } else {
      if (st.candidate !== raw) {
        st.candidate = raw;
        st.candidateSince = t;
      }
      if (t - st.candidateSince >= dwell) {
        st.active = raw;
        st.activeSince = t;
        st.level = Math.min(st.level, 0.25);
      }
    }
  } else {
    st.candidate = 'none';
    if (st.active !== 'none') {
      if (st.noneSince === null) st.noneSince = t;
      if (t - st.noneSince >= release) st.releasing = true;
    }
  }

  const target = st.active !== 'none' && !st.releasing ? 1 : 0;
  const rate = target > st.level ? 12 : 5;
  st.level += clamp(target - st.level, -rate * dt, rate * dt);
  if (st.releasing && st.level <= 0.002) {
    st.level = 0;
    st.active = 'none';
    st.releasing = false;
    st.noneSince = null;
  }

  const held = st.active !== 'none' && !st.releasing;
  return {
    sign: st.active,
    level: clamp(st.level, 0, 1),
    elapsed: st.active === 'none' ? 0 : t - st.activeSince,
    held,
  };
}
