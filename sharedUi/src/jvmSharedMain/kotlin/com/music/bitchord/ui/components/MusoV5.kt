package com.music.bitchord.ui.components

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * The v5.0 design foundation for the Android phone app (`v5.0 Update/DESIGN.md`).
 *
 * Quiet, classy, premium: true-black AMOLED ground, slate surfaces drawn from
 * one cool hue (about 210 degrees), one typeface (Bricolage Grotesque) and one
 * accent (#E3EBF3) used with restraint. The rest of the screen stays on the
 * fixed slate palette; only the dock takes a cover-derived tint.
 *
 * Phone screens read from here. [MusoV43], [MusoV26] and [MusoV4] stay as
 * aliases to the same values so screens that have not been rebuilt move with
 * the tokens rather than keeping an old palette.
 */
object MusoV5 {

    // ---- Colour -------------------------------------------------------------

    /** Every screen background: pure black. */
    val Bg = Color(0xFF000000)

    /** Page ground (alias of [Bg]). */
    val Ink = Bg

    /** Drawer sheet ground. */
    val DeepGround = Color(0xFF0A0B0D)

    /** Tiles, rows that need a container, search field. */
    val Surface = Color(0xFF101214)

    /** Icon tiles, chips. */
    val Surface2 = Color(0xFF111316)

    /** Avatar, secondary round buttons, elevated sheets. */
    val SurfaceRaised = Color(0xFF1E2227)

    /** Pressed and selected controls. */
    val SurfacePressed = Color(0xFF1A1D21)

    /** Legacy alias kept for older components: player chrome ground. */
    val TerraTint = Surface

    /** Titles, primary text. */
    val TextPrimary = Color(0xFFEEF1F4)

    /** Captions, subtitles. */
    val TextSecondary = Color(0xFF8E99A6)

    /** Inactive tab icons, clock icons. */
    val TextMuted = Color(0xFF7C8794)

    /** Icons inside tiles and drawer rows. */
    val IconTint = Color(0xFFB9C8D8)

    /** Primary button, selected segment, logo tile. */
    val Accent = Color(0xFFE3EBF3)

    /** Text and icons on [Accent]. */
    val OnAccent = Color(0xFF000000)

    /** Legacy alias used by older components for content on a filled control. */
    val OnInk = OnAccent

    /** Dock border, drawer edge, dividers. */
    val Hairline = Color(0xFF1A1D21)

    /** The tone used when no artwork colour can be read. */
    val MutedFallback = Color(0xFF5A6672)

    // ---- Spacing ------------------------------------------------------------
    // The only steps a screen should use: 2, 4, 8, 12, 16, 20, 24, 32.

    val Gap2: Dp = 2.dp
    val Gap4: Dp = 4.dp
    val Gap8: Dp = 8.dp
    val Gap12: Dp = 12.dp
    val Gap16: Dp = 16.dp
    val Gap20: Dp = 20.dp
    val Gap24: Dp = 24.dp
    val Gap32: Dp = 32.dp
    val Gap40: Dp = 40.dp

    /** The page side padding, 20 dp. */
    val Gutter: Dp = 20.dp

    /** Between two sections of a page. */
    val SectionGap: Dp = 24.dp

    /** Between a section title and the content it names. */
    val TitleGap: Dp = 12.dp

    // ---- Shapes -------------------------------------------------------------

    val IconButtonShape = RoundedCornerShape(22.dp)
    val SearchShape = RoundedCornerShape(26.dp)
    val CardShape = RoundedCornerShape(20.dp)
    val TileShape = RoundedCornerShape(16.dp)
    val RowTileShape = RoundedCornerShape(20.dp)
    val FeatureShape = RoundedCornerShape(28.dp)
    val HeroShape = RoundedCornerShape(30.dp)
    val DialogShape = RoundedCornerShape(28.dp)
    val SheetShape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp)
    val SmallArtShape = RoundedCornerShape(13.dp)
    val MediumArtShape = RoundedCornerShape(26.dp)
    val LargeArtShape = RoundedCornerShape(26.dp)
    val MiniPlayerShape = RoundedCornerShape(30.dp)
    val DockShape = RoundedCornerShape(30.dp)
    val DrawerShape = RoundedCornerShape(topEnd = 32.dp, bottomEnd = 32.dp)

    // ---- Metrics ------------------------------------------------------------

    /** Minimum touch target. */
    val TouchTarget: Dp = 44.dp
    val IconSize: Dp = 22.dp

    /** Root header below the status bar. */
    val HeaderHeight: Dp = 56.dp

    /** Dock: 58 dp player row + 46 dp tab row. */
    val DockPlayerRowHeight: Dp = 58.dp
    val DockTabRowHeight: Dp = 46.dp
    val DockHeight: Dp = 104.dp
    val DockInset: Dp = 10.dp
    val DockBottomInset: Dp = 8.dp
    val DockPlayButton: Dp = 40.dp

    /** Legacy shell metrics. */
    val NavHeight: Dp = DockHeight
    val MiniPlayerHeight: Dp = DockPlayerRowHeight
    val MiniPlayerInset: Dp = DockInset

    val RowHeight: Dp = 64.dp
    val CompactRowHeight: Dp = 56.dp
    val RowArt: Dp = 52.dp
    val PlayButton: Dp = 64.dp
    val ProgressThickness: Dp = 2.dp
}

