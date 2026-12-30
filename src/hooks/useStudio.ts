import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { CategoryId, FilterDef, Landmark, Shot, TrackerStatus } from '../types';
import { DEMO_H, DEMO_W, getDemoSource } from '../lib/demo';
import { CATEGORIES, FILTERS } from '../lib/filters';
import { renderScene } from '../lib/renderer';
import { playShutter, playTick } from '../lib/sound';
import { detectHand, loadHandTracker } from '../lib/handTracker';
import { detectFace, loadTracker } from '../lib/tracker';

export type CameraState = 'off' | 'requesting' | 'on' | 'denied' | 'error';
export type CategoryFilter = CategoryId | 'all';

const MAX_SHOTS = 30;
const AUTO_CYCLE_MS = 5200;
const PAUSE_SELECT_MS = 15000;
const PAUSE_CATEGORY_MS = 12000;
const PAUSE_SHUFFLE_MS = 18000;
const TOAST_MS = 3500;
const TOAST_ERR_MS = 5000;
const TOAST_FADE_MS = 160;
const FROZEN_TIME_MS = 2600;
const DISSOLVE_MS = 180;
const SNAP_LOCKOUT_MS = 350;

const STORE_KEYS = {
  filter: 'mug.filter',
  category: 'mug.category',
  amount: 'mug.amount',
  mirror: 'mug.mirror',
  sound: 'mug.sound',
} as const;

function readStore(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function writeStore(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Private browsing or full storage — preferences just won't persist. */
  }
}

interface InitialState {
  filterId: string;
  category: CategoryFilter;
  amount: number;
  mirror: boolean;
  soundOn: boolean;
}

function readInitialState(): InitialState {
  const validFilters = new Set(FILTERS.map((f) => f.id));
  const validCats = new Set<string>(CATEGORIES.map((c) => c.id));

  const storedFilter = readStore(STORE_KEYS.filter);
  const storedCategory = readStore(STORE_KEYS.category);
  const storedAmount = readStore(STORE_KEYS.amount);
  const storedMirror = readStore(STORE_KEYS.mirror);
  const storedSound = readStore(STORE_KEYS.sound);

  const filterId = typeof storedFilter === 'string' && validFilters.has(storedFilter) ? storedFilter : 'golden-hour';
  const filterDef = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];

  let category: CategoryFilter =
    typeof storedCategory === 'string' && validCats.has(storedCategory)
      ? (storedCategory as CategoryFilter)
      : 'all';
  if (category !== 'all' && filterDef.category !== category) category = 'all';

  const amount =
    typeof storedAmount === 'number' && Number.isFinite(storedAmount)
      ? Math.round(Math.min(100, Math.max(0, storedAmount)))
      : 100;

  return {
    filterId: filterDef.id,
    category,
    amount,
    mirror: storedMirror !== false,
    soundOn: storedSound !== false,
  };
}

function isPermissionDenied(err: unknown) {
  if (!(err instanceof DOMException)) return false;
  return err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.name === 'SecurityError';
}

function describeCameraError(err: unknown): string {
  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  switch (name) {
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera showed up. Plug one in, or keep browsing the demo looks.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'The camera is busy. Another app might be holding it — close that and try again.';
    case 'OverconstrainedError':
      return 'That camera could not start with these settings. Try another one.';
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'The browser is blocking camera access. Allow it from the address bar, then try again.';
    default:
      return 'The camera did not start. Give it another go.';
  }
}

function stopTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

interface StudioOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  compact: boolean;
  reducedMotion: boolean;
  /** Extra pause for the demo reel (e.g. while the info dialog is open). */
  paused?: boolean;
}

