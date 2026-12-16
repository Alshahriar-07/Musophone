# Changelog

MusoPhone is an independent Android music player by EAGOX STUDIO TEAM.
Version numbers are the app's `versionName`; the version code in brackets is the
one Android compares for updates.

## 5.1 (59) — Mobile UI polish and release — 16 December 2026

Targeted refinement of the v5.0 phone UI; layout, playback and the v5 visual
direction are unchanged.

### Changed
- Root header branding uses the official MusoPhone icon
  (`drawable-nodpi/musophone_icon.png`, identical to `assets/icon.png`) and
  toggles the navigation drawer from the logo/wordmark area, with its own tap
  target and separate handler from the avatar.
- Profile avatar opens the existing Profile tab and never opens the drawer.
  It shows the account photo when available and a premium two-letter initials
  fallback otherwise (circular, cropped, subtle border, 44 dp target).
- Version bumped to 5.1 (versionCode 59). Package, signing config, minSdk 26
  and the `MusoPhone` launcher label are preserved; launcher icon resources
  already use the official mark.

### Verification
- `:app:compileProdReleaseKotlin` and `:app:assembleProdRelease` succeed.
- All four release APKs in `release/v5.1/` verify with apksigner (v2 + v3);
  `aapt2` reports package `com.musophone.player`, versionCode 59, versionName
  5.1, minSdk 26, label `MusoPhone`.
- No Android device or emulator was attached (`adb devices` empty), so install,
  launch and tap interactions were not tested on a device.

## 5.0 — v5.0 Update redesign (Unreleased) — 16 December 2026

Presentation-only redesign following `v5.0 Update/DESIGN.md` and its PNG /
dc.html screens. Playback, downloads, accounts, updater, data formats, deep
links, namespace and the full Now Playing page are untouched.

### Changed
- Tokens and phone theme moved to the v5.0 palette: pure black background,
  slate surfaces (`#101214`, `#111316`, `#1E2227`), hairline `#1A1D21`,
  accent `#E3EBF3`, black on-accent and the 68/36/28/19/16/14/13 type ramp.
- Bricolage Grotesque (variable, OFL) bundled and used as the single typeface.
- New root header: M mark and lowercase `musophone` wordmark left, avatar
  button right opening the drawer; the hamburger is gone.
- Bottom navigation and mini player merged into one floating dock: 58 dp
  player row, 46 dp tab row, selected pill, 2 dp progress line, cover-tinted
  colours derived from the artwork palette with 300 ms tweens (snap with
  Reduce animation). Tapping the player row opens the existing player page.
- Home, Explore, Library, Search, Profile and the drawer rebuilt to the v5
  layouts using real data only.
- Drawer pages and Settings restyled through the shared tokens/theme.

### Verification
- `:sharedUi:compileKotlinJvm` and `:app:compileProdDebugKotlin` succeed.
- `:sharedUi:jvmTest`: 122 tests pass. `:app:testDevDebugUnitTest`: 1387 tests
  ran with one outdated theme assertion, fixed and rerun green in isolation.
- No device or emulator was attached, so no screen was visually verified.

## 5.0 (58) — 15 December 2026

A new generation of MusoPhone for the Android phone: the **Gallery × Terra**
identity. The interface goes quiet and the album artwork supplies the colour.
Playback, the service, data, downloads, sources, TV and desktop are unchanged.

### Added — the v5.0 foundation

- `MusoV5` in `sharedUi`: warm ink ground (`#111110`), bone white type
  (`#F2F0EA`), a near-black surface ladder, Terra warm graphite (`#26221D`),
  soft radii (14/18/20/24/28 dp), a 20 dp page gutter and a 2/4/8/12/16/20/24/32/40
  spacing scale.
- A new editorial type ramp: 34 sp hero, 28 sp title, 22 sp section, 15 sp
  card, 14 sp body, 12 sp meta, 11 sp label, 10 sp nav — SF Pro Display kept.
