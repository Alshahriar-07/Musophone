# MusoPhone v5.0 — Gallery × Terra design

Date: 2026-12-15
Status: draft for approval

## 1. Intent and why

MusoPhone is a working Android music player built on the inherited BitChord
codebase. v4.3 made the interface consistent: one fixed dark palette, one type
ramp, one spacing scale, one radius ladder (`MusoV43`). It works, but it reads
as a functional dark music dashboard, not as a product with its own identity.

v5.0 is a complete visual and interaction renewal. The user asked for:

- A genuinely new identity: "Calm sophistication with a bold, distinctive look."
- Direction picked in conversation: **Gallery (primary, ~80%) × Terra (warmth,
  ~20%)**.
- A premium Now Playing experience, beautiful Home and Library screens, a
  cohesive motion system, and measured performance.
- Every existing feature kept: playback engine, background service, media
  scanning, playlists, queue, lyrics, equalizer, notifications, lock-screen
  controls, settings, local data, desktop/TV compatibility.

Short form: **the interface goes quiet; the music provides the color.**

## 2. Goals

1. New design system `MusoV5` (tokens, type, components, motion) replacing
   `MusoV43` as the source of truth for phone screens.
2. New visual identity on every primary screen: Home, Search, Library, Now
   Playing, Mini Player, Queue, Playlists, Artist/Album pages, Equalizer,
   Settings, Profile, and the shell (bottom bar, headers, sheets, dialogs).
3. One motion language across the app, with measured frame timings.
4. Version 5.0 (version code 58), release APK built, signed with the existing
   key, installed and launched on the available emulator.
5. Documentation: design doc, plan, progress, changelog, measured performance
   report.

## 3. Non-goals

- No change to the playback engine, ExoPlayer/Media3 pipeline, audio effects,
  notification service, downloads, scrobbling, sources, or storage schemas.
- No new network services or accounts.
- No new screens for features that do not exist. No placeholder buttons.
- No light theme. The app stays fixed dark; the stored theme preference remains
  read but ignored, as in v4.3.
- No rewrite of the navigation stack (`AppNavigator`), view model data flow, or
  the `sharedUi` module split.
- Desktop is not redesigned; it must keep compiling and working.

## 4. Anti-goals (would be a failure even if it compiles)

- Turning the app brown, or adding neon, gradient-everywhere, glass-everywhere.
- Arrows on every button, decorative dots, spark icons, colored left borders,
  pulsing dots, serif display type, generic dashboard cards.
- Animation without a reason, or frame rates claimed without measurement.
- Losing any existing setting or feature.
- Breaking the release signing key or the package id (`com.musophone.player`).

## 5. Constraints

- **Scope is the Android phone app only (approved 2026-12-15).** Desktop and TV
  interfaces stay untouched. `tv/` builds from `app/src/main/java` plus its own
  overrides, and imports these phone files, so their default rendering must stay
  identical: `ui/theme/Theme.kt` (`BitChordTheme` default path — TV calls
  `BitChordTheme(darkTheme = true)`), `ui/player/ArtworkMeshBackdrop.kt`,
  `CanvasArtworkPlayer.kt`, `SyncedLyricsPanel.kt` (`rememberArtworkMesh`),
  `sharedUi` `MoodGenreSleeve` and `MOOD_CARD_ASPECT`, `ui/icons/BitChordIcons.kt`
  (add glyphs only), `ui/player/CanvasPlaybackLimits`, `ui/MainViewModel.kt`.
  New phone visuals are opt-in: an optional parameter with the old default, or
  phone-only files.
- Kotlin + Jetpack Compose, AGP 8.10.1, Compose BOM 2024.12.01, minSdk 26,
  targetSdk 36, compileSdk 37 (platform `android-37.0` is installed).
- `sharedUi` is a Kotlin Multiplatform module with Android and JVM targets and
  is also used by `tv`. Screens in `sharedUi/src/jvmSharedMain` must stay
  platform-neutral; Android-only code stays in `app/` or `sharedUi/src/androidMain`.
- The bundled font family is SF Pro Display (already in the APK). No new font
  assets are needed.
- Artwork palette extraction already exists: `ArtworkPalette.kt` in `sharedUi`
  and `Theme.kt` / `PaletteQuantizer` on the JVM side.
- The emulator `Medium_Phone_API_37.0` exists and adb works. No physical phone.
  All device claims come from the emulator and are labelled as such.
