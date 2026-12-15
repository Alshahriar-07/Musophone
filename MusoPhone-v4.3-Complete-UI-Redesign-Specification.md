# MusoPhone v4.3 — Revised UI Redesign Specification

**Status:** Implementation specification — revised after v4.2 screenshot review  
**Target release:** v4.3  
**Follow-up release:** v4.4  
**Platform:** Android  
**Design direction:** fixed dark theme, minimal, compact, monochrome, consistent  
**Primary rule:** renew the app structure and shared UI without redesigning the Now Playing screen.

> **Scope correction:** This document replaces the earlier “complete redesign” plan. v4.3 is deliberately limited to the design foundation, shared app shell, five primary screens, and listed bug fixes. Recommendation-ranking/personalization work is deferred to v4.4. Do not implement the old broad v4.3 scope in addition to this one.

---

## 0. Release scope and boundaries

### v4.3 — included

1. Consolidate design tokens and shared reusable components.
2. Make the primary-screen header, mini-player, and bottom navigation consistent.
3. Clean up Home, Library, Explore, Search, and Profile using the v4.2 screenshots as the baseline.
4. Fix P0/P1 bugs listed in §3.
5. Remove the visible Appearance/theme selector and force the fixed dark UI safely (migration in §7).
6. Preserve Now Playing visually and behaviorally, with only small alignment/accessibility fixes.
7. Add automated layout/screenshot checks and complete the release checklist.

### v4.4 — explicitly deferred

- Recommendation ranking/algorithm changes.
- Personalized recommendation logic and signal weighting.
- Recommendation explanations such as “Because you listen to…”.
- New recommendation data collection, tracking, or privacy changes.
- Any recommendation backend/provider changes.

In v4.3, keep existing recommendation sections and data as-is; only align their presentation to shared components. Do not invent, reorder by a new algorithm, or claim personalization has improved.

### Out of scope for v4.3

- Rewriting playback/audio service, queue, download engine, authentication, database, API, extensions, or update infrastructure.
- Removing current destinations or features.
- Replacing the Now Playing visual concept.
- Adding new external music providers.

---

## 1. v4.2 baseline screenshots

The screenshots below are the visual source of truth for the current v4.2 UI. They are included in this package under `docs/v4.2-baseline/`. Open them while implementing; do not rely only on this written description.

| Screenshot | Baseline screen/state | Main observations to preserve or fix |
|---|---|---|
| `01-sidebar.jpg` | Navigation drawer | Profile card, grouped destinations, dark drawer and existing menu destinations. Tighten grouping and keep rows consistently aligned. |
| `02-settings.jpg` | Settings | Existing settings categories, update section, Wear OS row and mini-player/nav behavior. Remove Appearance only; preserve the remaining settings. |
| `03-now-playing.jpg` | Now Playing | Large artwork, artwork-derived ambient background, title/artist, progress, playback controls and lower player actions. Keep this screen almost unchanged. |
| `04-home.jpg` | Home | Top filter chips, greeting, two-column quick access, recommendation cards, mini-player and bottom nav. Fix shared header and bottom overlays. |
| `05-library.jpg` | Library | Sources, playlist actions, playlist list and artists. The floating MusoPhone logo overlaps/covers the Library title; remove that overlap and use a proper shared header. |
| `06-search-keyboard.jpg` | Search with keyboard open | Search field, source tabs and recent searches. Keep search usable with IME open; do not let keyboard cause content/nav overlap. |
| `07-profile.jpg` | Profile | Profile identity, listening stats, rhythm chart and top songs. Fix floating control overlap and standardize shared shell. |
| `08-explore.jpg` | Explore | Mood/genre discovery grid. Keep the discovery content but remove inconsistent decorative color fields and align tile structure. |

### Screenshot review rules

- Compare before/after at the same viewport and system font scale.
- Screenshots are reference evidence, not a request to copy every existing defect.
- Existing content and features should remain unless this specification explicitly changes their presentation.
- If the source implementation differs from the screenshot, inspect the actual code and report the discrepancy rather than guessing.

---

## 2. Unified design tokens

Use the existing theme/token implementation if one exists. Consolidate duplicate values; do not create a parallel design system.

### 2.1 Color tokens