// ---------------------------------------------------------------------------
// Type ramp, v5.0. One family (the bundled Bricolage Grotesque), tracking is in
// px at the sizes shown converted to sp-relative values. Every style copies its
// MaterialTheme base so the family survives.
// ---------------------------------------------------------------------------

/** Profile hero statistic. 68 sp bold, −3 sp. */
@Composable
fun musoV5HeroStyle(): TextStyle =
    MaterialTheme.typography.displayLarge.copy(
        fontSize = 68.sp,
        lineHeight = 68.sp,
        fontWeight = FontWeight.W700,
        letterSpacing = (-3).sp,
    )

/** Page title. 36 sp bold, −1.4 sp. */
@Composable
fun musoV5TitleStyle(): TextStyle =
    MaterialTheme.typography.headlineLarge.copy(
        fontSize = 36.sp,
        lineHeight = 38.sp,
        fontWeight = FontWeight.W700,
        letterSpacing = (-1.4).sp,
    )

/** Profile name. 28 sp bold, −1 sp. */
@Composable
fun musoV5ProfileNameStyle(): TextStyle =
    MaterialTheme.typography.headlineMedium.copy(
        fontSize = 28.sp,
        lineHeight = 32.sp,
        fontWeight = FontWeight.W700,
        letterSpacing = (-1).sp,
    )

/** Section title. 19 sp semibold, −0.4 sp. */
@Composable
fun musoV5SectionStyle(): TextStyle =
    MaterialTheme.typography.titleLarge.copy(
        fontSize = 19.sp,
        lineHeight = 24.sp,
        fontWeight = FontWeight.W600,
        letterSpacing = (-0.4).sp,
    )

/** Track, row and card title. 16 sp semibold, −0.2 sp. */
@Composable
fun musoV5CardTitleStyle(): TextStyle =
    MaterialTheme.typography.titleMedium.copy(
        fontSize = 16.sp,
        lineHeight = 22.sp,
        fontWeight = FontWeight.W600,
        letterSpacing = (-0.2).sp,
    )

/** Chip and button label. 14 sp semibold. */
@Composable
fun musoV5ChipStyle(): TextStyle =
    MaterialTheme.typography.labelLarge.copy(
        fontSize = 14.sp,
        lineHeight = 18.sp,
        fontWeight = FontWeight.W600,
        letterSpacing = 0.sp,
    )

/** Body copy and row labels. 14 sp regular. */
@Composable
fun musoV5BodyStyle(): TextStyle =
    MaterialTheme.typography.bodyMedium.copy(
        fontSize = 14.sp,
        lineHeight = 20.sp,
        fontWeight = FontWeight.Normal,
        letterSpacing = 0.sp,
    )

/** Caption, subtitle and metadata. 13 sp regular. */
@Composable
fun musoV5MetaStyle(): TextStyle =
    MaterialTheme.typography.bodySmall.copy(
        fontSize = 13.sp,
        lineHeight = 18.sp,
        fontWeight = FontWeight.Normal,
        letterSpacing = 0.sp,
    )

/** Group labels and compact captions. 13 sp semibold, sentence case. */
@Composable
fun musoV5LabelStyle(): TextStyle =
    MaterialTheme.typography.bodySmall.copy(
        fontSize = 13.sp,
        lineHeight = 18.sp,
        fontWeight = FontWeight.W600,
        letterSpacing = 0.sp,
    )

/** Dock tab label. 14 sp semibold. */
@Composable
fun musoV5NavLabelStyle(): TextStyle =
    MaterialTheme.typography.labelLarge.copy(
        fontSize = 14.sp,
        lineHeight = 18.sp,
        fontWeight = FontWeight.W600,
        letterSpacing = 0.sp,
    )
