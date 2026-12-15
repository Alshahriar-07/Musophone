# MusoPhone v5.0 (Gallery × Terra, Android phone) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Android phone app a new Gallery × Terra identity, a unified motion system, all primary screens rebuilt on a new `MusoV5` foundation, measured frame timings, and a verified, signed 5.0 release APK — with the playback engine, data, TV and desktop interfaces unchanged.

**Architecture:** New phone-only design system (`MusoV5`, `MusoMotion`) added in `sharedUi` beside the old tokens. The phone theme gets a v5 mode in `app/.../theme/Theme.kt` that `MainActivity` opts into; TV's `BitChordTheme(darkTheme = true)` call keeps the old scheme through a default parameter. Phone-only screens in `sharedUi` and `app` are rebuilt task by task. Shared components TV imports stay byte-for-byte in behavior unless they gain an optional parameter whose default reproduces today's rendering.

**Tech Stack:** Kotlin 2.3.20, Jetpack Compose (BOM 2024.12.01, foundation 1.10.0), Material 3, Coil 3, Haze 1.3.1, Media3 1.11.0, Gradle/AGP 8.10.1.

**Spec:** `docs/superpowers/specs/2026-12-15-musophone-v5-gallery-terra-design.md`

## Global Constraints

- Scope is the Android phone app only. Do not edit `tv/`, `windows/`, `web/`, `backend/`, `wearos/`. Desktop visuals stay untouched.
- Files TV imports from phone sources must keep identical default rendering: `ui/theme/Theme.kt` (`BitChordTheme` default path), `ui/player/ArtworkMeshBackdrop.kt`, `ui/player/CanvasArtworkPlayer.kt`, `ui/player/SyncedLyricsPanel.kt` (`rememberArtworkMesh`), `ui/screens/MoodGenreSleeve` + `MOOD_CARD_ASPECT` in `sharedUi`, `ui/icons/BitChordIcons.kt` (add icons only, never change existing glyphs), `ui/player/CanvasPlaybackLimits`, `ui/MainViewModel.kt`. Add optional parameters with old defaults, or phone-only wrappers, instead of changing them.
- No change to playback engine, Media3 pipeline, playback service, notifications, media session, database, scanning, downloads, settings keys or stored preference names.
- Do not rename or delete `MusoV43`, `MusoV26`, `MusoV4` until Task 15's cleanup step. Old objects may become aliases of `MusoV5` values only for phone screens.
- Design values come from the spec §7; do not invent new colors, radii, or type sizes inside a screen.
- Version: `bitchordVersionCode = 58`, `bitchordVersionName = "5.0"` in root `build.gradle.kts`. Keep `keystore.properties` and `musophone-release.jks` as they are.
- Verification commands: `./gradlew :sharedUi:jvmTest`, `./gradlew :sharedUi:compileKotlinJvm`, `./gradlew :sharedUi:compileDebugKotlinAndroid`, `./gradlew :app:compileProdDebugKotlin`, `./gradlew :app:testDevDebugUnitTest`, `./gradlew :tv:compileDevDebugKotlin` (TV must still compile), `./gradlew :app:assembleProdRelease`.
- Run every Gradle command with `JAVA_HOME="$(pwd)/.jdk/jdk-21.0.13.1+2"` (and its `bin` on `PATH`). The machine's default JDK 25 reports version `25.0.5.1`, which the Gradle Kotlin script compiler rejects (`IllegalArgumentException: 25.0.5.1`).
- Baseline (recorded before Task 1): `JAVA_HOME=.jdk/jdk-21.0.13.1+2 ./gradlew :sharedUi:jvmTest :app:compileProdDebugKotlin` -> BUILD SUCCESSFUL (compile up-to-date, sharedUi jvmTest passed). The working tree already held the uncommitted v4.3 release work; leave it in place and commit only the files a task touches.
- Every new motion honors `AppSettings.reduceAnimation` (or the existing equivalent helper) and does nothing while the screen is not resumed.
- Commit after each task. Do not push. Commit footer: `🤖 Generated with Codebuff` + `Co-Authored-By: Codebuff <noreply@codebuff.com>`.

## Review Focus

