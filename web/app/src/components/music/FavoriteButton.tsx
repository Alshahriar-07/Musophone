import { Heart } from 'lucide-react';
import { useLikeStatus, useSetLiked, useSignedIn } from '@/data/music/queries';

interface FavoriteButtonProps {
  videoId: string | null;
  className?: string;
  size?: number;
}

/**
 * The favorite heart, backed by YouTube Music's like (a liked song joins
 * Liked Music). Only shown signed in; the state is read from the track's watch
 * page, as YouTube's own player reads it.
 */
export function FavoriteButton({ videoId, className, size = 18 }: FavoriteButtonProps) {
  const signedIn = useSignedIn();
  const status = useLikeStatus(videoId);
  const setLiked = useSetLiked();
  if (!signedIn || !videoId) return null;
  const liked = status.data === 'LIKE';
  return (
    <button
      className={className}
      aria-label={liked ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={liked}
      disabled={status.isPending}
      onClick={(event) => {
        event.stopPropagation();
        setLiked.mutate({ videoId, liked: !liked });
      }}
    >
      <Heart
        size={size}
        strokeWidth={1.9}
        fill={liked ? 'currentColor' : 'none'}
        className={liked ? 'text-key' : undefined}
        aria-hidden="true"
      />
    </button>
  );
}
