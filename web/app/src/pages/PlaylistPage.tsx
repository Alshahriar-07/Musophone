import { MoreHorizontal, Trash2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Menu, MenuItem } from '@/components/Menu';
import { DetailHeader, detailButton } from '@/components/music/DetailHeader';
import { playList, shuffleList } from '@/components/music/play';
import { LoadError, LoadMoreError, NeedsExtension } from '@/components/music/States';
import { TrackList } from '@/components/music/TrackList';
import { DeletePlaylistDialog } from '@/components/playlists/DeletePlaylistDialog';
import { isProtectedPlaylist } from '@/data/music/library';
import { usePlaylist, useYouTubeReady } from '@/data/music/queries';
import { useArtworkColor } from '@/lib/artworkColor';
import { usePageTint } from '@/lib/usePageTint';
import { PlaylistSkeleton } from '@/skeletons/PageSkeletons';
import { detailFooter } from './pageStyles';

/** A playlist (report §14): header, then the artwork track list, loading on as you scroll. */
export default function PlaylistPage() {
  const id = decodeURIComponent(useParams().id ?? '');
  const navigate = useNavigate();
  const { missing } = useYouTubeReady();
  const playlist = usePlaylist(id);
  const header = playlist.data?.pages[0]?.header ?? null;
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  usePageTint(useArtworkColor(header?.thumbnail));

  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = playlist;
  const onNearEnd = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  if (missing) return <NeedsExtension />;
  if (playlist.isError && !playlist.data) return <LoadError error={playlist.error} onRetry={() => void playlist.refetch()} />;
  if (!playlist.data || !header) return <PlaylistSkeleton />;

  const tracks = playlist.data.pages.flatMap((page) => page.tracks);
  const context = { source: { title: header.title, type: 'playlist' as const, id } };
  // The page says whether YouTube lets this account edit the list. Generated
  // and saved lists stay without a delete action even when that is true.
  const canDelete = header.editable && !isProtectedPlaylist(id);

  return (
    <>
      <DetailHeader
        info={header}
        canPlay={tracks.length > 0}
        onPlay={() => playList(tracks, 0, context)}
        onShuffle={() => shuffleList(tracks, context)}
        extra={
          canDelete ? (
            <>
              <button
                ref={menuTrigger}
                type="button"
                className={detailButton.circle}
                aria-label="More playlist actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                title="More"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <MoreHorizontal size={16} />
              </button>
              {menuOpen && menuTrigger.current && (
                <Menu anchor={menuTrigger.current} placement="below-end" onClose={() => setMenuOpen(false)} label="Playlist actions">
                  <MenuItem
                    destructive
                    icon={<Trash2 size={15} />}
                    onSelect={() => {
                      setMenuOpen(false);
                      setConfirmDelete(true);
                    }}
                  >
                    Delete Playlist
                  </MenuItem>
                </Menu>
              )}
            </>
          ) : undefined
        }
      />
      <TrackList tracks={tracks} variant="playlist" onNearEnd={onNearEnd} source={context.source} playlistId={id} />
      {isFetchingNextPage && <div className="flex justify-center py-5 type-callout text-secondary">Loading more songs…</div>}
      {playlist.isFetchNextPageError && <LoadMoreError onRetry={() => void fetchNextPage()} />}
      <footer className={detailFooter}>
        <p>{header.meta}</p>
      </footer>

      {confirmDelete && (
        <DeletePlaylistDialog
          playlistId={id}
          title={header.title}
          onClose={() => setConfirmDelete(false)}
          onDeleted={() => navigate('/library/playlists', { replace: true })}
        />
      )}
    </>
  );
}
