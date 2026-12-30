import type { CSSProperties, RefObject } from 'react';
import type { FilterDef, TrackerStatus } from '../types';
import type { CameraState } from '../hooks/useStudio';
import {
  CameraIcon,
  CameraOffIcon,
  ChevronDownIcon,
  LockIcon,
  MirrorIcon,
  RefreshIcon,
  ShuffleIcon,
  VolumeIcon,
  VolumeOffIcon,
} from './icons';

interface StageProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  width: number;
  height: number;
  compact: boolean;
  filter: FilterDef;
  filterNumber: number;
  totalFilters: number;
  visibleCount: number;
  reducedMotion: boolean;
  camera: CameraState;
  cameraMessage: string;
  errorDismissed: boolean;
  switching: boolean;
  trackerStatus: TrackerStatus;
  faceFound: boolean;
  devices: MediaDeviceInfo[];
  deviceId: string | null;
  mirror: boolean;
  soundOn: boolean;
  flashKey: number;
  demoDueAt: number | null;
  demoDueMs: number;
  onEnableCamera: () => void;
  onDisableCamera: () => void;
  onDismissError: () => void;
  onSelectDevice: (id: string) => void;
  onToggleMirror: () => void;
  onToggleSound: () => void;
  onSnap: () => void;
  onShuffle: () => void;
}

