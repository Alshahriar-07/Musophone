import { QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { PageHeader } from '@/components/PageHeader';
import { AddPlaylistDialog } from '@/components/playlists/AddPlaylistDialog';
import { CreatePlaylistDialog } from '@/components/playlists/CreatePlaylistDialog';
import { PlaylistActions } from '@/components/playlists/PlaylistActions';
import { queryClient } from '@/lib/queryClient';
import '@/styles/global.css';

document.documentElement.dataset.appearance = 'dark';
document.documentElement.dataset.accent = 'crimson';

const dialog = new URLSearchParams(location.search).get('dialog');

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <MemoryRouter>
      <div className="min-h-screen bg-page px-6 pt-4 pb-20 text-primary">
        <PageHeader title="Playlists" trailing={<PlaylistActions />} />
        <div className="mx-(--body-gutter) mt-8 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-5">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="flex flex-col gap-2">
              <div className="aspect-square rounded-[8px] bg-[linear-gradient(145deg,#3a3a3a,#1a1a1a)]" />
              <span className="h-3 w-3/4 rounded bg-quinary" />
              <span className="h-2.5 w-1/2 rounded bg-quinary" />
            </div>
          ))}
        </div>
      </div>
      {dialog === 'create' && <CreatePlaylistDialog onClose={() => {}} onCreated={() => {}} />}
      {dialog === 'add' && <AddPlaylistDialog onClose={() => {}} onOpen={() => {}} />}
    </MemoryRouter>
  </QueryClientProvider>,
);