export function useStudio({ canvasRef, videoRef, compact, reducedMotion, paused = false }: StudioOptions) {
  const [initial] = useState(readInitialState);

  /* ----------------------------- filters ----------------------------- */
  const [filterId, setFilterId] = useState(initial.filterId);
  const [category, setCategoryState] = useState<CategoryFilter>(initial.category);
  const [amount, setAmountState] = useState(initial.amount);
  const [mirror, setMirror] = useState(initial.mirror);
  const [soundOn, setSoundOn] = useState(initial.soundOn);

  const filter = useMemo(
    () => FILTERS.find((f) => f.id === filterId) ?? FILTERS[0],
    [filterId],
  );
  const filterIndex = useMemo(() => FILTERS.findIndex((f) => f.id === filter.id), [filter.id]);
  const visibleFilters = useMemo(
    () => (category === 'all' ? FILTERS : FILTERS.filter((f) => f.category === category)),
    [category],
  );

  const filterRef = useRef<FilterDef>(filter);
  const filterIdRef = useRef(filterId);
  const amountRef = useRef(amount);
  const mirrorRef = useRef(mirror);
  const soundOnRef = useRef(soundOn);
  const categoryRef = useRef(category);
  const pauseDemoRef = useRef(0);

  /* ----------------------------- camera ------------------------------ */
  const [camera, setCamera] = useState<CameraState>('off');
  const [cameraMessage, setCameraMessage] = useState('');
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string | null>(null);

  const cameraRef = useRef<CameraState>('off');
  const compactRef = useRef(compact);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const preferredDeviceRef = useRef<string | null>(null);

  /* ----------------------------- tracker ----------------------------- */
  const [trackerStatus, setTrackerStatus] = useState<TrackerStatus>('idle');
  const [faceFound, setFaceFound] = useState(false);
  const trackerStatusRef = useRef<TrackerStatus>('idle');
  const trackerLoadingRef = useRef(false);
  const lastLandmarksRef = useRef<Landmark[] | null>(null);
  const lastBlendshapesRef = useRef<Record<string, number> | null>(null);
  const lastDetectRef = useRef(0);
  const missesRef = useRef(0);
  const faceFoundRef = useRef(false);

  /* --------------------------- hand tracker --------------------------- */
  const handReadyRef = useRef(false);
  const handLoadingRef = useRef(false);
  const handFailedRef = useRef(false);
  const lastHandRef = useRef<Landmark[] | null>(null);
  const lastHandDetectRef = useRef(0);
  const handMissesRef = useRef(0);
  const handWarnRef = useRef(0);

  /* ------------------------------ shots ------------------------------ */
  const [shots, setShots] = useState<Shot[]>([]);
  const [openShotId, setOpenShotId] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [noticeOpen, setNoticeOpen] = useState(false);
  const shotsRef = useRef<Shot[]>([]);
  const snapSeqRef = useRef(0);
  const lastSnapAtRef = useRef(0);
  const noticeOutRef = useRef<number | null>(null);
  const noticeClearRef = useRef<number | null>(null);

  /* ----------------------------- motion ------------------------------ */
  const [cycleEpoch, setCycleEpoch] = useState(0);
  const [demoDueAt, setDemoDueAt] = useState<number | null>(null);
  const [demoDueMs, setDemoDueMs] = useState(0);
  const [docVisible, setDocVisible] = useState(true);
  const reducedMotionRef = useRef(reducedMotion);
  const dissolveRef = useRef<{
    canvas: HTMLCanvasElement | null;
    ctx: CanvasRenderingContext2D | null;
    startedAt: number;
    active: boolean;
    lastFilterId: string;
    lastW: number;
    lastH: number;
    hasFrame: boolean;
  }>({
    canvas: null,
    ctx: null,
    startedAt: 0,
    active: false,
    lastFilterId: '',
    lastW: 0,
    lastH: 0,
    hasFrame: false,
  });

  /* ----------------------------- helpers ----------------------------- */
  const applyCamera = useCallback((state: CameraState) => {
    cameraRef.current = state;
    setCamera(state);
  }, []);

  const applyFilter = useCallback((id: string) => {
    const next = FILTERS.find((f) => f.id === id);
    if (!next) return;
    filterIdRef.current = next.id;
    filterRef.current = next;
    setFilterId(next.id);
  }, []);

  const showNotice = useCallback((message: string, dwell = TOAST_MS) => {
    if (noticeOutRef.current !== null) window.clearTimeout(noticeOutRef.current);
    if (noticeClearRef.current !== null) window.clearTimeout(noticeClearRef.current);
    setNotice(message);
    setNoticeOpen(true);
    noticeOutRef.current = window.setTimeout(() => {
      noticeOutRef.current = null;
      setNoticeOpen(false);
      noticeClearRef.current = window.setTimeout(() => {
        noticeClearRef.current = null;
        setNotice('');
      }, TOAST_FADE_MS);
    }, dwell);
  }, []);

  // Keep latest values available to the rAF loop and stable callbacks.
  useEffect(() => {
    filterRef.current = filter;
    filterIdRef.current = filterId;
    amountRef.current = amount;
    mirrorRef.current = mirror;
    soundOnRef.current = soundOn;
    categoryRef.current = category;
    cameraRef.current = camera;
    compactRef.current = compact;
    reducedMotionRef.current = reducedMotion;
  });

  useEffect(() => {
    const onVisibility = () => setDocVisible(!document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  /* --------------------------- persistence --------------------------- */
  useEffect(() => {
    writeStore(STORE_KEYS.filter, filterId);
  }, [filterId]);
  useEffect(() => {
    writeStore(STORE_KEYS.category, category);
  }, [category]);
  useEffect(() => {
    writeStore(STORE_KEYS.amount, amount);
  }, [amount]);
  useEffect(() => {
    writeStore(STORE_KEYS.mirror, mirror);
  }, [mirror]);
  useEffect(() => {
    writeStore(STORE_KEYS.sound, soundOn);
  }, [soundOn]);

  /* ------------------------ filter interaction ----------------------- */
  const selectFilter = useCallback(
    (id: string) => {
      applyFilter(id);
      pauseDemoRef.current = Date.now() + PAUSE_SELECT_MS;
      setCycleEpoch((n) => n + 1);
    },
    [applyFilter],
  );

  const setCategory = useCallback(
    (next: CategoryFilter) => {
      categoryRef.current = next;
      setCategoryState(next);
      pauseDemoRef.current = Date.now() + PAUSE_CATEGORY_MS;
      setCycleEpoch((n) => n + 1);
      if (next !== 'all' && filterRef.current.category !== next) {
        const first = FILTERS.find((f) => f.category === next);
        if (first) applyFilter(first.id);
      }
    },
    [applyFilter],
  );

  const stepFilter = useCallback(
    (direction: 1 | -1) => {
      const list = categoryRef.current === 'all' ? FILTERS : FILTERS.filter((f) => f.category === categoryRef.current);
      if (list.length < 2) return;
      const index = list.findIndex((f) => f.id === filterIdRef.current);
      const next = list[(index + direction + list.length) % list.length];
      applyFilter(next.id);
      pauseDemoRef.current = Date.now() + PAUSE_SELECT_MS;
      setCycleEpoch((n) => n + 1);
    },
    [applyFilter],
  );

  const shuffle = useCallback(() => {
    const list = categoryRef.current === 'all' ? FILTERS : FILTERS.filter((f) => f.category === categoryRef.current);
    if (list.length === 0) return;
    const pool = list.length > 1 ? list.filter((f) => f.id !== filterIdRef.current) : list;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    applyFilter(pick.id);
    pauseDemoRef.current = Date.now() + PAUSE_SHUFFLE_MS;
    setCycleEpoch((n) => n + 1);
    showNotice(`Shuffled: ${pick.name}`);
  }, [applyFilter, showNotice]);

  const changeAmount = useCallback((value: number) => {
    const next = Math.round(Math.min(100, Math.max(0, value)));
    amountRef.current = next;
    setAmountState(next);
  }, []);

  const toggleMirror = useCallback(() => setMirror((value) => !value), []);
  const toggleSound = useCallback(() => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    if (next) playTick();
  }, []);

  /* --------------------------- auto cycling -------------------------- */
  const autoPaused = paused || openShotId !== null;
  const stageCovered = paused || openShotId !== null || ((camera === 'denied' || camera === 'error') && !errorDismissed);
  const stageCoveredRef = useRef(stageCovered);
  stageCoveredRef.current = stageCovered;
  const autoCycleEligible =
    (camera === 'off' || ((camera === 'denied' || camera === 'error') && errorDismissed)) &&
    !reducedMotion &&
    visibleFilters.length > 1 &&
    !autoPaused &&
    docVisible;

  useEffect(() => {
    if (!autoCycleEligible) {
      setDemoDueAt(null);
      setDemoDueMs(0);
      return;
    }
    let cancelled = false;
    let timer = 0;
    const arm = (at: number) => {
      if (cancelled) return;
      const wait = Math.max(0, at - Date.now());
      setDemoDueAt(at);
      setDemoDueMs(wait);
      timer = window.setTimeout(fire, wait);
    };
    const fire = () => {
      if (cancelled) return;
      const list = categoryRef.current === 'all' ? FILTERS : FILTERS.filter((f) => f.category === categoryRef.current);
      if (list.length > 1) {
        const index = list.findIndex((f) => f.id === filterIdRef.current);
        const next = list[(index + 1) % list.length];
        applyFilter(next.id);
      }
      arm(Date.now() + AUTO_CYCLE_MS);
    };
    const now = Date.now();
    const pausedUntil = pauseDemoRef.current;
    arm(pausedUntil > now ? pausedUntil : now + AUTO_CYCLE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [autoCycleEligible, category, cycleEpoch, applyFilter]);

  /* ------------------------------ camera ----------------------------- */
  const ensureTracker = useCallback(() => {
    if (trackerStatusRef.current === 'ready' || trackerLoadingRef.current) return;
    trackerLoadingRef.current = true;
    trackerStatusRef.current = 'loading';
    setTrackerStatus('loading');
    loadTracker()
      .then(() => {
        trackerLoadingRef.current = false;
        trackerStatusRef.current = 'ready';
        setTrackerStatus('ready');
      })
      .catch((err) => {
        trackerLoadingRef.current = false;
        trackerStatusRef.current = 'error';
        setTrackerStatus('error');
        console.warn('MUG: face tracker unavailable.', err);
      });
  }, []);

  const ensureHandTracker = useCallback(() => {
    if (handReadyRef.current || handLoadingRef.current || handFailedRef.current) return;
    handLoadingRef.current = true;
    loadHandTracker()
      .then(() => {
        handLoadingRef.current = false;
        handReadyRef.current = true;
      })
      .catch((err) => {
        // Don't retry on every frame; one warning and the look falls back
        // to its idle state for the rest of the session.
        handLoadingRef.current = false;
        handFailedRef.current = true;
        console.warn('MUG: hand tracker unavailable.', err);
      });
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      const md = navigator.mediaDevices;
      if (!md?.enumerateDevices) return;
      const all = await md.enumerateDevices();
      setDevices(all.filter((d) => d.kind === 'videoinput'));
    } catch {
      /* Listing extra cameras is optional. */
    }
  }, []);

  const handleTrackEnded = useCallback(
    (stream: MediaStream) => {
      if (streamRef.current !== stream) return;
      streamRef.current = null;
      const video = videoRef.current;
      if (video && video.srcObject === stream) video.srcObject = null;
      lastLandmarksRef.current = null;
      lastBlendshapesRef.current = null;
      lastHandRef.current = null;
      handMissesRef.current = 0;
      missesRef.current = 0;
      faceFoundRef.current = false;
      setFaceFound(false);
      setSwitching(false);
      applyCamera('error');
      setCameraMessage('The camera stopped unexpectedly. It may have been unplugged or taken over by another app.');
    },
    [applyCamera, videoRef],
  );

  const enableCamera = useCallback(
    async (requestedId?: string) => {
      const request = ++requestRef.current;
      setErrorDismissed(false);
      const wasOn = cameraRef.current === 'on';
      if (wasOn) {
        setSwitching(true);
      } else {
        applyCamera('requesting');
      }

      const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
      if (!md?.getUserMedia) {
        if (wasOn) setSwitching(false);
        applyCamera('error');
        setCameraMessage(
          'Camera access needs a secure connection (HTTPS or localhost) and a modern browser. The demo looks work anywhere, though.',
        );
        return;
      }

      const preferred = requestedId ?? preferredDeviceRef.current ?? undefined;
      const buildConstraints = (id?: string): MediaStreamConstraints => ({
        audio: false,
        video: id
          ? { deviceId: { exact: id }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      });

      let stream: MediaStream;
      try {
        try {
          stream = await md.getUserMedia(buildConstraints(preferred));
        } catch (err) {
          const name = err instanceof Error ? err.name : '';
          if (preferred && (name === 'OverconstrainedError' || name === 'NotFoundError')) {
            preferredDeviceRef.current = null;
            stream = await md.getUserMedia(buildConstraints());
          } else {
            throw err;
          }
        }
      } catch (err) {
        if (request !== requestRef.current) return;
        if (wasOn) setSwitching(false);
        const old = streamRef.current;
        streamRef.current = null;
        stopTracks(old);
        const video = videoRef.current;
        if (video) video.srcObject = null;
        lastLandmarksRef.current = null;
        lastBlendshapesRef.current = null;
        lastHandRef.current = null;
        handMissesRef.current = 0;
        missesRef.current = 0;
        faceFoundRef.current = false;
        setFaceFound(false);
        applyCamera(isPermissionDenied(err) ? 'denied' : 'error');
        setCameraMessage(describeCameraError(err));
        return;
      }

      if (request !== requestRef.current) {
        stopTracks(stream);
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stopTracks(stream);
        if (wasOn) setSwitching(false);
        applyCamera('error');
        setCameraMessage('The preview could not be prepared. Refresh the page and try again.');
        return;
      }

      const previous = streamRef.current;
      streamRef.current = stream;
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        /* Muted inline video normally autoplays; frames may still arrive. */
      }

      if (request !== requestRef.current) {
        stopTracks(stream);
        return;
      }

      stopTracks(previous);
      const track = stream.getVideoTracks()[0];
      if (track) track.addEventListener('ended', () => handleTrackEnded(stream));

      const settings = track?.getSettings?.() ?? {};
      const activeId =
        typeof settings.deviceId === 'string' && settings.deviceId
          ? settings.deviceId
          : requestedId ?? preferred ?? null;
      if (activeId) {
        preferredDeviceRef.current = activeId;
        setDeviceId(activeId);
      }

      lastLandmarksRef.current = null;
      lastBlendshapesRef.current = null;
      lastHandRef.current = null;
      handMissesRef.current = 0;
      missesRef.current = 0;
      lastDetectRef.current = 0;
      faceFoundRef.current = false;
      setFaceFound(false);
      if (wasOn) setSwitching(false);
      applyCamera('on');
      void refreshDevices();
      ensureTracker();
    },
    [applyCamera, ensureTracker, handleTrackEnded, refreshDevices, videoRef],
  );

  const disableCamera = useCallback(() => {
    requestRef.current++;
    const stream = streamRef.current;
    streamRef.current = null;
    stopTracks(stream);
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    lastLandmarksRef.current = null;
    lastBlendshapesRef.current = null;
    lastHandRef.current = null;
    handMissesRef.current = 0;
    missesRef.current = 0;
    faceFoundRef.current = false;
    setFaceFound(false);
    setSwitching(false);
    setErrorDismissed(false);
    applyCamera('off');
  }, [applyCamera, videoRef]);

  const dismissError = useCallback(() => setErrorDismissed(true), []);

  const selectDevice = useCallback(
    (id: string) => {
      if (!id) return;
      preferredDeviceRef.current = id;
      setDeviceId(id);
      if (cameraRef.current === 'on') void enableCamera(id);
    },
    [enableCamera],
  );

  useEffect(() => {
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (!md?.addEventListener) return;
    const onChange = () => {
      if (cameraRef.current === 'on') void refreshDevices();
    };
    md.addEventListener('devicechange', onChange);
    return () => md.removeEventListener('devicechange', onChange);
  }, [refreshDevices]);

  /* ------------------------------ render ----------------------------- */
  useEffect(() => {
    let raf = 0;
    let ctx: CanvasRenderingContext2D | null = null;
    let lastWarnAt = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const cvs = canvasRef.current;
      if (!cvs) return;
      const W = cvs.width;
      const H = cvs.height;
      if (W === 0 || H === 0) return;
      // Don't burn GPU drawing behind a dialog or the error overlay.
      if (stageCoveredRef.current) return;
      if (!ctx || ctx.canvas !== cvs) ctx = cvs.getContext('2d', { alpha: false });
      if (!ctx) return;

      const currentFilter = filterRef.current;
      const amount = Math.max(0, Math.min(1, amountRef.current / 100));
      const rm = reducedMotionRef.current;
      const drawTime = rm ? FROZEN_TIME_MS : now;
      const ds = dissolveRef.current;

      if (ds.lastW !== W || ds.lastH !== H) {
        ds.lastW = W;
        ds.lastH = H;
        ds.hasFrame = false;
        ds.active = false;
      }

      // Snapshot the outgoing frame so a look change can dissolve old → new.
      if (ds.hasFrame && ds.lastFilterId !== currentFilter.id && !rm) {
        let scratch = ds.canvas;
        if (!scratch || scratch.width !== W || scratch.height !== H) {
          scratch = document.createElement('canvas');
          scratch.width = W;
          scratch.height = H;
          ds.canvas = scratch;
          ds.ctx = scratch.getContext('2d');
        }
        const sctx = ds.ctx;
        if (sctx) {
          sctx.clearRect(0, 0, W, H);
          sctx.drawImage(cvs, 0, 0);
          ds.startedAt = now;
          ds.active = true;
        }
      }

      try {
        if (cameraRef.current === 'on') {
          const video = videoRef.current;
          const live =
            streamRef.current !== null &&
            video !== null &&
            video.readyState >= 2 &&
            video.videoWidth > 0 &&
            video.videoHeight > 0;
          if (!live || !video) return;

          if (trackerStatusRef.current === 'ready' && now - lastDetectRef.current >= 42) {
            lastDetectRef.current = now;
            try {
              const found = detectFace(video, now);
              if (found) {
                lastLandmarksRef.current = found.landmarks;
                lastBlendshapesRef.current = found.blendshapes;
                missesRef.current = 0;
              } else {
                missesRef.current++;
                if (missesRef.current >= 2) {
                  lastLandmarksRef.current = null;
                  lastBlendshapesRef.current = null;
                }
              }
            } catch (err) {
              console.warn('MUG: face detection failed; continuing without tracking.', err);
              lastLandmarksRef.current = null;
              lastBlendshapesRef.current = null;
              missesRef.current = 0;
              faceFoundRef.current = false;
              setFaceFound(false);
              trackerStatusRef.current = 'error';
              setTrackerStatus('error');
            }
          }

          // Hand tracking is lazy: only looks that react to a palm pay for it.
          const wantsHands = currentFilter.needsHands === true;
          if (wantsHands) ensureHandTracker();
          if (wantsHands && handReadyRef.current && now - lastHandDetectRef.current >= 84) {
            lastHandDetectRef.current = now;
            try {
              const hand = detectHand(video, now);
              if (hand) {
                lastHandRef.current = hand;
                handMissesRef.current = 0;
              } else if (++handMissesRef.current >= 2) {
                lastHandRef.current = null;
              }
            } catch (err) {
              lastHandRef.current = null;
              handMissesRef.current = 0;
              if (now - handWarnRef.current > 4000) {
                handWarnRef.current = now;
                console.warn('MUG: hand detection failed; continuing without it.', err);
              }
            }
          }

          renderScene(ctx, video, video.videoWidth, video.videoHeight, lastLandmarksRef.current, currentFilter, {
            W,
            H,
            mirror: mirrorRef.current,
            amount,
            time: drawTime,
            focusX: 0.5,
            focusY: 0.5,
            live: true,
            reducedMotion: rm,
            blendshapes: lastBlendshapesRef.current,
            handLandmarks: wantsHands ? lastHandRef.current : null,
          });

          const found = lastLandmarksRef.current !== null && trackerStatusRef.current === 'ready';
          if (found !== faceFoundRef.current) {
            faceFoundRef.current = found;
            setFaceFound(found);
          }
        } else {
          const demo = getDemoSource();
          renderScene(ctx, demo.canvas, DEMO_W, DEMO_H, demo.landmarks, currentFilter, {
            W,
            H,
            mirror: mirrorRef.current,
            amount,
            time: drawTime,
            focusX: compactRef.current ? 0.7 : 0.5,
            focusY: 0.5,
            live: false,
            reducedMotion: rm,
          });
        }

        ds.hasFrame = true;
        ds.lastFilterId = currentFilter.id;

        if (ds.active && ds.canvas) {
          const elapsed = now - ds.startedAt;
          if (rm || elapsed >= DISSOLVE_MS) {
            ds.active = false;
          } else {
            const p = Math.max(0, Math.min(1, elapsed / DISSOLVE_MS));
            ctx.save();
            ctx.globalAlpha = (1 - p) * (1 - p) * (1 - p);
            ctx.drawImage(ds.canvas, 0, 0);
            ctx.restore();
          }
        }
      } catch (err) {
        if (now - lastWarnAt > 4000) {
          lastWarnAt = now;
          console.warn('MUG: frame render hiccup.', err);
        }
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [canvasRef, videoRef]);

  /* ------------------------------ snaps ------------------------------ */
  const snap = useCallback(() => {
    if (cameraRef.current !== 'on') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const now = Date.now();
    if (now - lastSnapAtRef.current < SNAP_LOCKOUT_MS) return;
    lastSnapAtRef.current = now;
    const info = filterRef.current;
    const seq = ++snapSeqRef.current;
    const createdAt = Date.now();

    setFlashKey((key) => key + 1);
    if (soundOnRef.current) playShutter();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          showNotice('Could not save that frame. Try again.', TOAST_ERR_MS);
          return;
        }
        const shot: Shot = {
          id: `shot-${createdAt}-${seq}`,
          url: URL.createObjectURL(blob),
          blob,
          filterId: info.id,
          filterName: info.name,
          createdAt,
          width: canvas.width,
          height: canvas.height,
        };
        const next = [shot, ...shotsRef.current];
        const dropped = next.splice(MAX_SHOTS);
        dropped.forEach((old) => URL.revokeObjectURL(old.url));
        shotsRef.current = next;
        setShots(next);
        showNotice('Snapped — added to your roll.');
      },
      'image/jpeg',
      0.93,
    );
  }, [canvasRef, showNotice]);

  const openShot = useCallback((id: string) => setOpenShotId(id), []);
  const closeShot = useCallback(() => setOpenShotId(null), []);

  // Step through the roll in displayed order (newest first), wrapping at the ends.
  const stepShot = useCallback((direction: 1 | -1) => {
    setOpenShotId((current) => {
      if (!current) return current;
      const list = shotsRef.current;
      if (list.length < 2) return current;
      const index = list.findIndex((shot) => shot.id === current);
      if (index === -1) return current;
      return list[(index + direction + list.length) % list.length].id;
    });
  }, []);

  const deleteShot = useCallback(
    (id: string) => {
      const list = shotsRef.current;
      const target = list.find((shot) => shot.id === id);
      if (!target) return;
      URL.revokeObjectURL(target.url);
      const next = list.filter((shot) => shot.id !== id);
      shotsRef.current = next;
      setShots(next);
      setOpenShotId((current) => {
        if (current !== id) return current;
        // Keep the viewer on the next available photo in roll order (newest
        // first). Only return to the studio when no photos are left.
        if (next.length === 0) return null;
        const removedAt = Math.max(0, list.findIndex((shot) => shot.id === id));
        return next[Math.min(removedAt, next.length - 1)].id;
      });
      showNotice('Shot deleted.');
    },
    [showNotice],
  );

  /* ----------------------------- cleanup ----------------------------- */
  useEffect(() => {
    return () => {
      requestRef.current++;
      stopTracks(streamRef.current);
      streamRef.current = null;
      for (const shot of shotsRef.current) URL.revokeObjectURL(shot.url);
      shotsRef.current = [];
      if (noticeOutRef.current !== null) window.clearTimeout(noticeOutRef.current);
      if (noticeClearRef.current !== null) window.clearTimeout(noticeClearRef.current);
    };
  }, []);

  const activeShot = useMemo(
    () => (openShotId ? shots.find((shot) => shot.id === openShotId) ?? null : null),
    [openShotId, shots],
  );
  const activeShotIndex = useMemo(
    () => (openShotId ? shots.findIndex((shot) => shot.id === openShotId) : -1),
    [openShotId, shots],
  );

  return {
    // filters
    filter,
    filterIndex,
    visibleFilters,
    category,
    selectFilter,
    setCategory,
    stepFilter,
    shuffle,
    amount,
    changeAmount,
    mirror,
    toggleMirror,
    soundOn,
    toggleSound,
    demoDueAt,
    demoDueMs,
    // camera + tracker
    camera,
    cameraMessage,
    errorDismissed,
    switching,
    enableCamera,
    disableCamera,
    dismissError,
    devices,
    deviceId,
    selectDevice,
    trackerStatus,
    faceFound,
    // shots
    snap,
    shots,
    activeShot,
    activeShotIndex,
    openShot,
    closeShot,
    stepShot,
    deleteShot,
    flashKey,
    notice,
    noticeOpen,
    showNotice,
  };
}
