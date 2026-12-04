import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  Download,
  Info,
  Loader2,
  Music,
  Radio,
  UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SiSpotify, SiYoutube } from 'react-icons/si';
import { Artwork } from '@/components/music/Artwork';
import {
  importPlaylist,
  type ImportProgress,
  type ImportResult,
} from '@/data/music/playlistImport';
import {
  parseSpotifyPlaylistUrl,
  parseYouTubePlaylistUrl,
  SPOTIFY_PLAYLIST_PLACEHOLDER,
  YOUTUBE_PLAYLIST_PLACEHOLDER,
  type PlaylistSource,
} from '@/data/music/playlistLinks';
import { useSignedIn } from '@/data/music/queries';
import {
  openSpotifySignIn,
  useRefreshSpotifyAuth,
  useSetSpotifyConnected,
  useSpotifyAuth,
  type SpotifyAuthStatus,
} from '@/extension/useSpotifyAuth';
import { PlaylistDialogShell } from './PlaylistDialogShell';

interface AddPlaylistDialogProps {
  onClose: () => void;
  /** Open an imported (or already existing) playlist. */
  onOpen: (playlistId: string) => void;
}

type Phase =
  | { kind: 'source' }
  | { kind: 'link'; source: PlaylistSource }
  | { kind: 'importing'; source: PlaylistSource; url: string; progress: ImportProgress }
  | { kind: 'done'; result: ImportResult }
  | { kind: 'failed'; source: PlaylistSource; url: string; message: string };

const SOURCES: Record<
  PlaylistSource,
  { label: string; placeholder: string; blurb: string; icon: typeof SiSpotify; tint: string; text: string }
> = {
  spotify: {
    label: 'Spotify',
    placeholder: SPOTIFY_PLAYLIST_PLACEHOLDER,
    blurb: 'Paste a public Spotify playlist. Each track is matched to its YouTube Music version.',
    icon: SiSpotify,
    tint: '#1ed760',
    text: '#04120a',
  },
  youtube: {
    label: 'YouTube',
    placeholder: YOUTUBE_PLAYLIST_PLACEHOLDER,
    blurb: 'Copy a YouTube playlist link. Its videos are matched to songs and videos on YouTube Music.',
    icon: SiYoutube,
    tint: '#ff0033',
    text: '#ffffff',
  },
};

const field =
  'glass-field w-full rounded-[10px] border border-white/[0.06] py-2.5 pr-3.5 pl-10 type-body text-primary placeholder:text-tertiary focus:border-key/60 focus:outline-none disabled:opacity-60';
const primary =
  'inline-flex h-9 items-center justify-center gap-2 rounded-[6px] bg-key px-5 type-callout-emphasized text-white shadow-sm transition-transform hover:scale-102 active:scale-98 disabled:opacity-40';
const secondary =
  'press h-9 rounded-[6px] px-4 type-callout-emphasized text-secondary hover:text-primary disabled:opacity-40';

const STAGE_TEXT: Record<ImportProgress['stage'], { title: string; detail: string }> = {
  reading: { title: 'Importing playlist...', detail: 'Reading the playlist and its tracks.' },
  matching: { title: 'Processing tracks...', detail: 'Finding each track on YouTube Music. Only real matches are kept.' },
  creating: { title: 'Saving playlist...', detail: 'Creating a private playlist in your library.' },
};

/**
 * "Add Playlist": pick Spotify or YouTube, paste one link, and the whole
 * import runs in place (playlistImport.ts). Nothing is created until the read
 * and match finish, and the result says exactly what was found, kept and left
 * out, so the user can see why a playlist is shorter than its source.
 */