1. **Artwork tone edge cases:** pure white, pure black, transparent, and neon covers must give a muted readable tone or the neutral fallback; none may produce an unreadable Now Playing contrast (Task 2 tests, Task 3 check).
2. **Long and non-Latin text:** very long titles/artist names and CJK/Arabic strings must clip with ellipsis and never push controls off-screen in rows, mini player, Now Playing or queue (Task 4 row/tile + Tasks 6–12 visual check).
3. **Missing artwork:** null URL or failed load shows the neutral sleeve at every size, never a blank hole or crash (Task 4 `MusoV5ArtTile`/track row, Task 5 mini player, Task 11 Now Playing).
4. **Reduce animation:** with the setting on, all new transitions resolve to cuts/final state and no infinite loop runs (Tasks 5, 14).
5. **TV/desktop isolation and navigation safety:** TV compiles and its `BitChordTheme` default output is unchanged; empty back stack, rapid tab switches and process recreation do not crash the rebuilt shell (Tasks 3, 5, 15).

---

### Task 1: `MusoV5` tokens, type scale and `MusoMotion`

**Files:**
- Create: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/components/MusoV5.kt`
- Create: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/motion/MusoMotion.kt`
- Create: `sharedUi/src/jvmTest/kotlin/com/music/bitchord/ui/theme/MusoV5Test.kt`

**Interfaces:**
- Produces: `object MusoV5` with colors (`Ink`, `DeepGround`, `Surface`, `SurfaceRaised`, `SurfacePressed`, `TextPrimary`, `TextSecondary`, `TextMuted`, `Hairline`, `TerraTint`, `OnInk = Color(0xFF111110)`); spacing (`Gap2`, `Gap4`, `Gap8`, `Gap12`, `Gap16`, `Gap20`, `Gap24`, `Gap32`, `Gap40`, `Gutter = 20.dp`, `SectionGap = 32.dp`, `TitleGap = 12.dp`); shapes (`IconButtonShape = RoundedCornerShape(14.dp)`, `SearchShape = 18.dp`, `CardShape = 20.dp`, `FeatureShape = 24.dp`, `DialogShape = 24.dp`, `SheetShape = top 28.dp`, `SmallArtShape = 10.dp`, `LargeArtShape = 16.dp`); metrics (`TouchTarget = 48.dp`, `IconSize = 22.dp`, `NavHeight = 60.dp`, `MiniPlayerHeight = 64.dp`, `MiniPlayerInset = 12.dp`, `MiniPlayerShape = RoundedCornerShape(22.dp)`, `RowHeight = 56.dp`, `RowArt = 44.dp`, `PlayButton = 64.dp`, `ProgressThickness = 2.dp`).
- Produces composable type styles: `musoV5HeroStyle()` (34 sp W600, −0.6 sp), `musoV5TitleStyle()` (28 sp W600, −0.4), `musoV5SectionStyle()` (22 sp W600, −0.2), `musoV5CardTitleStyle()` (15 sp W500), `musoV5BodyStyle()` (14 sp W400, +0.1), `musoV5MetaStyle()` (12 sp W400, +0.2), `musoV5LabelStyle()` (11 sp W500, +0.8), `musoV5NavLabelStyle()` (10 sp W500, +0.3). All copy `MaterialTheme.typography.*` with `fontFamily` preserved.
- Produces: `object MusoMotion` with `TouchMs = 120`, `SmallMs = 200`, `ScreenMs = 300`, `SheetMs = 320`, `ArtworkFadeMs = 240`, `AccentFadeMs = 400`, `enterEasing = CubicBezierEasing(0.2f, 0f, 0f, 1f)`, `expandSpring<T>() = spring(stiffness = 700f, dampingRatio = 0.8f)`, `sheetSpring<T>() = spring(stiffness = 400f, dampingRatio = 1.0f)`, `Val mutedArtworkTone` will live in Task 2.

- [ ] **Step 1: Write the failing test**

```kotlin
class MusoV5Test {
    @Test fun inkIsWarmNotBrown() {
        val ink = MusoV5.Ink
        assertTrue(ink.red >= ink.green && ink.green >= ink.blue)
        assertTrue(ink.red - ink.blue < 0.03f)
    }
    @Test fun textContrastOnInkIsReadable() {
        assertTrue(contrast(MusoV5.TextPrimary, MusoV5.Ink) >= 7.0)
        assertTrue(contrast(MusoV5.TextSecondary, MusoV5.Ink) >= 4.5)
        assertTrue(contrast(MusoV5.TextMuted, MusoV5.Ink) >= 3.0)
    }
    @Test fun shapesFollowTheLadder() {
        assertEquals(20.dp, MusoV5.Gutter)
        assertEquals(48.dp, MusoV5.TouchTarget)
        assertEquals(60.dp, MusoV5.NavHeight)
    }
}
```

`contrast` is a WCAG relative-luminance helper written in the same test file.

- [ ] **Step 2: Run test to verify it fails**

