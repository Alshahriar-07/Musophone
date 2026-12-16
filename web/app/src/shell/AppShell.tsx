import { lazy, Suspense, useEffect } from 'react';
import { resumeSession } from '@/party/listenTogether';
import { startPartySync } from '@/party/partySync';
import { useDiscordPresence } from '@/playback/discordPresence';
import { startHistoryReporting } from '@/playback/historyReporting';
import { startLivePresence } from '@/playback/livePresence';
import { usePlayer, getPlayhead } from '@/state/player';
import { useLyrics } from '@/lyrics/useLyrics';
import { Outlet, useLocation } from 'react-router';
import { PrefetchLink } from '@/components/PrefetchLink';
import { config } from '@/config';
import { useExtension } from '@/extension/useExtension';
import { isMobileBrowser } from '@/lib/platform';
import { useUi } from '@/state/ui';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { Banner, bannerButtonClass } from './Banner';
import { CoverBackdrop } from './CoverBackdrop';
import { pageTitleFor } from './TopBar';
import { FloatingPlayerHost } from '@/floating/FloatingPlayerHost';
import { MiniPlayerWindow } from './MiniPlayerWindow';
import { MobileNav } from './MobileNav';
import { PlayerBar } from './PlayerBar';
import { SidePanel } from './SidePanel';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

const mobile = isMobileBrowser();

// It carries am-lyrics; loaded the first time it opens, as the side panel's lyrics are.
const FullScreenPlayer = lazy(() => import('./FullScreenPlayer').then((m) => ({ default: m.FullScreenPlayer })));

/**
 * The document title follows the page, so tabs, history and shared links read
 * as MusoPhone pages rather than as one undifferentiated app.
 */
function useDocumentTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = pageTitleFor(pathname);
    document.title = page ? `${page} · MusoPhone` : 'MusoPhone — Premium music, uninterrupted';
  }, [pathname]);
}

/**
 * The app frame: full-bleed artwork behind a glass rail attached to the left
 * edge, the command bar, and the page filling the rest of the window. The
 * content column takes back whatever the rail's collapsed state frees; the
 * player dock floats over the page's foot and Up Next / Lyrics over its edge.
 */
/**
 * Feeds the floating Windows mini player the same synchronized lyrics the
 * in-app panel uses. It only mounts in the desktop build, so the web player
 * makes no extra lyrics requests.
 */
function DesktopLyricsBridge() {
  const lyrics = useLyrics();
  const videoId = usePlayer((s) => s.nowPlaying?.videoId ?? null);

  useEffect(() => {
    const desktop = (window as unknown as { musophoneDesktop?: { sendLyrics?: (payload: unknown) => void } })
      .musophoneDesktop;
    if (!desktop?.sendLyrics) return;
    const result = lyrics.data;
    const lines =
      result?.synced === true
        ? result.lines
            .map((line) => ({ t: line.timeMs, text: line.text.trim() }))
            .filter((line) => line.text.length > 0)
        : [];
    desktop.sendLyrics({ trackId: videoId, synced: lines.length > 0, lines });
  }, [lyrics.data, videoId]);

  return null;
}

export function AppShell() {
  const desktopBridge =
    typeof window !== 'undefined' && !!(window as unknown as { musophoneDesktop?: unknown }).musophoneDesktop;
  useDocumentTitle();
  const { pathname } = useLocation();
  useKeyboardShortcuts();
  useDiscordPresence();
  // Listen Together: pick a party back up after a reload, and keep the player in step with it.
  useEffect(() => {
    resumeSession();
    return startPartySync();
  }, []);
  // Plays into the account's YouTube Music history (Settings › Share Listening Activity).
  useEffect(() => startHistoryReporting(), []);
  // Counts this tab in the "listening now" figure beside the phone and PC apps.
  useEffect(() => startLivePresence(), []);

  // Native Windows Desktop synchronization (Mini Player, controls, state)
  useEffect(() => {
    const desktop = (window as unknown as {
      musophoneDesktop?: {
        sendPlayerState(state: unknown): void;
        onPlayerAction(cb: (action: string) => void): () => void;
      };
    }).musophoneDesktop;
    if (!desktop) return;

    const unsubPlayer = usePlayer.subscribe((state) => {
      const np = state.nowPlaying;
      const head = getPlayhead();
      desktop.sendPlayerState({
        title: np?.title || '',
        artist: np?.artist || '',
        artwork: np?.artworkUrl || '',
        duration: np?.durationSec || 0,
        progress: head?.sec || 0,
        isPlaying: state.status === 'playing',
      });
    });

    const unsubActions = desktop.onPlayerAction((action) => {
      const p = usePlayer.getState();
      if (action === 'play' || action === 'pause') {
        p.togglePlay();
      } else if (action === 'next') {
        p.next();
      } else if (action === 'prev') {
        p.previous();
      }
    });

    return () => {
      unsubPlayer();
      unsubActions();
    };
  }, []);

  const extension = useExtension();
  const bannerDismissed = useUi((s) => s.installBannerDismissed);
  const dismissBanner = useUi((s) => s.dismissInstallBanner);
  const fullScreen = useUi((s) => s.fullScreen);

  let banner = null;
  if (mobile) {
    banner = (
      <Banner
        title="MusoPhone is better in the app."
        detail="Phone browsers can’t run the MusoPhone extension. The Android app has everything."
        action={
          <a className={bannerButtonClass} href={config.androidAppUrl} target="_blank" rel="noreferrer">
            Get the App
          </a>
        }
      />
    );
  } else if (extension.state === 'missing' && !bannerDismissed) {
    banner = (
      <Banner
        title="Play YouTube Music with the extension."
        detail="Playback, YouTube Music sign-in, Spotify and Discord need it. Addons and lyrics work without it."
        action={
          <PrefetchLink className={bannerButtonClass} to="/extension">
            Get the Extension
          </PrefetchLink>
        }
        onDismiss={dismissBanner}
      />
    );
  }

  return (
    <div className="app-shell relative isolate flex h-dvh w-full flex-col overflow-hidden bg-stage">
      {/* The still charcoal stage: one light from above, no ornament. */}
      <div className="app-ambient" aria-hidden="true">
        <span className="app-ambient__light app-ambient__light--one" />
        <span className="app-ambient__light app-ambient__light--two" />
        <span className="app-ambient__light app-ambient__light--three" />
        <span className="app-ambient__beam" />
        <span className="app-ambient__vignette" />
      </div>

      {/* The current sleeve, behind the rail and the page. */}
      <CoverBackdrop />

      {/* Application body: the rail and the page share one flex row and one height. */}
      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        <Sidebar />
        <div className="ui-panel app-cover-surface relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-y-0 border-r-0 border-l border-hairline max-sm:border-l-0">
          <TopBar />
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <main
              id="scrollable-page"
              className="absolute inset-0 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]"
            >
              <div key={pathname} className="animate-page min-h-full pb-[152px]">
                <Outlet />
              </div>
            </main>
            <SidePanel />
            {banner}
            {/* The floating player holds its own place over the page foot, so
                the rail and sheet run the full height of the window behind it. */}
            <PlayerBar />
          </div>
        </div>
      </div>

      <MobileNav />
      <MiniPlayerWindow />
      <FloatingPlayerHost />
      {desktopBridge ? <DesktopLyricsBridge /> : null}
      {fullScreen && (
        <Suspense fallback={null}>
          <FullScreenPlayer />
        </Suspense>
      )}
    </div>
  );
}