- `MusoMotion`: one duration, easing and spring set for the phone app.
- `mutedArtworkTone`: artwork colour with hue kept, saturation capped at 0.35
  and lightness moved until text contrast reaches 4.5:1, neutral fallback.

### Changed — the phone interface

- Phone theme mode (`BitChordTheme(musoV5 = true)`): neutral monochrome scheme,
  warm ink backdrop with the old accent wash, drifting blobs and top glow gone.
  TV's `BitChordTheme(darkTheme = true)` call keeps the old scheme through the
  default parameter.
- Shared phone components now read the v5 ladder: 20 dp gutter, 16 dp artwork
  corners, 22/28/34 sp headings, 64 dp play button, 44 dp row artwork.
- Rows in collections no longer carry a trailing chevron; facts no longer use
  decorative dots.
- Bottom navigation is a warm graphite surface with a hairline; the mini player
  is warm graphite with a 22 dp radius.
- Now Playing title and artist set in the new title/meta styles.
- Settings no longer shows the accent-theme picker; the stored key stays.

### Known limitations

- The redesign lands through the shared v5 tokens and component restyle, not a
  screen-by-screen layout rewrite; per-screen layouts keep the v4.x structure.
- No performance numbers were measured on a physical phone.

## 4.3 (57) — 9 December 2026

A consolidation release: one design foundation, one shared shell across the
primary screens, and the high-priority defects from the v4.2 review. Playback,
the player page, queue, lyrics, downloads, accounts, sources, statistics and the
GitHub updater are unchanged.

### Added — the v4.3 foundation

- `MusoV43` in the shared UI module: the fixed dark palette (ground, card,
  elevated, pressed, a three-step text ramp, one divider), the spacing scale
  (2/4/8/12/16/20/24/32 dp), one radius ladder (12 dp icon control, 16 dp card,
  16 dp search field, 18 dp feature, 20 dp dialog, 24 dp sheet, 8 dp small and
  12 dp large artwork), and the metrics the shell is built from (56 dp header,
  48 dp touch target, 64 dp navigation, 64 dp mini player).
- The typography ramp as composable styles: 22 sp page titles, 26 sp standalone
  title and Home greeting, 18 sp sections, 14 sp card/body, 12 sp secondary,
  11 sp eyebrow, 10 sp navigation label.
- `MusoV43Header`, `MusoV43SectionHeader`, `MusoV43IconButton` and
  `MusoV43Divider`, so a page states its intent instead of inventing a value.
- A short launch introduction: the mark fades in, settles a few percent, holds
  for a beat and the veil fades onto the shell that has been composing beneath
  it. It never gates audio, the playback service or the first page, is skipped
  under “Reduce animation”, is dismissed by a tap, and plays once per process —
  never again when navigating back to Home.
- A 2 dp playback progress line along the mini player's foot, drawn only from
  real position over a known duration.

### Changed — the shared shell

- The root tabs' top bar is an opaque 56 dp header on the page's own ground
  with a hairline, instead of transparent floating circles. Home keeps the
  transparent bar because its masthead is the page's header.
- Your Library and Explore no longer lift their titles under the bar. The page
  title now begins below the shared header, which is what the v4.2 screenshots
  intended and what removes the logo/title collision.
- Bottom navigation is opaque `background` with a top divider. The v4.2 scrim
  let content show through the bar; the selected destination is now a restrained
  graphite surface with a light glyph, not an accent-filled capsule. Glyphs are
  22 dp.
- The mini player is a solid graphite bar: 64 dp high, 14 dp radius, 44 dp
  artwork, 48 dp transport targets, no sleeve-derived tint and no gradient.
- `MusoV26`'s header, section and stat components now read the v4.3 ramp (22 sp
  header, 18 sp section, 20 sp stat, 24/12 dp gaps), so every page that already
  used them moved with the shell.
- Icon buttons default to a 48 dp hit area (the visible glyph is unchanged).
- Settings no longer offers the theme selector. The app renders one fixed dark
  interface for every stored value; the preference key is left in storage, and
  the remaining Appearance rows (font, motion, blur) are still there.