| Token | Value | Use |
|---|---|---|
| `appBackground` | `#000000` | Main screen background |
| `surface` | `#1B1B1D` | Cards and grouped content |
| `surfaceElevated` | `#242426` | Dialogs, menus, elevated sheets |
| `surfacePressed` | `#303033` | Pressed/selected controls |
| `textPrimary` | `#F5F5F5` | Main text/icons |
| `textSecondary` | `#A6A6AA` | Supporting text |
| `textMuted` | `#77777D` | Inactive labels/hints |
| `divider` | `#303034` | Subtle separators |
| `accentPlayer` | Existing MusoPhone purple token | Existing player identity only; do not spread purple across ordinary app surfaces |
| `success` / `error` | Existing semantic tokens | Status feedback only |

Rules: fixed dark UI; no Appearance selector; no large gradients, colored section backgrounds, or decorative color fields. Album artwork may remain colorful. Do not recolor artwork.

### 2.2 Typography — resolve the 22sp/26sp conflict

Use the following exact hierarchy; do not choose sizes ad hoc:

| Style token | Size | Weight | Where |
|---|---:|---|---|
| `screenHeaderTitle` | **22sp** | Semibold | Home-independent primary page header titles: Explore, Your Library, Profile |
| `screenTitleLarge` | **26sp** | Semibold | Standalone Settings page title and large Home greeting |
| `sectionTitle` | 18sp | Semibold | “Sources”, “Playlists”, “Top Picks for You”, etc. |
| `cardTitle` | 14sp | Medium | Track, artist, playlist and card titles |
| `body` | 14sp | Normal | Main row/body copy |
| `secondary` | 12sp | Normal | Artist, subtitle and metadata |
| `eyebrow` | 11sp | Semibold | Group labels such as PROFILE / UPDATES |
| `navigationLabel` | 10sp | Medium | Bottom navigation labels |

Home greeting is 26sp; it is content, not the shared header title. Settings is a standalone nested screen and uses 26sp. All other primary page titles use 22sp. Avoid alternate 27sp/18sp variants for equivalent elements.

### 2.3 Spacing scale

Use only these spacing values unless a platform inset or measured constraint requires otherwise: `2, 4, 8, 12, 16, 20, 24, 32dp`.

- Main content horizontal inset: 20dp.
- Dense list inset: 16dp.
- Section-to-section spacing: 24dp.
- Section title to content: 12dp.
- Standard row height: 64dp (may grow for accessibility/content).
- No arbitrary spacer composables to push content to the bottom.

### 2.4 Shapes

| Component | Radius |
|---|---:|
| Icon button container | 12dp |
| Search field | 16dp |
| Standard card/group | 16dp |
| Feature card | 18dp |
| Bottom sheet top corners | 24dp |
| Dialog | 20dp |
| Small artwork | 8dp |
| Large artwork | 12dp |

### 2.5 Touch targets and icon sizing

- **Every interactive control must have a minimum 48 × 48dp hit area.** This includes icon-only buttons, close/remove actions, overflow buttons, chips where practical, and bottom navigation destinations.
- The visible icon may be 18–24dp inside its 48dp hit area. Do not shrink the hit area to match the icon.
- Adjacent touch targets must not overlap or become difficult to distinguish.
- Disabled controls remain legible and must expose disabled semantics.

---

## 3. Bug-fix priority — separate from visual redesign

Fix these independently and verify each before marking the screen redesign complete.

### P0 — must fix in v4.3

| ID | Bug | Required result | Verification |
|---|---|---|---|
| P0-1 | Library header logo/title collision: floating MusoPhone logo covers the Library title. | Remove the floating/overlapping logo from the Library title area. Render “Your Library” in the shared header's title slot; place only real actions in the trailing action slots. | Screenshot test: title fully visible at 360dp and 411dp widths; no logo overlaps text. |
| P0-2 | Bottom navigation is transparent and content bleeds through. | Give the bottom navigation a stable opaque `appBackground` surface (or a solid near-black surface); a subtle top divider is allowed. No scrolling content may show through the nav bar. | Scroll each primary screen behind/near footer; verify nav background stays visually solid. |
| P0-3 | Profile floating button/control overlaps content or mini-player. | Reposition it into a reserved, non-overlapping area or remove only if it is genuinely redundant and has no required action. Prefer integrating its action into the shared header or an existing menu. Do not hide an essential function. | Profile screenshot at top, middle and bottom scroll positions; no control intersects identity card, list content, mini-player or nav. |

### P1 — must fix in v4.3 if confirmed in current code

