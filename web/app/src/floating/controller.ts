import { useSyncExternalStore } from 'react';
import { FLOATING_PLAYER_CSS, PIP_DOCUMENT_CSS } from './floatingPlayerStyles';

export type FloatingBackend = 'pip' | 'inline';

export interface FloatingPlayerSnapshot {
  /** null when closed. */
  backend: FloatingBackend | null;
  /** Whether this browser exposes the Document Picture-in-Picture API. */
  supported: boolean;
  /** The PiP window while [backend] is 'pip'. */
  window: Window | null;
}

interface DocumentPictureInPictureApi {
  readonly window: Window | null;
  requestWindow(options?: {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
    preferInitialWindowPlacement?: boolean;
  }): Promise<Window>;
}

export const FLOATING_STYLE_ID = 'musophone-floating-player-css';
export const PIP_MOUNT_ID = 'musophone-pip-root';

export function supportsDocumentPip(): boolean {
  if (typeof window === 'undefined') return false;
  const api = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi }).documentPictureInPicture;
  return !!api && typeof api.requestWindow === 'function';
}

function documentPipApi(): DocumentPictureInPictureApi | null {
  if (typeof window === 'undefined') return null;
  const api = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi }).documentPictureInPicture;
  return api && typeof api.requestWindow === 'function' ? api : null;
}

let pipWindow: Window | null = null;
let opening = false;
const listeners = new Set<() => void>();

let snapshot: FloatingPlayerSnapshot = {
  backend: null,
  supported: supportsDocumentPip(),
  window: null,
};

function publish(next: FloatingPlayerSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

export function subscribeFloatingPlayer(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getFloatingPlayerSnapshot(): FloatingPlayerSnapshot {
  return snapshot;
}

/** React binding for the trigger button and the host. */
export function useFloatingPlayer(): FloatingPlayerSnapshot {
  return useSyncExternalStore(subscribeFloatingPlayer, getFloatingPlayerSnapshot, getFloatingPlayerSnapshot);
}

/**
 * Give the PiP document the app's styles (fonts and tokens), then our widget
 * stylesheet, and a clean mount node. The document starts blank, so without
 * this the widget would render unstyled inside it.
 */
function preparePipDocument(win: Window) {
  const doc = win.document;
  doc.title = 'MusoPhone';

  const appearance = document.documentElement.dataset.appearance;
  if (appearance) doc.documentElement.dataset.appearance = appearance;

  const head = doc.head;
  head.replaceChildren();

  const base = doc.createElement('base');
  base.href = document.baseURI;
  head.append(base);

  for (const node of Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))) {
    if ((node as HTMLElement).id === FLOATING_STYLE_ID) continue;
    if (node.tagName === 'STYLE') {
      const style = doc.createElement('style');
      style.textContent = node.textContent ?? '';
      head.append(style);
    } else if (node.tagName === 'LINK') {
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = (node as HTMLLinkElement).href;
      head.append(link);
    }
  }

  const widgetStyle = doc.createElement('style');
  widgetStyle.id = FLOATING_STYLE_ID;
  widgetStyle.textContent = `${PIP_DOCUMENT_CSS}\n${FLOATING_PLAYER_CSS}`;
  head.append(widgetStyle);

  doc.body.className = 'mpw-pip-body';
  const mount = doc.createElement('div');
  mount.id = PIP_MOUNT_ID;
  doc.body.replaceChildren(mount);
}

function openFloatingPlayer() {
  const api = documentPipApi();
  if (!api) {
    publish({ backend: 'inline', supported: false, window: null });
    return;
  }

  opening = true;
  let request: Promise<Window>;
  try {
    // Must be called in the click's user-activation turn, before any await.
    request = api.requestWindow({ width: 360, height: 300 });
  } catch {
    opening = false;
    publish({ backend: 'inline', supported: false, window: null });
    return;
  }

  void request.then(
    (win) => {
      opening = false;
      if (win.closed) return;
      try {
        preparePipDocument(win);
      } catch {
        try {
          win.close();
        } catch {}
        publish({ backend: 'inline', supported: false, window: null });
        return;
      }

      pipWindow = win;
      const onPageHide = () => {
        // The browser closed the PiP window itself (its own close button).
        if (pipWindow !== win) return;
        pipWindow = null;
        publish({ backend: null, supported: supportsDocumentPip(), window: null });
      };
      win.addEventListener('pagehide', onPageHide, { once: true });

      publish({ backend: 'pip', supported: true, window: win });
    },
    () => {
      // Blocked, denied, or a browser quirk: keep the feature usable in-page.
      opening = false;
      publish({ backend: 'inline', supported: true, window: null });
    },
  );
}

export function closeFloatingPlayer() {
  const win = pipWindow;
  pipWindow = null;
  opening = false;
  publish({ backend: null, supported: supportsDocumentPip(), window: null });
  if (win && !win.closed) {
    try {
      win.close();
    } catch {}
  }
}

/** Open the PiP window, or close it if it is already open. */
export function toggleFloatingPlayer() {
  if (snapshot.backend) {
    closeFloatingPlayer();
    return;
  }
  if (opening) return;
  openFloatingPlayer();
}
