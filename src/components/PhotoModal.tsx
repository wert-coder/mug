import { useRef } from 'react';
import type { Shot } from '../types';
import { useDialog } from '../hooks/useDialog';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  DownloadIcon,
  ShareIcon,
  TrashIcon,
} from './icons';

interface PhotoModalProps {
  shot: Shot;
  /** Zero-based position in the roll (newest first). */
  index: number;
  total: number;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
  onDownload: (shot: Shot) => void;
  onShare: (shot: Shot) => void;
  /** Requests deletion; the app asks for explicit confirmation before deleting. */
  onDelete: (id: string) => void;
}

export function PhotoModal({
  shot,
  index,
  total,
  onStep,
  onClose,
  onDownload,
  onShare,
  onDelete,
}: PhotoModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialog(dialogRef, closeRef);

  const taken = new Date(shot.createdAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const multiple = total > 1;

  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="photo-modal"
        role="dialog"
        aria-modal="true"
        aria-label={
          multiple
            ? `Photo ${index + 1} of ${total} with the ${shot.filterName} filter`
            : `Photo with the ${shot.filterName} filter`
        }
      >
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close photo">
          <CloseIcon size={16} />
        </button>
        <div className="photo-frame">
          <img
            key={shot.id}
            src={shot.url}
            alt={`Snapshot with the ${shot.filterName} filter applied`}
            draggable={false}
          />
          {multiple && (
            <>
              <button
                type="button"
                className="photo-nav photo-nav--prev"
                aria-label="Previous photo"
                title="Previous photo (←)"
                onClick={() => onStep(-1)}
              >
                <ChevronLeftIcon size={18} />
              </button>
              <button
                type="button"
                className="photo-nav photo-nav--next"
                aria-label="Next photo"
                title="Next photo (→)"
                onClick={() => onStep(1)}
              >
                <ChevronRightIcon size={18} />
              </button>
            </>
          )}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {multiple ? `Photo ${index + 1} of ${total}: ${shot.filterName}` : `Photo: ${shot.filterName}`}
        </p>
        <div className="photo-meta">
          <div className="photo-info">
            <p className="photo-eyebrow">
              <span>From your roll</span>
              {multiple && (
                <span className="photo-count">
                  {index + 1} / {total}
                </span>
              )}
            </p>
            <h2>{shot.filterName}</h2>
            <p className="photo-sub">
              {taken} · {shot.width} × {shot.height}
            </p>
          </div>
          <div className="photo-actions">
            <button type="button" className="btn btn-ghost btn-sm btn-danger" onClick={() => onDelete(shot.id)}>
              <TrashIcon size={16} />
              Delete
            </button>
            <button type="button" className="btn btn-soft btn-sm photo-download" onClick={() => onDownload(shot)}>
              <DownloadIcon size={16} />
              Download
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm photo-share"
              aria-haspopup="dialog"
              onClick={() => onShare(shot)}
            >
              <ShareIcon size={16} />
              Share
            </button>
          </div>
        </div>
        <div className="photo-foot">
          <p className="photo-cue">
            {multiple ? (
              <>
                <span className="photo-keys" aria-hidden="true">
                  <kbd className="kbd">←</kbd>
                  <kbd className="kbd">→</kbd>
                </span>
                <span>Browse roll</span>
              </>
            ) : (
              <span>One photo in the roll</span>
            )}
          </p>
          <p className="photo-cue">
            <span className="photo-keys" aria-hidden="true">
              <kbd className="kbd">Esc</kbd>
            </span>
            <span>Close</span>
          </p>
        </div>
      </div>
    </div>
  );
}
