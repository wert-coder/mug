import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { useDialog } from '../hooks/useDialog';
import { FILTERS } from '../lib/filters';
import {
  CAPTION_MAX,
  CARD_H,
  CARD_W,
  DEFAULT_CAPTION,
  drawCard,
  formatCardDate,
  formatCardSerial,
} from '../lib/postcard';
import type { ShareStyle } from '../lib/postcard';
import {
  STAMP_GOAL,
  canvasToBlob,
  copyPngToClipboard,
  extensionForType,
  imageToPngBlob,
  loadShotImage,
  makeImageFile,
  nextCaption,
  passportTitle,
  readSentCount,
  shareFile,
  triggerDownload,
  writeSentCount,
} from '../lib/share';
import type { Shot } from '../types';
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon, ShareIcon, SparkleIcon } from './icons';

interface ShareModalProps {
  shot: Shot;
  onClose: () => void;
  onNotice: (message: string, dwell?: number) => void;
}

interface StyleOption {
  id: ShareStyle;
  name: string;
  sub: string;
  sendLabel: string;
  noun: string;
}

const STYLE_OPTIONS: StyleOption[] = [
  { id: 'postcard', name: 'Postcard', sub: 'Classic', sendLabel: 'Share postcard', noun: 'Postcard' },
  { id: 'polaroid', name: 'Polaroid', sub: 'Instant', sendLabel: 'Share polaroid', noun: 'Polaroid' },
  { id: 'showbill', name: 'Showbill', sub: 'Poster', sendLabel: 'Share showbill', noun: 'Showbill' },
  { id: 'snap', name: 'Just snap', sub: 'Original', sendLabel: 'Share photo', noun: 'Photo' },
];

const FALLBACK_SWATCH = { bg: '#FF8763', accent: '#FFA085', ink: '#2A110A' };

interface ConfettiPiece {
  dx: number;
  dy: number;
  rot: number;
  color: string;
  delay: number;
}

const CONFETTI: ConfettiPiece[] = [
  { dx: -98, dy: -128, rot: -130, color: '#FF8763', delay: 0 },
  { dx: 114, dy: -150, rot: 160, color: '#FFD3A8', delay: 20 },
  { dx: -152, dy: -62, rot: 95, color: '#FFA085', delay: 10 },
  { dx: 158, dy: -56, rot: -145, color: '#D9B8FF', delay: 35 },
  { dx: -62, dy: -170, rot: 210, color: '#F6E7D8', delay: 45 },
  { dx: 74, dy: -180, rot: -90, color: '#FF8763', delay: 15 },
  { dx: -178, dy: -8, rot: 180, color: '#B6E3D4', delay: 55 },
  { dx: 182, dy: 8, rot: 80, color: '#FF9D8A', delay: 25 },
  { dx: -124, dy: 56, rot: -200, color: '#FFD3A8', delay: 65 },
  { dx: 134, dy: 68, rot: 125, color: '#D9B8FF', delay: 40 },
  { dx: -36, dy: -112, rot: 75, color: '#F6E7D8', delay: 70 },
  { dx: 42, dy: -110, rot: -110, color: '#FF8763', delay: 30 },
  { dx: -86, dy: -92, rot: 165, color: '#D9B8FF', delay: 80 },
  { dx: 96, dy: -98, rot: -65, color: '#B6E3D4', delay: 50 },
];

function confettiStyle(piece: ConfettiPiece): CSSProperties {
  return {
    '--dx': `${piece.dx}px`,
    '--dy': `${piece.dy}px`,
    '--rot': `${piece.rot}deg`,
    '--c': piece.color,
    '--delay': `${piece.delay}ms`,
  } as CSSProperties;
}

type StampLabel = 'SENT' | 'COPIED' | 'SAVED';

/**
 * "Postcard Studio": compose a shareable card around the snap, then send the
 * actual picture via the system share sheet, clipboard, or a download.
 */
