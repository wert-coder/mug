import type { Shot } from '../types';
import { HelpIcon, MugMark } from './icons';

interface TopBarProps {
  shots: Shot[];
  onOpenShot: (id: string) => void;
  onOpenInfo: () => void;
}

export function TopBar({ shots, onOpenShot, onOpenInfo }: TopBarProps) {
  return (
    <header className="topbar">
      <a className="brand" href="#top" aria-label="MUG — Face Filter Studio">
        <span className="brand-mark" aria-hidden="true">
          <MugMark size={18} />
        </span>
        <span className="brand-name">MUG</span>
        <span className="brand-divider" aria-hidden="true" />
        <span className="brand-sub">Face Filter Studio</span>
      </a>
      <div className="topbar-right">
        <div className={`roll${shots.length > 0 ? ' has-shots' : ''}`} role="group" aria-label="Your roll">
          <span className="roll-label">Roll</span>
          <span className="roll-count">
            {shots.length === 0 ? 'empty' : `${shots.length} ${shots.length === 1 ? 'shot' : 'shots'}`}
          </span>
          {shots.length > 0 && (
            <ul className="roll-grid">
              {shots.map((shot, index) => (
                <li key={shot.id}>
                  <button
                    type="button"
                    className={`roll-shot${index === 0 ? ' is-new' : ''}`}
                    onClick={() => onOpenShot(shot.id)}
                    aria-label={`Open shot: ${shot.filterName}`}
                  >
                    <img src={shot.url} alt="" draggable={false} />
                    {index === 0 && (
                      <span className="roll-new" aria-hidden="true">
                        New
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          className="pill-btn topbar-help"
          aria-keyshortcuts="?"
          onClick={(event) => {
            if (event.detail > 0) event.currentTarget.blur();
            onOpenInfo();
          }}
        >
          <HelpIcon size={15} />
          About
          <kbd className="kbd topbar-kbd" aria-hidden="true">
            ?
          </kbd>
        </button>
      </div>
    </header>
  );
}
