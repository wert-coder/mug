/** Tiny synthesised camera shutter — no audio files, no network. */

let audio: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudio(): AudioContext | null {
  if (audio) return audio;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
    return audio;
  } catch {
    return null;
  }
}

function getNoise(ctx: AudioContext) {
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 0.16);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 48271;
  for (let i = 0; i < length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function burst(
  ctx: AudioContext,
  at: number,
  duration: number,
  center: number,
  peak: number,
  toneFrom: number,
  toneTo: number,
) {
  // Filtered noise "click".
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = center;
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(at);
  src.stop(at + duration + 0.02);

  // Low mechanical "clack".
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(toneFrom, at);
  osc.frequency.exponentialRampToValueAtTime(toneTo, at + duration);
  const ogain = ctx.createGain();
  ogain.gain.setValueAtTime(0.0001, at);
  ogain.gain.exponentialRampToValueAtTime(peak * 0.55, at + 0.006);
  ogain.gain.exponentialRampToValueAtTime(0.0001, at + duration * 0.9);
  osc.connect(ogain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

export function playShutter() {
  const ctx = getAudio();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const start = ctx.currentTime + 0.012;
    // Mirror up.
    burst(ctx, start, 0.055, 2400, 0.16, 190, 95);
    // Mirror down, slightly lighter and brighter.
    burst(ctx, start + 0.075, 0.05, 3400, 0.12, 250, 130);
  } catch {
    /* Sound is a nicety — never block a snap on it. */
  }
}

/** One quiet tick used when sound is switched back on. */
export function playTick() {
  const ctx = getAudio();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    burst(ctx, ctx.currentTime + 0.008, 0.035, 3200, 0.06, 420, 240);
  } catch {
    /* Non-essential confirmation. */
  }
}
