import { useRef } from 'react';
import { useDialog } from '../hooks/useDialog';
import { FILTERS } from '../lib/filters';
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
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close about">
          <CloseIcon size={16} />
        </button>

        <div className="info-scroll">
          <div className="info-head">
            <span className="info-mark" aria-hidden="true">
              <MugMark size={17} />
            </span>
            <div>
              <p className="mono-eyebrow">ABOUT MUG</p>
              <h2 id="info-title">
                A small studio in your <em>tab.</em>
              </h2>
            </div>
          </div>

          <p className="info-lead">
            MUG is a camera studio that runs entirely in this browser tab. Turn on the camera and shoot with
            seventeen looks — three even react to your smile, open mouth or raised palm — or let the demo reel
            play first. The camera feed, the tracking and every photo you snap stay on your device — there is no
            server behind the curtain.
          </p>

          <div className="info-points">
            <article className="info-point">
              <span className="info-num">01</span>
              <div>
                <h3>Nothing is uploaded.</h3>
                <p>
                  No servers, no accounts, no analytics. The tracking models ship with the site and run locally,
                  so your camera feed never leaves this tab. Some looks read a smile, an open mouth or a raised
                  hand — all on-device.
                </p>
              </div>
            </article>
            <article className="info-point">
              <span className="info-num">02</span>
              <div>
                <h3>Your roll lives in memory.</h3>
                <p>
                  Snaps stay in this tab until you close or refresh it. Turn them into postcards to send, download
                  the keepers, delete the rest.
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

          <section className="look-guide" aria-labelledby="look-guide-title">
            <div className="look-guide-head">
              <h3 id="look-guide-title" className="mono-eyebrow">
                THE LOOKS
              </h3>
              <span className="look-guide-count">{FILTERS.length} looks · 6 moods</span>
            </div>
            <ol className="look-guide-list">
              {FILTERS.map((filter, index) => (
                <li key={filter.id} className="look-guide-item">
                  <span className="look-guide-num">{String(index + 1).padStart(2, '0')}</span>
                  <div className="look-guide-body">
                    <h4 className="look-guide-name">
                      {filter.name}
                      <span className="look-guide-cat">{filter.categoryLabel}</span>
                    </h4>
                    <p>{filter.description}</p>
                    <p className="look-guide-tags">{filter.tags.map((tag) => tag.replace(/\s+/g, ' ')).join(' · ')}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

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
                <span>Change look · browse photos</span>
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
            Built with Canvas 2D and MediaPipe Face + Hand Landmarker (Apache-2.0). Type set in Bricolage
            Grotesque, Instrument Serif and DM Mono. Best with one face, decent front lighting, and a little
            patience.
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
