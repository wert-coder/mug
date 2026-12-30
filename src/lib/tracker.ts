import type { Landmark } from '../types';

type FaceLandmarkerInstance = import('@mediapipe/tasks-vision').FaceLandmarker;

export interface FaceFrame {
  landmarks: Landmark[];
  /** MediaPipe blendshape scores keyed by category name (jawOpen, mouthSmileLeft, …). */
  blendshapes: Record<string, number> | null;
}

const WASM_PATH = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const MODEL_PATH = `${import.meta.env.BASE_URL}mediapipe/face_landmarker.task`;

let instance: FaceLandmarkerInstance | null = null;
let loading: Promise<FaceLandmarkerInstance> | null = null;
let lastTimestamp = 0;

/**
 * Loads MediaPipe Face Landmarker from assets served by this site.
 * Tries the GPU delegate first, then falls back to CPU.
 */
export function loadTracker(): Promise<FaceLandmarkerInstance> {
  if (instance) return Promise.resolve(instance);
  if (loading) return loading;

  loading = (async () => {
    const { FilesetResolver, FaceLandmarker } = await import('@mediapipe/tasks-vision');
    const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
    const shared = {
      runningMode: 'VIDEO' as const,
      numFaces: 1,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: false,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    };
    let landmarker: FaceLandmarkerInstance;
    try {
      landmarker = await FaceLandmarker.createFromOptions(fileset, {
        ...shared,
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'GPU' },
      });
    } catch (gpuError) {
      console.warn('MUG: GPU face tracker unavailable, falling back to CPU.', gpuError);
      landmarker = await FaceLandmarker.createFromOptions(fileset, {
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

export function isTrackerReady() {
  return instance !== null;
}

/**
 * Runs one video frame through the loaded landmarker. Returns normalized
 * landmarks (x/y in 0..1 of the source video) plus blendshape scores, or null
 * when no face is found. Throws if the landmarker instance rejects the frame.
 */
export function detectFace(video: HTMLVideoElement, timestampMs: number): FaceFrame | null {
  if (!instance) return null;
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return null;

  // VIDEO mode requires strictly increasing timestamps.
  const ts = Math.max(Math.round(timestampMs), lastTimestamp + 1);
  lastTimestamp = ts;

  const result = instance.detectForVideo(video, ts);
  const face = result.faceLandmarks?.[0];
  if (!face || face.length === 0) return null;
  const categories = result.faceBlendshapes?.[0]?.categories;
  let blendshapes: Record<string, number> | null = null;
  if (categories && categories.length > 0) {
    blendshapes = {};
    for (const c of categories) {
      if (c.categoryName) blendshapes[c.categoryName] = c.score;
    }
  }
  return {
    landmarks: face.map((p) => ({ x: p.x, y: p.y, z: p.z })),
    blendshapes,
  };
}
