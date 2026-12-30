import type { Landmark } from '../types';

type HandLandmarkerInstance = import('@mediapipe/tasks-vision').HandLandmarker;

const WASM_PATH = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const MODEL_PATH = `${import.meta.env.BASE_URL}mediapipe/hand_landmarker.task`;

let instance: HandLandmarkerInstance | null = null;
let loading: Promise<HandLandmarkerInstance> | null = null;
let lastTimestamp = 0;

/**
 * Lazily loads MediaPipe Hand Landmarker (vendored model, on-device).
 * Only requested by looks that react to a hand. Tries GPU, then CPU.
 */
export function loadHandTracker(): Promise<HandLandmarkerInstance> {
  if (instance) return Promise.resolve(instance);
  if (loading) return loading;

  loading = (async () => {
    const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
    const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
    const shared = {
      runningMode: 'VIDEO' as const,
      numHands: 1,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    };
    let landmarker: HandLandmarkerInstance;
    try {
      landmarker = await HandLandmarker.createFromOptions(fileset, {
        ...shared,
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'GPU' },
      });
    } catch (gpuError) {
      console.warn('MUG: GPU hand tracker unavailable, falling back to CPU.', gpuError);
      landmarker = await HandLandmarker.createFromOptions(fileset, {
        ...shared,
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'CPU' },
      });
    }
    instance = landmarker;
    return landmarker;
  })();

  loading.catch(() => {
    loading = null;
  });

  return loading;
}

export function isHandTrackerReady() {
  return instance !== null;
}

/**
 * Runs one video frame through the hand landmarker. Returns the 21 normalized
 * landmarks of the first hand, or null when no hand is visible.
 */
export function detectHand(video: HTMLVideoElement, timestampMs: number): Landmark[] | null {
  if (!instance) return null;
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return null;

  // VIDEO mode requires strictly increasing timestamps.
  const ts = Math.max(Math.round(timestampMs), lastTimestamp + 1);
  lastTimestamp = ts;

  const result = instance.detectForVideo(video, ts);
  const hand = result.landmarks?.[0];
  if (!hand || hand.length < 21) return null;
  return hand.map((p) => ({ x: p.x, y: p.y, z: p.z }));
}
