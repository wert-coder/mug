import { useRef } from 'react';
import { useDialog } from '../hooks/useDialog';
import { CloseIcon, LockIcon, MugMark } from './icons';

export function InfoModal({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialog(dialogRef, closeRef);

  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} className="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-title">
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close info">
          <CloseIcon size={16} />
        </button>

        <div className="info-scroll">
          <div className="info-head">
            <span className="info-mark" aria-hidden="true">
              <MugMark size={17} />
            </span>
            <div>
              <p className="mono-eyebrow">THE FINE PRINT</p>
              <h2 id="info-title">
                Your face stays <em>yours.</em>
              </h2>
            </div>
          </div>

          <p className="info-lead">
            MUG is a small camera studio that runs entirely in this browser tab. The camera feed, the face
            tracking and every photo you snap stay on your device — there is no server behind the curtain.
          </p>

          <div className="info-points">
            <article className="info-point">
              <span className="info-num">01</span>
              <div>
                <h3>Nothing is uploaded.</h3>
                <p>
                  No servers, no accounts, no analytics. The face-tracking model ships with the site and runs
                  locally, so your camera feed never leaves this tab.
                </p>
              </div>
            </article>
            <article className="info-point">
              <span className="info-num">02</span>
              <div>
                <h3>Your roll lives in memory.</h3>
                <p>
                  Snaps stay in this tab until you close or refresh it. Download the keepers, delete the rest.
                </p>
              </div>
            </article>
            <article className="info-point">
              <span className="info-num">03</span>
              <div>
                <h3>You’re in charge.</h3>
                <p>
                  Camera access is optional and only switches on when you ask. Stop the camera any time to
                  return to the demo reel.
                </p>
              </div>
            </article>
          </div>

          <div className="info-shortcuts">
            <h3 className="mono-eyebrow">KEYBOARD SHORTCUTS</h3>
            <ul>
              <li>
                <span className="info-keys">
                  <kbd className="kbd">Space</kbd>
                </span>
                <span>Snap / start camera</span>
              </li>
              <li>
                <span className="info-keys">
                  <kbd className="kbd">←</kbd>
                  <kbd className="kbd">→</kbd>
                </span>
                <span>Change look</span>
              </li>
              <li>
                <span className="info-keys">
                  <kbd className="kbd">M</kbd>
                </span>
                <span>Mirror the feed</span>
              </li>
              <li>
                <span className="info-keys">
                  <kbd className="kbd">R</kbd>
                </span>
                <span>Shuffle a look</span>
              </li>
              <li>
                <span className="info-keys">
                  <kbd className="kbd">?</kbd>
                </span>
                <span>This panel</span>
              </li>
              <li>
                <span className="info-keys">
                  <kbd className="kbd">Esc</kbd>
                </span>
                <span>Close dialogs</span>
              </li>
            </ul>
          </div>

          <p className="info-fine">
            Built with Canvas 2D and MediaPipe Face Landmarker (Apache-2.0). Type set in Bricolage Grotesque,
            Instrument Serif and DM Mono. Best with one face, decent front lighting, and a little patience.
          </p>

          <div className="info-footer">
            <span className="info-badge">
              <LockIcon size={13} />
              ON-DEVICE, ALWAYS
            </span>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Back to the studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
