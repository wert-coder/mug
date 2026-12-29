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
