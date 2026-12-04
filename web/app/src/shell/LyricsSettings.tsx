import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getBridge } from '@/extension/bridge';
import { LYRIC_EXTENSION_ORIGINS as EXTENSION_ORIGINS } from '@/lyrics/http';
import { useLyricsSettings } from '@/lyrics/settings';
import { sourceById } from '@/lyrics/sources';

const section = 'mx-1 mt-5 mb-1.5 text-[10.5px] font-semibold tracking-[0.1em] text-tertiary uppercase';
const note = 'mx-1 mb-2 text-[12px] leading-[17px] text-secondary';
const group = 'overflow-hidden rounded-[10px] border border-hairline bg-white/[0.02]';
const row = 'flex items-center gap-2 py-2.5 pr-2.5 pl-3';
const toggle = 'flex min-w-0 flex-1 cursor-pointer items-center gap-2.5';
const checkbox = 'size-4 accent-key';
const moveButton = 'grid size-[26px] place-items-center rounded-[6px] text-secondary transition-colors enabled:hover:bg-white/[0.07] enabled:hover:text-primary disabled:opacity-30';

/**
 * Lyric providers, as the desktop's settings have them: switch each on or
 * off, put them in order, prefer syllable timing, and the PaxSenix key. Plus
 * the one thing only the web needs: letting the extension reach the hosts a
 * page can't.
 */
export function LyricsSettings({ onClose }: { onClose: () => void }) {
  const {
    order,
    disabled,
    preferSyllables,
    latinScript,
    paxsenixKey,
    setEnabled,
    move,
    setPreferSyllables,
    setLatinScript,
    setPaxsenixKey,
    reset,
  } = useLyricsSettings();
  const [granted, setGranted] = useState<string[] | null>(null);
  const [key, setKey] = useState(paxsenixKey);

  useEffect(() => {
    const check = () =>
      void getBridge()
        ?.call('lyrics.permissions', { origins: EXTENSION_ORIGINS })
        .then((r) => setGranted(r.granted))
        .catch(() => setGranted(null));
    check();
    window.addEventListener('focus', check);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('focus', check);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const missing = granted ? EXTENSION_ORIGINS.filter((o) => !granted.includes(o)) : [];

  return createPortal(
    // A modal (report §8): scrim, 14px card radius, fade with a slight zoom, 30px close circle.
    <div
      className="ui-scrim fixed inset-0 z-(--z-modal) grid animate-fade place-items-center"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="ui-dialog flex max-h-[min(720px,calc(100vh-48px))] w-[min(520px,calc(100vw-32px))] animate-zoom flex-col rounded-[14px]"
        role="dialog"
        aria-modal="true"
        aria-label="Lyric settings"
      >
        <header className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em]">Lyrics</h2>
          <button
            className="ui-icon-btn size-8"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </header>

        <div className="overflow-y-auto px-5 pb-5">
          <h3 className={section}>Providers</h3>
          <p className={note}>Asked all at once; the first in this order with word-timed lyrics wins.</p>
          <ol className={group}>
            {order.map((id, index) => {
              const source = sourceById(id)!;
              const on = !disabled.includes(id);
              return (
                <li key={id} className={`${row} [&+&]:border-t [&+&]:border-t-hairline`}>
                  <label className={toggle}>
                    <input type="checkbox" className={checkbox} checked={on} onChange={(e) => setEnabled(id, e.currentTarget.checked)} />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[12.5px] font-medium">{source.label}</span>
                      <span className="truncate text-[11.5px] text-secondary">{source.detail}</span>
                    </span>
                  </label>
                  <span className="flex gap-0.5">
                    <button className={moveButton} aria-label={`Move ${source.label} up`} disabled={index === 0} onClick={() => move(id, -1)}>
                      <ArrowUp size={14} />
                    </button>
                    <button className={moveButton} aria-label={`Move ${source.label} down`} disabled={index === order.length - 1} onClick={() => move(id, 1)}>
                      <ArrowDown size={14} />
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>

          <label className={`${group} ${toggle} py-2 pr-2.5 pl-3`}>
            <input type="checkbox" className={checkbox} checked={preferSyllables} onChange={(e) => setPreferSyllables(e.currentTarget.checked)} />
            <span className="flex min-w-0 flex-col">
              <span className="text-[12.5px] font-medium">Prefer syllable timing</span>
              <span className="truncate text-[11.5px] text-secondary">Keep looking past a line-timed answer for a word-timed one.</span>
            </span>
          </label>

          <label className={`${group} ${toggle} mt-2 py-2 pr-2.5 pl-3`}>
            <input type="checkbox" className={checkbox} checked={latinScript} onChange={(e) => setLatinScript(e.currentTarget.checked)} />
            <span className="flex min-w-0 flex-col">
              <span className="text-[12.5px] font-medium">Latin script</span>
              <span className="text-[11.5px] text-secondary">
                Bengali as Banglish and Hindi as Hinglish; English stays as written.
              </span>
            </span>
          </label>

          <h3 className={section}>Extension access</h3>
          {granted === null ? (
            <p className={note}>KuGou, Musixmatch, Genius and PaxSenix need the MusoPhone extension.</p>
          ) : missing.length ? (
            <div className="flex items-center gap-3">
              <p className={note}>
                KuGou, Musixmatch, Genius and PaxSenix don’t let web pages ask them directly. Allow the extension to,
                once.
              </p>
              <button
                className="ui-btn ui-btn-primary ui-btn-sm flex-none"
                onClick={() => void getBridge()?.call('lyrics.requestPermissions', { origins: missing })}
              >
                Allow
              </button>
            </div>
          ) : (
            <p className={note}>All providers are reachable.</p>
          )}

          <h3 className={section}>PaxSenix key</h3>
          <input
            className="ui-field h-9 w-full rounded-[8px] px-3 text-[12.5px] text-primary"
            type="password"
            placeholder="For PaxSenix: Spotify and Musixmatch"
            value={key}
            onChange={(e) => setKey(e.currentTarget.value)}
            onBlur={() => setPaxsenixKey(key)}
            autoComplete="off"
          />

          <button className="mt-5 text-[12px] font-medium text-secondary hover:text-primary" onClick={reset}>
            Restore Defaults
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