| ID | Bug | Required result | Verification |
|---|---|---|---|
| P1-1 | Update check displays “Couldn't reach GitHub”. | Keep a clear error state and a retry action. Do not represent a failed network request as a successful check. | Simulate offline/HTTP failure; correct error and retry appear. |
| P1-2 | “Last checked” timestamp updates after a failed check. | Only update the successful-check timestamp after a valid successful response. If useful, show a separate “Last attempt” value, clearly labelled. Never label a failed attempt as a successful check. | Force failed request and confirm “Last successful check” remains unchanged. |
| P1-3 | Empty placeholder artwork appears as a blank/solid block. | Use the existing neutral fallback artwork/icon, with correct shape and size. Do not show a broken image icon or arbitrary blank tile. | Test missing artwork, null URL, failed image request and offline mode. |
| P1-4 | Profile shows 313 songs but 312 plays. | Audit metric definitions and aggregation. Do not force the numbers to match if they measure different things. Label each metric accurately and make the displayed totals internally explainable. If one is a unique-song count and one is play count, retain distinct labels. | Test with known listening history; document the exact meaning and query for each metric. |

### P2 — polish after P0/P1

- Consolidate inconsistent spacing and typography.
- Normalize card/row radii and icon alignment.
- Remove residual decorative gradients and excessive blur from non-player screens.
- Fix text truncation and awkward line wraps.
- Align artwork crop and placeholder sizes.

Do not spend time polishing P2 while a P0 overlap or navigation bleed remains.

---

## 4. Shared app shell — one formation across primary screens

The five primary destinations are Home, Explore, Library, Search and Profile. They must share one header layout, one mini-player component and one bottom-navigation component. Only header content/actions vary.

### 4.1 Shared header

- Height: **56dp**, excluding status-bar inset.
- Horizontal inset: 20dp.
- Vertical alignment: center.
- Title: 22sp semibold, except Home (menu/app mark) and Search (search field) as specified below.
- Icon-button hit area: 48 × 48dp; visual icon: 20–22dp.
- Gap between trailing actions: 4dp; each action still owns a 48dp hit area.
- Background: solid `appBackground`; no gradient strip.
- Do not place a floating logo above or over a title.

| Screen | Leading slot | Trailing slot |
|---|---|---|
| Home | Menu button / app mark, using existing behavior | Existing supported actions only; do not invent buttons |
| Explore | “Explore” title | Existing search/action button if present |
| Library | “Your Library” title | Existing history/cast/add actions, each with 48dp target |
| Search | Search field uses the header row; app mark must not overlap it | Clear/voice action only if already supported |
| Profile | “Profile” title | Settings action |

If the current screen uses a nested full-screen route, preserve its navigation behavior while applying the same 56dp header geometry where applicable.

### 4.2 Shared mini-player

- Outer horizontal inset: 12dp.
- Height: 64dp.
- Radius: 14dp.
- Background: solid `surface` (no purple gradient).
- Artwork: 44 × 44dp, 8dp radius.
- Artwork-to-text gap: 8dp.
- Title: 14sp medium, one line.
- Artist: 12sp secondary, one line.
- Controls: minimum 48dp hit area; visible icon 20–22dp.
- Keep current play/pause and next behavior; do not add unsupported controls.
- Entire non-control area opens Now Playing.
- Include a **2dp playback progress line** along the bottom edge if playback position is available; otherwise omit it rather than showing fake progress.
- No active track: retain the app's real empty/no-player state; never fabricate track content.

### 4.3 Shared bottom navigation

- Five equal-width destinations in this exact order: Home, Explore, Library, Search, Profile.
- Navigation container: 64dp high plus system navigation inset.
- Each destination: minimum 48dp touch target; use the full cell as the hit target.
- Icon: 22dp; label: 10sp medium, 3dp icon-label gap.
- Background: opaque `appBackground` (not transparent); subtle top divider `divider` is allowed.
- Selected state: brighter icon/label and a restrained graphite selection surface behind the icon area. Do not use oversized oval highlights or vivid accent fills.
- Mini-player sits above navigation with an 8dp gap. Reserve layout space for both components and the system inset.

### 4.4 Shared page frame and scrolling

- Content begins below the shared header and uses 20dp horizontal inset (16dp only for dense lists/search).
- Scrollable content must reserve bottom padding for mini-player + 8dp gap + bottom nav + system inset.
- The last list item must be fully scrollable above the mini-player and navigation.
- The bottom nav must remain opaque while content scrolls.
- No floating decorative logo or floating action control may overlap the header, content, mini-player or nav.

---

## 5. Screen-by-screen v4.2 → v4.3 delta tables and layout

### 5.1 Home

**Baseline:** `docs/v4.2-baseline/04-home.jpg`