export function AddPlaylistDialog({ onClose, onOpen }: AddPlaylistDialogProps) {
  const [phase, setPhase] = useState<Phase>({ kind: 'source' });
  const [url, setUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const spotify = useSpotifyAuth();
  const signedIn = useSignedIn();
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const spotifyReady = spotify.state === 'ready';
  const spotifySignedIn = spotifyReady && spotify.auth.signedIn;
  const providerBlocked =
    (phase.kind === 'link' && phase.source === 'spotify' && !spotifySignedIn) ||
    (phase.kind === 'link' && phase.source === 'youtube' && !signedIn);

  function choose(source: PlaylistSource) {
    setUrl('');
    setLinkError(null);
    setPhase({ kind: 'link', source });
  }

  async function run(source: PlaylistSource, value: string) {
    const parsed = source === 'spotify' ? parseSpotifyPlaylistUrl(value) : parseYouTubePlaylistUrl(value);
    if (!parsed) {
      setLinkError(
        source === 'spotify'
          ? 'That is not a valid Spotify playlist link. Use https://open.spotify.com/playlist/…'
          : 'That is not a valid YouTube playlist link. Use https://www.youtube.com/playlist?list=…',
      );
      return;
    }
    setLinkError(null);
    const start: ImportProgress = { stage: 'reading', done: 0, total: 0, text: 'Importing playlist...' };
    setPhase({ kind: 'importing', source, url: value, progress: start });

    try {
      const result = await importPlaylist(source, value, (progress) => {
        if (alive.current) setPhase({ kind: 'importing', source, url: value, progress });
      });
      if (!alive.current) return;

      // The list behind the dialog refreshes before the user closes it.
      void queryClient.invalidateQueries({ queryKey: ['music', 'library'] });
      if (result.playlistId) {
        void queryClient.invalidateQueries({
          queryKey: ['music', 'playlist', `VL${result.playlistId.replace(/^VL/, '')}`],
        });
      }
      setPhase({ kind: 'done', result });
    } catch (cause) {
      if (!alive.current) return;
      setPhase({ kind: 'failed', source, url: value, message: friendly(cause) });
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (phase.kind !== 'link') return;
    void run(phase.source, url);
  }

  const locked = phase.kind === 'importing';

  return (
    <PlaylistDialogShell
      title="Add Playlist"
      detail={phase.kind === 'source' ? 'Bring a playlist into your library from a link.' : undefined}
      locked={locked}
      onClose={onClose}
      footer={
        phase.kind === 'link' ? (
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={secondary} onClick={() => setPhase({ kind: 'source' })}>
              Back
            </button>
            <button
              type="submit"
              form="add-playlist"
              className={primary}
              disabled={providerBlocked || !url.trim()}
            >
              <Download size={15} />
              Import playlist
            </button>
          </div>
        ) : phase.kind === 'done' ? (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className={secondary}
              onClick={() => {
                setUrl('');
                setLinkError(null);
                setPhase({ kind: 'source' });
              }}
            >
              Import another
            </button>
            {phase.result.playlistId ? (
              <button type="button" className={primary} onClick={() => onOpen(phase.result.playlistId!)}>
                Open playlist
              </button>
            ) : (
              <button type="button" className={primary} onClick={onClose}>
                Close
              </button>
            )}
          </div>
        ) : phase.kind === 'failed' ? (
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={secondary} onClick={() => onClose()}>
              Close
            </button>
            <button type="button" className={primary} onClick={() => void run(phase.source, phase.url)}>
              Try again
            </button>
          </div>
        ) : undefined
      }
    >
      {phase.kind === 'source' && (
        <div className="flex flex-col gap-2.5">
          {(['spotify', 'youtube'] as const).map((id) => {
            const meta = SOURCES[id];
            const Icon = meta.icon;
            return (
              <button
                key={id}
                type="button"
                className="group flex items-center gap-4 rounded-[10px] border border-white/[0.07] bg-white/[0.035] p-3.5 text-left transition-colors hover:border-white/[0.14] hover:bg-white/[0.06] focus-visible:border-key/60 focus-visible:outline-none"
                onClick={() => choose(id)}
              >
                <span
                  className="grid size-11 flex-none place-items-center rounded-[10px] shadow-[inset_0_1px_0_rgb(255_255_255/0.28)]"
                  style={{ backgroundColor: meta.tint, color: meta.text }}
                >
                  <Icon size={23} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block type-body-emphasized text-primary">{meta.label}</span>
                  <span className="mt-0.5 block type-callout text-secondary">{meta.blurb}</span>
                </span>
                <ChevronLeft size={16} className="flex-none rotate-180 text-tertiary transition-transform group-hover:translate-x-0.5" />
              </button>
            );
          })}
          <p className="mt-1 flex gap-2 px-1 type-callout text-tertiary">
            <Info size={14} className="mt-0.5 flex-none" />
            Tracks are matched against YouTube Music. If something has no match, it is listed rather than replaced by
            another song.
          </p>
        </div>
      )}

      {phase.kind === 'link' && (
        <form id="add-playlist" className="flex flex-col gap-3.5" noValidate onSubmit={submit}>
          <button
            type="button"
            className="flex w-fit items-center gap-1 type-callout-emphasized text-secondary transition-colors hover:text-primary"
            onClick={() => setPhase({ kind: 'source' })}
          >
            <ChevronLeft size={15} />
            Change source
          </button>

          <div className="flex items-center gap-3 rounded-[10px] border border-white/[0.07] bg-white/[0.035] px-3.5 py-3">
            <span
              className="grid size-9 flex-none place-items-center rounded-[8px]"
              style={{ backgroundColor: SOURCES[phase.source].tint, color: SOURCES[phase.source].text }}
              aria-hidden="true"
            >
              {phase.source === 'spotify' ? <SiSpotify size={20} /> : <SiYoutube size={20} />}
            </span>
            <div className="min-w-0">
              <p className="type-body-emphasized">{SOURCES[phase.source].label} playlist</p>
              <p className="type-callout text-secondary">Only public playlists can be read.</p>
            </div>
          </div>

          <label>
            <span className="sr-only">{SOURCES[phase.source].placeholder}</span>
            <span className="relative block">
              {phase.source === 'spotify' ? (
                <SiSpotify size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tertiary" />
              ) : (
                <SiYoutube size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tertiary" />
              )}
              <input
                data-autofocus
                type="url"
                inputMode="url"
                className={field}
                value={url}
                placeholder={SOURCES[phase.source].placeholder}
                autoComplete="off"
                spellCheck={false}
                disabled={providerBlocked}
                aria-invalid={!!linkError}
                onChange={(event) => {
                  setUrl(event.currentTarget.value);
                  if (linkError) setLinkError(null);
                }}
              />
            </span>
          </label>

          {linkError && (
            <p className="rounded-[8px] border border-destructive/30 bg-destructive/10 px-3 py-2 type-callout text-primary" role="alert">
              {linkError}
            </p>
          )}

          {phase.source === 'spotify' && !spotifySignedIn && <SpotifyGate status={spotify} />}
          {phase.source === 'youtube' && !signedIn && (
            <p className="rounded-[8px] border border-white/[0.08] bg-white/[0.035] px-3 py-2.5 type-callout text-secondary">
              Sign in to YouTube Music in this browser first, then come back.
            </p>
          )}

          <p className="px-1 type-callout text-tertiary">
            The playlist keeps its name, description, order and cover where YouTube Music can. A playlist with the
            same tracks is reopened instead of duplicated.
          </p>
        </form>
      )}

      {phase.kind === 'importing' && <Importing progress={phase.progress} source={phase.source} />}

      {phase.kind === 'failed' && (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-destructive/15 text-destructive">
            <AlertTriangle size={22} />
          </span>
          <p className="type-headline">Import failed</p>
          <p className="max-w-[400px] type-callout text-secondary">{phase.message}</p>
        </div>
      )}

      {phase.kind === 'done' && <ImportDone result={phase.result} />}
    </PlaylistDialogShell>
  );
}

/** The extension's Spotify states as the dialog's one action (IntegrationSettings' flow). */
function SpotifyGate({ status }: { status: SpotifyAuthStatus }) {
  const connect = useSetSpotifyConnected();
  const retry = useRefreshSpotifyAuth();

  if (status.state === 'checking') {
    return <p className="type-callout text-secondary">Checking your Spotify session…</p>;
  }
  if (status.state === 'unavailable') {
    return (
      <p className="rounded-[8px] border border-white/[0.08] bg-white/[0.035] px-3 py-2.5 type-callout text-secondary">
        Spotify imports need the MusoPhone browser extension. Install it from the Extension page, then try again.
      </p>
    );
  }

  const { browserSignedIn, connected, signedIn, problem } = status.auth;
  const action = !browserSignedIn
    ? { label: 'Sign In', run: openSpotifySignIn }
    : !connected
      ? { label: 'Connect', run: () => connect.mutate(true) }
      : !signedIn
        ? { label: 'Retry', run: () => retry.mutate() }
        : null;
  return (
    <div className="flex items-center gap-3 rounded-[8px] border border-[#1ed760]/25 bg-[#1ed760]/10 px-3 py-2.5">
      <UserRound size={16} className="flex-none text-[#1ed760]" />
      <p className="min-w-0 flex-1 type-callout text-secondary" title={problem ?? undefined}>
        {!browserSignedIn
          ? 'Sign in to Spotify in this browser, then connect it here.'
          : !connected
            ? 'Connect this page to your Spotify account to read the playlist.'
            : 'Couldn’t read your Spotify account yet. Retry once you’re signed in.'}
      </p>
      {action && (
        <button
          type="button"
          className="press flex-none rounded-[6px] bg-[#1ed760] px-3 py-1.5 type-callout-emphasized text-[#04120a] disabled:opacity-50"
          disabled={connect.isPending || retry.isPending}
          onClick={action.run}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

function Importing({ progress, source }: { progress: ImportProgress; source: PlaylistSource }) {
  const stage = STAGE_TEXT[progress.stage];
  const percent = progress.total > 0 ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0;
  return (
    <div className="flex flex-col items-center py-5 text-center">
      <span className="relative grid size-14 place-items-center">
        <span className="absolute inset-0 rounded-full border-2 border-white/[0.08]" aria-hidden="true" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-key" aria-hidden="true" />
        {source === 'spotify' ? (
          <SiSpotify size={22} className="text-[#1ed760]" />
        ) : (
          <SiYoutube size={22} className="text-[#ff0033]" />
        )}
      </span>
      <p className="mt-4 type-headline">{stage.title}</p>
      <p className="mt-1 max-w-[380px] type-callout text-secondary">{stage.detail}</p>

      <div className="mt-5 w-full max-w-[340px]">
        <div
          className="h-1.5 overflow-hidden rounded-pill bg-white/[0.09]"
          role="progressbar"
          aria-label={stage.title}
          aria-valuemin={0}
          aria-valuemax={progress.total || undefined}
          aria-valuenow={progress.total ? progress.done : undefined}
        >
          <div
            className={`h-full rounded-pill bg-key transition-[width] duration-300 ease-out ${progress.total ? '' : 'w-1/3 animate-pulse'}`}
            style={progress.total ? { width: `${Math.max(2, percent)}%` } : undefined}
          />
        </div>
        <p className="mt-2 tabular-nums type-caption-2 text-tertiary">
          {progress.total > 0
            ? progress.stage === 'matching'
              ? `${progress.done} of ${progress.total} tracks checked`
              : `${progress.done} of ${progress.total}`
            : 'Working…'}
        </p>
      </div>

      <p className="mt-5 type-caption-2 text-tertiary">Keep this tab open until the import finishes.</p>
    </div>
  );
}

function ImportDone({ result }: { result: ImportResult }) {
  // Saved, but not every matched song made it into the list.
  const short = !!result.playlistId && result.added < result.matched;
  const status = !result.playlistId
    ? { label: 'No playable tracks found', tone: 'warn' as const, detail: 'Nothing was created, so no unrelated music was substituted.' }
    : result.duplicate
      ? { label: 'Already in your library', tone: 'quiet' as const, detail: 'A playlist with the same tracks already exists, so the existing one was kept.' }
      : short
        ? {
            label: 'Saved part way',
            tone: 'warn' as const,
            detail: `${result.added} of ${result.matched} matched songs were saved. The playlist keeps what landed; open it to add the rest from a song’s menu.`,
          }
        : { label: 'Imported to your library', tone: 'good' as const, detail: 'Matched tracks were added in their original order.' };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3.5">
        {result.thumbnail ? (
          <div className="w-16 flex-none">
            <Artwork src={result.thumbnail} displayWidth={64} radius="10px" />
          </div>
        ) : (
          <span className="grid size-16 flex-none place-items-center rounded-[10px] border border-white/[0.07] bg-[linear-gradient(145deg,#3a3a3a,#1a1a1a)] text-secondary">
            <Music size={25} strokeWidth={1.8} />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate type-[700_18px/24px] tracking-[-0.015em]">{result.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 type-callout text-secondary">
            {status.tone === 'good' ? (
              <Check size={14} className="text-[#1ed760]" />
            ) : status.tone === 'warn' ? (
              <AlertTriangle size={14} className="text-red" />
            ) : (
              <Info size={14} className="text-tertiary" />
            )}
            {status.label}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 overflow-hidden rounded-[10px] border border-white/[0.07] bg-white/[0.035]">
        <Stat label="Total tracks" value={result.total} />
        <Stat label="Matched" value={result.matched} />
        <Stat label="Needs review" value={result.total - result.matched} warn={result.matched < result.total} />
      </div>

      <p className="type-callout text-secondary">{status.detail}</p>

      {(result.partial || result.duplicates > 0) && (
        <ul className="flex flex-col gap-1 rounded-[10px] border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 type-callout text-tertiary">
          {result.partial && (
            <li>Spotify stopped answering before the end of the list. Everything read was kept; nothing was substituted.</li>
          )}
          {result.duplicates > 0 && <li>{result.duplicates} duplicate track{result.duplicates === 1 ? '' : 's'} dropped: each song is added once.</li>}
        </ul>
      )}

      {result.unmatched.length > 0 && (
        <details className="group rounded-[10px] border border-white/[0.07] bg-white/[0.025]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 type-callout-emphasized text-secondary hover:text-primary">
            <span className="flex items-center gap-1.5">
              <Radio size={14} />
              Needs review ({result.unmatched.length})
            </span>
            <ChevronLeft size={14} className="-rotate-90 transition-transform group-open:rotate-90" />
          </summary>
          <ul className="max-h-40 overflow-y-auto border-t-[0.5px] border-t-divider px-3.5 py-2">
            {result.unmatched.map((line, index) => (
              <li key={`${line}-${index}`} className="truncate py-0.5 type-callout text-tertiary" title={line}>
                {line}
              </li>
            ))}
          </ul>
          <p className="border-t-[0.5px] border-t-divider px-3.5 py-2 type-caption-2 text-tertiary">
            {result.unavailable > 0 && `${result.unavailable} marked unavailable by the source. `}
            No substitute was added for these. Search for the right song and add it from its menu if you want it.
          </p>
        </details>
      )}
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-0.5 border-white/[0.07] px-2 py-2.5 [&:not(:last-child)]:border-r-[0.5px]">
      <span className={`text-[17px] leading-[22px] font-bold tabular-nums ${warn ? 'text-red' : 'text-primary'}`}>{value}</span>
      <span className="type-caption-2 text-tertiary">{label}</span>
    </div>
  );
}

/** One or two lines of an exception, without a raw JSON body. */
function friendly(cause: unknown): string {
  const text = cause instanceof Error ? cause.message : String(cause);
  const first = text
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean);
  const short = (first ?? '').slice(0, 180);
  return short || 'The playlist could not be read. Check that it is public and the link is correct.';
}