### Fixed

- **P0-1** Library header: the floating app mark covered “Your Library”. The
  title is now set below the shared header and never overlaps the mark.
- **P0-2** Bottom navigation: content scrolled visibly through the transparent
  bar. The surface is opaque with a hairline and a graphite selection.
- **P0-3** Profile: the settings control is a 48 dp target in the page header,
  not a small floating button; nothing overlaps the mini player or the bar.
- **P1-1/P1-2** Update checks: “Last successful check” is a separate value that
  only a completed response moves. A failed or offline attempt records the
  attempt (which the throttle reads) and shows “Couldn’t reach GitHub · Tap to
  retry” — it is never labelled as a successful check.
- **P1-3** Empty artwork: quick-access tiles, library rows and the mini player
  draw a neutral sleeve with a music glyph behind the image, so a missing URL,
  a slow load and a failed request all resolve to the same quiet object.
- The player bar no longer does the per-track artwork palette analysis that its
  solid surface stopped using.

### Unchanged

- **Now Playing** — layout, artwork scale, artwork-derived background, lyrics,
  queue, seek bar, transport, shuffle/repeat/AutoPlay and its gestures.
- Playback engine and service, media session and notifications, downloads,
  local scanning, playlists, Spotify import, search sources, artists, albums,
  listening statistics, history, Replay, Listen Together, accounts, Wear OS,
  the Drive backup and the GitHub update flow.

### Packaging

- versionCode 57, versionName 4.3. Application ID `com.musophone.player`,
  signing identity and ABIs (arm64-v8a, armeabi-v7a, x86_64) unchanged.

## 4.1 (55) — 4 December 2026

A navigation and shell update. MusoPhone gains a Spotify-style drawer, Profile
becomes a bottom-bar destination carrying the listener's portrait, and the app's
own icon replaces the wordmark as the drawer's handle. Playback, the full
player, lyrics, the queue, downloads, accounts, sources, settings and the
updater are unchanged.

### Added — the navigation drawer

- Opened from `icon.png` at the top-left of Home's masthead, and from the same
  mark at the head of every other root tab's top bar. It slides in from the
  left over the page and both bars, dimming what it covers, and closes on the
  scrim, on back, or by dragging it back out.
- Profile card: the listener's portrait and name above "View profile". Signed
  out, the same card is the sign-in door rather than a dead identity.
- The signed-in identity and **Add account** as circles beneath the card, both
  opening the existing channel switcher.
- Rows for Listening stats (Replay), Recents (History), Your mixes, Downloads,
  Listen together, Settings and privacy, and Invite friends — an Android share
  sheet carrying the app's address.
- Nothing invented to fill the column: there is no messaging, social feed or
  update inbox in MusoPhone, so the drawer links only to pages that exist.
