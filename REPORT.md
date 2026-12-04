# MusoPhone — Project Report

## Summary
MusoPhone is an independent, premium Android music player built by the EAGOX STUDIO TEAM. It focuses on a true-black AMOLED design, high-resolution audio, and word-synced lyrics, and is distributed as a signed APK from GitHub Releases.

## Current Version
- Version 4.2 (version code 56), 4 December 2026.
- Requires Android 8.0 (API 26) or newer.
- Licensed under GPLv3.

## Key Features
- **Playback:** YouTube Music search/browse/play, hi-res lossless audio (FLAC/ALAC from configured module sources, YouTube Music fallback), gapless playback with adjustable crossfade (0–12s), Automix beta, offline downloads, local library integration, background playback.
- **Lyrics & Visuals:** Apple-like animated lyrics, word/syllable-level highlighting from multiple providers, animated album canvas, dynamic artwork-driven Material theming.
- **Connectivity:** Google sign-in, Spotify playlist/Liked Songs integration, Discord Rich Presence, Last.fm and ListenBrainz scrobbling, pluggable module sources.
- **Controls:** Per-network audio quality, playback speed (0.5×–2.0×), skip silence, sleep timer, system equalizer, bit-perfect USB exclusive DAC output, stats for nerds.
- **Updates:** In-app update flow from GitHub Releases (release check, popup, skip-for-a-day, background WorkManager download, SHA-256/package/signature verification, Android installer).

## Tech Stack
- Kotlin 2.3, Material 3 (Jetpack Compose), Android SDK (API 26+).
- Foreground media session, WorkManager for background downloads.
- `shared` (models/logic) and `sharedUi` (Compose UI shared with the desktop build).

## Distribution
- Signed APKs (universal and per-architecture) on the GitHub Releases page; SHA-256 sums provided. Website: musophone.vercel.app.

---

# v4.0 release report — 3 December 2026

## What this release is
A frontend redesign of the Android application toward the browse-first layout of
a modern streaming service, on MusoPhone's own identity and accent system. The
playback engine, backend contracts, authentication, storage, downloads and
updater are untouched.

## Screens redesigned

| Screen | Change |
| :-- | :-- |
| Home | Clock-based greeting header, wordmark returned to a mark, six-tile two-column quick-access grid built from the real `Recents` shelf, new section headings, rimless shelf cards. |
| Your Library | Solid filter chips replace the underline rail; collections are single-column rows (56 dp artwork, name, kind), artists round; creation/import actions kept. |
| Search | Title at the app's one heading size, field as the only control above content, result groups on the shared section heading, 6 dp browse tiles. |
| Album / playlist / artist (release) pages | Left-aligned header, 28 sp title, 14 sp credit, muted metadata, filled circular Play with shuffle beside it; add-to-library, download-all, artist link and artwork animation preserved. |
| Settings, Profile, About, dialogs, sheets | Moved onto the v4.0 corner ladder and the new neutral surface ladder through `MusoTokens` / `MusoV26`. |
| Mini player | 6 dp artwork corner, 12 dp bar radius, same controls and gestures. |
| Bottom navigation | Unchanged structurally (four destinations, glass dock, moving selection); it reads the new theme surfaces. |
| **Player page** | **Deliberately untouched** — layout, artwork, lyrics, queue, seek, controls, animations. |

## New reusable components
All in `sharedUi/.../ui/components/MusoV4.kt`:
- `MusoV4` tokens (gutter, 4/6/8 dp radius ladder, card width, row art, play size, chip height, title size).
- `MusoV4PageTitle`, `MusoV4SectionHeader`.
- `MusoV4Chip`, `MusoV4FilterRow`.
- `MusoV4PlayButton`, `MusoV4CircleAction`.
- `MusoV4QuickAccessTile`, `MusoV4LibraryRow`, `MusoV4ShelfArt`.
- `rememberMusoGreeting`.

## Architecture changes
- No new modules, no new dependencies, no changed Gradle/AGP/Kotlin/SDK settings, no package or signing changes.
- Two new string resources in `sharedUi` (`greeting_morning/afternoon/evening`, `jump_back_in`); other locales fall back to English.
- Existing screens keep their view models, callbacks and data plumbing. Home receives the same shelves and handlers; the `Recents` shelf is only laid out differently, not replaced with generated content.

