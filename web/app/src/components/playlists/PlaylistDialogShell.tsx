import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface PlaylistDialogShellProps {
  title: string;
  detail?: string;
  /** Closing is refused while a request is in flight, so a result is never lost. */
  locked?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * The Create / Add playlist card. Same glass, scrim and zoom as the lyrics
 * settings modal (report §8), with the keyboard manners a dialog needs:
 * Escape closes, Tab stays inside, and focus returns to the + afterwards.
 */
export function PlaylistDialogShell({ title, detail, locked, onClose, children, footer }: PlaylistDialogShellProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const detailId = useId();
  const close = useRef(onClose);
  close.current = onClose;
  const isLocked = useRef(locked);
  isLocked.current = locked;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = panel.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusable = () =>
      [...(node?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])') ?? [])].filter(
        (element) => element.offsetParent !== null,
      );

    (node?.querySelector<HTMLElement>('[data-autofocus]') ?? focusable()[0])?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLocked.current) {
        event.stopPropagation();
        close.current();
      } else if (event.key === 'Tab') {
        const items = focusable();
        const first = items[0];
        const last = items.at(-1);
        if (!first || !last) return;
        if (event.shiftKey && (document.activeElement === first || !node?.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !node?.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-(--z-modal) grid animate-fade place-items-center bg-scrim p-3 backdrop-blur-[6px] sm:p-6"
      onPointerDown={(event) => event.target === event.currentTarget && !locked && onClose()}
    >
      <div
        ref={panel}
        className="glass-dialog flex max-h-[min(740px,calc(100vh-24px))] w-[min(540px,calc(100vw-24px))] animate-zoom flex-col rounded-[12px] border border-white/[0.08]"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={detail ? detailId : undefined}
      >
        <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div className="min-w-0">
            <h2 id={titleId} className="type-[700_20px/26px] tracking-[-0.02em]">
              {title}
            </h2>
            {detail && (
              <p id={detailId} className="mt-1 type-callout text-secondary">
                {detail}
              </p>
            )}
          </div>
          <button
            className="press grid size-8 flex-none place-items-center rounded-[6px] bg-quinary text-secondary shadow-[inset_0_1px_0_var(--tileRim),inset_0_0_0_1px_var(--tileHairline)] hover:text-primary disabled:opacity-40"
            aria-label="Close"
            disabled={locked}
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <footer className="border-t-[0.5px] border-t-divider px-5 py-3.5">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
