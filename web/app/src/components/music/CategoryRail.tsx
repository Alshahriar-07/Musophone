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
 * The Android v4.2 top navigation, on the page it belongs to: the drawer's
 * handle at the far left, then the categories as compact pills.
 *
 * It is the Android rail's material, not a floating bar — one shaded band,
 * transparent at the top edge and dark by the chips, with a light blur so the
 * page reads as continuing underneath. The selection is the theme accent, the
 * same "one of these is chosen" state the app's other filters use.
 *
 * The rail sticks to the top of the scrolling page, which is what makes it
 * navigation rather than a header: whatever is under it dims and softens as
 * it passes, exactly as the phone's does.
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
    <div className="sticky top-0 z-20 -mt-1 flex items-center gap-1 bg-gradient-to-b from-black/5 via-black/70 to-black/88 px-2 pt-2 pb-2.5 shadow-[0_14px_26px_-18px_rgba(0,0,0,0.85)] backdrop-blur-[6px]">
      {/* The drawer's handle is the phone's: on a wide screen the sidebar is
          already standing, so the rail begins with the categories. */}
      <button
        type="button"
        className="hidden size-9 shrink-0 place-items-center rounded-full text-primary/90 transition-colors hover:bg-white/10 hover:text-primary active:scale-95 max-sm:grid"
        aria-label="Open menu"
        onClick={() => setDrawerOpen(true)}
      >
        <Menu size={20} strokeWidth={2} />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CATEGORIES.map((category) => {
          const active = category.key === selected;
          return (
            <button
              key={category.key}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(category.key)}
              className={`h-8 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-colors active:scale-95 ${
                active
                  ? 'bg-key text-white'
                  : 'bg-black/40 text-white/80 hover:bg-black/55 hover:text-white'
              }`}
            >
              {category.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
