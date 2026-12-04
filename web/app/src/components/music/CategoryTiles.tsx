import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PrefetchLink } from '@/components/PrefetchLink';
import { firstBrowseArtwork } from '@/data/music/mappers';
import { browseQuery, useYouTubeReady } from '@/data/music/queries';
import { sizedArtwork } from '@/lib/artwork';
import type { Category, CategoryGroup } from '@/data/music/types';
import { browseHref } from './links';

/**
 * True once the element is near the viewport. Tile artwork loads the way
 * the phone's does — in the background, as tiles arrive — rather than in
 * one burst of browse requests for every category on the page.
 */
function useNearViewport<T extends HTMLElement>(rootMargin = '600px') {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (!('IntersectionObserver' in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near, rootMargin]);
  return { ref, near };
}

const tile =
  'group/tile relative flex aspect-video items-end overflow-hidden rounded-[10px] border border-hairline bg-panel px-3.5 py-3 transition-[transform,background-color,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-hairline-strong hover:bg-raised';

function CategoryTile({ category }: { category: Category }) {
  const { ready } = useYouTubeReady();
  const { ref, near } = useNearViewport<HTMLLIElement>();
  const [loaded, setLoaded] = useState(false);
  // The same query BrowsePage runs, so borrowing the cover also warms the
  // page the tile opens — the phone caches the shelves for the same reason.
  const browse = useQuery({ ...browseQuery(category.link), enabled: ready && near });
  const borrowed = browse.data ? firstBrowseArtwork(browse.data) : null;
  // Wide stills keep their fixed size; square covers are asked for at tile size.
  const artwork = borrowed ? (borrowed.wide ? borrowed.thumbnail : sizedArtwork(borrowed.thumbnail, 480)) : null;
  return (
    <li ref={ref}>
      <PrefetchLink to={browseHref(category.link)} className={tile}>
        {artwork && (
          <>
            <img
              src={artwork}
              alt=""
              // As with Artwork: googleusercontent throttles by Referer.
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              draggable={false}
              onLoad={() => setLoaded(true)}
              className={`absolute inset-0 size-full object-cover transition-[opacity,transform] duration-500 ease-out group-hover/tile:scale-[1.02] ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ objectPosition: '50% 30%' }}
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.62)_0%,rgb(0_0_0/0.18)_52%,transparent_100%)]"
            />
          </>
        )}
        {!artwork && (
          <span
            aria-hidden="true"
            className="absolute top-3.5 right-3.5 size-2 rounded-full opacity-80"
            style={{ backgroundColor: category.color }}
          />
        )}
        <span className="relative text-[13.5px] font-semibold tracking-[-0.01em] text-primary">{category.title}</span>
      </PrefetchLink>
    </li>
  );
}

/**
 * Browse categories: 16:9 tiles showing the category's own first cover,
 * with the label on the lower left. A category with no cover yet is a plain
 * charcoal tile with its colour as one small dot — no invented artwork.
 */
export function CategoryTiles({ groups }: { groups: CategoryGroup[] }) {
  return (
    <>
      {groups.map((group) => (
        <section key={group.title} className="pt-5" aria-label={group.title}>
          <h2 className="ui-page ui-section-title">{group.title}</h2>
          <ul className="ui-page mt-3 mb-8 grid grid-cols-4 gap-3 max-lg:grid-cols-3 max-[607px]:grid-cols-2">
            {group.categories.map((category) => (
              <CategoryTile key={`${category.title}-${category.link.params}`} category={category} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
