import { type ReactNode, useEffect, useId, useRef, useState } from 'react';

/** Displacement map: neutral in the middle (no bending), strong along the rim. */
function lensMap(w: number, h: number, radius: number) {
  const rim = 18;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
<defs>
<linearGradient id="r"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>
<linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#00f"/></linearGradient>
</defs>
<rect width="${w}" height="${h}" fill="#000"/>
<rect width="${w}" height="${h}" fill="url(#r)"/>
<rect width="${w}" height="${h}" fill="url(#b)" style="mix-blend-mode:screen"/>
<rect x="${rim}" y="${rim}" width="${w - rim * 2}" height="${h - rim * 2}" rx="${radius - rim / 2}" fill="rgb(128,0,128)" style="filter:blur(10px)"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * A pane of glass that bends what is behind it. The refraction needs an SVG
 * filter inside backdrop-filter, which only Chromium draws; other browsers
 * ignore that declaration and keep the plain blur.
 */
export function LiquidGlass({ children, className = '' }: { children: ReactNode; className?: string }) {
  const radius = 16;
  const id = `lg${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [chromium] = useState(() => 'chrome' in window);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const filter = chromium && size.w ? `url(#${id}) blur(1px) saturate(1.6)` : 'blur(20px) saturate(1.8)';

  return (
    <div
      ref={ref}
      className={className}
      style={{
        borderRadius: radius,
        background: 'rgb(12 14 22 / 0.28)',
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        boxShadow:
          'inset 1px 1px 1px rgb(255 255 255 / 0.45), inset -1px -1px 1px rgb(255 255 255 / 0.2), inset 0 0 18px rgb(255 255 255 / 0.08), 0 16px 48px rgb(0 0 0 / 0.45)',
      }}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={size.w ? lensMap(size.w, size.h, radius) : undefined} width={size.w} height={size.h} result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale={-50} xChannelSelector="R" yChannelSelector="B" />
        </filter>
      </svg>
      {children}
    </div>
  );
}