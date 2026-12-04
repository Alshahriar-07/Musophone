/** Styles shared by several pages. */

/** The quiet release line under an album or a playlist. */
export const detailFooter = 'ui-page mt-8 flex flex-col gap-0.5 pb-14 text-[11.5px] leading-[17px] text-tertiary';

/**
 * See All grids: the shelf's column counts, wrapping instead of scrolling.
 * `data-wide` for video lockups.
 */
export const seeAllGrid =
  'ui-page mt-4 mb-10 grid grid-cols-[repeat(auto-fill,minmax(164px,1fr))] gap-3 data-wide:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] min-[1260px]:grid-cols-6 min-[1260px]:data-wide:grid-cols-4';

/** A track list under a See All grid. */
export const seeAllTracks = 'pt-8';