- Build verification commands: `:sharedUi:compileKotlinJvm`,
  `:app:compileProdDebugKotlin`, `:sharedUi:jvmTest`, `:app:testDevDebugUnitTest`,
  `:app:assembleProdRelease`. Gradle must run on JDK 21 from the repo's own
  `.jdk/jdk-21.0.13.1+2` (the machine default JDK 25 reports version `25.0.5.1`,
  which the Kotlin script compiler cannot parse).

## 6. Approaches considered

| Direction | Shape | Trade-off | Verdict |
| --- | --- | --- | --- |
| **Gallery** | Warm ink ground, bone white type, near-black surfaces, no chrome accent; artwork is the only color. Large type, thin rules, open layouts. | Least colorful chrome; strong, calm, cheap to render. | **Picked (80%)** |
| **Terra** | Espresso warm darks, warm graphite steps, muted mineral accents from artwork, soft radii, light glass on player chrome. | Warmer and more emotional; warm dark can turn muddy and blur costs frames. | **Picked as seasoning (20%)** |
| Lumen | Light-first paper ground by day, dusk by night. | Most unusual, but the whole app is built dark; largest rewrite and most risk. | Dropped |

Where Terra appears: Now Playing, Mini Player, bottom sheets, the bottom bar
surface, selected interactive states. Gallery governs: Home, Search, Library,
lists, Settings, typography, spacing.

## 7. The design

### 7.1 Colour (`MusoV5` tokens)

Starting values (refine on screen, keep the hue relationships):

| Token | Value | Use |
| --- | --- | --- |
| `Ink` | `#111110` | Page ground |
| `DeepGround` | `#151412` | Secondary ground, recessed bands |
| `Surface` | `#1B1A18` | Cards, grouped rows |
| `SurfaceRaised` | `#22211F` | Elevated sheets, menus |
| `SurfacePressed` | `#292724` | Pressed / selected control |
| `TextPrimary` | `#F2F0EA` | Bone white |
| `TextSecondary` | `#AAA69E` | Metadata |
| `TextMuted` | `#77736C` | Disabled, tertiary |
| `Hairline` | `#F2F0EA` at 8% | Separators only |
| `TerraTint` | warm graphite `#26221D` | Player chrome, sheets |
| `PlayerAccent` | derived from artwork, muted, contrast-checked | Now Playing, Mini Player, playing state only |

Rules:

- The chrome has no fixed accent colour. The only colour on a browse screen is
  the artwork.
- The artwork accent is clamped: saturation capped near 35%, lightness tuned so
  it passes contrast on `Ink`, and crossfaded over ~400 ms when the track
  changes. "Reduce animation" turns the crossfade into a cut.
- Missing artwork yields a neutral sleeve with a music glyph, never a random
  colour.
- No purple. The old player tint is removed.

### 7.2 Typography

One family (SF Pro Display, already bundled), three weights in use (Regular,
Medium, SemiBold) drawn at the existing light mapping. A new editorial scale:

| Role | Size / weight / tracking |
| --- | --- |
| Hero (Home greeting, page hero title) | 34 sp SemiBold, −0.6 sp |
| Title | 28 sp SemiBold, −0.4 sp |
| Section | 22 sp SemiBold, −0.2 sp |
| Card title | 15 sp Medium, 0 |
| Body | 14 sp Regular, +0.1 sp |
| Meta | 12 sp Regular, +0.2 sp |
| Label (small caps feel, no decorative eyebrow) | 11 sp Medium, +0.8 sp |
| Nav label | 10 sp Medium, +0.3 sp |

Artist names on album and player screens get the Title role; track names stay
Card title. No all-caps eyebrows except bottom-nav labels and settings groups.

### 7.3 Spacing, shape, size

- Scale: 2, 4, 8, 12, 16, 20, 24, 32, 40 dp. Page gutter 20 dp (was 16).
  Section gap 32 dp.
- Radius ladder (Terra softness): icon button 14, search 18, card 20, feature 24,
  sheet 28 top corners, dialog 24, small art 10, large art 16.
- Touch target 48 dp everywhere. Bottom nav 60 dp + system inset. Mini player
  64 dp, full width, inset 12 dp, radius 22 dp.
- Elevation: no drop shadows on lists. Sheets and menus use one warm hairline
  plus a soft tinted shadow. Glass (Haze) only on bottom bar, mini player, and
  player controls; never on lists or cards.

### 7.4 Icons

