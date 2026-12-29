import type { RefObject } from 'react';
import type { FilterDef, TrackerStatus } from '../types';
import type { CameraState } from '../hooks/useStudio';
import {
  CameraIcon,
  CameraOffIcon,
  ChevronDownIcon,
  LockIcon,
  MirrorIcon,
  RefreshIcon,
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
  onEnableCamera: () => void;
  onDisableCamera: () => void;
  onDismissError: () => void;
  onSelectDevice: (id: string) => void;
  onToggleMirror: () => void;
  onToggleSound: () => void;
}

function Squiggle() {
  return (
    <svg className="squiggle" viewBox="0 0 150 12" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M3 8.5c12-7 22 4 35-1.5s21 5 34-1 22 4 34-1.5 20 4 41-2"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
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
  onEnableCamera,
  onDisableCamera,
  onDismissError,
  onSelectDevice,
  onToggleMirror,
  onToggleSound,
}: StageProps) {
  const isOn = camera === 'on';
  const hasError = camera === 'denied' || camera === 'error';
  const errorOverlay = hasError && !errorDismissed;
  const requesting = camera === 'requesting';
  const waiting = requesting || switching;
  const showDemoCard = !isOn && !errorOverlay && !requesting;

  let chipTone: 'live' | 'amber' | 'cool' = 'cool';
  let chipLabel = 'DEMO REEL';
  let statusText = 'Auto-playing looks';

  if (isOn) {
    chipTone = 'live';
    chipLabel = 'LIVE';
    if (trackerStatus === 'loading' || trackerStatus === 'idle') {
      statusText = 'Waking face tracker…';
    } else if (trackerStatus === 'error') {
      chipTone = 'amber';
      statusText = 'Filters on · face tracker offline';
    } else {
      statusText = faceFound ? 'Face locked' : 'Find your face in frame';
    }
  } else if (requesting) {
    chipTone = 'amber';
    chipLabel = 'HOLD ON';
    statusText = 'Waiting for camera permission…';
  } else if (errorOverlay) {
    chipTone = 'amber';
    chipLabel = 'OFFLINE';
    statusText = camera === 'denied' ? 'Camera blocked' : 'Camera unavailable';
  } else if (hasError) {
    chipTone = 'cool';
    chipLabel = 'DEMO REEL';
    statusText = 'Browsing without camera';
  } else {
    chipTone = 'cool';
    chipLabel = 'DEMO REEL';
    statusText = compact ? 'Live preview · auto-playing' : 'Auto-playing looks';
  }

  const selectedDevice = devices.some((d) => d.deviceId === deviceId)
    ? (deviceId as string)
    : devices[0]?.deviceId ?? '';

  return (
    <section className="stage-card" aria-label="Camera preview">
      <div className="stage-strip">
        <div className="strip-status">
          <span className={`status-chip status-chip--${chipTone}`}>
            <span className="status-dot" aria-hidden="true" />
            {chipLabel}
          </span>
          <span className="strip-text">{statusText}</span>
        </div>
        <div className="strip-right">
          <span className="strip-look">
            LOOK {String(filterNumber).padStart(2, '0')}
            <span className="strip-slash">/</span>
            {String(totalFilters).padStart(2, '0')}
          </span>
          <span className="strip-cat">{filter.categoryLabel}</span>
        </div>
      </div>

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

        {showDemoCard && !compact && (
          <div className="demo-card">
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Live demo · no camera needed
            </p>
            <h1 className="demo-title">
              <span>Your face.</span>
              <span>But make it a</span>
              <span className="demo-title-em">
                <em>whole vibe.</em>
                <Squiggle />
              </span>
            </h1>
            <p className="demo-copy">
              Face-tracked filters, drawn live in your browser. Hit the button and play.
            </p>
            <div className="demo-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={onEnableCamera}>
                <CameraIcon size={20} />
                Turn on camera
              </button>
            </div>
            <p className="demo-fine">
              <LockIcon size={14} />
              Nothing is uploaded — ever.
            </p>
          </div>
        )}

        {waiting && (
          <div className="stage-waiting" role="status">
            <span className="spinner" aria-hidden="true" />
            {switching ? 'Switching camera…' : 'Waiting for camera permission…'}
          </div>
        )}

        {errorOverlay && (
          <div className="stage-error" role="alert">
            <div className="error-card">
              <span className="error-icon" aria-hidden="true">
                <CameraOffIcon size={26} />
              </span>
              <p className="eyebrow">Camera shy?</p>
              <h2>{camera === 'denied' ? 'Camera access is blocked' : 'We couldn’t reach a camera'}</h2>
              <p className="error-copy">{cameraMessage || 'Give it another go — the demo looks are still here.'}</p>
              <div className="error-actions">
                <button type="button" className="btn btn-primary" onClick={onEnableCamera}>
                  <RefreshIcon size={18} />
                  Try again
                </button>
                <button type="button" className="btn btn-ghost" onClick={onDismissError}>
                  Browse demo looks
                </button>
              </div>
              <p className="error-fine">
                <LockIcon size={14} />
                Your camera stays off unless you say so.
              </p>
            </div>
          </div>
        )}
      </div>

      {compact && showDemoCard && (
        <div className="mobile-cta">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Live demo · no camera needed
          </p>
          <h1 className="mobile-title">
            Your face. But make it a <em>whole vibe.</em>
          </h1>
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={onEnableCamera}>
            {hasError ? <RefreshIcon size={19} /> : <CameraIcon size={20} />}
            {hasError ? 'Try camera again' : 'Turn on camera'}
          </button>
          <p className="mobile-note">
            <LockIcon size={13} />
            Nothing leaves this device
          </p>
        </div>
      )}

      <div className="stage-console">
        <div className="console-left">
          {isOn ? (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={onDisableCamera}
              title="Stop the camera and go back to the demo"
            >
              <CameraOffIcon size={18} />
              Stop camera
            </button>
          ) : (
            !(compact && showDemoCard) && (
              <button
                type="button"
                className="btn btn-ink btn-sm"
                onClick={onEnableCamera}
                disabled={requesting}
                title="Start your camera"
              >
                {requesting ? <span className="spinner spinner--ink" aria-hidden="true" /> : <CameraIcon size={18} />}
                {requesting ? 'Starting camera…' : hasError ? 'Retry camera' : 'Turn on camera'}
              </button>
            )
          )}

          {devices.length > 1 && (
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
              <ChevronDownIcon size={15} />
            </label>
          )}
        </div>

        <div className="console-right">
          <button
            type="button"
            className={`console-toggle${mirror ? ' is-on' : ''}`}
            aria-pressed={mirror}
            onClick={onToggleMirror}
            title="Mirror the camera (M)"
          >
            <MirrorIcon size={18} />
            <span className="console-toggle-label">Mirror</span>
          </button>
          <button
            type="button"
            className={`console-toggle${soundOn ? ' is-on' : ''}`}
            aria-pressed={soundOn}
            onClick={onToggleSound}
            title="Shutter sound"
          >
            {soundOn ? <VolumeIcon size={18} /> : <VolumeOffIcon size={18} />}
            <span className="console-toggle-label">Sound</span>
          </button>
        </div>
      </div>
    </section>
  );
}
