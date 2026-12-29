import { useEffect, useRef } from 'react';
import { CloseIcon, LockIcon, MugMark } from './icons';

export function InfoModal({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-title">
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close info">
          <CloseIcon size={20} />
        </button>

        <div className="info-head">
          <span className="info-mark" aria-hidden="true">
            <MugMark size={28} />
          </span>
          <div>
            <p className="eyebrow">The fine print</p>
            <h2 id="info-title">
              Your face stays <em>yours.</em>
            </h2>
          </div>
        </div>

        <p className="info-lead">
          MUG is a tiny camera studio that runs entirely in this browser tab. The camera feed, the face
          tracking and every photo you snap stay on your device — there is no server behind the curtain.
        </p>

        <div className="info-grid">
          <article className="info-card info-card--lime">
            <span className="info-num">01</span>
            <h3>Nothing is uploaded.</h3>
            <p>
              No servers, no accounts, no analytics. The face-tracking model ships with the site and runs
              locally, so your camera feed never leaves this tab.
            </p>
          </article>
          <article className="info-card info-card--pink">
            <span className="info-num">02</span>
            <h3>Your roll lives in memory.</h3>
            <p>
              Snaps hang around until you close or refresh the tab. Download the keepers, delete the rest —
              your roll is yours to curate.
            </p>
          </article>
          <article className="info-card info-card--sky">
            <span className="info-num">03</span>
            <h3>You’re in charge.</h3>
            <p>
              Camera access is optional and only switches on when you ask. Hit “Stop camera” any time to go
              back to the demo reel.
            </p>
          </article>
        </div>

        <div className="info-shortcuts">
          <h3 className="eyebrow">Keyboard shortcuts</h3>
          <ul>
            <li>
              <kbd>Space</kbd>
              <span>Snap a photo (or start the camera)</span>
            </li>
            <li>
              <span className="kbd-pair">
                <kbd>←</kbd>
                <kbd>→</kbd>
              </span>
              <span>Change look</span>
            </li>
            <li>
              <kbd>M</kbd>
              <span>Mirror the feed</span>
            </li>
            <li>
              <kbd>R</kbd>
              <span>Shuffle a look</span>
            </li>
            <li>
              <kbd>Esc</kbd>
              <span>Close dialogs</span>
            </li>
          </ul>
        </div>

        <p className="info-fine">
          Built with Canvas 2D and MediaPipe Face Landmarker (Apache-2.0). Type set in Bricolage Grotesque,
          Instrument Serif and DM Mono. Best with one face, decent front lighting, and a little bit of
          attitude.
        </p>

        <div className="info-footer">
          <span className="info-badge">
            <LockIcon size={15} />
            On-device, always
          </span>
          <button type="button" className="btn btn-ink" onClick={onClose}>
            Got it — let’s play
          </button>
        </div>
      </div>
    </div>
  );
}
