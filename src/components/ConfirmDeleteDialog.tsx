import { useRef } from 'react';
import { useDialog } from '../hooks/useDialog';
import { TrashIcon } from './icons';

interface ConfirmDeleteDialogProps {
  filterName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Explicit confirmation step for photo deletion. Mounted as a sibling of the
 * photo dialog so it can take focus and mark the viewer beneath it inert while
 * it is open. Focus starts on the safe action ("Keep photo").
 */
export function ConfirmDeleteDialog({ filterName, onCancel, onConfirm }: ConfirmDeleteDialogProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  useDialog(cardRef, keepRef);

  return (
    <div
      className="confirm-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        // Keep focus where it is so useDialog can hand it back to the opener cleanly.
        event.preventDefault();
        onCancel();
      }}
    >
      <div
        ref={cardRef}
        className="confirm-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
      >
        <span className="confirm-icon" aria-hidden="true">
          <TrashIcon size={22} />
        </span>
        <h2 id="confirm-title" className="confirm-title">
          Delete this photo?
        </h2>
        <p id="confirm-body" className="confirm-body">
          The {filterName} shot will be removed from your roll for good. This can’t be undone.
        </p>
        <div className="confirm-actions">
          <button ref={keepRef} type="button" className="btn btn-soft" onClick={onCancel}>
            Keep photo
          </button>
          <button type="button" className="btn btn-danger-solid" onClick={onConfirm}>
            <TrashIcon size={16} />
            Delete photo
          </button>
        </div>
      </div>
    </div>
  );
}