| Current v4.2 | Change in v4.3 | Keep | Remove/fix |
|---|---|---|---|
| Menu and filter chips sit in a top strip; greeting begins below. | Use shared 56dp header. Keep filters as a separate compact horizontal row below greeting/header. | Existing filters and their filtering behavior. | Inconsistent header height/background treatment. |
| Two-column quick-access tiles. | Normalize to equal 64dp rows/cards with 56dp artwork, 8dp internal inset and 8dp grid gap. | Quick access and its current data. | Unequal card heights or inconsistent image sizes. |
| Large recommendation artwork cards/carousels. | Keep existing sections but use one consistent card component and typography. | Existing recommendation data/order in v4.3. | Decorative gradients/color fields outside artwork. |
| Mini-player and bottom nav near page end. | Use shared fixed shell and reserve scroll padding. | Playback actions. | Transparent nav/content bleed and overlap. |

**Exact formation**

1. Shared header: 56dp.
2. Greeting block: 12dp top gap; greeting 26sp semibold; user name 14sp secondary, 4dp gap.
3. Filter chips: 16dp top gap; 32dp height; 8dp gap; horizontal scroll if needed.
4. Quick Access: 20dp top gap; 2 columns; 8dp grid gap; card 64dp high; artwork 48dp square (use 56dp only where current tile composition needs the larger image, but keep all tiles identical); text 14sp medium, max 2 lines.
5. Existing content sections: 24dp between sections; 18sp section title; 12dp title-to-content gap.
6. Recommendation cards: retain current data and content hierarchy; normalize artwork ratio/radius and metadata styles. Do not implement new ranking in v4.3.
7. Shared mini-player and bottom navigation.

### 5.2 Library

**Baseline:** `docs/v4.2-baseline/05-library.jpg`

| Current v4.2 | Change in v4.3 | Keep | Remove/fix |
|---|---|---|---|
| Floating round MusoPhone logo partially covers “Library”. | Replace with shared 56dp header; title “Your Library” begins at the standard 20dp inset. Place existing history/cast/add actions in trailing slots. | Sources, filters, playlists, Spotify import, artists, albums and folders. | Floating logo/title collision. |
| Sources use two-column cards. | Standardize source cards to 76dp height, 16dp radius, 44dp icon container. | Existing source destinations and subtitles. | Unequal source tile sizing and inconsistent truncation. |
| New playlist / Import Spotify actions. | Equal 60dp action cards with 48dp hit area minimum. | Both workflows. | Inconsistent action sizing. |
| Playlist rows and artist section. | Shared 64dp row; artwork 48dp; text 14/12sp; trailing action hit area 48dp. | Existing sort/filter behavior and content. | Mixed row geometry for equivalent items. |

**Exact formation**

1. Shared header: 56dp; title at x=20dp; no floating app logo.
2. Optional Library search only if current feature exists: 44dp high, 12dp below header.
3. Filter chips: 32dp high, 8dp gap, 12dp top gap; preserve All/Playlists/Artists/Albums/Folders currently supported.
4. Sources: 24dp section gap; two columns when each card can retain readable text; 10dp grid gap; cards 76dp high.
5. Playlist actions: 24dp section gap; two equal cards, 60dp high; 10dp gap.
6. Playlist list: 16dp after action row; 64dp rows; 48dp artwork; 48dp trailing hit area.
7. Artists, Albums, Folders: 24dp between sections; keep existing navigation and content types.
8. Shared mini-player and bottom navigation.

### 5.3 Explore

**Baseline:** `docs/v4.2-baseline/08-explore.jpg`

| Current v4.2 | Change in v4.3 | Keep | Remove/fix |
|---|---|---|---|
| Mood tiles have mixed saturated fills, gradients and image treatments. | Use one tile template: 16dp radius, consistent height, aligned title and restrained neutral surface. | Mood/genre categories and their routes. | Decorative color fields and inconsistent tile styling. |
| Header/logo treatment differs from other pages. | Use shared 56dp header with 22sp title. | Existing Explore actions. | Floating logo overlap/inconsistent title placement. |
| Discovery sections use mixed card formations. | Normalize section headers and reusable card/row components. | Existing artists, moods, genres and discovery sources. | Inconsistent section spacing and type sizes. |

**Exact formation**

1. Shared header: 56dp.
2. Optional subtitle: 12dp below header, 13sp secondary.
3. Mood & Genre: 24dp section gap; 2-column grid; 10dp gap; tile 76dp high; 16dp radius; neutral `surface`; icon 22dp; label 14sp medium.
4. Popular Artists: 24dp gap; 64dp circular artwork; 12sp centered name; 76dp item width.
5. Existing discovery lists: shared 64dp music row; 48dp artwork; 14sp title and 12sp metadata.
6. Shared mini-player and bottom navigation.

