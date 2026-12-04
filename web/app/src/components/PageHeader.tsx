import type { ReactNode } from 'react';

/**
 * The page's title row: one display line on the page's own left edge, with
 * room for a single quiet control on the right. No glow, no ornament — the
 * type carries it.
 */
export function PageHeader({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <div className="ui-page flex items-end justify-between gap-4 pt-8 pb-2">
      <h1 className="ui-page-title min-w-0 truncate">{title}</h1>
      {trailing}
    </div>
  );
}
