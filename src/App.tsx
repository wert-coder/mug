import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDeleteDialog } from './components/ConfirmDeleteDialog';
import { FilterDeck } from './components/FilterDeck';
import { InfoModal } from './components/InfoModal';
import { PhotoModal } from './components/PhotoModal';
import { ShareModal } from './components/ShareModal';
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
  const [infoOpen, setInfoOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const studio = useStudio({ canvasRef, videoRef, compact, reducedMotion, paused: infoOpen });

  const [fontsReady, setFontsReady] = useState(0);

  // Redraw canvas thumbnails once the display fonts have actually loaded.
  useEffect(() => {
    let alive = true;
    const fonts = document.fonts;
    if (!fonts) return;
    const loads = [
      '500 32px "Bricolage Grotesque Variable"',
      '650 32px "Bricolage Grotesque Variable"',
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
    activeShotIndex,
    closeShot,
    stepShot,
    enableCamera,
    snap,
    stepFilter,
    toggleMirror,
    shuffle,
    camera,
    showNotice,
  } = studio;

  const confirmShot =
    confirmDeleteId !== null && activeShot !== null && activeShot.id === confirmDeleteId ? activeShot : null;
  const confirmOpen = confirmShot !== null;
  const shareShot = shareOpen && activeShot !== null ? activeShot : null;
  const shareModalOpen = shareShot !== null;

  // Leave no dialog state behind if the viewer closes underneath it.
  useEffect(() => {
    if (!activeShot) {
      setConfirmDeleteId(null);
      setShareOpen(false);
    }
  }, [activeShot]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'Escape') {
        if (confirmOpen) {
          setConfirmDeleteId(null);
          return;
        }
        if (shareModalOpen) {
          setShareOpen(false);
          return;
        }
        if (activeShot) {
          closeShot();
          return;
        }
        if (infoOpen) setInfoOpen(false);
        return;
      }
      // While a confirmation or share sheet sits on top, only Escape applies.
      if (confirmOpen || shareModalOpen) return;
      // Inside the photo viewer the arrows browse the roll instead of changing looks.
      if (activeShot && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        stepShot(event.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (modalOpen) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      const isRange = tag === 'INPUT' && (target as HTMLInputElement).type === 'range';
      const isTyping =
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable) ||
        (tag === 'INPUT' && !isRange);
      if (isTyping) return;
      if (event.repeat) return;

      if (event.code === 'Space' || event.key === ' ') {
        if (tag === 'BUTTON' || tag === 'A' || isRange) return;
        event.preventDefault();
        if (camera === 'on') snap();
        else if (camera !== 'requesting') void enableCamera();
        return;
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        if (isRange) return;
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
  }, [
    modalOpen,
    infoOpen,
    activeShot,
    confirmOpen,
    shareModalOpen,
    closeShot,
    stepShot,
    camera,
    enableCamera,
    snap,
    stepFilter,
    toggleMirror,
    shuffle,
  ]);

  // Camera buttons come and go; hand focus to the next logical control.
  const prevCameraRef = useRef(camera);
  useEffect(() => {
    const prev = prevCameraRef.current;
    prevCameraRef.current = camera;
    if (prev === camera) return;
    if (camera === 'on') {
      const el = document.querySelector<HTMLElement>('.panel-actions .btn-primary:not([disabled])');
      el?.focus({ preventScroll: true });
    } else if (prev === 'on' && camera === 'off') {
      const el = document.querySelector<HTMLElement>('.panel-actions .btn-primary');
      if (el && el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled) {
        el.focus({ preventScroll: true });
      }
    }
  }, [camera]);

  // Polite announcements for look changes and new prints.
  const [liveMessage, setLiveMessage] = useState('');
  const prevFilterRef = useRef(studio.filter.id);
  const prevShotCountRef = useRef(0);
  useEffect(() => {
    const parts: string[] = [];
    if (prevFilterRef.current !== studio.filter.id) {
      parts.push(`Now playing: ${studio.filter.name}`);
      prevFilterRef.current = studio.filter.id;
    }
    if (studio.shots.length > prevShotCountRef.current) {
      parts.push(
        `Photo added — ${studio.shots.length} ${studio.shots.length === 1 ? 'shot' : 'shots'} in roll`,
      );
    }
    prevShotCountRef.current = studio.shots.length;
    if (parts.length) setLiveMessage(parts.join('. '));
  }, [studio.filter.id, studio.filter.name, studio.shots.length]);

  const handleDownload = useCallback(
    (shot: Shot) => {
      const link = document.createElement('a');
      const stamp = new Date(shot.createdAt).toISOString().replace(/[:.]/g, '-');
      link.href = shot.url;
      link.download = `mug-${shot.filterId}-${stamp}.jpg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showNotice('Download started.');
    },
    [showNotice],
  );

  const width = compact ? 1080 : 1280;
  const height = compact ? 1350 : 720;

  return (
    <div id="top" className="app">
      <h1 className="sr-only">MUG — Face Filter Studio</h1>

      <div id="app-root" className="app-root">
        <div className="shell">
          <TopBar
            shots={studio.shots}
            onOpenShot={studio.openShot}
            onOpenInfo={() => setInfoOpen(true)}
          />

          <main className="studio">
            <Stage
              canvasRef={canvasRef}
              videoRef={videoRef}
              width={width}
              height={height}
              compact={compact}
              filter={studio.filter}
              filterNumber={studio.filterIndex + 1}
              totalFilters={FILTERS.length}
              visibleCount={studio.visibleFilters.length}
              reducedMotion={reducedMotion}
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
              demoDueAt={studio.demoDueAt}
              demoDueMs={studio.demoDueMs}
              onEnableCamera={() => {
                void studio.enableCamera();
              }}
              onDisableCamera={studio.disableCamera}
              onDismissError={studio.dismissError}
              onSelectDevice={studio.selectDevice}
              onToggleMirror={studio.toggleMirror}
              onToggleSound={studio.toggleSound}
              onSnap={studio.snap}
              onShuffle={studio.shuffle}
            />

            <FilterDeck
              filters={FILTERS}
              visible={studio.visibleFilters}
              categories={CATEGORIES}
              activeId={studio.filter.id}
              category={studio.category}
              fontsReady={fontsReady}
              reducedMotion={reducedMotion}
              amount={studio.amount}
              onAmountChange={studio.changeAmount}
              onSelectFilter={studio.selectFilter}
              onSelectCategory={studio.setCategory}
            />
          </main>
        </div>
      </div>

      {studio.activeShot && (
        <PhotoModal
          shot={studio.activeShot}
          index={Math.max(0, activeShotIndex)}
          total={studio.shots.length}
          onStep={stepShot}
          onClose={studio.closeShot}
          onDownload={handleDownload}
          onShare={() => setShareOpen(true)}
          onDelete={(id) => setConfirmDeleteId(id)}
        />
      )}
      {confirmShot && (
        <ConfirmDeleteDialog
          filterName={confirmShot.filterName}
          onCancel={() => setConfirmDeleteId(null)}
          onConfirm={() => {
            const id = confirmShot.id;
            setConfirmDeleteId(null);
            studio.deleteShot(id);
          }}
        />
      )}
      {shareShot && (
        <ShareModal shot={shareShot} onClose={() => setShareOpen(false)} onNotice={showNotice} />
      )}
      {infoOpen && <InfoModal onClose={() => setInfoOpen(false)} />}

      <div className={`toast${studio.noticeOpen ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {studio.notice}
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>
    </div>
  );
}
