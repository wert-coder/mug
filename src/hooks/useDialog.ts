import { useEffect } from 'react';
import type { RefObject } from 'react';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function looksVisible(el: HTMLElement | null): el is HTMLElement {
  return Boolean(el && el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled);
}

function focusFallback() {
  const candidates = [
    '.panel-actions .btn-primary',
    '.mobile-cta .btn-primary',
    '.roll-shot',
    '.topbar-help',
  ];
  for (const selector of candidates) {
    const el = document.querySelector<HTMLElement>(selector);
    if (looksVisible(el)) {
      el.focus({ preventScroll: true });
      return;
    }
  }
}

/**
 * Dialog behaviour: moves focus in, traps Tab inside, marks the rest of the
 * app inert, and gives focus back to the opener (or a sensible fallback when
 * the opener was removed, e.g. a deleted roll tile) on close.
 */
export function useDialog(
  containerRef: RefObject<HTMLElement | null>,
  initialFocusRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const appRoot = document.getElementById('app-root') as (HTMLElement & { inert?: boolean }) | null;
    if (appRoot) appRoot.inert = true;

    const initial = initialFocusRef?.current ?? container.querySelector<HTMLElement>(FOCUSABLE);
    initial?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0 || el === document.activeElement,
      );
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !container.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (appRoot) appRoot.inert = false;
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      else focusFallback();
    };
  }, [containerRef, initialFocusRef]);
}