Run: `./gradlew :sharedUi:jvmTest --tests "com.music.bitchord.ui.theme.MusoV5Test"`
Expected: FAIL to compile (`MusoV5` unresolved).

- [ ] **Step 3: Implement `MusoV5.kt` and `MusoMotion.kt` with the exact values above**

Plain `object` for values, `@Composable` functions for the type styles. No references to `MusoV43` inside `MusoV5`.

- [ ] **Step 4: Run test to verify it passes**

Run: `./gradlew :sharedUi:jvmTest --tests "com.music.bitchord.ui.theme.MusoV5Test"`
Expected: PASS. If contrast fails, darken `TextMuted` or lighten `TextPrimary` only, keeping hue.

- [ ] **Step 5: Commit**

`feat(v5): add MusoV5 tokens and MusoMotion`

---

### Task 2: Muted artwork tone

**Files:**
- Create: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/theme/MusoV5ArtworkTone.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/components/MusoV5.kt` (add `MutedFallback`)
- Test: `sharedUi/src/jvmTest/kotlin/com/music/bitchord/ui/theme/MusoV5ArtworkToneTest.kt`

**Interfaces:**
- Produces: `fun mutedArtworkTone(source: Color, onSurface: Color = MusoV5.Ink): Color` — converts to HSL, caps saturation at 0.35, sets lightness so contrast with `onSurface` is at least 4.5 (bounded to L in 0.45..0.82), returns opaque color. `MusoV5.MutedFallback = Color(0xFF8A8378)` used when no artwork color exists.
- Consumes: `androidx.compose.ui.graphics.Color` and `ColorUtils` helpers only; no Android APIs.

- [ ] **Step 1: Write failing tests**

```kotlin
@Test fun neonIsClamped() { val t = mutedArtworkTone(Color(0xFFFF00FF)); assertTrue(saturation(t) <= 0.36f) }
@Test fun whiteAndBlackStayReadable() {
    listOf(Color.White, Color.Black, Color.Transparent).forEach {
        assertTrue(contrast(mutedArtworkTone(it), MusoV5.Ink) >= 4.5)
    }
}
@Test fun hueIsPreserved() {
    assertEquals(hue(Color(0xFF3366CC)), hue(mutedArtworkTone(Color(0xFF3366CC))), 12f)
    assertTrue(hue(mutedArtworkTone(Color.Transparent)) < 0f || saturation(mutedArtworkTone(Color.Transparent)) < 0.05f)
}
```
(Transparent returns `MusoV5.MutedFallback`.)

- [ ] **Step 2: Run to see it fail** — `./gradlew :sharedUi:jvmTest --tests "com.music.bitchord.ui.theme.MusoV5ArtworkToneTest"`.

- [ ] **Step 3: Implement `mutedArtworkTone`** — pure Kotlin RGB↔HSL, clamp saturation, adjust lightness until contrast passes (binary or step search, no loops over pixels). Alpha below 0.05 returns `MusoV5.MutedFallback`.

- [ ] **Step 4: Run test until PASS.**

- [ ] **Step 5: Commit** — `feat(v5): add muted artwork tone derivation`

---

### Task 3: Phone v5 theme switch (TV untouched)

**Files:**
- Modify: `app/src/main/java/com/music/bitchord/ui/theme/Theme.kt`
- Modify: `app/src/main/java/com/music/bitchord/MainActivity.kt` (theme call + backdrop)
- Modify: `app/src/main/java/com/music/bitchord/ui/theme/MusoAccents.kt` (add a neutral v5 scheme builder only)
- Test: `app/src/test/java/com/music/bitchord/MusoV5ThemeTest.kt`

**Interfaces:**
- Produces: `fun BitChordTheme(darkTheme: Boolean = isSystemInDarkTheme(), font: AppFont = AppFont.DEFAULT, accentTheme: MusoAccentTheme = MusoAccentTheme.CRIMSON_RED, musoV5: Boolean = false, content: @Composable () -> Unit)`.
  - `musoV5 = false` runs the exact code path that exists today. TV calls `BitChordTheme(darkTheme = true)` and stays on it.
  - `musoV5 = true` uses a neutral scheme built from `MusoV5` (`background = Ink`, `surface = Surface`, `surfaceVariant = SurfaceRaised`, `onBackground/onSurface = TextPrimary`, `onSurfaceVariant = TextSecondary`, `outlineVariant = Hairline`, `primary = TextPrimary`, `onPrimary = OnInk`, plus filled surface tokens), `MusoPhoneV5Typography` (family retained, scale from Task 1 on the roles screens read), and the `MusoV5` shape ladder.
- Produces: `fun musoV5ColorScheme(): ColorScheme` in `MusoAccents.kt` (or `Theme.kt` if it needs no palette import).

- [ ] **Step 1: Write the failing test** — `MusoV5ThemeTest`: `musoV5ColorScheme()` background equals `MusoV5.Ink`, surface hierarchy matches tokens, and `BitChordTheme` default (source check is enough for the parameter default: assert the function signature via reflection on default args is brittle — instead test `musoV5ColorScheme()` values only).

- [ ] **Step 2: Run test, see it fail.**

- [ ] **Step 3: Implement the parameter and scheme.** In `MainActivity`, pass `musoV5 = true` and pass `MusoAccentTheme.CRIMSON_RED` only through the old path. For the v5 backdrop, replace the `paintBackdrop` lambdas with a flat `MusoV5.Ink` fill when v5 (no ambient blobs, no accent glow). Keep the old lambdas for the old path.

- [ ] **Step 4: Check** — `./gradlew :app:testDevDebugUnitTest --tests "com.music.bitchord.MusoV5ThemeTest"`, then `./gradlew :app:compileProdDebugKotlin` and `./gradlew :tv:compileDevDebugKotlin`.

- [ ] **Step 5: Commit** — `feat(v5): add phone v5 theme mode, TV default unchanged`

---

### Task 4: `MusoV5` components

**Files:**
- Create: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/components/MusoV5Components.kt`
- Test: `sharedUi/src/jvmTest/kotlin/com/music/bitchord/ui/components/MusoV5ComponentsTest.kt`

