import type { ReactNode } from 'react';

/**
 * The page's opening: one clear display line on the page's own left edge, an
 * optional supporting line and room for a single quiet control on the right.
 * No glow, no ornament — the type carries it.
 */
export function PageHeader({
  title,
  subtitle,
  trailing,
  size = 'page',
}: {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  size?: 'page' | 'display';
}) {
  return (
    <div className={`ui-page flex items-end justify-between gap-4 pt-7 pb-4 ${size === 'display' ? 'pt-6 pb-3' : ''}`}>
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className={`${size === 'display' ? 'ui-display-title' : 'ui-page-title'} min-w-0 truncate`}>{title}</h1>
        {subtitle && <p className="ui-page-subtitle max-w-[56ch]">{subtitle}</p>}
      </div>
      {trailing}
    </div>
  );
}
