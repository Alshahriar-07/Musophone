import { Menu } from 'lucide-react';
import { useUi } from '@/state/ui';

/** Home's categories, as the Android v4.2 rail defines them. */
export type HomeCategory = 'all' | 'music' | 'playlist';

const CATEGORIES: { key: HomeCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'music', label: 'Music' },
  { key: 'playlist', label: 'Playlist' },
];

/**
 * Home's filter: one recessed segmented control, not three floating pills.
 * It sticks to the sheet's top edge with a single hairline.
 */
export function CategoryRail({
  selected,
  onSelect,
}: {
  selected: HomeCategory;
  onSelect: (category: HomeCategory) => void;
}) {
  const setDrawerOpen = useUi((s) => s.setDrawerOpen);

  return (
    <div className="app-sticky-glass sticky top-0 z-20 flex h-12 items-center gap-3 border-b border-hairline/70 bg-panel/55 px-5 backdrop-blur-xl max-sm:px-3">
      <button
        type="button"
        className="ui-icon-btn hidden size-8 shrink-0 max-sm:grid"
        aria-label="Open menu"
        onClick={() => setDrawerOpen(true)}
      >
        <Menu size={17} strokeWidth={1.8} />
      </button>

      <div className="ui-segmented shrink-0" role="group" aria-label="Filter Home">
        {CATEGORIES.map((category) => {
          const active = category.key === selected;
          return (
            <button
              key={category.key}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(category.key)}
              className="ui-segment"
            >
              {category.label}
            </button>
          );
        })}
      </div>

      <div className="min-w-0 flex-1" />
    </div>
  );
}
