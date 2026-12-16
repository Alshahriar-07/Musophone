# MusoPhone v5.0 — design brief for coding agents

Read this whole file before touching any UI code. It is the rulebook. The
exported screens are the visual truth.

## 0. Where the design lives

The v5.0 design export is committed in this folder:

```
design/v5/
  Home.png
  Explore.png
  Library.png
  Search.png
  Profile.png
  Drawer.png
  Dock-colors.png
```

- Open every PNG in that folder first. When a screenshot and this file
  disagree on a detail, the screenshot wins. When they disagree on a rule
  (section 9), this file wins.
- The screens were drawn at 390 x 844 dp. Scale proportionally for other
  widths; never crop content to match.
- Any file in that folder not listed above is extra reference. Read it too.

## 1. Hard boundary: do not change the player page

**Do not modify the full Now Playing page.** That means its layout, artwork,
artwork-derived mesh background, lyrics, queue, favourite, shuffle, repeat,
autoplay, controls, gestures and transitions. Do not restyle it, retheme it,
or move it onto the new tokens. It is intentionally out of scope.

Also do not change behaviour of: playback, Media3 sessions, downloads,
accounts and sign-in, database and preference formats, deep links, the
GitHub updater, addons, and the Kotlin namespace `com.music.bitchord`.
This pass changes presentation only.

Allowed near the player: the mini player is being merged into the new dock
(section 5). Tapping it must still open the existing player page with the
existing expand transition.

## 2. Design intent

Quiet, classy, premium. True-black AMOLED. One hue family, one typeface, very
few controls per screen. Reference feel: Samsung One UI proportions and Apple
Music hierarchy, with Spotify's content-first darkness. Nothing should look
like a template.

Principles:

1. Hierarchy comes from size and brightness, not from boxes. Few cards.
2. One primary action per screen region.
3. Every surface is a shade of the same cool slate hue (about 210 degrees).
4. The app adopts the colour of whatever is playing (section 5).
5. Space is used fully. No empty bands between content and the dock.

## 3. Tokens

### Colour (fixed dark theme, no light theme)

| Token | Value | Use |
| :-- | :-- | :-- |
| `bg` | `#000000` | Every screen background. Pure black. |
| `surface` | `#101214` | Tiles, rows that need a container, search field |
| `surface-2` | `#111316` | Icon tiles, chips |
| `surface-raised` | `#1E2227` | Avatar, secondary round buttons |
| `hairline` | `#1A1D21` | Dock border, drawer edge |
| `text` | `#EEF1F4` | Titles, primary text |
| `text-2` | `#8E99A6` | Captions, subtitles (meets 4.5:1 on black) |
| `icon-idle` | `#7C8794` | Inactive tab icons, clock icons |
| `icon-tint` | `#B9C8D8` | Icons inside tiles and drawer rows |
| `accent` | `#E3EBF3` | Primary button, selected segment, logo tile |
| `on-accent` | `#000000` | Text and icons on accent |

Cover artwork gradients stay inside hue 210 to 224, saturation 22 to 30 percent,
lightness 9 to 25 percent, with light bars at lower opacity on top.
Shadows are tinted (hue of the surface, never neutral grey).

### Typography

One family: **Bricolage Grotesque** (variable, weights 400 to 800, SIL OFL).
Bundle it in the app resources; do not fall back to a different display face
silently. Allowed fallback: the system sans.

| Role | Size | Weight | Tracking |
| :-- | --: | --: | --: |
| Hero stat (Profile) | 68 | 700 | -3 |
| Page title | 36 | 700 | -1.4 |
| Profile name | 28 | 700 | -1 |
| Section title | 19 | 600 | -0.4 |
| Row title | 16 | 600 | -0.2 |
| Chip / button | 14 | 600 or 700 | 0 |
| Caption | 13 | 400 | 0 |

Tracking is in px at the sizes shown; convert to sp-relative values. No
serif, no monospace, no all-caps eyebrows.

### Spacing, shape, touch

- Spacing scale: 2, 4, 8, 12, 16, 20, 24, 32. Page side padding is 20 dp.
- Root header: 56 dp below the status bar. Page title sits under it.
- List row height 64 dp (56 for compact). Minimum touch target 44 dp.
- Radii: small cover 13 to 16, medium cover 22 to 26, tile 20 to 24, hero
  28 to 30, pills fully round, dock 30, drawer right corners 32.

### Icons

One outline set, 22 dp, 1.6 dp stroke, round caps and joins, one visual
weight everywhere (Material Symbols Rounded outlined is acceptable).
Never mix a second icon set. No arrow glyphs on buttons.

## 4. Brand

- Header on every root screen: the **M mark** (rounded-square `accent` tile,
  black M) plus the lowercase wordmark `musophone` in the page font,
  18 sp, 600. The mark follows the existing launcher M; use the real
  launcher artwork in `assets/` if it differs from the drawn one.
- The motif is **equalizer bars**: rounded vertical bars of different heights.
  Used for generated covers, the Station hero and Explore feature tile.
  It ties content to the logo. Do not add other decorative motifs.

## 5. Dock: navigation and mini player are one component

Replace the separate bottom bar and mini player with a single floating dock.

- Position: 10 dp from each side, 8 dp from the bottom (plus system nav inset).
  Radius 30, 1 dp `hairline` border, tinted shadow.
- Top row, 58 dp: cover (44 dp, radius 13), title and artist, one round
  Play/Pause button (40 dp). No skip button. 2 dp progress line along the bottom
  edge of this row with 16 dp inset.
- Bottom row, 46 dp: five tabs (Home, Explore, Library, Search, Profile).
  The selected tab is a pill holding icon and label; the other four are
  icon only at 22 dp. No dots, no underline.