export function ShareModal({ shot, onClose, onNotice }: ShareModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialog(modalRef, closeRef);

  const [mode, setMode] = useState<ShareStyle>('postcard');
  const [caption, setCaption] = useState('');
  const [sentCount, setSentCount] = useState(readSentCount);
  const [busy, setBusy] = useState<null | 'share' | 'copy' | 'save'>(null);
  const [celebration, setCelebration] = useState<{ id: number; label: StampLabel } | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [imageTick, setImageTick] = useState(0);
  const [fontsTick, setFontsTick] = useState(0);
  const exportCacheRef = useRef<{ key: string; blob: Blob } | null>(null);
  const celebrationSeqRef = useRef(0);

  const filterDef = useMemo(() => FILTERS.find((item) => item.id === shot.filterId), [shot.filterId]);
  const swatch = filterDef?.swatch ?? FALLBACK_SWATCH;
  const categoryLabel = filterDef?.categoryLabel ?? 'Studio';

  const serial = useMemo(() => formatCardSerial(shot.createdAt), [shot.createdAt]);
  const dateLabel = useMemo(() => formatCardDate(shot.createdAt), [shot.createdAt]);
  const trimmedCaption = caption.trim().slice(0, CAPTION_MAX);
  const option = STYLE_OPTIONS.find((item) => item.id === mode) ?? STYLE_OPTIONS[0];
  const isSnap = mode === 'snap';

  const exportKey = `${shot.id}|${mode}|${trimmedCaption}|${imageTick}|${fontsTick}`;

  /* ------------------------- assets + preview ------------------------- */
  useEffect(() => {
    let alive = true;
    imageRef.current = null;
    loadShotImage(shot.url)
      .then((image) => {
        if (!alive) return;
        imageRef.current = image;
        setImageTick((tick) => tick + 1);
      })
      .catch(() => {
        /* The raw snap still shows in "Just snap"; card preview just stays blank. */
      });
    return () => {
      alive = false;
    };
  }, [shot.url]);

  useEffect(() => {
    let alive = true;
    const fonts = document.fonts;
    if (!fonts) {
      setFontsTick(1);
      return;
    }
    const loads = [
      '500 32px "Bricolage Grotesque Variable"',
      '650 32px "Bricolage Grotesque Variable"',
      '400 32px "Instrument Serif"',
      'italic 400 32px "Instrument Serif"',
      '400 16px "DM Mono"',
      '500 16px "DM Mono"',
    ].map((font) => fonts.load(font).catch(() => []));
    void Promise.all(loads)
      .then(() => fonts.ready)
      .then(() => {
        if (alive) setFontsTick((tick) => tick + 1);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Live preview: redraw the card whenever the look, style, note or fonts change.
  useEffect(() => {
    if (mode === 'snap') return;
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!canvas || !image) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CARD_W, CARD_H);
    drawCard(ctx, {
      image,
      imageW: image.naturalWidth || shot.width,
      imageH: image.naturalHeight || shot.height,
      style: mode,
      filterName: shot.filterName,
      categoryLabel,
      swatch,
      caption: trimmedCaption,
      dateLabel,
      serial,
    });
    ctx.restore();
  }, [mode, trimmedCaption, categoryLabel, swatch, dateLabel, serial, shot.filterName, shot.width, shot.height, imageTick, fontsTick]);

  // Warm the export blob shortly after edits settle so the share sheet can open
  // straight from the tap (mobile browsers are picky about activation).
  useEffect(() => {
    if (mode === 'snap') {
      exportCacheRef.current = null;
      return;
    }
    let alive = true;
    const key = exportKey;
    const timer = window.setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas || !imageRef.current) return;
      void canvasToBlob(canvas, 'image/png')
        .then((blob) => {
          if (alive) exportCacheRef.current = { key, blob };
        })
        .catch(() => {
          /* Export will retry synchronously on demand. */
        });
    }, 140);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [exportKey, mode]);

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(null), 1700);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1900);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    setCopied(false);
  }, [mode, caption]);

  /* ---------------------------- export ------------------------------- */
  const filenameFor = (style: ShareStyle) =>
    style === 'snap'
      ? `mug-${shot.filterId}-photo-${serial}.${extensionForType(shot.blob.type)}`
      : `mug-${shot.filterId}-${style}-${serial}.png`;

  const ensureExport = async (): Promise<{ blob: Blob; filename: string }> => {
    if (mode === 'snap') {
      return { blob: shot.blob, filename: filenameFor('snap') };
    }
    const filename = filenameFor(mode);
    const cached = exportCacheRef.current;
    if (cached && cached.key === exportKey) return { blob: cached.blob, filename };

    try {
      await document.fonts?.ready;
    } catch {
      /* Draw with whatever font is available. */
    }
    let image = imageRef.current;
    if (!image) {
      image = await loadShotImage(shot.url);
      imageRef.current = image;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) throw new Error('The card is not ready yet.');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CARD_W, CARD_H);
    drawCard(ctx, {
      image,
      imageW: image.naturalWidth || shot.width,
      imageH: image.naturalHeight || shot.height,
      style: mode,
      filterName: shot.filterName,
      categoryLabel,
      swatch,
      caption: trimmedCaption,
      dateLabel,
      serial,
    });
    ctx.restore();
    const blob = await canvasToBlob(canvas, 'image/png');
    exportCacheRef.current = { key: exportKey, blob };
    return { blob, filename };
  };

  const recordSend = (label: StampLabel) => {
    const next = sentCount + 1;
    setSentCount(next);
    writeSentCount(next);
    celebrationSeqRef.current += 1;
    setCelebration({ id: celebrationSeqRef.current, label });
  };

  /* ---------------------------- actions ------------------------------ */
  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy('share');
    try {
      const exported = await ensureExport();
      const file = makeImageFile(exported.blob, exported.filename, isSnap ? 'image/jpeg' : 'image/png');
      const noteText = trimmedCaption || DEFAULT_CAPTION;
      const title = isSnap ? `MUG photo — ${shot.filterName}` : `MUG ${mode} — ${shot.filterName}`;
      const text = isSnap ? `${shot.filterName} on MUG` : `${noteText} — ${shot.filterName} on MUG`;
      const outcome = await shareFile(file, title, text);
      if (outcome === 'shared') {
        recordSend('SENT');
        const stamp = Math.min(STAMP_GOAL, sentCount + 1);
        const message = isSnap ? 'Photo shared.' : `${option.noun} shared.`;
        setAnnouncement(`${message} Passport stamp ${stamp} of ${STAMP_GOAL} added.`);
        onNotice(message);
      } else if (outcome === 'cancelled') {
        setAnnouncement('Sharing cancelled.');
      } else {
        triggerDownload(exported.blob, exported.filename);
        recordSend('SAVED');
        const stamp = Math.min(STAMP_GOAL, sentCount + 1);
        const what = isSnap ? 'photo' : 'image';
        const message =
          outcome === 'unsupported'
            ? `Sharing isn’t available in this browser — ${what} saved instead.`
            : `The share sheet didn’t open — ${what} saved instead.`;
        setAnnouncement(`${message} Passport stamp ${stamp} of ${STAMP_GOAL} added.`);
        onNotice(message, 5000);
      }
    } catch {
      const message = 'Could not prepare that image. Try again.';
      setAnnouncement(message);
      onNotice(message, 5000);
    } finally {
      setBusy(null);
    }
  };

  const handleCopy = async () => {
    if (busy) return;
    setBusy('copy');
    try {
      let png: Blob;
      if (isSnap) {
        const image = imageRef.current ?? (await loadShotImage(shot.url));
        imageRef.current = image;
        png = await imageToPngBlob(image, shot.width, shot.height);
      } else {
        png = (await ensureExport()).blob;
      }
      const ok = await copyPngToClipboard(png);
      if (ok) {
        recordSend('COPIED');
        setCopied(true);
        const stamp = Math.min(STAMP_GOAL, sentCount + 1);
        const message = isSnap
          ? 'Photo copied — paste it into any chat.'
          : `${option.noun} copied — paste it into any chat.`;
        setAnnouncement(`${message} Passport stamp ${stamp} of ${STAMP_GOAL} added.`);
        onNotice(message);
      } else {
        const exported = await ensureExport();
        triggerDownload(exported.blob, exported.filename);
        recordSend('SAVED');
        const stamp = Math.min(STAMP_GOAL, sentCount + 1);
        const message = 'Clipboard unavailable — saved the image instead.';
        setAnnouncement(`${message} Passport stamp ${stamp} of ${STAMP_GOAL} added.`);
        onNotice(message, 5000);
      }
    } catch {
      const message = 'Could not prepare that image. Try again.';
      setAnnouncement(message);
      onNotice(message, 5000);
    } finally {
      setBusy(null);
    }
  };

  const handleSave = async () => {
    if (busy) return;
    setBusy('save');
    try {
      const exported = await ensureExport();
      triggerDownload(exported.blob, exported.filename);
      recordSend('SAVED');
      const stamp = Math.min(STAMP_GOAL, sentCount + 1);
      const message = isSnap ? 'Photo saved.' : `${option.noun} saved.`;
      setAnnouncement(`${message} Passport stamp ${stamp} of ${STAMP_GOAL} added.`);
      onNotice(message);
    } catch {
      const message = 'Could not prepare that image. Try again.';
      setAnnouncement(message);
      onNotice(message, 5000);
    } finally {
      setBusy(null);
    }
  };

  const handleSurprise = () => {
    if (isSnap || busy) return;
    const idea = nextCaption(caption);
    setCaption(idea);
    setAnnouncement(`New note: ${idea}`);
  };

  /* ----------------------------- render ------------------------------ */
  const filledStamps = Math.min(STAMP_GOAL, sentCount);
  const freshStamp = celebration ? (Math.max(1, sentCount) - 1) % STAMP_GOAL : -1;
  const previewLabel = isSnap
    ? `Original snapshot with the ${shot.filterName} filter`
    : `${option.name} card preview for the ${shot.filterName} look${trimmedCaption ? `, with the note: ${trimmedCaption}` : ''}`;

  return (
    <div
      className="overlay overlay--share"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        // Keep focus where it is so useDialog can hand it back to the opener cleanly.
        event.preventDefault();
        onClose();
      }}
    >
      <div ref={modalRef} className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <button ref={closeRef} type="button" className="modal-close share-close" onClick={onClose} aria-label="Close share sheet">
          <CloseIcon size={16} />
        </button>

        <div className="share-head">
          <div>
            <p className="mono-eyebrow">POSTCARD STUDIO</p>
            <h2 id="share-title">
              Send it <em>out.</em>
            </h2>
          </div>
          <p className="share-sub">
            Pick a card, add a note, and send the picture itself — straight to a chat, a clipboard, or your camera roll.
          </p>
        </div>

        <div className="share-body">
          <div className={`share-preview${celebration ? ' is-sent' : ''}`} data-style={mode}>
            {isSnap ? (
              <div className="share-card share-card--snap">
                <img
                  className="share-snap"
                  src={shot.url}
                  alt={`Snapshot with the ${shot.filterName} filter applied`}
                  draggable={false}
                />
              </div>
            ) : (
              <div className="share-card">
                <canvas
                  ref={canvasRef}
                  className="share-canvas"
                  width={CARD_W}
                  height={CARD_H}
                  role="img"
                  aria-label={previewLabel}
                />
              </div>
            )}

            <span key={`postmark-${celebration?.id ?? 'idle'}`} className="share-postmark" aria-hidden="true">
              <span className="share-postmark-small">MUG POST</span>
              <span className="share-postmark-big">{celebration?.label ?? 'SENT'}</span>
            </span>

            {celebration && (
              <span key={`confetti-${celebration.id}`} className="share-confetti" aria-hidden="true">
                {CONFETTI.map((piece, index) => (
                  <i key={index} style={confettiStyle(piece)} />
                ))}
              </span>
            )}
          </div>

          <form className="share-composer" onSubmit={handleSend} aria-busy={busy !== null}>
            <fieldset className="share-styles">
              <legend className="mono-label">CARD STYLE</legend>
              <div className="share-style-grid">
                {STYLE_OPTIONS.map((item) => {
                  const active = item.id === mode;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`share-style${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      disabled={busy !== null}
                      onClick={() => {
                        if (!busy) setMode(item.id);
                      }}
                    >
                      <span className="share-style-name">{item.name}</span>
                      <span className="share-style-sub">{item.sub}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="share-caption">
              <label className="mono-label" htmlFor="share-caption-input">
                NOTE ON THE CARD
              </label>
              <div className="share-caption-row">
                <input
                  id="share-caption-input"
                  className="share-input"
                  type="text"
                  maxLength={CAPTION_MAX}
                  placeholder={DEFAULT_CAPTION}
                  value={caption}
                  disabled={isSnap || busy !== null}
                  autoComplete="off"
                  onChange={(event) => setCaption(event.target.value.slice(0, CAPTION_MAX))}
                />
                <button
                  type="button"
                  className="share-surprise"
                  onClick={handleSurprise}
                  disabled={isSnap || busy !== null}
                >
                  <SparkleIcon size={14} />
                  Surprise me
                </button>
              </div>
            </div>

            <div className="share-passport">
              <div className="share-passport-info">
                <span className="share-passport-label">POSTCARD PASSPORT</span>
                <span className="share-passport-title">{passportTitle(sentCount)}</span>
              </div>
              <div className="share-stamps" aria-hidden="true">
                {Array.from({ length: STAMP_GOAL }, (_, index) => (
                  <i
                    key={index}
                    className={`share-stamp${index < filledStamps ? ' is-filled' : ''}${
                      index === freshStamp ? ' is-fresh' : ''
                    }`}
                  />
                ))}
              </div>
              <span className="share-passport-count">
                {sentCount} sent
              </span>
            </div>

            <div className="share-actions">
              <button type="submit" className="btn btn-primary share-send" disabled={busy !== null}>
                {busy === 'share' ? <span className="spinner" aria-hidden="true" /> : <ShareIcon size={16} />}
                {busy === 'share' ? 'Sharing…' : option.sendLabel}
              </button>
              <button
                type="button"
                className={`btn btn-soft share-copy${copied ? ' is-copied' : ''}`}
                disabled={busy !== null}
                onClick={() => {
                  void handleCopy();
                }}
              >
                {busy === 'copy' ? (
                  <span className="spinner" aria-hidden="true" />
                ) : copied ? (
                  <CheckIcon size={16} />
                ) : (
                  <CopyIcon size={16} />
                )}
                {busy === 'copy' ? 'Copying…' : copied ? 'Copied' : 'Copy image'}
              </button>
              <button
                type="button"
                className="btn btn-soft share-save"
                disabled={busy !== null}
                onClick={() => {
                  void handleSave();
                }}
              >
                {busy === 'save' ? <span className="spinner" aria-hidden="true" /> : <DownloadIcon size={16} />}
                {busy === 'save' ? 'Saving…' : 'Save image'}
              </button>
            </div>

            <p className="share-fine">
              {isSnap
                ? 'Sends the original photo, straight from your roll — no card, no fuss.'
                : 'Postcards are drawn in your browser — nothing leaves this tab until you send it.'}
            </p>
            <p className="sr-only" role="status" aria-live="polite">
              {announcement}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
