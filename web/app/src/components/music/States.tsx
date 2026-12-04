import { LogoMark } from '@/components/icons/LogoMark';
import { PrefetchLink } from '@/components/PrefetchLink';
import { recheckExtension, useExtension } from '@/extension/useExtension';

/** A page-sized message: an inset panel, a mark, one sentence, one action. */
export const stateStyles = {
  state: 'ui-panel mx-auto my-12 flex w-[min(520px,100%)] flex-col items-center gap-3 rounded-[16px] px-8 py-11 text-center',
  mark: 'grid size-12 place-items-center rounded-[11px] border border-hairline bg-white/[0.04] text-primary',
  title: 'text-[17px] font-semibold tracking-[-0.015em] text-primary',
  detail: 'max-w-[400px] text-[13px] leading-[19px] text-secondary',
  footnote: 'mt-0.5 max-w-[390px] text-[11.5px] leading-[16px] text-tertiary',
  actions: 'mt-3 flex flex-wrap items-center justify-center gap-3',
  button: 'ui-btn ui-btn-primary',
  quietButton: 'ui-btn ui-btn-quiet',
};

/**
 * In place of a YouTube page when the extension isn't answering: an
 * invitation, plus what the last handshake actually saw and a way to retry.
 */
export function NeedsExtension({ what = 'YouTube Music' }: { what?: string }) {
  const status = useExtension();
  const hint = status.state === 'missing' ? status.diagnostics.hint : null;
  return (
    <div className={stateStyles.state}>
      <span className={stateStyles.mark}>
        <LogoMark size={32} />
      </span>
      <p className={stateStyles.title}>Browse {what} with the MusoPhone extension</p>
      <p className={stateStyles.detail}>
        The extension lets this page reach YouTube Music from your own browser. Addons and lyrics work without it.
      </p>
      <div className={stateStyles.actions}>
        <PrefetchLink to="/extension" className={stateStyles.button}>
          Get the Extension
        </PrefetchLink>
        <button className={stateStyles.quietButton} onClick={() => void recheckExtension()}>
          Check again
        </button>
      </div>
      {hint && <p className={stateStyles.footnote}>{hint}</p>}
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className={stateStyles.state}>
      <span className={stateStyles.mark}>
        <LogoMark size={30} />
      </span>
      <p className={stateStyles.title}>Couldn’t load this page</p>
      <p className={stateStyles.detail}>{error instanceof Error ? error.message : String(error)}</p>
      <div className={stateStyles.actions}>
        <button className={stateStyles.button} onClick={onRetry}>
          Try Again
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className={stateStyles.state}>
      <span className={stateStyles.mark}>
        <LogoMark size={30} />
      </span>
      <p className={stateStyles.title}>{title}</p>
      {detail && <p className={stateStyles.detail}>{detail}</p>}
    </div>
  );
}

/** A later page of a long list failed: what's loaded stays, with a way to try again. */
export function LoadMoreError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="ui-page flex items-center justify-center gap-2.5 pt-6 pb-10 text-[12px] text-secondary">
      <span>Couldn’t load more.</span>
      <button className="text-[12px] font-semibold text-primary hover:underline" onClick={onRetry}>
        Try Again
      </button>
    </div>
  );
}
