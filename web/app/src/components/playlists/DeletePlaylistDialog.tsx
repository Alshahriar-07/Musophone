import { Loader2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useDeletePlaylist } from '@/data/music/queries';
import { PlaylistDialogShell } from './PlaylistDialogShell';

/**
 * Delete Playlist. The only destructive action in the playlist flow, so it
 * takes a second step and names the list: the request goes to the signed-in
 * YouTube Music account, and the dialog stays open with the reason if YouTube
 * refuses (a list that was saved rather than made here, for example).
 */
export function DeletePlaylistDialog({
  playlistId,
  title,
  onClose,
  onDeleted,
}: {
  playlistId: string;
  title: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const remove = useDeletePlaylist();
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    setError(null);
    remove.mutate(playlistId, {
      onSuccess: onDeleted,
      onError: (cause) => setError(cause instanceof Error ? cause.message : 'YouTube Music could not delete the playlist.'),
    });
  }

  return (
    <PlaylistDialogShell
      title="Delete Playlist?"
      detail="This removes the playlist from your YouTube Music account and from every MusoPhone surface. The songs themselves stay in your library."
      locked={remove.isPending}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" className="ui-btn ui-btn-quiet ui-btn-sm" disabled={remove.isPending} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            data-autofocus
            className="ui-btn ui-btn-sm border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15"
            disabled={remove.isPending}
            onClick={confirm}
          >
            {remove.isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {remove.isPending ? 'Deleting…' : 'Delete Playlist'}
          </button>
        </div>
      }
    >
      <div className="flex items-start gap-3 rounded-[8px] border border-hairline bg-raised px-3.5 py-3">
        <span className="mt-0.5 grid size-7 flex-none place-items-center rounded-[5px] bg-destructive/10 text-destructive">
          <Trash2 size={15} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-primary">{title}</p>
          <p className="mt-0.5 text-[11.5px] leading-[17px] text-tertiary">This cannot be undone.</p>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-[7px] border border-destructive/25 bg-destructive/[0.06] px-3 py-2 text-[11.5px] leading-[17px] text-destructive" role="alert">
          {error}
        </p>
      )}
    </PlaylistDialogShell>
  );
}
