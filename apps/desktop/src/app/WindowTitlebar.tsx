import { useEffect, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { isTauri } from '@tauri-apps/api/core';
import { Copy, Minus, Square, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** The custom window chrome exists only inside the Tauri window, never in the browser preview. */
export function useNativeWindow(): boolean {
  return import.meta.env.MODE !== 'browser' && isTauri();
}

/**
 * Minimize / maximize / close. The app shell places these at the physical
 * top-right of the command bar, so the bar itself carries the drag region.
 */
export function WindowControls() {
  const { t } = useTranslation('common');
  const native = useNativeWindow();
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!native) return;
    const window = getCurrentWindow();
    let disposed = false;
    let unlisten: (() => void) | undefined;
    const syncMaximized = async () => {
      const current = await window.isMaximized();
      if (!disposed) setMaximized(current);
    };
    void syncMaximized().catch(console.error);
    void window.onResized(() => void syncMaximized().catch(console.error)).then(fn => {
      if (disposed) fn();
      else unlisten = fn;
    }).catch(console.error);
    return () => { disposed = true; unlisten?.(); };
  }, [native]);

  if (!native) return null;
  const window = getCurrentWindow();
  const maximizeLabel = t(maximized ? 'windowRestore' : 'windowMaximize');
  return (
    <div className="vh-window-controls" onDoubleClick={event => event.stopPropagation()}>
      <button type="button" title={t('windowMinimize')} aria-label={t('windowMinimize')} onClick={() => void window.minimize()}>
        <Minus size={15} aria-hidden="true" />
      </button>
      <button type="button" title={maximizeLabel} aria-label={maximizeLabel} onClick={() => void window.toggleMaximize().then(async () => setMaximized(await window.isMaximized())).catch(console.error)}>
        {maximized ? <Copy size={13} aria-hidden="true" /> : <Square size={13} aria-hidden="true" />}
      </button>
      <button type="button" className="vh-window-close" title={t('windowClose')} aria-label={t('windowClose')} onClick={() => void window.close()}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Drag strip for screens rendered outside the shell (onboarding), so the frameless window stays movable. */
export function WindowDragStrip() {
  const native = useNativeWindow();
  if (!native) return null;
  const window = getCurrentWindow();
  return (
    <div className="vh-drag-strip">
      <span className="vh-drag-strip-spacer" data-tauri-drag-region aria-hidden="true" onDoubleClick={() => void window.toggleMaximize()} />
      <WindowControls />
    </div>
  );
}