## Features preserved
Search, playback, background playback, queue, lyrics, playlists, liked songs, downloads, local/WebDAV/SMB libraries, sources, add-ons, Google sign-in, Spotify import, Discord RPC, scrobbling, Listen Together, casting, Wear OS, Drive backup, statistics/Replay, every setting, and the GitHub update system (check, skip-for-a-day, background download, SHA-256 and package/signature verification, installer).

## Verification actually run

| Check | Result |
| :-- | :-- |
| `:sharedUi:compileKotlinJvm` | **BUILD SUCCESSFUL** |
| `:app:compileProdDebugKotlin` (whole app + `shared` + `sharedUi`, compiled against API 36) | **BUILD SUCCESSFUL** |
| `:sharedUi:jvmTest` | **114 tests, 0 failures, 0 errors** |
| `:app:testProdDebugUnitTest` (the 1,377-test suite) | **not run** in this pass |
| `assembleProdRelease` / APK | **not produced** — see limitations |
| Device install, launch, screenshots | **not performed** — no device or emulator attached |

## Bugs discovered and fixed
- The sandbox's Android SDK had stub `platforms/android-36`/`android-37` packages (no `android.jar`) and an NDK without `source.properties`, so the project could not configure at all. The NDK metadata was restored and real platform 36 was installed; that is a machine fix, not a project change.

## Build result and limitations
0. **Release preparation is recorded in `release/v4/`** — `build-report.md`, `release-notes.md` and a `release-info.json` that lists no APK, no checksum and no signing result, because none exist. No earlier release directory was touched.
1. **No APK could be built here.** The project compiles with `compileSdk = 37` because `innertubex-android` requires it, but AGP 8.10.1 has no way to resolve an `android-37` platform: API 37 ships only as minor-versioned `platforms;android-37.0`/`37.1`/`37.2` packages, and AGP 8.10 asks for the canonical hash `android-37`. The Kotlin compile above was therefore run against API 36 with `-Pandroid.experimental.disableCompileSdkChecks=true`; that flag and the compileSdk override were **reverted**, and the repository still specifies `compileSdk = 37`.
2. **No visual verification.** The greeting header, quick-access grid, chip rail, library rows, release header and theme tones have not been seen on a screen. They are source-level changes backed by compilation.
3. **No functional regression run.** Playback, sign-in, downloads and the updater need a device and live services.
4. To cut 4.0 on a machine with a working SDK 37 (or a newer AGP): run `:app:testDevDebugUnitTest`, build `:app:assembleProdRelease` with the release keystore, verify package `com.musophone.player`, version 54 / 4.0 and the `9edcb3…a4a847` signing certificate, then archive under `release/v4.0/` and publish with `SHA256SUMS.txt` / `update-manifest.json`.

## Legal
Independent, community-driven third-party client; not affiliated with Google/YouTube. No media hosting; user responsible for ToS/compliance. GPLv3.

---

# v4.1 release report — 4 December 2026

## What this release is

A navigation and shell release. MusoPhone's chrome is rebuilt around the way the
current Spotify Android app is laid out: a drawer whose handle is the app's own
icon (`icon.png`), and the listener themselves as the last bottom-bar
destination carrying their portrait. The reference screenshots in
`Spotify ref/` were the brief for the drawer and the destination order.

Playback, the full player, the mini player, lyrics, the queue, downloads,
accounts, sources, settings, statistics and the GitHub updater are untouched.

## What changed

| Surface | Change |
| :-- | :-- |
| **Navigation drawer** (new) | Spotify-shaped panel: profile card with the portrait, the name and **View profile**; the signed-in identity and **Add account** as circles beneath it; then rows for Listening stats, Recents, Your mixes, Downloads, Listen together, Settings and privacy, and Invite friends. Slides in from the left over the page and both bars, dims what it covers, and closes on the scrim, on back, or by dragging it out. |
| **Bottom navigation** | Five destinations — Home, Explore, Library, Search, Profile. Profile is drawn as the account's portrait inside a ring that takes the selection's colour; signed out it falls back to the listener's initial. The moving glass selection, drag-to-switch and scroll-to-top behaviour are unchanged. |
| **Top bar** | No account control at the right end on any tab. The app's icon sits at the leading end of every root tab and opens the drawer; on the Search tab the field starts after it. |
| **Home masthead** | The wide wordmark becomes the square app icon and is the drawer's handle. The masthead's profile control is gone — that destination is in the bar. |
| **Profile** | The same page, reached as a tab rather than a pushed route. |
| **Player and mini player** | Deliberately unchanged: layout, artwork, lyrics, queue, seek, controls, motion, and the mini player's glass bar, transport, gestures and position above the navigation bar. |