### 5.4 Search

**Baseline:** `docs/v4.2-baseline/06-search-keyboard.jpg`

| Current v4.2 | Change in v4.3 | Keep | Remove/fix |
|---|---|---|---|
| Search field and source tabs are visually separate from other headers. | Treat search field as the shared header content, 48dp high; maintain consistent 56dp header row. | YouTube, Library and Addons tabs and search routing. | App mark overlapping the search field. |
| Recent search rows have mixed artwork/blank placeholders. | Use 60–64dp row; 44dp artwork/fallback; 48dp remove action target. | Recent searches and Clear/remove actions. | Blank/broken artwork placeholders. |
| Keyboard consumes lower screen. | Use correct IME resize/insets; hide or move bottom shell as current architecture requires, never draw controls over keyboard. | Query, focus and source state. | Empty dead space, clipped search results, nav/mini-player keyboard overlap. |

**Exact formation**

1. Header row: 56dp; search field 48dp high, 16dp radius, 16dp horizontal inset if needed.
2. Source tabs: 12dp below header; 36dp high; 3 equal tabs; 13sp medium.
3. Recent Searches: 20dp top gap; title and Clear action on one row; rows 60dp minimum; artwork 44dp; remove hit target 48dp.
4. Search results: use shared song/artist/album rows and section headings.
5. Keyboard open: use `WindowInsets.ime`/equivalent correctly; do not force mini-player or bottom nav to overlap the keyboard. Keep focused field and typed query stable.

### 5.5 Profile

**Baseline:** `docs/v4.2-baseline/07-profile.jpg`

| Current v4.2 | Change in v4.3 | Keep | Remove/fix |
|---|---|---|---|
| Floating MusoPhone/utility controls intrude into page content. | Move existing essential action into shared header or a reserved non-overlapping slot. | Profile identity and settings access. | Floating button overlap. |
| Profile identity and statistics cards have strong borders/gradients. | Use flat graphite grouped cards, consistent 16dp radius and shared typography. | Avatar, identity, privacy status and actual stats. | Glossy borders and unnecessary gradient surfaces. |
| 313 songs and 312 plays appear together. | Audit metric definitions; label unique songs vs total plays accurately. | Real listening history and time filters. | Misleading or unexplained metric aggregation. |
| Listening rhythm and top content. | Align chart/card padding and use shared 64dp rows for top songs. | Existing chart and period behavior. | Inconsistent card/row sizing. |

**Exact formation**

1. Shared header: 56dp; “Profile” 22sp; settings action in trailing slot.
2. Identity card: 16dp below header; full width; 112dp target height; 16dp radius; 72dp circular avatar; name 18sp; handle 13sp; status 12sp.
3. Listening Experience: 24dp below identity; title 18sp; description 12sp; period chips 32dp high.
4. Stats: 12dp below filters; one grouped card; 16dp padding; listening duration 30sp; metrics 20sp; labels 11sp.
5. Listening rhythm: 16dp gap; card padding 14dp; chart approx. 104dp excluding labels.
6. Top songs/artists/albums: 24dp gap; shared music rows.
7. Shared mini-player and bottom navigation; no floating controls over content.

---

## 6. Settings — exact structure and migration-safe behavior

**Baseline:** `docs/v4.2-baseline/02-settings.jpg`

### 6.1 v4.2 → v4.3 delta

| Current v4.2 | Change in v4.3 | Keep | Remove/fix |
|---|---|---|---|
| Appearance is first settings row. | Remove Appearance from visible Settings navigation; app always renders fixed dark UI. | All other settings and their current behavior. | Theme picker/light/dynamic theme entry. |
| Playback, Downloads, Accounts, About grouped together. | Retain as four clearly labelled grouped sections in that order. | Existing subpages and settings values. | No unrelated settings removal. |
| Updates group has version, check, automatic check. | Keep group; make success/error/last-success semantics accurate. | Update flow and automatic check preference. | Failed attempt shown as successful “Last checked”. |
| Wear OS row is separate. | Keep as its own compact device/integration row after Updates. | Existing Wear OS status and pairing action. | Do not hide it just because it is not a standard category. |

### 6.2 Exact Settings layout