**Interfaces (public, phone screens use these):**
- `MusoV5Header(title: String, modifier: Modifier = Modifier, collapsed: Boolean = false, subtitle: String? = null, leading: @Composable (() -> Unit)? = null, actions: @Composable (() -> Unit)? = null)` — expanded title 28 sp, collapsed 18 sp compact bar 56 dp with bottom hairline shown only when `collapsed`.
- `MusoV5SectionTitle(title: String, modifier: Modifier = Modifier, action: String? = null, onAction: (() -> Unit)? = null)` — 22 sp + quiet text action.
- `MusoV5Button(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, quiet: Boolean = false)` — bone on ink, 48 dp.
- `MusoV5IconButton(icon: ImageVector, contentDescription: String?, onClick: () -> Unit, modifier: Modifier = Modifier, tint: Color = MusoV5.TextPrimary, enabled: Boolean = true)` — pressed scale 0.97 via `animateFloatAsState` + `graphicsLayer`.
- `MusoV5TrackRow(title: String, artist: String, artworkModel: Any?, onClick: () -> Unit, modifier: Modifier = Modifier, onLongClick: (() -> Unit)? = null, trailing: (@Composable () -> Unit)? = null, playing: Boolean = false, showDivider: Boolean = true)`.
- `MusoV5ArtTile(title: String, subtitle: String?, artworkModel: Any?, onClick: () -> Unit, modifier: Modifier = Modifier, width: Dp, onLongClick: (() -> Unit)? = null)`.
- `MusoV5Slider(value: Float, onValueChange: (Float) -> Unit, modifier: Modifier = Modifier, onValueChangeFinished: (() -> Unit)? = null, enabled: Boolean = true)` — custom thumb grows to 1.35 while dragging.
- `MusoV5Switch(checked: Boolean, onCheckedChange: ((Boolean) -> Unit)?, modifier: Modifier = Modifier, enabled: Boolean = true)`.
- `MusoV5SearchField(value: String, onValueChange: (String) -> Unit, modifier: Modifier = Modifier, placeholder: String = "", onClear: () -> Unit = {}, onSearch: (() -> Unit)? = null, trailing: (@Composable () -> Unit)? = null)`.
- `MusoV5Sheet(onDismissRequest: () -> Unit, modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit)` — 28 dp top radius, `SurfaceRaised`, drag handle, `sheetSpring`.
- `MusoV5Dialog(onDismissRequest: () -> Unit, modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit)`.
- `MusoV5Menu(expanded: Boolean, onDismissRequest: () -> Unit, items: List<MusoV5MenuItem>)` with `data class MusoV5MenuItem(val label: String, val onClick: () -> Unit, val icon: ImageVector? = null, val destructive: Boolean = false)`.
- `MusoV5EmptyState(title: String, modifier: Modifier = Modifier, subtitle: String? = null)`.
- `MusoV5Skeleton(modifier: Modifier = Modifier, shape: Shape = MusoV5.CardShape)`.
- `MusoV5Artwork(artworkModel: Any?, contentDescription: String?, modifier: Modifier = Modifier, shape: Shape = MusoV5.LargeArtShape)` — Coil `AsyncImage`, neutral sleeve (`MusoV5TerraTint` block + `MusoIcons` music glyph) behind it, crossfade 240 ms, no border.

