import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { CategoryId, FilterDef, Landmark, Shot, TrackerStatus } from '../types';
import { DEMO_H, DEMO_W, getDemoSource } from '../lib/demo';
import { CATEGORIES, FILTERS } from '../lib/filters';
import { renderScene } from '../lib/renderer';
import { playShutter } from '../lib/sound';
import { detectFace, loadTracker } from '../lib/tracker';

export type CameraState = 'off' | 'requesting' | 'on' | 'denied' | 'error';
export type CategoryFilter = CategoryId | 'all';

const MAX_SHOTS = 30;
const AUTO_CYCLE_MS = 5200;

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
      return 'No camera showed up. Plug one in, or keep browsing the demo looks — they work without one.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Your camera looks busy. Another app or tab might be using it — close that and try again.';
    case 'OverconstrainedError':
      return 'That camera could not start with the requested settings. Try again or pick another camera.';
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'Your browser is holding the door. Click the camera icon in the address bar, allow access, then try again.';
    default:
      return 'Something got in the way of the camera. Give it another go — the demo looks are still here.';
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
}

export function useStudio({ canvasRef, videoRef, compact, reducedMotion }: StudioOptions) {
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
  const lastDetectRef = useRef(0);
  const missesRef = useRef(0);
  const faceFoundRef = useRef(false);

  /* ------------------------------ shots ------------------------------ */
  const [shots, setShots] = useState<Shot[]>([]);
  const [openShotId, setOpenShotId] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [notice, setNotice] = useState('');
  const shotsRef = useRef<Shot[]>([]);
  const snapSeqRef = useRef(0);
  const noticeTimerRef = useRef<number | null>(null);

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

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 2300);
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
  });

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
      pauseDemoRef.current = Date.now() + 15000;
    },
    [applyFilter],
  );

  const setCategory = useCallback(
    (next: CategoryFilter) => {
      categoryRef.current = next;
      setCategoryState(next);
      pauseDemoRef.current = Date.now() + 12000;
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
      pauseDemoRef.current = Date.now() + 15000;
    },
    [applyFilter],
  );

  const shuffle = useCallback(() => {
    const list = categoryRef.current === 'all' ? FILTERS : FILTERS.filter((f) => f.category === categoryRef.current);
    if (list.length === 0) return;
    const pool = list.length > 1 ? list.filter((f) => f.id !== filterIdRef.current) : list;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    applyFilter(pick.id);
    pauseDemoRef.current = Date.now() + 18000;
    showNotice(`Shuffled in ${pick.name}`);
  }, [applyFilter, showNotice]);

  const changeAmount = useCallback((value: number) => {
    const next = Math.round(Math.min(100, Math.max(0, value)));
    amountRef.current = next;
    setAmountState(next);
  }, []);

  const toggleMirror = useCallback(() => setMirror((value) => !value), []);
  const toggleSound = useCallback(() => setSoundOn((value) => !value), []);

  /* --------------------------- auto cycling -------------------------- */
  useEffect(() => {
    const cycling =
      camera === 'off' || ((camera === 'denied' || camera === 'error') && errorDismissed);
    if (!cycling || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (Date.now() < pauseDemoRef.current) return;
      const list = category === 'all' ? FILTERS : FILTERS.filter((f) => f.category === category);
      if (list.length < 2) return;
      const index = list.findIndex((f) => f.id === filterIdRef.current);
      const next = list[(index + 1) % list.length];
      applyFilter(next.id);
    }, AUTO_CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [camera, errorDismissed, category, reducedMotion, applyFilter]);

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
      if (!ctx || ctx.canvas !== cvs) ctx = cvs.getContext('2d', { alpha: false });
      if (!ctx) return;

      const currentFilter = filterRef.current;
      const amount = Math.max(0, Math.min(1, amountRef.current / 100));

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
                lastLandmarksRef.current = found;
                missesRef.current = 0;
              } else {
                missesRef.current++;
                if (missesRef.current >= 2) lastLandmarksRef.current = null;
              }
            } catch (err) {
              console.warn('MUG: face detection failed; continuing without tracking.', err);
              lastLandmarksRef.current = null;
              missesRef.current = 0;
              faceFoundRef.current = false;
              setFaceFound(false);
              trackerStatusRef.current = 'error';
              setTrackerStatus('error');
            }
          }

          renderScene(ctx, video, video.videoWidth, video.videoHeight, lastLandmarksRef.current, currentFilter, {
            W,
            H,
            mirror: mirrorRef.current,
            amount,
            time: now,
            focusX: 0.5,
            focusY: 0.5,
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
            mirror: false,
            amount,
            time: now,
            focusX: compactRef.current ? 0.7 : 0.5,
            focusY: 0.5,
          });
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
    const info = filterRef.current;
    const seq = ++snapSeqRef.current;
    const createdAt = Date.now();

    setFlashKey((key) => key + 1);
    if (soundOnRef.current) playShutter();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          showNotice('Could not save that frame. Try again.');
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

  const deleteShot = useCallback(
    (id: string) => {
      const target = shotsRef.current.find((shot) => shot.id === id);
      if (!target) return;
      URL.revokeObjectURL(target.url);
      const next = shotsRef.current.filter((shot) => shot.id !== id);
      shotsRef.current = next;
      setShots(next);
      setOpenShotId((current) => (current === id ? null : current));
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
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const activeShot = useMemo(
    () => (openShotId ? shots.find((shot) => shot.id === openShotId) ?? null : null),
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
    openShot,
    closeShot,
    deleteShot,
    flashKey,
    notice,
    showNotice,
  };
}
