import { useEffect, useRef } from 'react';
import type { Category, FilterDef } from '../types';
import type { CategoryFilter } from '../hooks/useStudio';
import { DEMO_H, DEMO_W, getDemoSource } from '../lib/demo';
import { renderThumb } from '../lib/renderer';
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from './icons';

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
  onSelectFilter,
  onSelectCategory,
}: FilterDeckProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rowRef.current?.scrollTo({ left: 0 });
  }, [category]);

  const scrollBy = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    row.scrollBy({ left: direction * Math.max(240, row.clientWidth * 0.72), behavior: 'smooth' });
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
                style={active ? { backgroundColor: cat.color } : undefined}
                onClick={(event) => {
                  if (event.detail > 0) event.currentTarget.blur();
                  onSelectCategory(cat.id);
                }}
              >
                <span className="deck-tab-dot" style={{ backgroundColor: cat.color }} aria-hidden="true" />
                {cat.label}
                <span className="deck-tab-count">{count}</span>
              </button>
            );
          })}
        </div>
        <div className="deck-arrows">
          <button type="button" className="round-btn" aria-label="Scroll filters left" onClick={() => scrollBy(-1)}>
            <ChevronLeftIcon size={18} />
          </button>
          <button type="button" className="round-btn" aria-label="Scroll filters right" onClick={() => scrollBy(1)}>
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      <div className="deck-row" ref={rowRef}>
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
              style={{ backgroundColor: item.swatch.bg }}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                onSelectFilter(item.id);
              }}
            >
              <Thumb filter={item} index={globalIndex} fontsReady={fontsReady} />
              <span className="filter-card-top">
                <span className="filter-card-num">{String(globalIndex + 1).padStart(2, '0')}</span>
                {active && (
                  <span className="filter-card-check" aria-hidden="true">
                    <CheckIcon size={13} />
                  </span>
                )}
              </span>
              <span className="filter-card-shade" aria-hidden="true" />
              <span className="filter-card-name">{item.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
