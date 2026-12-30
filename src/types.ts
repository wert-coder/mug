export type CategoryId = 'everyday' | 'dreamy' | 'retro' | 'wild' | 'cute' | 'cool';

export interface Category {
  id: CategoryId | 'all';
  label: string;
  color: string;
}

export interface Grade {
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  hueRotate: number;
}

export interface Pt {
  x: number;
  y: number;
}

export interface FacePose {
  pts: Pt[];
  eyeL: Pt;
  eyeR: Pt;
  eyeMid: Pt;
  eyeDist: number;
  roll: number;
  top: Pt;
  forehead: Pt;
  chin: Pt;
  nose: Pt;
  mouth: Pt;
  cheekL: Pt;
  cheekR: Pt;
  faceW: number;
  faceH: number;
}

/** Smoothed 0..1 expression signals derived from blendshapes (or landmarks). */
export interface GestureSignals {
  /** Open-mouth estimate: blendshape `jawOpen` or mouth-gap fallback. */
  jawOpen: number;
  /** Smile estimate: mean `mouthSmileLeft/Right` or corner-width fallback. */
  smile: number;
}

/** Finger patterns the hand look reacts to, or `none` when no sign is clear. */
export type HandSign = 'palm' | 'peace' | 'rock' | 'thumbs-up' | 'point' | 'fist' | 'none';

/** One tracked hand mapped into rendered-frame pixels. */
export interface HandPose {
  /** 0..1 openness of the hand (1 = all fingers extended, palm to camera). */
  openPalm: number;
  /** Per-finger extension 0..1, in order: thumb, index, middle, ring, pinky. */
  fingers: [number, number, number, number, number];
  /** Classified finger pattern for hand-reactive looks. */
  sign: HandSign;
  /** Palm centre, wrist and a rough hand length in rendered px. */
  palm: Pt;
  wrist: Pt;
  size: number;
  /** All 21 hand landmarks in rendered px. */
  pts: Pt[];
}

export interface RenderScene {
  W: number;
  H: number;
  /** Elapsed time in seconds. */
  t: number;
  amount: number;
  /** Pixels per design unit (design space is 1280px wide). */
  scale: number;
  face: FacePose | null;
  /**
   * The graded frame before any filter overlays, as a canvas at W×H.
   * Only available when the filter opts in with `needsBase`.
   */
  base: HTMLCanvasElement | null;
  /** Expression signals for reactive looks; null when no face is tracked. */
  gesture: GestureSignals | null;
  /** Tracked hand in rendered px; null when none is visible. */
  hand: HandPose | null;
  /** True while rendering the live camera feed (false for demo / thumbnails). */
  live: boolean;
  /** True for single-shot deck thumbnails, where reactive looks show their pose. */
  still: boolean;
  /** True when the visitor asked for reduced motion (freeze reactive poses). */
  reducedMotion: boolean;
}

export interface FilterDef {
  id: string;
  name: string;
  category: Exclude<CategoryId, 'everyday'> | 'everyday';
  categoryLabel: string;
  description: string;
  tags: string[];
  swatch: {
    bg: string;
    accent: string;
    ink: string;
  };
  grade: Grade;
  glow?: {
    blur: number;
    alpha: number;
  };
  /** Copy the graded frame into `scene.base` so the filter can sample or distort it. */
  needsBase?: boolean;
  /** Live trigger hint shown in the stage strip while the camera is on. */
  gestureHint?: string;
  /** Load the hand landmarker and track a hand for this look. */
  needsHands?: boolean;
  draw: (ctx: CanvasRenderingContext2D, scene: RenderScene) => void;
}

export interface Landmark {
  x: number;
  y: number;
  z?: number;
}

export type TrackerStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface Shot {
  id: string;
  url: string;
  blob: Blob;
  filterName: string;
  filterId: string;
  createdAt: number;
  width: number;
  height: number;
}