## New and changed components

`app/.../ui/components/MusoDrawer.kt` (new):
- `MusoDrawerHost` — panel, scrim, swipe-to-close, system insets and the animation value the drag and the open/close share.
- `DrawerProfileCard`, `DrawerAccounts`, `DrawerAccountChip`, `DrawerAddAccountChip`, `DrawerRow`.

Changed in place:
- `FloatingBottomBar` — `BottomTab` gained `avatarUrl` / `avatarInitial`, and the bar draws a portrait inside a selection-coloured ring.
- `FrostedTopBar` — `onBrandClick` and `TopBarBrandMark`.
- `HomeScreen` — `onBrandClick` replaces `onProfileClick`; the masthead draws `musophone_icon`.
- `MainActivity` — drawer state, the fifth tab, the Profile tab page, and the drawer wiring.

## What was deliberately not added

MusoPhone has no messaging, social feed or update inbox. The Spotify rows that
name those features are absent rather than stubbed: every drawer row opens a
page that exists, and Invite friends is the Android share sheet carrying the
app's address.

## Build note

`BitChordApp` sat about 500 bytes under the JVM's 64 KB per-method limit, and
adding the drawer overflowed it (`Method too large`). The top bar's title `when`
was lifted into `appBarTitle`; the method now measures 64,339 bytes, 1,196 under
the limit, with no behaviour change.

## Verification actually run

| Check | Result |
| :-- | :-- |
| `:app:compileProdDebugKotlin` (app + `shared` + `sharedUi`) | **BUILD SUCCESSFUL** |
| `:sharedUi:jvmTest` (re-run, not cached) | **114 tests, 0 failures, 0 errors** |
| `:app:testProdDebugUnitTest` (the full 1,377-test suite) | **1,377 tests, 0 failures, 1 skipped** |
| `:app:assembleProdRelease` (R8, 189 tasks) | **BUILD SUCCESSFUL** |
| APK identity (`aapt dump badging`) | `com.musophone.player`, versionCode **55**, versionName **4.1**, minSdk 26, targetSdk 36, compileSdk 37 |
| APK signature (`apksigner verify`) | V3, SHA-256 `9edcb3…30a4a847` — the same release key as 4.0 |
| Device install, launch, navigation and drawer walkthrough | **not performed** — no device or emulator attached |

APKs produced in `app/build/outputs/apk/prod/release/`:

| APK | Size | SHA-256 |
| :-- | --: | :-- |
| universal | 86,093,424 B | `3460801fcab2ebe7a37d57891431bf6692289c9da81951d793a6949e923398f0` |
| arm64-v8a | 48,663,385 B | `4c48d0bd514d87cd204d17cbe80068b3d50acf5e6d87a6e2c6f8eabb9ad135d2` |
| armeabi-v7a | 41,963,051 B | `373b0e1041f22178745d8ea2f803462f0de289ae93a7867071b18b76d2cb7f41` |
| x86_64 | 51,144,266 B | `ebf0c69a54cf6e2a402346ec71e913ac9d96d15143d8f45198021a5414b19db1` |

## Limitations of this pass

1. **No visual verification.** The drawer's spacing, the glass materials and the
   five-tab bar have not been seen on a screen; they are source-level changes
   backed by compilation, and should be checked on a phone before publishing.
2. **No interaction testing.** Back from the drawer, the drag-to-close gesture,
   the scrim tap and the profile-card path were not driven on a device.
3. **All other pages** keep their v4.0 design. This release restyles the shell —
   the drawer, the bar, the top bar and Home's masthead — not every screen again;
   Explore, Library, Search, release pages, Settings, History, Replay, Queue and
   the player are unchanged from 4.0.

## Legal
Independent, community-driven third-party client; not affiliated with Google/YouTube. No media hosting; user responsible for ToS/compliance. GPLv3.

---

# v4.2 release report — 4 December 2026

## What this release is

A navigation and information-architecture release, on top of v4.1's shell. Home
opens on a category rail, the bottom bar stops being a floating glass dock and
becomes a full-width shaded surface, and the mini player takes its colour from
the sleeve it is playing. Replay, History and the account switcher each keep one
home — the drawer — and Profile and Library lose the copies they were carrying.

Playback, the playback service, the full player, lyrics, the queue, downloads,
sources, authentication, Wear OS, casting and the updater are untouched.

## Screens and surfaces changed

