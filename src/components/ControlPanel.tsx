import type { CSSProperties } from 'react';
import type { FilterDef, Shot } from '../types';
import type { CameraState } from '../hooks/useStudio';
import { CameraIcon, LockIcon, ShuffleIcon } from './icons';

interface ControlPanelProps {
  compact: boolean;
  filter: FilterDef;
  filterIndex: number;
  totalFilters: number;
  amount: number;
  onAmountChange: (value: number) => void;
  camera: CameraState;
  errorDismissed: boolean;
  shots: Shot[];
  onEnableCamera: () => void;
  onSnap: () => void;
  onShuffle: () => void;
  onOpenShot: (id: string) => void;
  onOpenInfo: () => void;
}

export function ControlPanel({
  compact,
  filter,
  filterIndex,
  totalFilters,
  amount,
  onAmountChange,
  camera,
  errorDismissed,
  shots,
  onEnableCamera,
  onSnap,
  onShuffle,
  onOpenShot,
  onOpenInfo,
}: ControlPanelProps) {
  const isOn = camera === 'on';
  const requesting = camera === 'requesting';
  const hasError = camera === 'denied' || camera === 'error';
  const errorOpen = hasError && !errorDismissed;
  const showDemoIntro = !isOn && !requesting && !errorOpen;

  return (
    <div className="panel-card">
      {!compact && showDemoIntro && (
        <div className="demo-intro">
          <p className="mono-eyebrow">DEMO REEL — NO CAMERA NEEDED</p>
          <p className="demo-title">
            Your face, <em>thirteen ways.</em>
          </p>
          <p className="demo-copy">
            A camera studio that runs entirely in this tab. Let the demo reel play, or turn on your camera to
            try the looks live.
          </p>
        </div>
      )}

      <div className="now-playing">
        <div className="now-head">
          <span className="now-label">NOW PLAYING</span>
          <span className="now-meta">
            {String(filterIndex + 1).padStart(2, '0')}/{String(totalFilters).padStart(2, '0')} ·{' '}
            {filter.categoryLabel}
          </span>
        </div>
        <h2 key={filter.id} className="now-name">
          {filter.name}
        </h2>
        <p className="now-desc">{filter.description}</p>
        <ul className="tag-list" aria-label="Tags">
          {filter.tags.map((tag) => (
            <li key={tag}>{tag.replace(/\s+/g, ' ')}</li>
          ))}
        </ul>
      </div>

      <div className="intensity">
        <div className="intensity-head">
          <label htmlFor="intensity" className="mono-label">
            INTENSITY
          </label>
          <output htmlFor="intensity" className="intensity-value">
            {amount}%
          </output>
        </div>
        <input
          id="intensity"
          className="range"
          type="range"
          min={0}
          max={100}
          step={1}
          value={amount}
          onChange={(event) => onAmountChange(Number(event.target.value))}
          style={{ '--fill': `${amount}%` } as CSSProperties}
        />
        <div className="intensity-scale" aria-hidden="true">
          <span>SUBTLE</span>
          <span>FULL STRENGTH</span>
        </div>
      </div>

      <div className="panel-actions">
        {isOn ? (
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
              <kbd className="btn-kbd">Space</kbd>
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
        )}
        <button
          type="button"
          className="btn btn-outline btn-lg btn-block shuffle-btn"
          onClick={(event) => {
            if (event.detail > 0) event.currentTarget.blur();
            onShuffle();
          }}
        >
          <ShuffleIcon size={17} />
          Shuffle a look
          <kbd className="btn-kbd btn-kbd--outline">R</kbd>
        </button>
        <p className="panel-hint">{isOn ? 'Snaps land in your roll.' : 'The demo reel advances on its own.'}</p>
      </div>

      <div className="panel-divider" aria-hidden="true" />

      <div className="roll">
        <div className="roll-head">
          <span className="roll-label">YOUR ROLL</span>
          <span className="roll-count">
            {shots.length === 0 ? 'empty' : `${shots.length} ${shots.length === 1 ? 'shot' : 'shots'}`}
          </span>
        </div>

        {shots.length === 0 ? (
          <div className="roll-empty">
            <span className="roll-empty-tag">EMPTY</span>
            <p className="roll-empty-title">No shots yet.</p>
            <p className="roll-empty-copy">
              {isOn ? 'Hit Space or Snap a photo.' : 'Turn on the camera to start your roll.'}
            </p>
          </div>
        ) : (
          <ul className="roll-grid">
            {shots.map((shot, index) => (
              <li key={shot.id}>
                <button
                  type="button"
                  className={`roll-shot${index === 0 ? ' is-new' : ''}`}
                  onClick={() => onOpenShot(shot.id)}
                  aria-label={`Open shot: ${shot.filterName}`}
                >
                  <img src={shot.url} alt="" draggable={false} />
                  {index === 0 && <span className="roll-new">New</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="privacy-note">
        <LockIcon size={14} />
        <p>
          Photos live in this tab only.{' '}
          <button
            type="button"
            className="link-btn"
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur();
              onOpenInfo();
            }}
          >
            How it works
          </button>
        </p>
      </div>
    </div>
  );
}
