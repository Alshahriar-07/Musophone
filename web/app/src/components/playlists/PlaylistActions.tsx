import { useQueryClient } from '@tanstack/react-query';
import { Download, ListPlus, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Menu, MenuHeader, MenuItem } from '@/components/Menu';
import { playlistHref } from '@/data/music/playlistLinks';
import { AddPlaylistDialog } from './AddPlaylistDialog';
import { CreatePlaylistDialog } from './CreatePlaylistDialog';

type OpenDialog = 'create' | 'add' | null;

/**
 * The playlist page's + (report §14): a contextual menu in the app's own
 * glass, then one of two dialogs. Every path here makes a real playlist on the
 * signed-in YouTube Music account; nothing is faked in the cache.
 */
export function PlaylistActions() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  function openPlaylist(playlistId: string) {
    setDialog(null);
    void queryClient.invalidateQueries({ queryKey: ['music', 'library'] });
    navigate(playlistHref(playlistId));
  }

  function refresh() {
    setDialog(null);
    void queryClient.invalidateQueries({ queryKey: ['music', 'library'] });
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="press grid size-11 flex-none place-items-center rounded-full bg-key text-white shadow-[0_10px_30px_-10px_var(--keyColor)] transition-transform hover:scale-105 active:scale-95"
        aria-label="Create or add a playlist"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Create or add a playlist"
        onClick={() => setOpen((value) => !value)}
      >
        <Plus size={21} strokeWidth={2.4} />
      </button>

      {open && trigger.current && (
        <Menu anchor={trigger.current} placement="below-end" onClose={() => setOpen(false)} label="Playlist actions">
          <MenuHeader>Playlists</MenuHeader>
          <MenuItem
            icon={<ListPlus size={16} />}
            onSelect={() => {
              setOpen(false);
              setDialog('create');
            }}
          >
            Create Playlist
          </MenuItem>
          <MenuItem
            icon={<Download size={16} />}
            trailing={<span className="type-caption-2">Spotify · YouTube</span>}
            onSelect={() => {
              setOpen(false);
              setDialog('add');
            }}
          >
            Add Playlist
          </MenuItem>
        </Menu>
      )}

      {dialog === 'create' && <CreatePlaylistDialog onClose={() => setDialog(null)} onCreated={openPlaylist} />}
      {dialog === 'add' && <AddPlaylistDialog onClose={refresh} onOpen={openPlaylist} />}
    </>
  );
}
