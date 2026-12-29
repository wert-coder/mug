import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { FilterDeck } from './components/FilterDeck';
import { InfoModal } from './components/InfoModal';
import { PhotoModal } from './components/PhotoModal';
import { Stage } from './components/Stage';
import { TopBar } from './components/TopBar';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useStudio } from './hooks/useStudio';
import { CATEGORIES, FILTERS } from './lib/filters';
import type { Shot } from './types';

export default function App() {
  const compact = useMediaQuery('(max-width: 760px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const studio = useStudio({ canvasRef, videoRef, compact, reducedMotion });

  const [infoOpen, setInfoOpen] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);

  // Redraw canvas thumbnails once the display fonts have actually loaded.
  useEffect(() => {
    let alive = true;
    const fonts = document.fonts;
    if (!fonts) return;
    const loads = [
      '700 32px "Bricolage Grotesque Variable"',
      '800 32px "Bricolage Grotesque Variable"',
      '400 32px "Instrument Serif"',
      'italic 400 32px "Instrument Serif"',
      '400 16px "DM Mono"',
      '500 16px "DM Mono"',
    ].map((font) => fonts.load(font).catch(() => []));
    void Promise.all(loads)
      .then(() => fonts.ready)
      .then(() => {
        if (alive) setFontsReady((count) => count + 1);
      });
    return () => {
      alive = false;
    };
  }, []);

  const modalOpen = infoOpen || Boolean(studio.activeShot);

  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [modalOpen]);

  const {
    activeShot,
    closeShot,
    enableCamera,
    snap,
    stepFilter,
    toggleMirror,
    shuffle,
    camera,
    showNotice,
  } = studio;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'Escape') {
        if (activeShot) {
          closeShot();
          return;
        }
        if (infoOpen) setInfoOpen(false);
        return;
      }
      if (modalOpen) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;

      if (event.code === 'Space' || event.key === ' ') {
        if (tag === 'BUTTON' || tag === 'A') return;
        event.preventDefault();
        if (camera === 'on') snap();
        else if (camera !== 'requesting') void enableCamera();
        return;
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        stepFilter(event.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (event.key === 'm' || event.key === 'M') {
        toggleMirror();
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        shuffle();
        return;
      }
      if (event.key === '?') {
        setInfoOpen(true);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, infoOpen, activeShot, closeShot, camera, enableCamera, snap, stepFilter, toggleMirror, shuffle]);

  const handleDownload = useCallback(
    (shot: Shot) => {
      const link = document.createElement('a');
      const stamp = new Date(shot.createdAt).toISOString().replace(/[:.]/g, '-');
      link.href = shot.url;
      link.download = `mug-${shot.filterId}-${stamp}.jpg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showNotice('Download started — enjoy your new wallpaper.');
    },
    [showNotice],
  );

  const width = compact ? 1080 : 1280;
  const height = compact ? 1350 : 720;

  return (
    <div id="top" className="app">
      <div className="backdrop" aria-hidden="true">
        <span className="backdrop-blob backdrop-blob--a" />
        <span className="backdrop-blob backdrop-blob--b" />
        <span className="backdrop-dots" />
      </div>

      <div className="shell">
        <TopBar onOpenInfo={() => setInfoOpen(true)} />

        <main className="layout">
          <div className="left-col">
            <Stage
              canvasRef={canvasRef}
              videoRef={videoRef}
              width={width}
              height={height}
              compact={compact}
              filter={studio.filter}
              filterNumber={studio.filterIndex + 1}
              totalFilters={FILTERS.length}
              camera={studio.camera}
              cameraMessage={studio.cameraMessage}
              errorDismissed={studio.errorDismissed}
              switching={studio.switching}
              trackerStatus={studio.trackerStatus}
              faceFound={studio.faceFound}
              devices={studio.devices}
              deviceId={studio.deviceId}
              mirror={studio.mirror}
              soundOn={studio.soundOn}
              flashKey={studio.flashKey}
              onEnableCamera={() => {
                void studio.enableCamera();
              }}
              onDisableCamera={studio.disableCamera}
              onDismissError={studio.dismissError}
              onSelectDevice={studio.selectDevice}
              onToggleMirror={studio.toggleMirror}
              onToggleSound={studio.toggleSound}
            />

            <FilterDeck
              filters={FILTERS}
              visible={studio.visibleFilters}
              categories={CATEGORIES}
              activeId={studio.filter.id}
              category={studio.category}
              fontsReady={fontsReady}
              onSelectFilter={studio.selectFilter}
              onSelectCategory={studio.setCategory}
            />
          </div>

          <aside className="right-col" aria-label="Studio controls">
            <ControlPanel
              filter={studio.filter}
              amount={studio.amount}
              onAmountChange={studio.changeAmount}
              camera={studio.camera}
              shots={studio.shots}
              onEnableCamera={() => {
                void studio.enableCamera();
              }}
              onSnap={studio.snap}
              onShuffle={studio.shuffle}
              onOpenShot={studio.openShot}
              onOpenInfo={() => setInfoOpen(true)}
            />
          </aside>
        </main>
      </div>

      {studio.activeShot && (
        <PhotoModal
          shot={studio.activeShot}
          onClose={studio.closeShot}
          onDownload={handleDownload}
          onDelete={studio.deleteShot}
        />
      )}
      {infoOpen && <InfoModal onClose={() => setInfoOpen(false)} />}

      <div className={`toast${studio.notice ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {studio.notice}
      </div>
    </div>
  );
}
