import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { Category, FilterDef } from '../types';
import type { CategoryFilter } from '../hooks/useStudio';
import { DEMO_H, DEMO_W, getDemoSource } from '../lib/demo';
import { renderThumb } from '../lib/renderer';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

const THUMB_W = 288;
const THUMB_H = 360;

function Thumb({ filter, index, fontsReady }: { filter: FilterDef; index: number; fontsReady: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const demo = getDemoSource();
    ctx.save();
    renderThumb(ctx, demo.canvas, DEMO_W, DEMO_H, demo.landmarks, filter, {
      W: THUMB_W,
      H: THUMB_H,
      mirror: false,
      time: 1900 + index * 173,
      focusX: 0.7,
      focusY: 0.5,
    });
    ctx.restore();
  }, [filter, index, fontsReady]);

  return <canvas ref={ref} width={THUMB_W} height={THUMB_H} className="filter-thumb" aria-hidden="true" />;
}

interface Edges {
  left: boolean;
  right: boolean;
}

function readEdges(el: HTMLElement): Edges {
  const max = el.scrollWidth - el.clientWidth;
  if (max <= 1) return { left: false, right: false };
  return { left: el.scrollLeft > 1, right: el.scrollLeft < max - 1 };
}

/** Tracks whether a horizontal scroller overflows and which edges have hidden content. */
function useScrollEdges(ref: RefObject<HTMLElement | null>, watch: string) {
  const [state, setState] = useState<{ edges: Edges; overflow: boolean }>({
    edges: { left: false, right: false },
    overflow: false,
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const overflow = el.scrollWidth - el.clientWidth > 1;
      const edges = readEdges(el);
      setState((prev) =>
        prev.overflow === overflow && prev.edges.left === edges.left && prev.edges.right === edges.right
          ? prev
          : { edges, overflow },
      );
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [ref, watch]);

  return state;
}

function fadeClasses(edges: Edges) {
  return `${edges.left ? ' fade-left' : ''}${edges.right ? ' fade-right' : ''}`;
}

interface FilterDeckProps {
  filters: FilterDef[];
  visible: FilterDef[];
  categories: Category[];
  activeId: string;
  category: CategoryFilter;
  fontsReady: number;
  reducedMotion: boolean;
  amount: number;
  onAmountChange: (value: number) => void;
  onSelectFilter: (id: string) => void;
  onSelectCategory: (id: CategoryFilter) => void;
}

export function FilterDeck({
  filters,
  visible,
  categories,
  activeId,
  category,
  fontsReady,
  reducedMotion,
  amount,
  onAmountChange,
  onSelectFilter,
  onSelectCategory,
}: FilterDeckProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const rowState = useScrollEdges(rowRef, `${category}:${visible.length}`);
  const tabState = useScrollEdges(tabsRef, `${category}:${categories.length}`);

  // Keep the active card visible when changed by keyboard, click, or the demo reel.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const card = row.querySelector<HTMLElement>('.filter-card.is-active');
    if (!card) return;
    const left = card.offsetLeft;
    const right = left + card.offsetWidth;
    const viewLeft = row.scrollLeft;
    const viewRight = viewLeft + row.clientWidth;
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
    if (left < viewLeft) row.scrollTo({ left: Math.max(0, left - 8), behavior });
    else if (right > viewRight) row.scrollTo({ left: right - row.clientWidth + 8, behavior });
  }, [activeId, category, reducedMotion]);

  // Keep the active category tab in view on narrow screens.
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    const active = tabs.querySelector<HTMLElement>('.deck-tab.is-active');
    if (!active) return;
    const tabRect = active.getBoundingClientRect();
    const viewRect = tabs.getBoundingClientRect();
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
    if (tabRect.left < viewRect.left) {
      tabs.scrollBy({ left: tabRect.left - viewRect.left - 12, behavior });
    } else if (tabRect.right > viewRect.right) {
      tabs.scrollBy({ left: tabRect.right - viewRect.right + 12, behavior });
    }
  }, [category, reducedMotion]);

  const scrollRow = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    row.scrollBy({
      left: direction * Math.max(240, row.clientWidth * 0.72),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section className="deck" aria-label="Filter deck">
      <div className="deck-head">
        <div className="deck-tabs-wrap">
          <div
            ref={tabsRef}
            className={`deck-tabs${fadeClasses(tabState.edges)}`}
            role="group"
            aria-label="Filter categories"
          >
            {categories.map((cat) => {
              const active = category === cat.id;
              const count = cat.id === 'all' ? filters.length : filters.filter((f) => f.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`deck-tab${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={(event) => {
                    if (event.detail > 0) event.currentTarget.blur();
                    onSelectCategory(cat.id);
                  }}
                >
                  <span className="deck-tab-label">{cat.label}</span>
                  <span className="deck-tab-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="deck-tools">
          <div className="intensity">
            <label htmlFor="intensity" className="mono-label">
              Intensity
            </label>
            <input
              id="intensity"
              className="range"
              type="range"
              min={0}
              max={100}
              step={1}
              value={amount}
              onChange={(event) => onAmountChange(Number(event.target.value))}
              style={{ '--fill': `${amount}%` } as CSSProperties}
            />
            <button
              type="button"
              className="intensity-value"
              disabled={amount === 100}
              onClick={() => onAmountChange(100)}
              title={amount === 100 ? undefined : 'Reset intensity to 100%'}
              aria-label={amount === 100 ? 'Intensity 100%' : `Intensity ${amount}%. Reset to 100%`}
            >
              {amount}%
            </button>
          </div>
          <div className={`deck-arrows${rowState.overflow ? '' : ' is-idle'}`} aria-hidden={rowState.overflow ? undefined : true}>
            <button
              type="button"
              className="round-btn"
              aria-label="Scroll filters left"
              disabled={!rowState.edges.left}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                scrollRow(-1);
              }}
            >
              <ChevronLeftIcon size={15} />
            </button>
            <button
              type="button"
              className="round-btn"
              aria-label="Scroll filters right"
              disabled={!rowState.edges.right}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                scrollRow(1);
              }}
            >
              <ChevronRightIcon size={15} />
            </button>
          </div>
        </div>
      </div>

      <div
        className={`deck-row${fadeClasses(rowState.edges)}`}
        key={category}
        ref={rowRef}
      >
        {visible.map((item) => {
          const globalIndex = filters.findIndex((f) => f.id === item.id);
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              className={`filter-card${active ? ' is-active' : ''}`}
              aria-pressed={active}
              aria-label={`${item.name} — ${item.categoryLabel} look`}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                onSelectFilter(item.id);
              }}
            >
              <span className="filter-thumb-wrap">
                <Thumb filter={item} index={globalIndex} fontsReady={fontsReady} />
                <span className="filter-num" aria-hidden="true">
                  {String(globalIndex + 1).padStart(2, '0')}
                </span>
              </span>
              <span className="filter-card-meta">
                <span className="filter-card-name">{item.name}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
