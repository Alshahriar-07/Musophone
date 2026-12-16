import { PageHeader } from '@/components/PageHeader';
import { SkeletonBlock, SkeletonLine } from '@/components/Skeleton';
import { ThemeToggle } from '@/components/ThemeToggle';
import { DetailSkeleton } from './DetailSkeleton';
import { ShelfSkeleton } from './ShelfSkeleton';

// Route fallbacks. They live in the main bundle, so a route's skeleton shows
// before its own chunk has loaded. The title is real text: it's known up front.

const sectionTitle = 'mx-(--body-gutter) mt-3';

export function HomeSkeleton({ header = true }: { header?: boolean }) {
  return (
    <div aria-busy="true">
      {header && <PageHeader title="Home" trailing={<ThemeToggle />} size="display" />}
      {/* Featured recommendation */}
      <div className="ui-page mb-6">
        <div className="flex flex-col gap-4 rounded-[14px] border border-hairline bg-panel/50 p-4 sm:flex-row sm:items-center sm:gap-5">
          <SkeletonBlock className="size-32 shrink-0 sm:size-[164px]" radius="10px" />
          <div className="flex flex-1 flex-col gap-2">
            <SkeletonLine lineHeight={12} fontSize={12} width={96} />
            <SkeletonLine lineHeight={26} fontSize={22} width="46%" />
            <SkeletonLine lineHeight={16} fontSize={13} width="30%" />
            <SkeletonBlock width={78} height={32} radius="8px" />
          </div>
        </div>
      </div>
      {/* Jump Back In */}
      <div className="ui-page mb-6">
        <SkeletonLine lineHeight={26} fontSize={20} width={150} />
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 min-[1260px]:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex h-16 items-center gap-3 rounded-[10px] border border-hairline/70 bg-panel/35 p-2">
              <SkeletonBlock width={48} height={48} radius="6px" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <SkeletonLine lineHeight={13} fontSize={13} width="72%" />
                <SkeletonLine lineHeight={11} fontSize={12} width="46%" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <ShelfSkeleton kind="square" variant="feature" />
      <ShelfSkeleton kind="tracks" />
      <ShelfSkeleton kind="square" />
    </div>
  );
}

export function NewSkeleton() {
  return (
    <div aria-busy="true">
      <PageHeader title="Explore" />
      <ShelfSkeleton kind="editorial" title={false} />
      <ShelfSkeleton kind="tracks" />
      <ShelfSkeleton kind="square" />
      <ShelfSkeleton kind="square" />
    </div>
  );
}

export function SearchSkeleton() {
  return (
    <div aria-busy="true">
      <div className="flex justify-center px-(--body-gutter) py-3" aria-hidden="true">
        <SkeletonBlock width="min(600px, 100%)" height={36} radius="7px" />
      </div>
      <div className={sectionTitle} aria-hidden="true">
        <SkeletonLine lineHeight={22} fontSize={17} width={160} />
      </div>
      <div
        className="mx-(--body-gutter) mt-3 mb-8 grid grid-cols-[repeat(4,1fr)] gap-5 max-lg:grid-cols-[repeat(3,1fr)] max-[607px]:grid-cols-[repeat(2,1fr)]"
        aria-hidden="true"
      >
        {Array.from({ length: 16 }, (_, i) => (
          <SkeletonBlock key={i} aspectRatio="16 / 9" radius="var(--radius-artwork-large)" />
        ))}
      </div>
    </div>
  );
}

export function AlbumSkeleton() {
  return <DetailSkeleton />;
}

export function PlaylistSkeleton() {
  return <DetailSkeleton rowArtwork rows={10} />;
}

export function ArtistSkeleton() {
  return (
    <div aria-busy="true">
      {/* The artist hero is ~1.93:1 of the content column (604px tall at 1165px). */}
      <SkeletonBlock className="aspect-[1165/604] max-h-[70vh] w-full" radius={0} />
      <ShelfSkeleton kind="tracks" />
      <ShelfSkeleton kind="square" />
      <ShelfSkeleton kind="square" />
      <ShelfSkeleton kind="circle" />
    </div>
  );
}

export function PlainSkeleton() {
  return (
    <div aria-busy="true" className={sectionTitle}>
      <SkeletonLine lineHeight={40} fontSize={34} width={220} style={{ marginTop: 32 }} />
    </div>
  );
}