**Testing on JVM:** only pure helpers are tested. Put `fun trackRowTitleMaxLines(width: Dp): Int = 1` and `internal fun sliderThumbScale(dragging: Boolean) = if (dragging) 1.35f else 1f` in this file and test them plus `MusoV5MenuItem` defaults. UI correctness is checked on the emulator in Tasks 6–13.

- [ ] **Step 1: Write the failing test** (`sliderThumbScale(false) == 1f`, `sliderThumbScale(true) == 1.35f`, `MusoV5MenuItem("x", {}).destructive == false`).
- [ ] **Step 2: Run test, see fail.**
- [ ] **Step 3: Implement the components above.** Long text: `maxLines = 1`, `TextOverflow.Ellipsis` on title and meta. Null `artworkModel` or load error → neutral sleeve. Keep every clickable at ≥ 48 dp.
- [ ] **Step 4: Compile + test** — `./gradlew :sharedUi:compileKotlinJvm :sharedUi:jvmTest`.
- [ ] **Step 5: Commit** — `feat(v5): add MusoV5 component set`

---

### Task 5: Shell — bottom bar, mini player, top bar, intro

**Files:**
- Modify: `app/src/main/java/com/music/bitchord/ui/components/FloatingBottomBar.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/components/MiniPlayer.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/components/FrostedTopBar.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/components/MusoIntro.kt`
- Modify: `app/src/main/java/com/music/bitchord/MainActivity.kt` (scaffold paddings and bar placement)
- Test: `app/src/test/java/com/music/bitchord/ui/components/MusoV5ShellMetricsTest.kt`

**Interfaces:**
- Bottom bar: five tabs unchanged (labels/icons from `MainActivity`), height `MusoV5.NavHeight` + nav inset, Haze blur over `LocalAppBackdrop`, `MusoV5.TerraTint` at 72% alpha, top hairline, selected tab = `MusoV5.SurfacePressed` pill 40 dp high with filled glyph and `TextPrimary`; inactive `TextMuted`. Indicator slides with `MusoMotion.expandSpring`.
- Mini player: full width minus 12 dp inset each side, 64 dp, `MusoV5.MiniPlayerShape`, `MusoV5.TerraTint` glass, 44 dp artwork (`MusoV5Artwork`), title (`musoV5CardTitleStyle`), meta (`musoV5MetaStyle`), play/pause (existing morph preserved) and next, 2 dp progress line at the foot in `mutedArtworkTone` of the current artwork. Keeps drag-up to expand, horizontal swipe to change track, and `Reduce animation` behavior.
- Intro overlay: flat `MusoV5.Ink`, mark + wordmark, fade 300 ms, skipped under reduce-animation.
- Top bar for Home/detail pages follows `MusoV5Header` (Task 4) styling; bar heights stay equal so content padding does not shift.

**Test:** pure functions `fun miniPlayerHeightFor(art: Dp): Dp = 64.dp` (no, avoid empty helpers) — instead extract `fun shellBottomPadding(navHeight: Dp, insetBottom: Dp, miniPlayerVisible: Boolean, miniPlayerGap: Dp): Dp` and test it returns nav + gap + mini player height as expected.

- [ ] **Step 1: Write failing test** for `shellBottomPadding`.
- [ ] **Step 2: Run, see fail.**
- [ ] **Step 3: Implement shell changes** per spec §7.6 and interfaces above. Do not change tab list, click handlers or padding keys that `MainActivity` depends on; keep exported composable signatures compiling.
- [ ] **Step 4: Check** — `./gradlew :app:testDevDebugUnitTest --tests "com.music.bitchord.ui.components.MusoV5ShellMetricsTest" :app:compileProdDebugKotlin`.
- [ ] **Step 5: Commit** — `feat(v5): rebuild shell, bottom bar and mini player`

---

### Task 6: Home screen

**Files:**
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/screens/HomeScreen.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/components/ShelfRow.kt` (phone-only; used by Home/Explore/Library)
- Create: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/screens/MusoV5Home.kt` (new layout parts; HomeScreen keeps its signature and state)