- One UI set: `MusoIcons` / `BitChordIcons` custom strokes first, Material
  Rounded only where a custom glyph does not exist. 24 dp grid, 1.75 dp stroke
  feel, 22 dp display size inside 48 dp targets.
- Active nav icon is filled; inactive is outline. No icon gets a coloured
  background badge except the active tab's subtle warm surface.

### 7.5 Components (`MusoV5.kt` in `sharedUi`, Android-only parts in `app`)

- `MusoV5Header` — large title, optional back, optional actions; collapses with
  scroll into a compact 56 dp bar.
- `MusoV5SectionTitle` — section title + one quiet text action.
- `MusoV5Button`, `MusoV5IconButton`, `MusoV5Chip` — one filled primary style
  (bone white on ink) and one quiet style.
- `MusoV5TrackRow` — 56 dp, 44 dp art, title + artist, trailing duration or
  state; no card, hairline inset to text.
- `MusoV5ArtTile` — artwork with 16 dp radius, title below, artist meta.
- `MusoV5Slider` — thin track, bone-white played part, 24 dp thumb, growing
  thumb while dragged.
- `MusoV5Switch`, `MusoV5SearchField`, `MusoV5Sheet`, `MusoV5Dialog`,
  `MusoV5Menu` (context menu), `MusoV5EmptyState`, `MusoV5Skeleton`.
- `MusoV5MiniPlayer` (app module) — artwork, title/artist, play/pause, thin
  progress at the foot, warm glass body, shared element source for Now Playing.

### 7.6 Screen design

**Shell.** Bottom bar: warm glass over the page, the same five destinations as
today (Home, Explore, Library, Search, Profile), no new or removed routes.
Labels stay; the selected tab uses a soft warm surface and a filled glyph. Mini
player sits directly above the bar with an 8 dp gap and shares its glass. Tab
switches crossfade content and slide the selected indicator; no page jump.

**Home.** Editorial masthead: greeting as Hero, date-free. Below it:
a large "Continue" hero card using the last played item's artwork at 4:5,
then horizontal artwork shelves with 22 dp section titles, then a compact
"Recently played" list. Section order comes from real data only; empty
shelves are hidden. Pull to refresh stays.

**Explore.** Editorial discovery page: large title, then open sections (moods,
shelves, mixes) as artwork rails. Keeps every existing entry (Mixes, Moods,
shelves) and its actions; no card wrappers.

**Search.** A full-width quiet search field at the top (no card), recent
searches as plain text rows, results grouped under large section titles
(Top result, Songs, Albums, Artists, Playlists). Empty state is one line of
type, no illustration.

**Library.** Title as large masthead. A simple text tab row (Songs, Albums,
Artists, Playlists) — no pills, no cards — with sort in the header menu.
Grid of covers at 2 columns with 16 dp radius; list rows for songs. Batch
selection and context menus kept, shown in the new menu style.

**Now Playing.** Artwork is the hero: 84% width, 16 dp radius, centered high,
entering with a shared-bounds transition from the mini player artwork. The
Terra layer: warm artwork-derived haze behind, softened with the existing
`MeshGradientBackground` reduced to a low-contrast atmospheric wash (no bright
gradient blobs). Title (Title role), artist (Meta, accent), progress slider,
then one row of five controls: shuffle, previous, a 64 dp bone-white play/pause
circle with the existing morph, next, repeat. Queue and lyrics open as sheets
via a second row or by swipe; existing lyrics, queue, favourite, output,
canvas/motion artwork, skip gestures and panes stay.

**Mini Player.** Warm glass, 64 dp, artwork 44 dp, title/meta, play/pause and
next. Expand is a drag-up or tap that morphs into Now Playing with artwork
continuity; collapse reverses it. It docks above the nav bar and hides on Now
Playing itself.

**Queue.** Sheet with large section titles (Up next, From this playlist,
Autoplay), current row marked by a bone-white title and a small play glyph.
Drag to reorder, swipe to remove, clear queue in the sheet header, bulk
selection kept.

**Playlists, Artists, Albums.** Release pages become artwork-led: a full-bleed
or framed cover at the top, title and meta under it, then a single primary
Play button line, then rows. The existing artwork-tinted palette is replaced by
the muted `MusoV5` palette rules. Playlist edit/reorder stays.

**Equalizer.** Thin sliders with warm tracks, preset row as text chips, gain
values in Meta. Audio engine untouched.

