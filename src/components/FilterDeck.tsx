import { useEffect, useRef, type CSSProperties } from 'react';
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

  const scrollBy = (direction: 1 | -1) => {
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
        <div className="deck-tabs" role="group" aria-label="Filter categories">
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
            <output htmlFor="intensity" className="intensity-value">
              {amount}%
            </output>
          </div>
          <div className="deck-arrows">
            <button
              type="button"
              className="round-btn"
              aria-label="Scroll filters left"
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                scrollBy(-1);
              }}
            >
              <ChevronLeftIcon size={15} />
            </button>
            <button
              type="button"
              className="round-btn"
              aria-label="Scroll filters right"
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                scrollBy(1);
              }}
            >
              <ChevronRightIcon size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className="deck-row" key={category} ref={rowRef}>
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
              <Thumb filter={item} index={globalIndex} fontsReady={fontsReady} />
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
