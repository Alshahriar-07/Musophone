import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { artworkAtPixels, sizedArtwork } from '@/lib/artwork';
import { usePlayer } from '@/state/player';

/*
 * The whole app's background: the playing track's sleeve, small and blurred,
 * in one fixed layer behind the stage. It is the same source Now Playing's
 * MeshBackdrop reads (a 60px cut of the cover), only still: a blurred image is
 * cheaper to keep behind a scrolling page than a live backdrop-filter.
 *
 * The layer is only shown in the dark appearance and only once a cover has
 * loaded, so no track (or an unreadable sleeve) leaves the stage exactly as it
 * was. A new sleeve fades in over the old one; CSS honours reduced motion.
 *
 * The wash over the sleeve is light, so a white sleeve would wash out white
 * type. Each cover's average luminance is measured and only a bright one gets
 * the extra veil (see cover-backdrop__veil).
 */

interface Cover {
  url: string;
  key: number;
}

function subscribeToAppearance(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-appearance'] });
  return () => observer.disconnect();
}

/** The appearance actually applied to the document, including "System". */
function useDarkAppearance(): boolean {
  return useSyncExternalStore(
    subscribeToAppearance,
    () => document.documentElement.dataset.appearance !== 'light',
    () => true,
  );
}

/**
 * The sleeve's average lightness (0–1), read from the same 60px copy the
 * player's mesh measures. Cross-origin hosts that don't send CORS headers
 * leave the canvas unreadable; that cover is treated as unknown (no veil).
 */
async function coverLuminance(url: string): Promise<number | null> {
  try {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.src = artworkAtPixels(url, 60);
    await image.decode();
    const side = 8;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(image, 0, 0, side, side);
    const { data } = context.getImageData(0, 0, side, side);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += (0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!) / 255;
    }
    return sum / (data.length / 4);
  } catch {
    return null;
  }
}

export function CoverBackdrop() {
  const artworkUrl = usePlayer((s) => s.nowPlaying?.artworkUrl ?? null);
  const dark = useDarkAppearance();
  const [cover, setCover] = useState<{ current: Cover | null; previous: Cover | null }>({
    current: null,
    previous: null,
  });
  const [failed, setFailed] = useState(false);
  const [veil, setVeil] = useState(0);
  const [tone, setTone] = useState<'bright' | 'mid' | 'dark'>('mid');

  useEffect(() => {
    if (!artworkUrl) {
      setFailed(false);
      setVeil(0);
      setCover({ current: null, previous: null });
      return;
    }

    let live = true;
    const image = new Image();
    const src = sizedArtwork(artworkUrl, 40);
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.onload = () => {
      if (!live) return;
      setFailed(false);
      setCover((prev) => ({
        previous: prev.current,
        current: { url: src, key: (prev.current?.key ?? 0) + 1 },
      }));
    };
    image.onerror = () => {
      if (!live) return;
      setFailed(true);
      setCover({ current: null, previous: null });
    };
    image.src = src;

    return () => {
      live = false;
    };
  }, [artworkUrl]);

  const current = cover.current;
  const active = dark && !failed && current !== null;

  // Measure the sleeve's brightness once it is on screen; only bright covers
  // earn the extra veil, so dark art keeps the light wash untouched.
  useEffect(() => {
    if (!active || !artworkUrl) {
      setVeil(0);
      setTone('mid');
      return;
    }
    let live = true;
    coverLuminance(artworkUrl).then((luminance) => {
      if (!live || luminance === null) return;
      setVeil(Math.min(1, Math.max(0, (luminance - 0.5) / 0.35)));
      // Adaptive surface contrast: bright sleeves get darker glass and a
      // stronger veil; dark sleeves keep the glass lighter and the colour open.
      setTone(luminance > 0.55 ? 'bright' : luminance < 0.28 ? 'dark' : 'mid');
    });
    return () => {
      live = false;
    };
  }, [active, artworkUrl]);

  // The attribute, not the layer, decides which surfaces go glass. It lands
  // before paint so turning the backdrop off never flashes the stage.
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!active) return;
    root.dataset.coverBackdrop = 'on';
    root.dataset.coverTone = tone;
    return () => {
      delete root.dataset.coverBackdrop;
      delete root.dataset.coverTone;
    };
  }, [active, tone]);

  if (!active) return null;

  return (
    <div className="cover-backdrop" aria-hidden="true">
      {cover.previous && (
        <img
          key={cover.previous.key}
          className="cover-backdrop__image"
          src={cover.previous.url}
          alt=""
          referrerPolicy="no-referrer"
          decoding="async"
        />
      )}
      <img
        key={current.key}
        className="cover-backdrop__image cover-backdrop__image--in"
        src={current.url}
        alt=""
        referrerPolicy="no-referrer"
        decoding="async"
      />
      <div className="cover-backdrop__scrim" />
      <div className="cover-backdrop__veil" style={{ opacity: veil }} />
    </div>
  );
}
