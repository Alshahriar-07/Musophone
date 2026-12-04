# MusoPhone 4.1

**Version code 55 · `com.musophone.player` · Android 8.0 (API 26)+**

A navigation and shell release. MusoPhone gains a Spotify-shaped drawer,
Profile becomes a bottom-bar destination carrying the listener's portrait, and
the app's own icon replaces the wordmark as the drawer's handle. Playback, the
full player, lyrics, the queue, downloads, accounts, sources, settings and the
updater are unchanged.

> **Build status:** built and signed on 2026-12-04. These are the release
> artifacts from that build, verified below; nothing in them was rebuilt,
> repackaged or changed for this directory. The notes describe version 4.1
> (55).

## Added

- **Navigation drawer.** Slides in from the left over the page and both bars,
  dims what it covers, and closes on the scrim, on back, or by dragging it out.
  Opened from the app icon at the leading end of every root tab's top bar.
- **Profile card** in the drawer: portrait and name above "View profile",
  becoming the sign-in door when signed out. The signed-in identity and
  **Add account** sit beneath it as circles into the existing channel switcher.
- **Drawer rows** for Listening stats, Recents, Your mixes, Downloads, Listen
  together, Settings and privacy, and Invite friends. Every row opens a page
  that exists; there is no messaging, social feed or update inbox to invent.
- The drawer's thirteen labels in every string resource file, so nothing falls
  back mid-screen.

## Changed

- **Bottom navigation** now has five destinations — Home, Explore, Library,
  Search, Profile — with Profile drawn as the account's portrait inside a ring
  that takes the selection's colour.
- **Home** masthead: the wide wordmark becomes the square app icon, and its
  profile control is removed since the account is the bar's last tab.
- **Top bar**: no account control at the right end of any tab; the app's icon
  sits at the leading end instead.

## Preserved

The player page, the mini player, playback and queueing, lyrics, YouTube Music
search and browse, playlists and liked songs, downloads and the download
manager, local / WebDAV / SMB libraries, sources and add-ons, Google sign-in,
Spotify import, Discord Rich Presence, Last.fm and ListenBrainz scrobbling,
Listen Together, casting, Wear OS, Drive backup, statistics and Replay, every
existing setting, and the GitHub update flow (check, skip for one day,
background download, SHA-256 / package / signature verification, installer).

## Files

| APK | ABI | Size |
| :-- | :-- | --: |
| `MusoPhone-4.1.apk` | universal (arm64-v8a + armeabi-v7a + x86_64) | 86,093,424 B |
| `MusoPhone-4.1-arm64-v8a.apk` | arm64-v8a | 48,663,385 B |
| `MusoPhone-4.1-armeabi-v7a.apk` | armeabi-v7a | 41,963,051 B |
| `MusoPhone-4.1-x86_64.apk` | x86_64 | 51,144,266 B |

SHA-256 sums are in `SHA256SUMS.txt` and `checksums.txt`; `sha256sum -c`
passes on all four files. Install the universal APK if you don't know your
device's ABI, or the matching one to save space.

## Verification

| Check | Result |
| :-- | :-- |
| `apksigner verify` | **Verifies** on all four APKs (v2 and v3 true, v1 false) |
| Signing certificate | SHA-256 `9edcb3…30a4a847`, `CN=MusoPhone` — the same release key as 4.0 |
| `aapt dump badging` | `com.musophone.player`, versionCode **55**, versionName **4.1**, minSdk 26, targetSdk 36, compileSdk 37 |
| ABI split | universal carries all three ABIs; each split carries exactly its own |
| `sha256sum -c SHA256SUMS.txt` | **OK** on all four |

Not verified: no device or emulator was attached for this release directory,
so install, upgrade over 4.0, the drawer's gestures and the five-tab bar have
not been exercised at runtime.

## Legal

Independent, community-driven third-party client; not affiliated with
Google/YouTube. No media hosting; the user is responsible for ToS and
compliance. GPLv3.