**Interfaces:**
- `HomeScreen(...)` public signature unchanged (called from `MainActivity`).
- Layout: greeting `musoV5HeroStyle()`; "Continue" hero card from the last played item (4:5 artwork, title/meta overlay with dark scrim); shelves use `MusoV5SectionTitle` + `MusoV5ArtTile` rails (LazyRow, keys kept); recently played list uses `MusoV5TrackRow`. Skeleton, pull-to-refresh, sign-in banner, long press menu, pull state all kept. Empty shelves hidden.
- Remove `MeshGradientBackground`/ambient wash from Home; ground is `MusoV5.Ink`.

- [ ] **Step 1: Refactor HomeScreen body onto `MusoV5` components** keeping all click lambdas and state reads. Write shared helpers in `MusoV5Home.kt` where the file would otherwise grow.
- [ ] **Step 2: Compile** — `./gradlew :sharedUi:compileKotlinJvm :app:compileProdDebugKotlin`.
- [ ] **Step 3: Commit** — `feat(v5): redesign Home on MusoV5`

---

### Task 7: Explore and Search

**Files:**
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/screens/ExploreScreen.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/screens/SearchScreen.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/components/SearchField.kt` (if still used by phone; leave TV-used types alone)
- Do not touch: `MoodGenreSleeve`, `MOOD_CARD_ASPECT` in `sharedUi` (TV imports them). If Explore needs a new mood sleeve, add a new composable.

**Interfaces:** signatures unchanged. Explore: `MusoV5Header` + open artwork rails with `MusoV5SectionTitle`. Search: `MusoV5SearchField` at top (not inside a surface), history as plain rows with hairline, results sectioned (Top, Songs, Albums, Artists, Playlists) with `MusoV5TrackRow`/`MusoV5ArtTile`, `MusoV5EmptyState`, focused-field animation.

- [ ] **Step 1: Rebuild ExploreScreen** on `MusoV5`; keep every route/click.
- [ ] **Step 2: Rebuild SearchScreen** on `MusoV5`; keep search logic, history, suggestions, source filters.
- [ ] **Step 3: Compile** — `:sharedUi:compileKotlinJvm :app:compileProdDebugKotlin`.
- [ ] **Step 4: Commit** — `feat(v5): redesign Explore and Search`

---

### Task 8: Library

**Files:**
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/screens/LibraryScreen.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/LibraryPhoneParts.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/components/PillSegmentedControl.kt` (only if phone-only; otherwise add `MusoV5TextTabs`)

**Interfaces:** `LibraryScreen(...)` signature unchanged. Layout per spec §7.6: masthead, plain text tab row (Songs, Albums, Artists, Playlists), sort in header menu (`MusoV5Menu`), 2-column cover grid (`MusoV5ArtTile`, 16 dp radius, 16 dp spacing), song rows `MusoV5TrackRow`, batch selection toolbar in `MusoV5` style, context menus `MusoV5Menu`, empty states `MusoV5EmptyState`. Keep categories, links, device items, pull-to-refresh, all callbacks.

- [ ] **Step 1: Rebuild LibraryScreen layout** on `MusoV5`; keep categories and callbacks.
- [ ] **Step 2: Update LibraryPhoneParts** to `MusoV5` styles.
- [ ] **Step 3: Compile** — `:sharedUi:compileKotlinJvm :app:compileProdDebugKotlin`.
- [ ] **Step 4: Commit** — `feat(v5): redesign Library`

---

### Task 9: Album, Artist, Playlist pages

**Files:**
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/DetailScreen.kt`
- Modify: shared detail sections inside it (same file) or create `app/src/main/java/com/music/bitchord/ui/screens/MusoV5DetailParts.kt`
- Do not touch `MoodGenreSleeve`/`MOOD_CARD_ASPECT`.

**Interfaces:** page header: 84% width cover (16 dp radius) or square artist image, `musoV5TitleStyle()` title, meta, single `MusoV5Button("Play")` + icon actions (favorite, more). Rows `MusoV5TrackRow`; playlist edit/reorder entries kept; artist shelves use `MusoV5SectionTitle` + tiles. Artwork tint uses the existing `ArtworkPalette` but its `background` is replaced by `MusoV5.Ink` and only `accent`/`muted` remains via `mutedArtworkTone`.

- [ ] **Step 1: Rebuild the detail header + track list** on `MusoV5`.
- [ ] **Step 2: Rebuild artist sections and playlist actions** on `MusoV5`.
- [ ] **Step 3: Compile** — `:app:compileProdDebugKotlin`.
- [ ] **Step 4: Commit** — `feat(v5): redesign album, artist and playlist pages`

---

### Task 10: Queue and player sheets

**Files:**
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/PlayerQueue.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/QueueSwipeRow.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/PlayerDrawer.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/AudioOutputSheet.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/NowPlayingScreen.kt` (sheet hooks only)

