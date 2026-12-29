import { HelpIcon, MugMark } from './icons';

export function TopBar({ onOpenInfo }: { onOpenInfo: () => void }) {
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
        <span className="topbar-badge">
          <span className="badge-dot" aria-hidden="true" />
          ON-DEVICE · 0 UPLOADS
        </span>
        <button
          type="button"
          className="pill-btn topbar-help"
          onClick={(event) => {
            if (event.detail > 0) event.currentTarget.blur();
            onOpenInfo();
          }}
        >
          <HelpIcon size={15} />
          How it works
          <kbd className="kbd topbar-kbd" aria-hidden="true">
            ?
          </kbd>
        </button>
      </div>
    </header>
  );
}