1. Back button: 48 × 48dp hit target; visible icon 22dp.
2. Title “Settings”: 26sp semibold; 20dp horizontal inset.
3. Search field: 16dp below title; 48dp high; 16dp radius; 14sp text.
4. Section label: 24dp top gap before each group; 11sp semibold; letter spacing about 1sp.
5. Group container: `surface`, 16dp radius, full width.
6. Standard row: 60dp minimum height; 72dp if subtitle exists; 14dp horizontal padding; leading icon 22dp; 14dp icon-to-text gap; label 14sp medium; subtitle 12sp secondary; trailing chevron 18dp inside 48dp hit area.
7. Divider begins under the text column (not at the card's left edge).

### 6.3 Required Settings order

- **PLAYBACK** — playback-related settings currently present.
- **DOWNLOADS** — download location/quality/storage options currently present.
- **ACCOUNTS** — sign-in, connected accounts and account actions currently present.
- **ABOUT** — app information, licenses, credits and current About actions.
- **UPDATES** — current version, Check for updates, Automatic update checks.
- **DEVICE** (or existing integration label) — MusoPhone for Wear OS, if currently supported.

Do not add new settings just to fill these groups. Preserve existing subpage contents. The Appearance entry is the only visible settings category explicitly removed by this redesign.

### 6.4 Appearance preference migration

- Keep existing stored theme preference keys and values in storage for rollback compatibility.
- Do **not** delete or rename the stored preference key in v4.3.
- Ignore stored `light`, `dynamic`, or other theme values at render time; force the fixed dark token set.
- Ensure migration is non-destructive and does not reset unrelated preferences.
- Do not crash if the stored value is unknown, null, or from a future version; fall back to fixed dark UI.
- Remove the visible theme selector and any reachable theme-changing UI, but do not remove preference storage in this release.
- Add a test proving an existing install with a saved light/dynamic value launches successfully and renders dark.

### 6.5 Settings navigation shell

Settings is a nested full-screen page in the v4.2 screenshot. Preserve the existing nested-route behavior; do not force the five-destination bottom navigation onto Settings if the current app hides it there. The mini-player may remain only if it is already part of this route architecture and does not collide with content. Use consistent solid backgrounds and safe insets.

---

## 7. Sidebar / drawer

**Baseline:** `docs/v4.2-baseline/01-sidebar.jpg`

| Current v4.2 | Change in v4.3 | Keep | Remove/fix |
|---|---|---|---|
| Profile card at top and grouped menu sections. | Normalize card/rows and compact group spacing. | All existing destinations and actions. | Oversized gaps and inconsistent row alignment. |
| Drawer covers most of screen. | Keep width around 84% of available width, capped at 360dp. | Existing open/close/back/gesture behavior. | No new drawer navigation model. |

- Drawer background: `#101010`; scrim: black at about 55% opacity.
- Profile card: 88dp high; avatar 56dp; name 17sp; subtitle 12sp.
- Group label: 11sp semibold; group gap 16dp.
- Menu row: 48dp minimum height; icon 22dp; label 14sp; horizontal padding 12dp.
- Keep Your Library, Your mixes, Downloads, Listen together, Listening stats, Open Replay, History, Switch account, Settings and privacy, Invite friends where implemented.
- Settings and privacy opens the Settings route; no Appearance selector is reintroduced.

---

## 8. Now Playing — preserve the v4.2 design

**Baseline:** `docs/v4.2-baseline/03-now-playing.jpg`

**Target: at least 95% visual continuity.** Do not apply the compact monochrome shell redesign to this screen.

Keep:
- Large album artwork and its current focal position.
- Artwork-derived ambient background treatment.
- Song title/artist hierarchy.
- Favorite and overflow actions.
- Progress bar and timestamps.
- Previous, play/pause and next controls.
- Shuffle, Repeat and AutoPlay controls.
- Lyrics, queue, cast/device actions and existing lower navigation.

Allowed only:
- Correct clipping/overflow and safe insets.
- Fix accidental alignment errors.
- Ensure icon controls have 48dp hit targets without changing their visible hierarchy.
- Keep progress and timestamps aligned.
- Fix accessibility descriptions and contrast where needed.

Do not change playback logic, control order, background concept, artwork scale, or player layout without explicit approval.

---

## 9. Shared component states and interaction behavior

All shared components must define these states consistently:

- **Default:** normal surface and text colors.
- **Pressed:** use `surfacePressed`; provide immediate visual feedback.
- **Selected:** neutral selected treatment; not a bright accent background.
- **Disabled:** reduced emphasis and disabled semantics; remain readable.
- **Loading:** use compact skeleton placeholders matching the final component dimensions; avoid full-screen spinners for ordinary list loading.
- **Empty:** show a neutral icon/illustration, concise explanation and relevant action if available.
- **Error/offline:** show a human-readable error and retry action when retry is possible; do not silently render a blank page.

### Transitions

- Use short, restrained transitions consistent with Android navigation.
- Mini-player → Now Playing should use a smooth shared-element/expand transition if the existing architecture supports it; otherwise use a simple 180–250ms transition without delaying playback or navigation.
- Respect system “Remove animations”/reduced-motion preference.
- Do not animate layout in a way that shifts controls under the user's finger.

### Mini-player progress

- Show a thin 2dp progress indicator only when real playback position/duration is available.
- Update from the playback state; do not run a separate fake timer.
- Handle unknown duration, streams and buffering without displaying invalid progress.

---

## 10. Dialogs, menus and bottom sheets

- Dialog max width: 340dp; horizontal margin 24dp; radius 20dp; surface `surfaceElevated`; padding 20dp.
- Dialog title: 18sp semibold; body 14sp; action hit areas minimum 48dp.
- Bottom sheet: `surfaceElevated`; top corners 24dp; horizontal padding 20dp; handle 32 × 4dp; 16dp content gap after handle.
- Menu row: minimum 48dp height; icon 18–20dp; label 14sp.
- Keep current actions, validation, dismissal gestures and accessibility semantics.

---

## 11. Responsive, tablet and landscape rules

### Phone widths

- Validate at **360dp** and **411dp** content widths.
- Use 20dp horizontal inset normally; 16dp for dense search/list content.
- Two-column cards only when each column has enough room for title/subtitle without clipping. Otherwise switch to one column.

### Tablet / large screen

- Keep the same typography and component dimensions where practical.
- Constrain content to a centered max width of approximately 720dp; do not stretch music rows/cards edge-to-edge across a wide tablet.
- Use a navigation rail or existing adaptive navigation only if already supported; do not invent a new navigation architecture in v4.3.
- If the existing app has no tablet-specific layout, use a centered phone-like content column rather than an untested redesign.

### Landscape

- Preserve playback and navigation functionality.
- Avoid forcing portrait-only fixed heights.
- Ensure header, mini-player and controls remain reachable and content can scroll.
- The Now Playing screen may use its existing landscape behavior; do not introduce a new player layout without approval.

### Font scaling and accessibility

- Test at system font scale **1.3×**.
- Text may wrap or rows may grow; essential actions must not clip or disappear.
- Every interactive target: minimum 48 × 48dp.
- Icon-only actions require content descriptions; decorative images should not be announced.
- Maintain readable contrast and support TalkBack focus order.

---

## 12. Measurable acceptance tests

Replace subjective acceptance statements with these checks.

### Layout assertions

- [ ] All five primary screens use a 56dp header row (excluding status inset).
- [ ] Header title baseline and leading/trailing slots align consistently.
- [ ] All primary screens use the same mini-player dimensions: 64dp high, 12dp outer inset.
- [ ] All primary screens use the same opaque bottom navigation container: 64dp plus system inset.
- [ ] Every interactive control has a minimum 48 × 48dp hit target.
- [ ] Last item in every scrollable primary screen can be fully scrolled above mini-player and bottom nav.
- [ ] No header title, floating button, mini-player or bottom nav overlaps another component.
- [ ] No content is visible through the bottom navigation surface while scrolling.
- [ ] Settings with an old light/dynamic preference still launches and renders fixed dark UI.

### Screenshot/preview tests

- [ ] Add Compose previews or screenshot tests for Home, Explore, Library, Search, Profile, Settings, Sidebar and Now Playing.
- [ ] Run screenshot tests at **360dp** and **411dp** widths for all applicable screens.
- [ ] Run font scale **1.3×** for primary screens and Settings.
- [ ] Include Search with keyboard open and closed.
- [ ] Include Profile at top and bottom scroll positions.
- [ ] Include missing-artwork, loading, empty, offline and error states.
- [ ] Use Paparazzi or Roborazzi if compatible with the current project; otherwise use the existing Compose screenshot test setup. Do not add a new framework without checking build compatibility first.

### Data and update tests

- [ ] Failed GitHub/update request does not update “Last successful check”.
- [ ] Successful response updates the successful-check timestamp.
- [ ] Profile metrics have documented definitions and known-data test coverage.
- [ ] Empty artwork uses a consistent fallback.

### Functional regression tests

- [ ] Playback, queue, seek, shuffle, repeat and AutoPlay still work.
- [ ] Downloads and local music still work.
- [ ] Playlist creation and Spotify import still work.
- [ ] YouTube, Library and Addons search still work.
- [ ] Profile period filters and statistics still work.
- [ ] Drawer destinations and Settings subpages still work.
- [ ] Wear OS integration remains available where supported.
- [ ] Update check and automatic update check preference still work.
- [ ] Existing routes/deep links and account behavior remain intact.

---

## 13. Implementation sequence — do not combine everything into one risky pass

### Phase 1 — repository audit and baseline

1. Inspect actual project architecture and identify existing theme tokens, shared header, mini-player, bottom nav, Settings route and screenshot test setup.
2. Map each screen in this spec to actual source files/components.
3. Capture current v4.2 screenshots/states if any are missing.
4. Report discrepancies between code and the included v4.2 baseline before editing.
5. Do not create duplicate components or guess file paths.

### Phase 2 — tokens and shared shell

1. Consolidate tokens and typography.
2. Implement shared header, mini-player, bottom navigation, section header, music row, chips and icon button.
3. Fix P0 shell issues as early as possible.
4. Verify 360dp and 411dp previews before migrating screens.

### Phase 3 — primary screen migration

Migrate in this order: Home → Library → Explore → Search → Profile. Use the per-screen delta table and exact formation in §5. Do not add v4.4 recommendation logic.

### Phase 4 — Settings and drawer

1. Apply Settings structure in §6.
2. Implement safe theme preference migration.
3. Normalize drawer geometry and group spacing.
4. Verify every existing settings/drawer action.

### Phase 5 — Now Playing protection pass

Compare against `03-now-playing.jpg`; accept only the small refinements in §8. Confirm all player controls and gestures.

### Phase 6 — bug fixes and QA

Resolve all P0 and P1 issues, then P2 polish. Run screenshot, font-scale, accessibility, offline and functional regression tests.

### Phase 7 — release preparation

Complete §14. Do not call the release ready while a P0 remains open or the build/update checks fail.

---

## 14. v4.3 release checklist

### Version and changelog

- [ ] Update app version name to **4.3**.
- [ ] Increment version code according to the repository's existing release convention; never reuse an already published code.
- [ ] Add a v4.3 changelog describing shared shell, screen cleanup, fixed bugs and preserved features.
- [ ] Verify release notes do not claim recommendation algorithm improvements (those are v4.4).

### Build and update checker

- [ ] Run the repository's production release build task and resolve all compile/resource errors.
- [ ] Verify the update checker detects the v4.3 release/tag and correct APK asset using the actual repository release configuration.
- [ ] Test update check against a successful GitHub response.
- [ ] Test update check while offline and when GitHub returns an error.
- [ ] Failed checks must show an error/retry state and must not update the “Last successful check” timestamp.
- [ ] Successful checks update the timestamp and display current/latest version correctly.
- [ ] Automatic update-check preference remains functional and is not reset by the theme migration.
- [ ] Verify APK version name/code and package metadata before publishing.

### Final release gate

- [ ] All P0 issues closed.
- [ ] All P1 issues closed or explicitly documented with a reason and approval.
- [ ] Screenshot tests pass at 360dp and 411dp.
- [ ] Font scale 1.3× test passes.
- [ ] Now Playing visual continuity confirmed.
- [ ] No existing feature or route unintentionally removed.
- [ ] Changelog and release assets are ready.

---

## 15. v4.4 handoff — recommendation presentation and algorithm

Create a separate v4.4 specification before implementing recommendation logic. It should audit what data already exists (likes, saved playlists, play history, completion, skips, searches, metadata) and define privacy-safe ranking rules. v4.3 may only reuse current recommendation results and make their cards visually consistent. No new tracking or ranking changes are allowed in v4.3.

---

## 16. Final instruction to the coding agent

Treat this revised document and the included v4.2 screenshots as the source of truth for v4.3.

Before coding, inspect the repository and map each requirement to actual source files. Do not assume the previous specification was implemented. Do not silently skip any item. If a requested change conflicts with existing functionality or the actual architecture, explain the conflict and propose the smallest safe implementation.

Implement in the sequence in §13. Keep each phase buildable. Fix P0 before visual polish. Preserve all existing functionality and keep Now Playing at least 95% visually continuous with the v4.2 screenshot.

At completion, report:
1. Files/components changed.
2. v4.2 → v4.3 deltas completed per screen.
3. P0/P1/P2 bug status.
4. Tests run with device widths/font scales and pass/fail results.
5. Build result and APK version name/code.
6. Update-check success/failure test results.
7. Known limitations and any deferred v4.4 work.
8. Before/after screenshots.

**Definition of done:** v4.3 ships a consistent shared shell and cleaned-up primary screens, fixes the specified high-priority defects, passes measurable layout/regression tests, preserves existing features and leaves the Now Playing experience essentially intact. Recommendation algorithm work remains for v4.4.