**Settings and Profile.** Settings groups on open ground with a Hairline between
rows (not cards). Profile header shows avatar and listening totals in Hero
numbers. Every existing row and dialog stays.

### 7.7 Motion system (`MusoMotion`)

- Durations: touch 120 ms, small transition 200 ms, screen 300 ms, sheet 320 ms.
- Springs: default `stiffness = 700, dampingRatio = 0.8` for expansions;
  `stiffness = 400, dampingRatio = 1.0` for sheets (no bounce).
- Easing: `CubicBezier(0.2, 0.0, 0.0, 1.0)` for enters, `tween` only where a
  spring cannot apply.
- Coverage: tab switch (fade + slide), push/pop page (slide 16 dp + fade),
  mini player expand/collapse (bounds + fade), play/pause morph (kept), skip
  (kept), artwork change (crossfade 240 ms), queue reorder (animate item
  placement), list filter change (`animateItem`), search focus (height +
  colour), sheet/dialog, switch, slider thumb, ripple/press scale (0.97), hero
  collapse on scroll.
- Never: infinite loops except while music is playing and only in Now Playing
  artwork motion; no bounce; no decorative pulses; no animation while hidden.
- All motion respects the existing "Reduce animation" setting.

### 7.8 Performance and measurement

- Measure on the emulator with `adb shell dumpsys gfxinfo <pkg> framestats`
  (frame times, janky frames %) and JankStats where an instrumentation test
  can run. Scenarios: Home scroll, Library scroll, open/close Now Playing, mini
  player expand, queue reorder, rapid tab switching, scrolling while playing.
- Targets: 60 FPS where the emulator holds it; never design a cap at 24 FPS.
  Report the emulator's measured numbers and state that they are not device
  numbers.
- Engineering rules: state read in draw lambdas, no new allocations inside
  animation loops, `graphicsLayer` for transforms, palette decoding off the
  main thread (already true), no blur on lists, `LazyColumn` keys on all lists.

## 8. Migration path

1. Add `MusoV5` tokens, type, motion and components. Do not delete `MusoV43`,
   `MusoV26` or `MusoV4` on day one.
2. Make old token objects point at `MusoV5` values for shared colours and
   spacing where safe, so untouched secondary screens move with the theme.
3. Rebuild shell and primary screens on `MusoV5` one at a time, each compiled.
4. Remove dead old components once no screen uses them. Keep names that tests
   reference until the tests are updated.
5. Update the theme (`Theme.kt`): neutral color scheme from `MusoV5`; drop the
   coral/teal accent usage from the chrome. Keep the `AppFont` setting working
   (legacy font stays selectable).
6. Bump `bitchordVersionCode` to 58 and `bitchordVersionName` to `5.0`.

## 9. Verification plan

| Check | How |
| --- | --- |
| Baseline | `:app:assembleProdDebug` (or compile task) and `:sharedUi:jvmTest` before edits |
| Compile | `:sharedUi:compileKotlinJvm`, `:sharedUi:compileDebugKotlinAndroid`, `:app:compileProdDebugKotlin`, `:tv:compileDebugKotlin` |
| Unit tests | `:sharedUi:jvmTest`, `:app:testDevDebugUnitTest` |
| Emulator | boot AVD, install prod release, launch, screenshots of every primary screen via `adb screencap`, viewed and checked for layout |
| Function | play/pause, next, queue, playlist, search, equalizer open, settings, background playback survives home press, notification present, process restart restores state where the app already does |
| Frame timing | `dumpsys gfxinfo` framestats per scenario, reported with percentiles and janky % |
| Release | `assembleProdRelease` -> APK path, `apksigner verify`, `aapt dump badging` package + version, signed with the existing `musophone-release.jks` |

## 10. Calls made by the designer (not decided by the user)

- Keep SF Pro Display as the single family; change the scale and weights
  instead of adding fonts.
- Page gutter 20 dp; radii per section 7.3.
- Bottom nav keeps its five existing destinations (Home, Explore, Library,
  Search, Profile); no route is added or removed.
- Old accent palettes and the purple player tint leave the chrome; the accent
  setting in Settings is hidden if it has no effect, and its stored key stays.
- Artwork accent applies only to player surfaces, not browse screens.
- Version bump to 5.0 (58) is part of this work.

## 11. Left to the builder

- Exact per-screen compositions, spacing, and copy inside the rules above.
- Icon audit result (which Material icons are replaced).
- Recomposition hot spots found while profiling and the fix for each.
- Measured frame numbers and the final APK path.