**Interfaces:** queue sheet uses `MusoV5Sheet`; section titles `musoV5SectionStyle()` (Up next, From this playlist, Autoplay); current row = `TextPrimary` title + small play glyph; drag handle + reorder keep existing logic, `animateItem` on rows when available in Compose foundation 1.10; swipe to remove accent turned to bone/neutral; clear queue in sheet header; bulk selection kept (`QueueSelection.kt` untouched).

- [ ] **Step 1: Restyle PlayerQueue + QueueSwipeRow** to tokens, preserving callbacks and drag logic.
- [ ] **Step 2: Restyle PlayerDrawer and AudioOutputSheet** to `MusoV5Sheet` look.
- [ ] **Step 3: Compile** — `:sharedUi:compileKotlinJvm :app:compileProdDebugKotlin` and `:tv:compileDevDebugKotlin` (queue files are shared with TV compile).
- [ ] **Step 4: Commit** — `feat(v5): redesign queue and player sheets`

---

### Task 11: Now Playing refinement

**Files:**
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/NowPlayingScreen.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/PlayerControls.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/PlayerChrome.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/LandscapePlayer.kt`
- Modify: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/MeshGradient.kt` (phone-only usage; keep exported API)
- Create: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/player/MusoV5PlayerBackdrop.kt`
- Do not change by default: `ArtworkMeshBackdrop.kt`, `CanvasArtworkPlayer.kt`, `SyncedLyricsPanel.kt`, `rememberArtworkMesh`.

**Interfaces:**
- `MusoV5PlayerBackdrop(tone: Color, modifier: Modifier = Modifier)` — flat `MusoV5.Ink` to vertical wash from `tone.copy(alpha = 0.22f)` at top, crossfaded `animateColorAsState(tween(MusoMotion.AccentFadeMs))`; when reduce animation, snap. No bright blobs.
- Artwork: 84% width, `MusoV5.LargeArtShape`, centered; existing shared-bounds enter from mini player retained; canvas/motion artwork and video layouts keep working (pass the v5 frame around them).
- Title `musoV5TitleStyle()`, artist `musoV5MetaStyle()` in `tone`; favourite and more as `MusoV5IconButton`; slider `MusoV5Slider`; transport row: shuffle, previous, 64 dp bone-white circle with existing `PlayerPlayPauseMotion`, next, repeat. All existing IDs, states, gestures and side panels preserved.
- Tone source: existing artwork palette (`rememberArtworkPalette` / `MeshPalette`) passed through `mutedArtworkTone`; no artwork → `MusoV5.MutedFallback`.

- [ ] **Step 1: Add `MusoV5PlayerBackdrop`** and the muted tone wiring.
- [ ] **Step 2: Restyle controls, titles, slider and headers** to the v5 spec without removing any control or gesture.
- [ ] **Step 3: Keep landscape layout functional** with the same tokens.
- [ ] **Step 4: Compile + tests** — `:sharedUi:jvmTest :sharedUi:compileKotlinJvm :app:compileProdDebugKotlin :tv:compileDevDebugKotlin`.
- [ ] **Step 5: Commit** — `feat(v5): refine Now Playing`

---

### Task 12: Equalizer, Settings, Profile and remaining phone screens

**Files:**
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/EqualizerScreen.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/SettingsSheet.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/ProfileScreen.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/HistoryScreen.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/SourcesScreen.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/AboutMusoPhoneScreen.kt`
- Modify: `app/src/main/java/com/music/bitchord/ui/screens/AccountAndScrobblingScreen.kt`, `DriveBackupScreen.kt`, `DriveDevicesScreen.kt`, `DiscordScreen.kt`, `ListenTogetherScreen.kt`, `ListenTogetherSheets.kt`, `SpotifyLibraryScreen.kt`, `WearOsSettings.kt` (token pass only: colors/type/radii, no layout rewrites)
- Modify: `app/src/main/java/com/music/bitchord/ui/components/DownloadManagerSheet.kt`, `SongActionsMenu.kt`, `PlaylistPickerSheet.kt`, `AccentThemePicker.kt` (hide accent row when v5)
- Modify: `sharedUi/.../screens/MixesScreen.kt`

**Interfaces:** Settings groups on `Ink` with hairlines between rows (no cards), section labels `musoV5LabelStyle()`, rows 56 dp; the accent-theme row is removed from the visible settings list under v5 (stored key untouched; `MusoAccentTheme` enum untouched); Equalizer bands use `MusoV5Slider` with all existing band indices/presets/effects untouched; Profile header uses `musoV5HeroStyle()` totals.

