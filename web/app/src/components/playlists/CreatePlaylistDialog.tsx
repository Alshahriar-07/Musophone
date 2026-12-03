import { Image, Loader2, Music } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createPlaylist } from '@/data/music/api';
import { PlaylistDialogShell } from './PlaylistDialogShell';

interface CreatePlaylistDialogProps {
  onClose: () => void;
  /** A real playlist now exists; the caller refreshes the library and opens it. */
  onCreated: (playlistId: string) => void;
}

const field =
  'glass-field w-full rounded-[10px] border border-white/[0.06] px-3.5 py-2.5 type-body text-primary placeholder:text-tertiary focus:border-key/60 focus:outline-none';
const label = 'mb-1.5 block type-callout-emphasized text-secondary';

/**
 * "Create Playlist": a name, an optional description, and a real private
 * playlist on the signed-in YouTube Music account (the app's only playlist
 * store). YouTube Music has no artwork upload through InnerTube, so the cover
 * follows the first song that lands in it; the card says so rather than
 * offering a picker that could not be honoured.
 */
export function CreatePlaylistDialog({ onClose, onCreated }: CreatePlaylistDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const title = name.trim();
    if (!title) {
      setError('Give your playlist a name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const id = await createPlaylist(title, [], description.trim());
      onCreated(id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'YouTube Music could not create the playlist.');
      setBusy(false);
    }
  }

  return (
    <PlaylistDialogShell
      title="Create Playlist"
      detail="A private playlist saved to your YouTube Music account."
      locked={busy}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            className="press h-9 rounded-[6px] px-4 type-callout-emphasized text-secondary hover:text-primary disabled:opacity-40"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-playlist"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-[6px] bg-key px-5 type-callout-emphasized text-white shadow-sm transition-transform hover:scale-102 active:scale-98 disabled:opacity-40"
            disabled={busy || !name.trim()}
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {busy ? 'Creating…' : 'Create'}
          </button>
        </div>
      }
    >
      <form id="create-playlist" className="flex flex-col gap-4" onSubmit={submit}>
        <div className="flex items-start gap-3.5">
          <span
            className="grid size-[76px] flex-none place-items-center overflow-hidden rounded-[10px] border border-white/[0.07] bg-[linear-gradient(145deg,#3a3a3a,#1a1a1a)] text-secondary shadow-[inset_0_1px_0_rgb(255_255_255/0.09)]"
            aria-hidden="true"
          >
            <Music size={28} strokeWidth={1.8} />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-center gap-1.5 type-callout-emphasized text-primary">
              <Image size={14} />
              Artwork
            </div>
            <p className="mt-1 type-callout text-secondary">
              YouTube Music picks the cover from the first track added. Uploading a custom cover isn’t available
              through the music API.
            </p>
          </div>
        </div>

        <label>
          <span className={label}>Name</span>
          <input
            data-autofocus
            className={field}
            value={name}
            maxLength={150}
            placeholder="My playlist"
            autoComplete="off"
            disabled={busy}
            onChange={(event) => {
              setName(event.currentTarget.value);
              if (error) setError(null);
            }}
            aria-invalid={!!error}
          />
        </label>

        <label>
          <span className={label}>
            Description <span className="font-normal text-tertiary">(optional)</span>
          </span>
          <textarea
            className={`${field} min-h-[84px] resize-none`}
            value={description}
            maxLength={5000}
            rows={3}
            placeholder="What is this playlist for?"
            disabled={busy}
            onChange={(event) => setDescription(event.currentTarget.value)}
          />
        </label>

        {error && (
          <p className="rounded-[8px] border border-destructive/30 bg-destructive/10 px-3 py-2 type-callout text-primary" role="alert">
            {error}
          </p>
        )}
      </form>
    </PlaylistDialogShell>
  );
}
