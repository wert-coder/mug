import type { CSSProperties } from 'react';
import type { FilterDef, Shot } from '../types';
import type { CameraState } from '../hooks/useStudio';
import { CameraIcon, LockIcon, ShuffleIcon, SparkleIcon } from './icons';

interface ControlPanelProps {
  filter: FilterDef;
  amount: number;
  onAmountChange: (value: number) => void;
  camera: CameraState;
  shots: Shot[];
  onEnableCamera: () => void;
  onSnap: () => void;
  onShuffle: () => void;
  onOpenShot: (id: string) => void;
  onOpenInfo: () => void;
}

export function ControlPanel({
  filter,
  amount,
  onAmountChange,
  camera,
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

  return (
    <div className="panel-card">
      <div className="now-playing">
        <div className="now-head">
          <span className="eyebrow">Now playing</span>
          <span
            className="now-cat"
            style={{ backgroundColor: filter.swatch.bg, color: filter.swatch.ink }}
          >
            <span className="now-cat-dot" style={{ backgroundColor: filter.swatch.accent }} aria-hidden="true" />
            {filter.categoryLabel}
          </span>
        </div>
        <h2 key={filter.id} className="now-name">
          {filter.name}
        </h2>
        <p className="now-desc">{filter.description}</p>
        <ul className="tag-list" aria-label="Vibe tags">
          {filter.tags.map((tag) => (
            <li key={tag}>#{tag.replace(/\s+/g, '')}</li>
          ))}
        </ul>
      </div>

      <div className="intensity">
        <div className="intensity-head">
          <label htmlFor="intensity">Intensity</label>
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
          <span>subtle</span>
          <span>full drama</span>
        </div>
      </div>

      <div className="panel-actions">
        {isOn ? (
          <button
            type="button"
            className="btn btn-primary btn-xl btn-block"
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur();
              onSnap();
            }}
          >
            <CameraIcon size={22} />
            Snap a photo
            <kbd className="btn-kbd">Space</kbd>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-xl btn-block"
            onClick={onEnableCamera}
            disabled={requesting}
          >
            {requesting ? <span className="spinner" aria-hidden="true" /> : <CameraIcon size={22} />}
            {requesting ? 'Waking the camera…' : hasError ? 'Try camera again' : 'Turn on camera'}
          </button>
        )}
        <button
          type="button"
          className="btn btn-lime btn-lg btn-block"
          onClick={(event) => {
            if (event.detail > 0) event.currentTarget.blur();
            onShuffle();
          }}
        >
          <ShuffleIcon size={19} />
          Shuffle a look
          <kbd className="btn-kbd btn-kbd--ink">R</kbd>
        </button>
        <p className="panel-hint">
          {isOn
            ? 'Snaps land in your roll below — download the keepers.'
            : 'The demo rolls on its own. Go live whenever you’re ready.'}
        </p>
      </div>

      <div className="roll">
        <div className="roll-head">
          <span className="eyebrow">Your roll</span>
          <span className="roll-count">
            {shots.length === 0 ? 'Empty' : `${shots.length} ${shots.length === 1 ? 'shot' : 'shots'}`}
          </span>
        </div>

        {shots.length === 0 ? (
          <div className="roll-empty">
            <div className="roll-empty-art" aria-hidden="true">
              <span className="mini-print mini-print--a" />
              <span className="mini-print mini-print--b" />
              <span className="mini-print mini-print--c" />
              <SparkleIcon size={22} />
            </div>
            <p className="roll-empty-title">No shots yet.</p>
            <p className="roll-empty-copy">
              {isOn ? 'Strike a pose and hit “Snap a photo”.' : 'Turn on the camera to start your roll.'}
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
        <span className="privacy-icon" aria-hidden="true">
          <LockIcon size={17} />
        </span>
        <p>
          <strong>100% on-device.</strong> Your camera feed and photos never leave this browser.{' '}
          <button type="button" className="link-btn" onClick={onOpenInfo}>
            Read the fine print
          </button>
        </p>
      </div>
    </div>
  );
}
