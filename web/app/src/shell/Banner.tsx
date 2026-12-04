import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface BannerProps {
  title: string;
  detail: string;
  action: ReactNode;
  onDismiss?: () => void;
}

/**
 * The invitation to install the extension (or the app, on a phone): a compact
 * charcoal card laid over the sheet's foot, above the dock. It carries one
 * action and can be dismissed.
 */
export function Banner({ title, detail, action, onDismiss }: BannerProps) {
  return (
    <div
      className="ui-dialog pointer-events-auto absolute bottom-3 left-3 z-(--z-web-chrome) flex w-[min(430px,calc(100%-1.5rem))] animate-rise items-center gap-3 rounded-[12px] px-3.5 py-2.5"
      role="region"
      aria-label={title}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold leading-[17px]">{title}</p>
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-[15px] text-secondary">{detail}</p>
      </div>
      <div className="shrink-0">{action}</div>
      {onDismiss && (
        <button
          className="ui-icon-btn -mr-1 size-6 shrink-0"
          onClick={onDismiss}
          aria-label="Dismiss"
        >
          <X size={14} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

export const bannerButtonClass = 'ui-btn ui-btn-primary ui-btn-sm';
