/**
 * Browser-side helpers for sending photos out of the studio: preparing image
 * files, Web Share / clipboard / download fallbacks, and the little postcard
 * passport that lives in localStorage.
 */

export const PASSPORT_KEY = 'mug.postcards';
export const STAMP_GOAL = 5;

export const CAPTION_IDEAS = [
  'Wish you were here',
  'Consider this a tiny hello',
  'Too good not to share',
  'Sending good vibes, no receipt',
  'Main character, on a break',
  'You had to be there',
  'Proof I left the house',
  'A little chaos, gift-wrapped',
  'Made with MUG, sent with love',
  'This face is out of office',
  'Sealed with a wink',
  'Fresh off the roll, straight to you',
] as const;

/** Picks a fresh caption idea, avoiding an immediate repeat. */
export function nextCaption(current: string): string {
  const seen = current.trim();
  const pool = CAPTION_IDEAS.filter((idea) => idea !== seen);
  const list = pool.length > 0 ? pool : CAPTION_IDEAS;
  return list[Math.floor(Math.random() * list.length)];
}

export function passportTitle(count: number): string {
  if (count <= 0) return 'Blank passport, big plans';
  if (count === 1) return 'First-class debut';
  if (count === 2) return 'Pen-pal in training';
  if (count === 3) return 'Postcard regular';
  if (count === 4) return 'One stamp from postmaster';
  return 'Postmaster general';
}

export function readSentCount(): number {
  try {
    const raw = localStorage.getItem(PASSPORT_KEY);
    if (raw === null) return 0;
    const value: unknown = JSON.parse(raw);
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

export function writeSentCount(count: number) {
  try {
    localStorage.setItem(PASSPORT_KEY, JSON.stringify(Math.max(0, Math.floor(count))));
  } catch {
    /* Private browsing or full storage — the passport just won't persist. */
  }
}

export function loadShotImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The photo could not be loaded.'));
    image.src = url;
  });
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('The image could not be prepared.'));
        },
        type,
        quality,
      );
    } catch (err) {
      reject(err);
    }
  });
}

/** Rasterizes any loaded image into a PNG blob (clipboard APIs expect PNG). */
export async function imageToPngBlob(image: HTMLImageElement, fallbackW: number, fallbackH: number): Promise<Blob> {
  const width = Math.max(1, image.naturalWidth || fallbackW);
  const height = Math.max(1, image.naturalHeight || fallbackH);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The image could not be prepared.');
  ctx.drawImage(image, 0, 0, width, height);
  return canvasToBlob(canvas, 'image/png');
}

export function extensionForType(type: string): string {
  if (type.includes('png')) return 'png';
  if (type.includes('webp')) return 'webp';
  return 'jpg';
}

export function makeImageFile(blob: Blob, filename: string, fallbackType = 'image/jpeg'): File {
  return new File([blob], filename, { type: blob.type || fallbackType });
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported' | 'failed';

export function canShareFile(file: File): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { canShare?: (data?: ShareData) => boolean };
  if (typeof nav.share !== 'function') return false;
  if (typeof nav.canShare === 'function') {
    try {
      return nav.canShare({ files: [file] });
    } catch {
      return false;
    }
  }
  // Older file-capable implementations had share() without canShare().
  return true;
}

/**
 * Hands the actual image file to the system share sheet. Only file shares are
 * attempted, so a fallback never degrades into a text-only link.
 */
export async function shareFile(file: File, title: string, text: string): Promise<ShareOutcome> {
  if (typeof navigator === 'undefined') return 'unsupported';
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
    share?: (data?: ShareData) => Promise<void>;
  };
  if (typeof nav.share !== 'function') return 'unsupported';
  const data: ShareData = { files: [file], title, text };
  if (typeof nav.canShare === 'function') {
    let supported = false;
    try {
      supported = nav.canShare({ files: [file] });
    } catch {
      supported = false;
    }
    if (!supported) return 'unsupported';
  }
  try {
    await nav.share(data);
    return 'shared';
  } catch (err) {
    const name = err instanceof Error || err instanceof DOMException ? err.name : '';
    return name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

/** Copies a PNG blob to the clipboard as an image; false when unavailable. */
export async function copyPngToClipboard(png: Blob): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.clipboard?.write !== 'function') return false;
    if (typeof window.ClipboardItem !== 'function') return false;
    const pngBlob = png.type === 'image/png' ? png : new Blob([png], { type: 'image/png' });
    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch {
    return false;
  }
}
