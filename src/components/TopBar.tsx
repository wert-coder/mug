import { HelpIcon, MugMark } from './icons';

export function TopBar({ onOpenInfo }: { onOpenInfo: () => void }) {
  return (
    <header className="topbar">
      <a className="brand" href="#top" aria-label="MUG — Face Filter Studio">
        <span className="brand-mark" aria-hidden="true">
          <MugMark size={27} />
        </span>
        <span className="brand-name">MUG</span>
        <span className="brand-divider" aria-hidden="true" />
        <span className="brand-sub">Face Filter Studio</span>
      </a>
      <div className="topbar-right">
        <span className="topbar-badge">
          <span className="badge-dot" aria-hidden="true" />
          On-device · 13 looks · 0 uploads
        </span>
        <button type="button" className="pill-btn" onClick={onOpenInfo}>
          <HelpIcon size={17} />
          How it works
        </button>
      </div>
    </header>
  );
}