| Surface | Change |
| :-- | :-- |
| Home | New top navigation: `[menu] [All] [Replay '26] [Music] [Playlist]` on a black shaded band. All shows the feed; Music filters it to its track shelves (`ShelfLayout.LIST`); Playlist filters it to its playlist shelves; Replay '26 opens the existing Replay year story; the menu glyph opens the drawer. The brand mark and the small Replay-year button left the masthead — the rail is that chrome now — and the greeting stays as the first line under it. Quick access, Top Picks, Find Your Mood and the shelves are drawn exactly as in v4.0/v4.1 when All is selected; the loading skeletons, error state, pull-to-refresh and paging are unchanged. |
| Bottom navigation | Full width, attached to the window edge. No floating capsule, no rounded outer plate, no rim, no border: an 18 dp blur where dynamic blur is on, under a black ramp (transparent → 0.34 → 0.66 → 0.84 → 0.94) that acts as the soft shadow at its top edge. Destinations, icons, labels, the moving accent capsule, drag-to-switch and scroll-to-top are untouched. |
| Mini player | Artwork-derived background. Layout, gestures, transport, dock animation and the device-connection / expanded-player paths are unchanged. |
| Profile | Removed the account-destination card (Open Replay, History, Switch account) and the "View all" link on Recently played. **Account settings** is now the last row of the page, after the statistics, and is drawn even when there are no stats. The gear still opens app Settings. |
| Sidebar | Four groups — MAIN, YOUR MUSIC, YOUR ACTIVITY, ACCOUNT — and three new rows: Open Replay, History, Switch account. |
| Library | The "Your listening experience" Replay card row is gone; the page opens on its filters and its own shelves. |
| Settings icon | The three-slider drawing became a cog in `MusoIcons.Settings`, which is what the drawer, Profile and the account rows already read. |
| Everything else | Untouched: Explore, Search, the release pages, Settings, History, Replay, Queue, the full player, dialogs and sheets all keep the v4.0 design system. |

## Where the Profile items went

| Item | New home | Wiring |
| :-- | :-- | :-- |
| Open Replay | Sidebar → YOUR ACTIVITY | `yearStoryOpen = true` — the existing Replay year story, the same one the Home button opened |
| History | Sidebar → YOUR ACTIVITY | `navigator.push(AppRoute.History)` plus `viewModel.loadHistory()`, the path Profile used |
| Switch account | Sidebar → ACCOUNT | `viewModel.loadChannels()` and `showAccountSelector = true` — the existing channel selector, which is also where Add account lives |
| Account settings | Last row of Profile | `navigator.push(AppRoute.AccountScrobbling)`, unchanged |

Listening stats keeps its existing drawer row and is pushed as `AppRoute.Replay`
(the statistics page). Open Replay opens the year story, so the two rows are
distinct doors rather than two names for one screen.

## How the mini player's background works

- The sleeve URL is taken at the bar's own thumbnail size (`song.artworkAt(ROW_ART_PX)`)
  so the read comes out of the image cache rather than off the network.
- `rememberArtworkPalette` (already used by the release pages and the player)
  quantises the dominant swatch and returns a theme-aware set: in dark mode its
  `background` is a near-black cut of that swatch and its `wash` a slightly
  lighter one. The bar paints a vertical gradient of the two.
- Its seed cache is keyed by URL, so a track that has been on screen already is
  tinted on the first frame and no sleeve is decoded twice. With no artwork the
  palette falls back to the theme's background — the plain dark bar.
- The bar no longer samples the page behind it, so it costs nothing while
  scrolling; text stays `onBackground` / `onSurfaceVariant`, which is legible on
  a near-black tint in dark mode and on the pale wash in light mode.

## How the bottom navigation is implemented

`FloatingBottomBar` keeps its structure — one full-width surface, the moving
selection capsule, the drag detector and the tab items — and changes only its
material: `Modifier.hazeEffect` with an 18 dp blur at a third-resolution input
when `reduceDynamicBlur` is off (the same API `TopFadeBlur` already uses), under
`NAV_SCRIM`, a vertical black gradient whose first stops are the soft shadow.
The old branches (liquid glass, `optimizedHazeEffect`, the `musoGlassSurface`
rim) are gone, as is the 26 dp top-corner clip. Content is still inset above the
system navigation bar by `windowInsetsPadding`, so the bar reaches the screen
edge while the labels stay above the gesture hint.

## Redundant components removed

