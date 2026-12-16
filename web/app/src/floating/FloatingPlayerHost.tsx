import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { usePlayer } from '@/state/player';
import { useFloatingPlayer, FLOATING_STYLE_ID, PIP_MOUNT_ID } from './controller';
import { FloatingPlayerWidget } from './FloatingPlayerWidget';
import { FLOATING_PLAYER_CSS, INLINE_HOST_CSS } from './floatingPlayerStyles';

/**
 * Hosts the floating music widget. With Document Picture-in-Picture it portals
 * the widget into the PiP document; without it, it renders the same widget in
 * a resizable fixed panel in the page. The host is mounted once in AppShell.
 */
export function FloatingPlayerHost() {
  const snapshot = useFloatingPlayer();
  const trackTitle = usePlayer((s) => s.nowPlaying?.title ?? null);
  const artist = usePlayer((s) => s.nowPlaying?.artist ?? null);

  // Keep the PiP window's own title in step with the current song.
  useEffect(() => {
    const doc = snapshot.window?.document;
    if (!doc) return;
    doc.title = trackTitle ? `${trackTitle}${artist ? ` · ${artist}` : ''}` : 'MusoPhone';
  }, [snapshot.window, trackTitle, artist]);

  // The inline fallback uses the widget's own stylesheet, injected only while
  // the fallback is open so a normal page load carries no extra styles.
  useEffect(() => {
    if (snapshot.backend !== 'inline') return;
    let style = document.getElementById(FLOATING_STYLE_ID) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = FLOATING_STYLE_ID;
      style.textContent = `${FLOATING_PLAYER_CSS}\n${INLINE_HOST_CSS}`;
      document.head.append(style);
    }
    return () => {
      style?.remove();
    };
  }, [snapshot.backend]);

  if (snapshot.backend === 'pip' && snapshot.window) {
    const mount = snapshot.window.document.getElementById(PIP_MOUNT_ID);
    if (!mount) return null;
    return createPortal(
      <FloatingPlayerWidget variant="pip" portalDocument={snapshot.window.document} />,
      mount,
    );
  }

  if (snapshot.backend === 'inline') {
    return createPortal(
      <div className="mpw-inline-shell">
        <FloatingPlayerWidget variant="inline" />
      </div>,
      document.body,
    );
  }

  return null;
}
