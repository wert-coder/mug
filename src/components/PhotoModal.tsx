import { useEffect, useRef } from 'react';
import type { Shot } from '../types';
import { CloseIcon, DownloadIcon, TrashIcon } from './icons';

interface PhotoModalProps {
  shot: Shot;
  onClose: () => void;
  onDownload: (shot: Shot) => void;
  onDelete: (id: string) => void;
}

export function PhotoModal({ shot, onClose, onDownload, onDelete }: PhotoModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, [shot.id]);

  const taken = new Date(shot.createdAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="photo-modal" role="dialog" aria-modal="true" aria-label={`Photo with the ${shot.filterName} filter`}>
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close photo">
          <CloseIcon size={20} />
        </button>
        <div className="photo-frame">
          <img src={shot.url} alt={`Snapshot with the ${shot.filterName} filter applied`} draggable={false} />
        </div>
        <div className="photo-meta">
          <div className="photo-info">
            <p className="eyebrow">From your roll</p>
            <h2>{shot.filterName}</h2>
            <p className="photo-sub">
              {taken} · {shot.width} × {shot.height}
            </p>
          </div>
          <div className="photo-actions">
            <button type="button" className="btn btn-ghost btn-sm btn-danger" onClick={() => onDelete(shot.id)}>
              <TrashIcon size={17} />
              Delete
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onDownload(shot)}>
              <DownloadIcon size={17} />
              Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
