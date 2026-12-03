# MusoPhone 4.0

**Version code 54 · `com.musophone.player` · Android 8.0 (API 26)+**

A browse-first redesign of the Android app toward the layout language of a
modern streaming service, on MusoPhone's own identity and accent system. The
player page, the playback engine and every existing feature are unchanged.

> **Build status:** built, signed and verified on 2026-12-03 — see
> `build-report.md` and `release-info.json`. The artifacts are in this directory.
> The notes below describe version 4.0 (54).

## Redesigned

- **Home** opens on a greeting chosen from the device clock, then six of your
  most recent tracks as a two-column quick-access grid. The wordmark is back to
  a mark beside your account, section headings are one bold line with a quiet
  "Show all", and shelf covers lost their rims.
- **Your Library** uses solid filter chips instead of an underline rail, and
  lists collections as rows — sleeve or artist portrait, name, kind — so a
  playlist is distinguishable from an album and five fit where four tiles did.
- **Search** sets the page name at the app's one title size, keeps the field as
  the only control above the content, and announces result groups with the
  shared section heading.
- **Albums, playlists and artist pages** read from the left: sleeve, a 28 sp
  title, the credit and metadata on one edge, then the filled circular Play with
  shuffle beside it.
- **Foundation** — true-black ground, a two-step neutral surface ladder, quieter
  outlines, and one radius ladder (4 / 6 / 8 dp) now shared by Home, Library,
  Search, Settings, Profile, About, dialogs and the mini player.

## Preserved

Google sign-in and Spotify import, YouTube Music search and playback,
background playback, queue and gapless/crossfade, lyrics and providers,
playlists and liked songs, downloads and the download manager, local / WebDAV /
SMB libraries, add-ons and module sources, Discord Rich Presence, Last.fm and
ListenBrainz scrobbling, Listen Together, casting, Wear OS, Google Drive backup,
statistics and Replay, every existing setting, and the complete GitHub update
flow (check, skip for one day, background download, SHA-256 / package /
signature verification, installer).

**The player page is untouched**: its layout, artwork, lyrics, queue, seek bar,
controls and animations are exactly as they were.

## Known limitations

- No visual verification: the redesign has not been seen on a screen.
- No functional regression run: playback, sign-in, downloads and updates were
  not exercised on a device.
- The three new greeting strings exist in English only; other locales fall back.
- Settings and Profile were moved onto the new tokens and palette but were not
  individually recomposed.
