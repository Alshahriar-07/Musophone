import { useEffect, useState } from 'react';

/**
 * The colours a sleeve gives a surface: a darkened cut for a tinted pane and a
 * brighter, more saturated cut for the player's ambient glow.
 *
 * Read once per URL and kept, so flipping through a queue does not re-decode
 * artwork that has already been seen and a cover is never sampled twice. The
 * cache holds the answer *including* "no palette", so a sleeve the browser
 * will not let us read does not get retried on every render.
 */
export interface ArtworkPalette {
  /** A low-lightness cut that white text clears contrast on. */
  tint: string;
  /** A mid-lightness, saturated cut for a soft light behind glass. */
  glow: string;
}

const cache = new Map<string, ArtworkPalette | null>();
const CACHE_ENTRIES = 96;

/** A 24×24 read is enough to find a dominant colour and cheap to decode. */
const SAMPLE = 24;

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: h * 360, s, l };
}

/**
 * The sleeve's dominant colour, cut two ways.
 *
 * Pixels are weighted towards colour rather than towards whatever is most
 * common: a sleeve that is four-fifths black sky would otherwise tint the bar
 * black. Near-black and blown-out pixels are dropped outright. The tint is
 * held at a fixed low lightness so white text clears contrast on every cover;
 * the glow is kept brighter and its saturation capped so the bar never becomes
 * a neon slab.
 */
function samplePalette(image: HTMLImageElement): ArtworkPalette | null {
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE;
  canvas.height = SAMPLE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, SAMPLE, SAMPLE);

  let data: Uint8ClampedArray;
  try {
    data = context.getImageData(0, 0, SAMPLE, SAMPLE).data;
  } catch {
    // A cross-origin sleeve without CORS headers taints the canvas.
    return null;
  }

  let red = 0;
  let green = 0;
  let blue = 0;
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const a = data[i + 3]!;
    if (a < 128) continue;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (luminance < 0.05 || luminance > 0.96) continue;
    const saturation = max === 0 ? 0 : (max - min) / max;
    // Colour counts for far more than brightness: a flat grey backdrops the
    // cover, the one saturated thing on it is what the bar should wear.
    const weight = 0.15 + saturation * saturation * 0.85;
    red += r * weight;
    green += g * weight;
    blue += b * weight;
    total += weight;
  }
  if (total === 0) return null;

  const hsl = rgbToHsl(red / total, green / total, blue / total);
  const hue = Math.round(hsl.h);
  const tintSaturation = Math.round(Math.min(Math.max(hsl.s, 18), 52));
  const glowSaturation = Math.round(Math.min(Math.max(hsl.s, 52), 82));
  return {
    tint: `hsl(${hue} ${tintSaturation}% 17%)`,
    glow: `hsl(${hue} ${glowSaturation}% 58%)`,
  };
}

/** The palette for `url`, or null while it is unknown / unavailable. */
export function useArtworkPalette(url: string | null | undefined): ArtworkPalette | null {
  const [palette, setPalette] = useState<ArtworkPalette | null>(() => (url ? (cache.get(url) ?? null) : null));

  useEffect(() => {
    if (!url) {
      setPalette(null);
      return;
    }
    if (cache.has(url)) {
      setPalette(cache.get(url) ?? null);
      return;
    }

    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      const next = samplePalette(image);
      cache.set(url, next);
      if (cache.size > CACHE_ENTRIES) {
        const oldest = cache.keys().next().value;
        if (oldest) cache.delete(oldest);
      }
      if (!cancelled) setPalette(next);
    };
    image.onerror = () => {
      cache.set(url, null);
      if (!cancelled) setPalette(null);
    };
    image.src = url;

    return () => {
      cancelled = true;
    };
  }, [url]);

  return palette;
}

/** The darkened tint for `url`, or null while it is unknown / unavailable. */
export function useArtworkTint(url: string | null | undefined): string | null {
  return useArtworkPalette(url)?.tint ?? null;
}