- `LibraryReplayEntry` (the phone's Replay card row for Library) and its
  `replay` slot in `LibraryScreen`.
- `ProfileActions` / `ProfileActionDivider` (the account-destination card).
- The drawer's `DrawerAccounts` / `DrawerAccountChip` / `DrawerAddAccountChip`
  identity chips — Switch account opens the same selector.
- `HomeBrandMark` and the masthead's `ReplayYearButton` call site.

Their underlying features are all still present and reachable.

## Verification actually run

| Check | Result |
| :-- | :-- |
| `:sharedUi:compileKotlinJvm` | **BUILD SUCCESSFUL** |
| `:app:compileProdDebugKotlin` (app + `shared` + `sharedUi`) | **BUILD SUCCESSFUL** |
| `:app:testProdDebugUnitTest` (full suite) | **1,377 tests, 0 failures, 0 errors, 1 skipped** |
| `:sharedUi:jvmTest` | **BUILD SUCCESSFUL** (114 tests) |
| `:app:assembleProdRelease` (R8 + resource shrinking + lintVital) | **BUILD SUCCESSFUL** |
| APK identity (`aapt2 dump badging`) | `com.musophone.player`, versionCode **56**, versionName **4.2**, minSdk 26, targetSdk 36, compileSdk 37 |
| APK signature (`apksigner verify`) | V3, SHA-256 `9edcb3…30a4a847` — the same release key as 4.0 and 4.1 |
| Debug-vs-release | release build type, signed with the release keystore, no debug suffix |

Two failures were found and dealt with in this pass:

1. The new English strings broke `LocaleStringsTest` for 18 locales, which
   asserts every base key exists in every translation. The five navigation
   strings were added to all 19 `values-*/strings.xml` files (English text, as
   this project already does for untranslated entries), and the test then
   passed.
2. `SourcesTest.prefers the better of two answers that arrive together` failed
   once in the full run and passed on its own re-run and in the final full run.
   It is a timing-sensitive test of two resolvers arriving together and touches
   nothing this release changed; it is reported here rather than claimed as
   fixed.

## Build result and artifacts

`release/4.2/`:

| File | Size | SHA-256 |
| :-- | --: | :-- |
| `MusoPhone-4.2.apk` (universal) | 86,096,512 B | `f857d187…b43ad868` |
| `MusoPhone-4.2-arm64-v8a.apk` | 48,666,473 B | `7158fd14…8397a0d49` |
| `MusoPhone-4.2-armeabi-v7a.apk` | 41,966,139 B | `f0a5d780…ff08e1a84` |
| `MusoPhone-4.2-x86_64.apk` | 51,147,354 B | `962d165b…028130e09` |

`SHA256SUMS.txt`, `checksums.txt` and `release-notes.md` sit alongside them. No
earlier release directory was modified. The build used JDK 21 from the
repository's `.jdk/`; the machine's default JDK is 25, which Gradle 8.11 cannot
run this project on.

## Remaining limitations

1. **No visual verification.** The rail's spacing, the bar's ramp and blur over
   real content, the artwork tint on real sleeves and the grouped drawer have
   not been seen on a screen. They are source-level changes backed by
   compilation and the unit suite; they need a phone before publishing.
2. **No interaction testing.** Drawer open/close and drag, tab drag-to-switch,
   mini-player tap-to-expand, pull-to-open and swipe-to-skip were not driven.
3. **No functional regression run.** Playback, background playback, sign-in,
   downloads, queue, lyrics, notification controls and the updater need a device
   and live services.
4. **Two deliberate deviations from the brief:**
   - The selected category chip uses the theme's accent rather than a fixed
     Spotify green. MusoPhone ships eight accent themes plus a light theme, and
     a hard-coded green would be the one element on Home outside that system
     (and unreadable on some of them). The chip uses the same "one of these is
     chosen" state Library and Search already use.
   - The bottom bar's blur is live only where dynamic blur is enabled; with
     "reduce dynamic blur" on it falls back to the gradient alone, per the app's
     existing performance setting.
5. **Settings still lists Replay** under Your data. That row belongs to
   Settings' searchable catalogue rather than being a navigation shortcut, so it
   was left in place; the *navigational* shortcut now exists only in the drawer.
---

# MusoPhone Web — Android v4.2 synchronization

Scope: `web/` (`@musophone/app`). Android v4.2 is the visual reference. No
backend, data source or API was changed, no dependency was added, and no
existing feature was removed.

## What changed

1. **Home top navigation** — `components/music/CategoryRail.tsx` (new). The
   drawer's handle, then `All` / `Music` / `Playlist` as compact pills; sticky
   at the top of the page, accent-filled selection, `#000` gradient band over a
   6px blur with a soft upper shadow. The handle is phone-only: on a wide screen
   the sidebar already stands, so the TopBar's duplicate hamburger is also
   suppressed on Home.
2. **Home feed** — `pages/HomePage.tsx`. *Jump Back In* is now a horizontal rail
   of quick-access cards (56px square cover, title, artist, one flat `#242424`
   surface, 8px corner, hover play pill) instead of a three-column grid, and the
   separate *Recently Played* list of the same tracks is gone. The categories
   filter the real shelves — `Music` keeps the track-list shelves, `Playlist`
   keeps shelves carrying playlists — with an honest empty state when a
   category has nothing, rather than a fabricated one.
3. **Sidebar** — grouped into **MAIN** / **YOUR MUSIC** / **YOUR ACTIVITY** /
   **ACCOUNT**. History (`/library/recent`) moved out of the collections into
   activity; Extension and About sit above the account group; the account
   control and the gear Settings link are the group's contents. Groups collapse
   with the rail.
4. **Mobile bottom navigation** — `shell/MobileNav.tsx` (new), `sm:hidden`.
   Full width on the window edge, transparent-black gradient, 18px backdrop
   blur, soft upper shadow, no border, no radius, no floating capsule, white
   active state, and the gesture inset padded inside the shade. `AppShell`
   reserves its height, so the mini player sits directly above it and nothing
   overlaps.
5. **Dynamic mini player** — `shell/useArtworkTint.ts` (new) plus
   `shell/PlayerBar.tsx`. The sleeve is sampled on a 24px canvas, weighted
   towards saturated pixels, converted to HSL and held at 17% lightness (18–52%
   saturation) so white text always clears contrast; the result is cached per
   URL, has "no tint" cached too, and transitions over 700ms. It is the existing
   player with a painted background, not a second player. A missing sleeve, or
   one the browser will not let the canvas read, leaves the default dark bar.
6. **Compact type** — `PageHeader` top padding 9 → 7px and its display line from
   30–42px to 27–36px, the "reduce oversized padding" pass across every page.

## Deliberately not done — the web has no such feature

- **`Replay '26` chip, sidebar *Listening Stats* / *Open Replay*, the Profile
  page and its moves.** The web app has no Replay, no listening statistics and
  no Profile route (`pageRegistry.tsx`). Implementing them would mean inventing
  routes and data, which the brief forbids. History and Switch Account already
  exist as real functionality and are now in the sidebar's activity and account
  groups; Account Settings is the gear in the sidebar and `/settings`.
- **Library's *Your Listening Experience* card** does not exist in the web
  Library, so there was nothing to remove.

## Verification actually executed

- `pnpm --filter @musophone/app typecheck` — exit 0.
- `pnpm --filter @musophone/app test` — 24 files, 224 tests, 0 failures.
- `pnpm --filter @musophone/app build` — exit 0 (`tsc` + Vite production build).
- Headless Chrome over CDP against the dev server at 390×844, 820×1180 and
  1440×900, on `/home`, `/search`, `/library/playlists` and `/settings`:
  - no console errors or uncaught exceptions on any route;
  - no horizontal overflow: `scrollWidth - innerWidth = 0` for the document and
    for the page scroller at every width;
  - bottom navigation on a phone: 390px wide, bottom edge at 844, `blur(18px)`,
    `border-top: 0`, `border-radius: 0`, hidden from 640px up;
  - mini player's bottom edge equals the bottom navigation's top edge, so the
    two do not overlap or leave a gap;
  - the category rail is `position: sticky` at (0, 58) 390×54 with All / Music /
    Playlist, and stays there after scrolling 640px;
  - the drawer opens from the rail's handle and shows the four groups, History
    under activity, and the gear at the bottom.
- Artwork tint exercised for real by loading a cover into the player store in
  the browser: `data-artwork-tint` resolved to `hsl(351 18% 17%)` and the bar
  painted in it, fading out before the transport.
- Screenshots reviewed at phone, tablet and desktop widths, with the drawer open
  and with the scrolled page.

## Not verified

1. **Feed content.** The harness browser has no YouTube Music session, so Home
   rendered its skeleton: the rail, chrome, player and navigation were exercised,
   the shelves and the new quick-access cards were not.
2. **Playback surfaces.** Playback, seeking, shuffle/repeat, queue, lyrics, the
   full-screen player and Spotify/YouTube import were not driven — they need a
   signed-in extension session. None of that code was modified.
3. **Real-device review** of the tint on photographic sleeves and of the bottom
   bar's blur over dense artwork.
