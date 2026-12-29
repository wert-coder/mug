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

interface DialogEntry {
  container: HTMLElement;
  opener: HTMLElement | null;
}

/**
 * Open dialogs, bottom → top. Only the topmost dialog traps Tab and receives
 * focus; lower dialogs are made inert while another one sits above them.
 */
const stack: DialogEntry[] = [];

function looksVisible(el: HTMLElement | null): el is HTMLElement {
  return Boolean(el && el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled);
}

function focusFallback(topContainer?: HTMLElement | null) {
  // If another dialog is still open underneath, keep focus inside it.
  if (topContainer) {
    const inside = topContainer.querySelector<HTMLElement>(FOCUSABLE);
    if (looksVisible(inside)) {
      inside.focus({ preventScroll: true });
      return;
    }
  }
  const candidates = ['.panel-actions .btn-primary', '.roll-shot', '.topbar-help'];
  for (const selector of candidates) {
    const el = document.querySelector<HTMLElement>(selector);
    if (looksVisible(el)) {
      el.focus({ preventScroll: true });
      return;
    }
  }
}

function syncStack() {
  const appRoot = document.getElementById('app-root') as (HTMLElement & { inert?: boolean }) | null;
  if (appRoot) appRoot.inert = stack.length > 0;
  stack.forEach((entry, index) => {
    const isTop = index === stack.length - 1;
    // A lower dialog is inert while a nested dialog sits above it.
    entry.container.inert = !isTop;
  });
}

function focusElement(el: HTMLElement | null | undefined) {
  if (el && el.isConnected && looksVisible(el)) {
    el.focus({ preventScroll: true });
    return true;
  }
  return false;
}

/**
 * Dialog behaviour: moves focus in, traps Tab inside, marks lower surfaces
 * inert, and gives focus back to the opener (or a sensible fallback when the
 * opener was removed, e.g. a deleted roll tile) on close. Dialogs can stack:
 * the newest one takes focus and Tab, then hands both back when it closes.
 */
export function useDialog(
  containerRef: RefObject<HTMLElement | null>,
  initialFocusRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const focused = document.activeElement;
    const opener =
      focused instanceof HTMLElement && focused !== document.body && focused !== document.documentElement
        ? focused
        : null;
    const entry: DialogEntry = { container, opener };
    stack.push(entry);
    syncStack();

    const initial = initialFocusRef?.current ?? container.querySelector<HTMLElement>(FOCUSABLE);
    initial?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      if (stack[stack.length - 1] !== entry) return;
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
      const index = stack.lastIndexOf(entry);
      const wasTop = index === stack.length - 1;
      if (index !== -1) stack.splice(index, 1);
      syncStack();

      if (!wasTop) return;
      const nextTop = stack[stack.length - 1];
      if (entry.opener && focusElement(entry.opener)) return;
      focusFallback(nextTop?.container);
    };
  }, [containerRef, initialFocusRef]);
}