- Tapping the top row opens the existing player page.
- With nothing playing, show only the tab row.
- Content must scroll under the dock with bottom padding equal to the dock height.

### Cover-tinted colour

Derive one tint from the current cover (dominant or muted swatch). Convert to
HSL as H, S. Then:

| Part | Value |
| :-- | :-- |
| Dock background | hsl(H, min(S,38)%, 10%) |
| Dock border | hsl(H, min(S,38)%, 20%) |
| Selected pill | hsl(H, min(S,42)%, 24%) |
| Play button and progress fill | hsl(H, min(S,55)%, 86%) |
| Progress track | hsl(H, min(S,30)%, 22%) |
| Cover tile in dock | gradient hsl(H, min(S,60)%, 42%) to hsl(H, min(S,60)%, 22%) |
| Shadow | hsla(H, min(S,60)%, 6%, 0.9) |

Lightness is pinned, so the dock is always dark and text stays legible. Animate
colour changes with a 300 ms tween. Respect Reduce animation (switch instantly).
`Dock-colors.png` shows four examples. The rest of the screen stays on the
fixed slate palette; only the dock takes the tint.

## 6. Screens

All root screens: `bg` black, header (M mark and wordmark left, avatar button
right), page title, content, dock. The avatar button opens the drawer; there is
no hamburger.

**Home.** Title "Good evening". Hero card (about 196 dp): "Al's Station" at top
left, equalizer bars at right, a single accent Play button bottom left. Then
"Jump back in": horizontal row of 124 dp covers with the title under each.
Then "Song mixes" as list rows (52 dp cover, title, subtitle). Quick picks are
now the "Jump back in" row; do not restore the 2 x 3 grid.

**Explore.** Title "Explore". Top feature tile (about 150 dp) titled with the
mood that fits the time of day, with the caption "For this hour". Below, the
remaining moods as a two-column grid of 64 dp row tiles (48 dp cover, name).
Do not bake text into artwork. Label once, from the app.

**Library.** Title "Library" with one round accent "+" button (new playlist).
One segmented control: All, Playlists, Artists, Folders. Then Downloads and
Local Music rows, then Playlists (Liked Music, user playlists), then
"Import from Spotify" as a normal list row. Distinguish same-named items by
subtitle ("Playlist, 18 tracks" and "Saved on device, 15 tracks").

**Search.** Title "Search". Rounded 52 dp field, then one segmented control
(YouTube, Library, Addons). Idle state: "Recent" list with a text-only Clear,
then "Browse" mood chips. Never leave the idle state empty.

**Profile.** Avatar, name, handle, and the words "on device and private".
One segmented period control (Week, Month, Year, All time). The hero stat is
total listening time at 68 sp, with plays as its caption; Songs, Artists and
Albums sit in one row beneath. Then "Listening rhythm" (24 hourly bars, only the
peak bar is accent, caption "Peak around 1 PM", labels 12a 6a 12p 6p). Then
"Recently played". Show real on-device numbers only; new installs show an
honest empty state. Never ship demo figures.

**Drawer.** Left sheet, 312 dp wide, `#0A0B0D`, right corners 32 dp, scrim over
the page. Profile row at top. Groups: Your music (Your mixes, Downloads,
Listen together) and Activity (Listening stats, Open Replay, History). Pinned
at the bottom: Switch account, Settings and privacy, Invite friends.
"Your library" is not in the drawer; it is a tab.

**Not yet designed.** Full pages opened from the drawer (Listening stats,
Replay, History, Your mixes, Downloads, Listen together) and Settings.
Keep their existing functionality. Restyle them only with the tokens,
type scale and rules in this file, and follow the same minimal pattern as
Profile. Do not invent new visual ideas for them.

## 7. Motion

Short and restrained, Apple-like. Tab change: 200 ms fade and a 4 dp rise.
Press: scale to 0.97 over 90 ms. Selected tab pill: shape morph, 250 ms,
standard easing. Dock tint: 300 ms. Never loop or pulse anything. Honour the
existing "Reduce animation" setting.

## 8. Accessibility

Text 4.5:1 minimum (3:1 at 24 sp and up). 44 dp touch targets. Every icon-only
control has a content description. Colour is never the only signal.

## 9. Rules and bans

**Controls budget.** No more than two controls for one purpose on any
screen. Prefer one. Do not add a second way to do something the screen can
already do.

**Do not use:** arrows on every button, little dots between words, small
all-caps eyebrow labels, sparkle or star icons, every item wrapped in a card,
pulsing green dots, serif display type (including Instrument Serif), coloured
left borders, stacked or piled card effects, orange, pink or green accents,
gradient washes behind page content, emoji as icons.

**Polish:**

- Fewer alignment lines. Share one left edge (20 dp) per screen.
- All shades in a screen come from the same hue.
- Buttons sit on one line.
- Shadows are tinted, never neutral grey.
- Nothing may overlap the page title. Nothing may hide behind the dock.

## 10. Implementation notes

- Build on the existing design-system layer (the v4.3 `MusoV43` tokens and
  shared shell). Replace its values with the tokens above; do not add a
  parallel system. Locate the shared token files and the bottom bar and mini
  player components before editing.
- The interface is already fixed dark in v4.3. Leave settings behaviour alone;
  v5 only changes the values.
- New strings in English; other locales fall back.
- Replace placeholder copy ("Mix 1", "Built from...") with real data. Do not
  hard-code the sample titles from the PNGs.
- Verification: compile both modules, run the existing unit tests, and if a
  device or emulator is available, screenshot each root screen and compare with
  `design/v5/`. If no device is available, say so. Do not claim a screen was
  visually checked when it was not.
- Do not touch the player page. If a change appears to require it, stop and
  ask.