export function Stage({
  canvasRef,
  videoRef,
  width,
  height,
  compact,
  filter,
  filterNumber,
  totalFilters,
  visibleCount,
  reducedMotion,
  camera,
  cameraMessage,
  errorDismissed,
  switching,
  trackerStatus,
  faceFound,
  devices,
  deviceId,
  mirror,
  soundOn,
  flashKey,
  demoDueAt,
  demoDueMs,
  onEnableCamera,
  onDisableCamera,
  onDismissError,
  onSelectDevice,
  onToggleMirror,
  onToggleSound,
  onSnap,
  onShuffle,
}: StageProps) {
  const isOn = camera === 'on';
  const hasError = camera === 'denied' || camera === 'error';
  const errorOverlay = hasError && errorDismissed === false;
  const requesting = camera === 'requesting';
  const waiting = requesting || switching;
  const faceLocked = isOn && !switching && trackerStatus === 'ready' && faceFound;

  let chipTone: 'live' | 'amber' | 'demo' = 'demo';
  let chipLabel = 'DEMO REEL';
  let statusText = 'Auto-playing looks';

  if (isOn) {
    chipTone = 'live';
    chipLabel = 'LIVE';
    if (switching) {
      statusText = 'Switching camera…';
    } else if (trackerStatus === 'loading' || trackerStatus === 'idle') {
      statusText = 'Starting face tracking…';
    } else if (trackerStatus === 'error') {
      statusText = 'Filters on · face tracking off';
    } else {
      statusText = faceFound ? 'Face locked' : 'Find your face in frame';
      if (filter.gestureHint) statusText = `${statusText} · ${filter.gestureHint}`;
    }
  } else if (requesting) {
    chipTone = 'amber';
    chipLabel = 'HOLD ON';
    statusText = 'Waiting for camera permission…';
  } else if (errorOverlay) {
    chipTone = 'amber';
    chipLabel = 'OFFLINE';
    statusText = camera === 'denied' ? 'Camera blocked' : 'Camera unavailable';
  } else if (hasError && errorDismissed) {
    statusText = 'Browsing in demo mode';
  } else if (reducedMotion) {
    statusText = 'Demo · browse with ← →';
  } else if (visibleCount < 2) {
    statusText = 'Only look in this category';
  }

  const selectedDevice = devices.some((d) => d.deviceId === deviceId)
    ? (deviceId as string)
    : devices[0]?.deviceId ?? '';

  const primaryAction = isOn ? (
    <div className="snap-actions">
      <button
        type="button"
        className="btn btn-primary btn-xl btn-block"
        onClick={(event) => {
          if (event.detail > 0) event.currentTarget.blur();
          onSnap();
        }}
      >
        <CameraIcon size={18} />
        Snap a photo
        {!compact && <kbd className="btn-kbd">Space</kbd>}
      </button>
    </div>
  ) : (
    <div className="demo-actions">
      <button
        type="button"
        className="btn btn-primary btn-xl btn-block"
        onClick={onEnableCamera}
        disabled={requesting}
      >
        {requesting ? <span className="spinner" aria-hidden="true" /> : <CameraIcon size={18} />}
        {requesting ? 'Waking the camera…' : hasError ? 'Try camera again' : 'Turn on camera'}
      </button>
    </div>
  );

  return (
    <section className="stage-card" aria-label="Camera preview">
      <div className={`viewport${compact ? ' viewport--tall' : ''}`}>
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="stage-canvas"
          role="img"
          aria-label={`${filter.name} filter preview`}
        />
        <video ref={videoRef} className="source-video" playsInline muted autoPlay aria-hidden="true" tabIndex={-1} />

        {isOn && (
          <div className="vf-corners" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        )}

        {flashKey > 0 && <span key={flashKey} className="stage-flash" aria-hidden="true" />}

        {waiting && (
          <div className="stage-waiting" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>{switching ? 'Switching camera…' : 'Waiting for camera permission…'}</span>
          </div>
        )}
      </div>

      <div className="stage-strip">
        <div className="strip-status">
          <span className={`status-chip status-chip--${chipTone}`}>
            <span className="status-dot" aria-hidden="true" />
            {chipLabel}
          </span>
          <span className="strip-text" role="status" aria-live="polite" aria-atomic="true">
            {statusText}
          </span>
        </div>
        <div className="strip-right">
          <span key={filter.id} className="now-name">
            {filter.name}
          </span>
          <span className="strip-look" aria-label={`Look ${filterNumber} of ${totalFilters}`}>
            LOOK {String(filterNumber).padStart(2, '0')}/{String(totalFilters).padStart(2, '0')}
          </span>
          <span className="strip-cat">{filter.categoryLabel}</span>
        </div>
        {demoDueAt !== null && (
          <div className="demo-progress" key={demoDueAt} aria-hidden="true">
            <i style={{ animationDuration: `${Math.max(120, demoDueMs)}ms` } as CSSProperties} />
          </div>
        )}
      </div>

      <div className="stage-console" inert={errorOverlay}>
        <div className="console-left">
          {isOn && (
            <>
              {faceLocked && <span className="track-ok" title="Face locked" aria-hidden="true" />}
              <button
                type="button"
                className="btn btn-soft btn-sm console-stop"
                onClick={onDisableCamera}
                aria-label="Stop camera"
                title="Stop the camera and go back to the demo"
              >
                <CameraOffIcon size={16} />
                <span className="console-label">Stop camera</span>
              </button>
            </>
          )}
          {!isOn && devices.length > 1 && (
            <label className="device-pick">
              <span className="sr-only">Camera device</span>
              <select
                value={selectedDevice}
                onChange={(event) => onSelectDevice(event.target.value)}
                disabled={switching || requesting}
              >
                {devices.map((device, index) => (
                  <option key={device.deviceId || `camera-${index}`} value={device.deviceId}>
                    {device.label || `Camera ${index + 1}`}
                  </option>
                ))}
              </select>
              <ChevronDownIcon size={14} />
            </label>
          )}
          <button
            type="button"
            className="console-toggle shuffle-btn"
            aria-keyshortcuts="R"
            aria-label="Shuffle a look"
            title="Shuffle a look (R)"
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur();
              onShuffle();
            }}
          >
            <ShuffleIcon size={16} />
            <span className="console-toggle-label">Shuffle</span>
            {!compact && <kbd className="console-kbd">R</kbd>}
          </button>
        </div>

        <div className="console-center panel-actions">{primaryAction}</div>

        <div className="console-right">
          <button
            type="button"
            className={`console-toggle${mirror ? ' is-on' : ''}`}
            aria-pressed={mirror}
            aria-keyshortcuts="M"
            aria-label="Mirror"
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur();
              onToggleMirror();
            }}
            title="Mirror the feed (M)"
          >
            <MirrorIcon size={16} />
            <span className="console-toggle-label">Mirror</span>
          </button>
          <button
            type="button"
            className={`console-toggle${soundOn ? ' is-on' : ''}`}
            aria-pressed={soundOn}
            aria-label="Sound"
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur();
              onToggleSound();
            }}
            title="Shutter sound"
          >
            {soundOn ? <VolumeIcon size={16} /> : <VolumeOffIcon size={16} />}
            <span className="console-toggle-label">Sound</span>
          </button>
        </div>
      </div>

      {errorOverlay && (
        <div className="stage-error" role="alert">
          <div className="error-card">
            <p className="error-eyebrow">CAMERA OFFLINE</p>
            <h2>{camera === 'denied' ? 'The camera is blocked.' : 'No camera in reach.'}</h2>
            <p className="error-copy">{cameraMessage || 'Give it another go, or keep browsing the demo looks.'}</p>
            <div className="error-actions">
              <button type="button" className="btn btn-primary" onClick={onEnableCamera} autoFocus>
                <RefreshIcon size={17} />
                Try again
              </button>
              <button type="button" className="btn btn-ghost" onClick={onDismissError}>
                Browse demo looks
              </button>
            </div>
            <p className="error-fine">
              <LockIcon size={13} />
              Your camera stays off unless you ask.
            </p>
          </div>
        </div>
      )}
      </section>
  );
}
