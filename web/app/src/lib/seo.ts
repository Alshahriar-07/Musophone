import { FAQ_ITEMS } from '@/content/faq';

/**
 * Per-route head metadata. The static index.html describes the homepage for
 * crawlers that do not run JavaScript; this keeps the title, description,
 * canonical URL, social cards and robots directive correct after navigation
 * for every other route too.
 */
export const SITE_URL = 'https://musophone.vercel.app';
const DEFAULT_TITLE = 'MusoPhone — Free Music Player for Web & Android';
const DEFAULT_DESCRIPTION =
  'MusoPhone is an independent, free music player for the web, Android and your browser. Play your library, synced lyrics, playlists and lossless audio.';

interface RouteSeo {
  match: RegExp;
  title: string;
  description: string;
  indexable: boolean;
  canonical?: string;
  jsonLd?: () => Record<string, unknown>;
}

function faqJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

const ROUTES: RouteSeo[] = [
  {
    match: /^\/$|^\/home\/?$/,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    indexable: true,
    canonical: `${SITE_URL}/`,
  },
  {
    match: /^\/new\/?$/,
    title: 'Explore Music — MusoPhone',
    description:
      'Explore new releases, mood mixes and top picks for you in MusoPhone, the free music player for the web and Android.',
    indexable: true,
  },
  {
    match: /^\/spotify\/?$/,
    title: 'Spotify Playlists — MusoPhone',
    description:
      'Open and play your Spotify playlists inside MusoPhone alongside your own library, synced lyrics and YouTube Music account.',
    indexable: true,
  },
  {
    match: /^\/extension\/?$/,
    title: 'MusoPhone Browser Extension — Play in Your Browser',
    description:
      'Install the MusoPhone extension for Chromium and Firefox to enable playback, YouTube Music sign-in, Spotify and Discord inside the web player.',
    indexable: true,
  },
  {
    match: /^\/about\/?$/,
    title: 'About MusoPhone — Creator, Features & FAQ',
    description:
      'Learn who makes MusoPhone, which platforms it supports, its open-source licence, credits and answers to common questions about the music player.',
    indexable: true,
    jsonLd: faqJsonLd,
  },
  {
    match: /^\/search\/?$/,
    title: 'Search Music — MusoPhone',
    description: 'Search songs, albums, artists and playlists in MusoPhone.',
    indexable: false,
  },
  {
    match: /^\/library(?:\/|$)/,
    title: 'Your Library — MusoPhone',
    description: 'Your playlists, albums, artists and songs in MusoPhone.',
    indexable: false,
  },
  {
    match: /^\/album(?:\/|$)/,
    title: 'Album — MusoPhone',
    description: 'Listen to an album in MusoPhone.',
    indexable: false,
  },
  {
    match: /^\/artist(?:\/|$)/,
    title: 'Artist — MusoPhone',
    description: 'Listen to an artist in MusoPhone.',
    indexable: false,
  },
  {
    match: /^\/playlist(?:\/|$)/,
    title: 'Playlist — MusoPhone',
    description: 'Listen to a playlist in MusoPhone.',
    indexable: false,
  },
  {
    match: /^\/browse(?:\/|$)/,
    title: 'Browse — MusoPhone',
    description: 'Browse music in MusoPhone.',
    indexable: false,
  },
  {
    match: /^\/settings\/listen-together|^\/invite(?:\/|$)/,
    title: 'Listen Together — MusoPhone',
    description: 'Listen to music in sync with friends using MusoPhone Listen Together.',
    indexable: false,
  },
  {
    match: /^\/settings(?:\/|$)/,
    title: 'Settings — MusoPhone',
    description: 'MusoPhone settings and privacy.',
    indexable: false,
  },
  {
    match: /^\/debug\/?$/,
    title: 'Debug — MusoPhone',
    description: 'MusoPhone diagnostics.',
    indexable: false,
  },
];

const FALLBACK: RouteSeo = {
  match: /.*/,
  title: 'Page Not Found — MusoPhone',
  description: DEFAULT_DESCRIPTION,
  indexable: false,
};

function resolve(pathname: string): RouteSeo {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return ROUTES.find((route) => route.match.test(clean)) ?? FALLBACK;
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function setRouteJsonLd(data: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('route-jsonld');
  if (!data) {
    existing?.remove();
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script');
  script.id = 'route-jsonld';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}

/** Update the document head for the current route. Safe to call on every navigation. */
export function applyRouteSeo(pathname: string): void {
  if (typeof document === 'undefined') return;
  const seo = resolve(pathname);
  const canonical = seo.canonical ?? `${SITE_URL}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`;

  document.title = seo.title;
  setMeta('meta[name="description"]', 'name', 'description', seo.description);
  setMeta(
    'meta[name="robots"]',
    'name',
    'robots',
    seo.indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, follow',
  );
  setCanonical(canonical);

  setMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonical);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description);
  setMeta('meta[name="twitter:url"]', 'name', 'twitter:url', canonical);

  setRouteJsonLd(seo.jsonLd ? seo.jsonLd() : null);
}