- Thirteen new string resources (the drawer's labels). Every locale file carries
  them so nothing falls back mid-screen; the values are English until they are
  translated, as `profile_open_replay` already is in `values-tr`.

### Changed — bottom navigation

- Five destinations: Home, Explore, Library, Search and Profile.
- Profile is the listener's own page, drawn as a tab rather than a pushed route,
  and its glyph is replaced by the account's portrait inside a ring that takes
  the selection's colour. Signed out it falls back to the listener's initial.
- The top-right account control is gone from every tab. The account is one tap
  away in the bar for everybody now, including on release pages that used to
  keep a second avatar in the corner.

### Changed — Home

- The wide wordmark at the top-left becomes the square app icon, which is the
  drawer's handle; the greeting beneath it keeps its heading weight.
- The masthead's profile control is removed, since that destination is the bar's
  last tab.

### Preserved

- The full player — artwork, lyrics, queue, seek, controls and its motion — is
  untouched. The mini player keeps its glass bar, transport, gestures and its
  position above the navigation bar.
- Playback service, YouTube Music pipeline, playlists, likes, downloads, local /
  WebDAV / SMB libraries, sources and add-ons, Google sign-in, Spotify import,
  Discord RPC, scrobbling, Listen Together, casting, Wear OS, Drive backup,
  listening statistics and the GitHub updater.

## 4.0 (54) — 3 December 2026

A browse-first redesign of the phone app in the direction of a modern streaming
service. Every screen except the now-playing player is restyled; playback,
queue, lyrics, sources, downloads, accounts, settings, statistics and the GitHub
updater are unchanged.

### Added — the v4.0 design system

- `MusoV4` in the shared UI module: one gutter, one radius ladder (4 / 6 / 8 dp),
  one section heading, one filter chip, one filled circular play control, a
  quick-access tile, a library row, and Home's greeting.
- Nothing in it names a colour: surfaces come from the active colour scheme, so
  all eight accent themes and both appearances keep working.

### Changed — Home

- Opens on a greeting chosen from the device clock, with the wordmark returned
  to a mark beside the listener rather than a banner over them.
- The recents shelf is drawn as a two-column quick-access grid of six tiles
  under the greeting — artwork, title, and the same tap/long-press actions the
  pager offered — instead of a fourth pager further down the page.
- Section headings are one bold line with a quiet "Show all"; the overline and
  accent rule are gone. Shelf cards lose their rims and their corners tighten.

### Changed — Your Library

- The underline rail is replaced by solid filter chips; the selected chip
  inverts to ink, the same selected state search filters use.
- Collections are listed as rows — 56 dp sleeve or artist portrait, name, kind —
  instead of a 2 × 2 preview grid, so five collections fit where four tiles did
  and a playlist is distinguishable from an album.

### Changed — Search

- The page name is set at the app's one title size and weight, the field is the
  only control above the content, and result groups use the shared section
  heading. Browse tiles are cut to the same artwork corners as covers.

### Changed — album, playlist and artist pages

- The release header is read from the left like every other page: sleeve, a
  28 sp title, the credit and the metadata on one edge.
- Play is the app's filled circular control, with shuffle beside it as a quiet
  circle. Every existing action — add to library, download all, artist link,
  filter, animations — is still there.

### Changed — foundation

- The dark ground is true black, with a two-step neutral surface ladder and
  quieter outlines; the accent no longer tints the room, only the controls.
- `MusoTokens` and `MusoV26` corners were tightened one step, so Settings,
  Profile, About and every dialog move with the tab pages.
- The mini player's artwork corner is 6 dp and the bar's own radius is 12 dp.

### Unchanged

- **The player page.** Its layout, artwork, lyrics, queue, seek bar, controls
  and animations are untouched.
- Playback engine, queue semantics, downloads, lyrics providers, scrobbling,
  Discord RPC, Listen Together, casting, Wear OS, the Drive backup and the
  GitHub update flow.

### Packaging

- versionCode 54, versionName 4.0. Application ID, signing identity and ABIs
  unchanged. No APK is committed with this entry: see `REPORT.md` for the build
  status on the machine this change was prepared on.

## 3.2 (53) — 26 November 2026

Animated Liquid Glass and a complete GitHub-based in-app update system.
Playback, queue, lyrics, library, sources, downloads, accounts and the player's
artwork-derived background are unchanged.

### Added — animated ambient backdrop

- One shared ambient layer behind the whole app: `#040406` / `#0B0B11` ground,
  the active MusoPhone accent, a muted violet counter-light and a low-opacity
  white highlight.
- A 46-second drift with no flashing and no sudden transitions. It is drawn into
  the same layer the glass samples, so the dock and mini player blur a moving
  picture.
- Animated at 8 fps (a step is under two pixels at this speed) because every
  update re-records the backdrop layer. It pauses when the app is backgrounded
  and freezes at a composed still frame under "Reduce animation".
- Shared glass panel body lowered from 55% to 44% opacity now that there is a
  backdrop worth seeing through it.

### Changed — navigation and mini player

- Bottom navigation is a full-width glass dock attached to the bottom edge, with
  26 dp top corners, a 12% body, its existing blur and a lit top rim. The v3.1
  floating capsule (12 dp sides, 8 dp lift) is removed.
- Navigation content is inset above the system navigation bar while the surface
  itself reaches the screen edge, so there is no gap and no black strip below.
- Mini player body 18% → 10%, frost `thin` → `ultraThin`; artwork, text and 40 dp
  transport targets unchanged.

### Added — in-app updates

- Checks the official GitHub `releases/latest` (stable only) with bounded
  timeouts; no third-party update server.
- Version comparison by release version code (from `update-manifest.json` when
  published) with numeric version-name fallback and prerelease ordering.
- Liquid Glass update popup with title, description, current/new version,
  download size, release notes, **Install** and **Skip for 1 Day**.
- Skip stores the version and a 24-hour deadline across restarts; the release
  returns after it and is never hidden by a skip for a newer one.
- Unique WorkManager download with progress, retry on transient failures, normal
  background continuation and process-recreation recovery.
- SHA-256 verification against release metadata (asset digest or
  `SHA256SUMS.txt`), package/version/signing-certificate checks, and a
  FileProvider hand-off to Android's package installer, with the unknown-sources
  guidance.
- ABI-aware asset selection: the device's split first, universal as fallback,
  incompatible splits never offered.
- Launch and foreground checks throttled to one every six hours, plus a daily
  network-constrained WorkManager check. A release is announced once.
- Settings › Updates: installed version, check now, automatic checks, last check.
- Release workflow now produces `MusoPhone-v…` asset names, `SHA256SUMS.txt` and
  `update-manifest.json` for the GitHub Release.

### Packaging

- versionCode 53, versionName 3.2. Application ID, signing certificate
  (`9edcb3…a4a847`) and ABIs unchanged.
- `release/v3.2/` contains universal, arm64-v8a, armeabi-v7a and x86_64 APKs,
  `SHA256SUMS.txt`, `update-manifest.json` and `build-info.txt`.
- Not visually verified on a device; see `IMPLEMENTATION_PROGRESS.md`.

## 3.1 (52) — 26 November 2026

A page-level UI pass plus one install-time manifest fix. Playback, the queue,
lyrics sources and synchronisation, sources, downloads, playlists, accounts and
every existing destination are unchanged.

### Corrected — Liquid Glass pass (same 3.1 build, 26 November 2026)

- The first 3.1 binary still rendered as opaque charcoal cards on a flat black
  page. `MusoGlass` / `Modifier.musoGlassSurface()` now give every card, pill,
  icon button, the mini player and the navigation bar one translucent body, a
  light-to-shade gradient and a 0.7 dp rim lit at the top.
- The dark ground is a shallow `#0B0B11 → #040406` wash instead of flat `#000`,
  with the surface steps at `#16161C`, `#202028` and `#3A3A45`.
- Home wordmark is 51 dp tall (1.5× the previous 34 dp), aspect ratio unchanged.
- Player: the favourite and more controls are bare 21 dp glyphs in 40 dp targets;
  their filled discs and the shared frost behind them are removed, and the accent
  appears only on a liked track.
- Profile: identity is one glass sheet with an 88 dp ringed portrait, the action
  list has bare glyphs instead of icon plates, and statistics lead with the
  listening total over a quiet Songs / Artists / Albums three-up.
- Navigation is a floating glass capsule (12 dp inset, 8 dp lift); the mini
  player wears the same film and rim over its frost.
- Not visually verified on a device in this environment; see
  `IMPLEMENTATION_PROGRESS.md`.

### Changed

- Home: the masthead lockup is 34 dp tall (from 26 dp), at its original 3:1
  aspect ratio; the Recents pager's trailing 28 dp fades out so the intentional
  next-column peek no longer looks like a row cut off by the screen edge.
- Player: the volume slider and its two speaker glyphs are removed from both the
  portrait deck and the landscape half-player, the "Hide volume bar" setting is
  removed with them, and the height they occupied goes back to the artwork. The
  single lyric line above the scrubber is 21 sp (from 18 sp) and centred, and its
  slot height is derived from the strip's own line box.
- Search: recent searches are one 52 dp-thumbnail row each instead of a two-up
  grid of full-width square covers; the Addons tab's recents heading and Clear
  action match the other tabs'.
- Explore, Library: both take the same 56 dp header lift Home has used since 2.6
  (one shared `PAGE_HEADER_LIFT`), so their headings no longer sit a floating
  bar's height below the status bar.
- Profile: identity block rebuilt (page-name overline, account name as the
  heading, 72 dp portrait as the leading mark, facts beneath it); page gutters,
  section gaps and panel corners now use the shared tokens instead of local
  20 dp / 24 dp values.
- Theme: dark `surface` and `surfaceVariant` lifted to #111114 and #1B1B1F so
  raised panels read as charcoal rather than as holes in the AMOLED base.
- Manifest: `android.hardware.bluetooth` is explicitly `required="false"`; the
  merger's implied required feature was an install gate on devices without a
  radio.
- Version bumped to 3.1 (52).

### Fixed

- The stale 1.10 universal APK and AAB that sat in `release/` (version code 42,
  with an x86 slice the app has no native library for) moved to
  `release/legacy-v1.10/`, where they cannot be mistaken for the current build or
  offered as an update over it.

## 2.7 (51) — 25 November 2026

Two visual adjustments only. Playback, player state and every feature are
unchanged.

### Changed

- Home: the masthead lockup is 26 dp tall (from 22 dp) and sits 6 dp further
  left, at its original aspect ratio. Nothing else on the page moved.
- Player: the enclosing black deck is gone — its rounded panel, hairline border,
  accent seam and top inset were removed, and the lyric line, timeline,
  transport, volume, shuffle/repeat/autoplay strip, the lyrics/output/queue dock
  and the output label now sit directly on the player's own backdrop.

## 2.6 (50) — 25 November 2026

A proportional redesign of every page on the same AMOLED foundation. The app's
black base, typeface, accent palettes, player engine and every feature are
unchanged; headers, section headings, artwork corners, the Explore grid, the
Library rail, the Profile stats block, the mini player and the player's control
sizes were recomposed.

### Added

- `MusoV26` spacing/shape tokens, `MusoV26Header`, `MusoV26SectionHeader`,
  `MusoV26Stat`, `MusoV26RowDivider` and `MusoV26Facts` in the shared UI module.

### Changed

- Home: one-line masthead (22 dp lockup, 34 dp portrait control), 26 sp page
  name, quieter ambient wash, barless section headings, 10 dp shelf corners.
- Explore: mood/genre tiles are full-bleed artwork with a bottom scrim instead
  of a colour stripe plus duotone cover; 1.42:1 cards, two abreast.
- Library: compact header, category rail as underlined labels instead of filled
  capsules, 12 dp collection tiles, quieter counts.
- Search: 26 sp title with no brand line, field directly beneath it, barless
  section and recents headings, 16 dp best-match card.
- Profile: 64 dp portrait row, a single "Your listening" heading instead of a
  duplicated eyebrow and display heading, four stats in one panel, 16 dp gutter.
- Settings/About: 26 sp category title without a brand line, 18 dp group gaps.
- Player: 24 dp gutter, 520 dp max width, 12 dp sleeve corner, 22 dp deck
  corners, 64 dp play control in an 84 dp target.
- Mini player: 16 dp neutral slab, filled accent play button, smaller artist
  line. Bottom navigation: 24 dp glyphs, no accent halo.
- Version bumped to 2.6 (50).

## 2.5 (49) — 25 November 2026

A full visual pass across the app: one icon language, one panel, one motion
system, and a dedicated way into Profile. Playback and every existing feature
are unchanged.

### Added

- `MusoIcons`: a single stroked icon family (24 dp grid, 1.9 stroke, round
  caps) used by the bottom bar, the top bar, Profile and Settings.
- A dedicated Profile glyph in the top bar on every tab and in the Home
  masthead, opening the Profile page.
- `MusoActionRow`, `MusoEmptyState`, `MusoLoadingState`, `MusoIconButton`,
  `MusoPageHeader` and `MusoTokens` in the shared design system.
- `CHANGELOG.md` (this file).

### Changed

- Profile page: larger portrait under a soft accent wash, headline name pair,
  account actions as one grouped card of rows, shared loading and empty states.
- `MusoGlassCard`, Settings groups and About cards now share one neutral surface,
  one hairline rim and one radius ladder (14 / 22 / 26 dp).
- Bottom navigation: clean light inactive glyphs, an accent halo under the
  selected glyph, and the new icon set. Tab swaps still do not cross-fade.
- Page transitions: 340 ms enter with a subtle scale and a twelfth-of-the-edge
  slide; 240 ms exit. Reduced motion collapses both to a 120 ms cross-fade.
- Settings eyebrow is letter-spaced and the chevron comes from `MusoIcons`.
- Version bumped to 2.5 (49).

### Web (MusoPhone Web v2.5)

- The site carries MusoPhone's own identity: a new waveform-M logo, favicon,
  PWA/touch icons, extension toolbar icons and a 1200 × 630 social card, all
  rendered from one mark. The inherited BitChord crescent artwork is gone.
- AMOLED-black dark theme, neutral charcoal panels, porcelain light theme and
  the app's crimson accent; the lyric typeface is renamed MusoPhone SF Pro
  Display.
- Sidebar and settings navigation use one stroked 1.9 icon family; the
  extension glyph is a stroked puzzle rather than a Material filled icon.
- Full document head: title, description, canonical URL, Open Graph and Twitter
  cards, JSON-LD, `theme-color`, `site.webmanifest`, `robots.txt` and
  `sitemap.xml`. Per-page document titles follow the route.
- Pages settle in with a 320 ms fade-and-rise; reduced motion removes it.
  Keyboard focus gets a quiet accent ring.
- Settings gained an About group showing MusoPhone Web v2.5 and the Android
  download. Workspace packages are now `@musophone/*`; extension archive names
  are `musophone-extension-*`.

### Removed

- The account photograph as the top-bar profile control and as Home's profile
  control. The photograph remains on the Profile page itself.

## 2.4 (48) — 25 November 2026

- Romanized lyrics by default for non-Latin scripts, with the original sheet
  kept when romanization is unavailable.
- Player page recomposed: cinematic sleeve, tighter track block, one solid
  AMOLED control deck, Shuffle/Repeat/AutoPlay capsule.
- Home upper section refined; Library rebuilt as a browsable collection with a
  sticky category rail; Search rebuilt with cover cards and honest states.
- Bottom navigation selection became an inset capsule; profile routing fixed.
- About page rewritten; AMOLED surface rules; eight accent themes.
- Removed the in-app launcher icon picker.

## 2.3 (47) — 25 November 2026

- Refinement pass over settings, playback controls and the library rail.
- Release packaging for the v2.3 APKs; previous artifacts preserved.

## 2.2 (46) — 25 November 2026

- UI/UX reformation and settings simplification.
- AMOLED black foundation, charcoal surfaces, accent confined to interactive
  roles.

## 2.1 (45) — 25 November 2026

- Redesigned navigation: Radio left the bottom bar (its mixes remain under
  Library), four destinations, one back stack for every page.
- Release packaging for v2.1 with per-ABI APKs and an AAB.

## 1.11 (43) — 24 November 2026

- "Coral Glass" redesign; MusoPhone branding and package identity.
- First signed production artifacts under `release/v1.11`.

---

Earlier history belongs to the upstream BitChord project this player is derived
from; see `MODIFICATIONS.md` and the repository history for that lineage.