- [ ] **Step 1: Equalizer + Settings + Profile** rebuilt on `MusoV5`.
- [ ] **Step 2: Remaining app screens** token pass (colors, typography, radii, menus/sheets).
- [ ] **Step 3: Compile + tests** — `:app:compileProdDebugKotlin :app:testDevDebugUnitTest`; fix any test that reads old colors.
- [ ] **Step 4: Commit** — `feat(v5): redesign Settings, Profile, Equalizer and secondary screens`

---

### Task 13: Motion integration pass

**Files:**
- Modify: `app/src/main/java/com/music/bitchord/MainActivity.kt` (tab/page transitions)
- Modify: `app/src/main/java/com/music/bitchord/ui/components/FloatingBottomBar.kt` (indicator spring)
- Modify: `sharedUi/.../screens/HomeScreen.kt`, `LibraryScreen.kt`, `SearchScreen.kt` (hero collapse, list `animateItem`, press feedback)
- Create: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/motion/MusoV5Transitions.kt` (shared tab/page transition specs)

**Interfaces:** `fun musoTabTransition(direction: Int, reduceMotion: Boolean): ContentTransform`, `fun musoPageTransition(reduceMotion: Boolean): ContentTransform` — reduced motion returns `EnterTransition.None togetherWith ExitTransition.None`; normal uses 300 ms `MusoMotion.enterEasing`, 16 dp slide + fade. List items get `animateItem()`; header collapse driven by scroll offset without recomposing whole page.

- [ ] **Step 1: Add `MusoV5Transitions.kt`** with a JVM unit test that reduced-motion specs are no-ops (`assertTrue(... == EnterTransition.None)` where available, else check a `reduceMotionDuration()` helper returns 0).
- [ ] **Step 2: Wire transitions** to tab switches, page push/pop, search focus, list filtering, header collapse.
- [ ] **Step 3: Compile + tests.**
- [ ] **Step 4: Commit** — `feat(v5): unify motion transitions across app`

---

### Task 14: Performance and measurement

**Files:**
- Modify: whatever hot spots profiling names (record each in `docs/performance-v5.md`)
- Create: `docs/performance-v5.md`

**Steps:**
- [ ] Boot emulator: `emulator -avd Medium_Phone_API_37.0 -no-snapshot -gpu swiftshader_indirect` (or default GPU), `adb wait-for-device`.
- [ ] Build and install `:app:installProdRelease` (or `assembleProdRelease` + `adb install`).
- [ ] For each scenario (Home scroll, Library scroll, open Now Playing, close Now Playing, mini expand, queue reorder, rapid tab switch, scroll while playing): `adb shell dumpsys gfxinfo com.musophone.player reset`, run scenario, `adb shell dumpsys gfxinfo com.musophone.player framestats`, compute average/p90/p99 frame ms and janky %; record in `docs/performance-v5.md`.
- [ ] Fix the top hot spots (state read in draw lamdas, unstable lambdas, decoding on main thread, list keys), rebuild, re-measure and record before/after.
- [ ] Commit — `perf(v5): optimize rendering and record measurements`

---

### Task 15: QA, version bump, release APK

**Files:**
- Modify: `build.gradle.kts` (`bitchordVersionCode = 58`, `bitchordVersionName = "5.0"`)
- Modify: `CHANGELOG.md`, `IMPLEMENTATION_PROGRESS.md`, `REPORT.md` (or add `docs/report-v5.md`)
- Modify: remove now-unused old tokens/components only where nothing references them (check with ripgrep before each delete)

**Steps:**
- [ ] Emulator pass: install, launch, screenshot each primary screen (`adb exec-out screencap -p > .shots/v5-*.png`) and view them; fix layout defects.
- [ ] Functional pass on emulator: play/pause, next/prev, queue, queue reorder, playlist add, favorites, search, equalizer open, settings toggle, background playback after Home, notification controls, app restart. Record actual results.
- [ ] Version bump, clean build check: `./gradlew :sharedUi:jvmTest :app:testDevDebugUnitTest`.
- [ ] Build release: `./gradlew :app:assembleProdRelease`.
- [ ] Verify APK with `apksigner verify --print-certs` (or `apksigner verify`), `aapt2 dump badging` / `apkanalyzer` for package `com.musophone.player`, versionName 5.0, versionCode 58, signer = existing release key; report path.
- [ ] Install on emulator and launch once more; capture logs for crashes.
- [ ] Update docs; commit — `release: MusoPhone v5.0 (58)`
