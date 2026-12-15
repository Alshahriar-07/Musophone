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
 * The v5.0 "Gallery × Terra" design foundation for the Android phone app.
 *
 * Gallery: a warm ink ground, bone white type, near-black surface steps, no
 * fixed accent — album artwork is the only colour on a browse screen.
 * Terra: the warm graphite tones and soft radii used for player chrome, sheets
 * and the navigation surface.
 *
 * Phone screens read from here (and from [com.music.bitchord.ui.motion.MusoMotion]).
 * The older [MusoV43], [MusoV26] and [MusoV4] objects remain for screens that
 * have not moved yet.
 */
object MusoV5 {

    // ---- Colour -------------------------------------------------------------

    /** The page's ground: warm ink, not pure black. */
    val Ink = Color(0xFF111110)

    /** Recessed bands and the introduction veil. */
    val DeepGround = Color(0xFF151412)

    /** Cards and grouped rows. */
    val Surface = Color(0xFF1B1A18)

    /** Menus, dialogs, elevated sheets. */
    val SurfaceRaised = Color(0xFF22211F)

    /** Pressed and selected controls. */
    val SurfacePressed = Color(0xFF292724)

    /** Terra warm graphite for player chrome and the navigation surface. */
    val TerraTint = Color(0xFF26221D)

    val TextPrimary = Color(0xFFF2F0EA)
    val TextSecondary = Color(0xFFAAA69E)
    val TextMuted = Color(0xFF77736C)

    /** Foreground on a bone-white filled control. */
    val OnInk = Color(0xFF111110)

    /** Subtle separators: the bone white at 8%. */
    val Hairline = Color(0x14F2F0EA)

    /** The tone used when no artwork colour can be read. */
    val MutedFallback = Color(0xFF8A8378)

    // ---- Spacing ------------------------------------------------------------
    // 2, 4, 8, 12, 16, 20, 24, 32, 40 dp — the only steps a screen should use.

    val Gap2: Dp = 2.dp
    val Gap4: Dp = 4.dp
    val Gap8: Dp = 8.dp
    val Gap12: Dp = 12.dp
    val Gap16: Dp = 16.dp
    val Gap20: Dp = 20.dp
    val Gap24: Dp = 24.dp
    val Gap32: Dp = 32.dp
    val Gap40: Dp = 40.dp

    /** The page gutter, 20 dp. */
    val Gutter: Dp = 20.dp

    /** Between two sections of a page. */
    val SectionGap: Dp = 32.dp

    /** Between a section title and the content it names. */
    val TitleGap: Dp = 12.dp

    // ---- Shapes -------------------------------------------------------------

    val IconButtonShape = RoundedCornerShape(14.dp)
    val SearchShape = RoundedCornerShape(18.dp)
    val CardShape = RoundedCornerShape(20.dp)
    val FeatureShape = RoundedCornerShape(24.dp)
    val DialogShape = RoundedCornerShape(24.dp)
    val SheetShape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)
    val SmallArtShape = RoundedCornerShape(10.dp)
    val LargeArtShape = RoundedCornerShape(16.dp)
    val MiniPlayerShape = RoundedCornerShape(22.dp)

    // ---- Metrics ------------------------------------------------------------

    val TouchTarget: Dp = 48.dp
    val IconSize: Dp = 22.dp
    val NavHeight: Dp = 60.dp
    val MiniPlayerHeight: Dp = 64.dp
    val MiniPlayerInset: Dp = 12.dp
    val RowHeight: Dp = 56.dp
    val RowArt: Dp = 44.dp
    val PlayButton: Dp = 64.dp
    val ProgressThickness: Dp = 2.dp
}

// ---------------------------------------------------------------------------
// Type ramp, v5.0. One family (the bundled SF Pro Display), three weights in
// use. Every style copies its MaterialTheme base so the family survives.
// ---------------------------------------------------------------------------

/** Home greeting and standalone hero titles. 34 sp semibold, −0.6 sp. */
@Composable
fun musoV5HeroStyle(): TextStyle =
    MaterialTheme.typography.headlineLarge.copy(
        fontSize = 34.sp,
        lineHeight = 40.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = (-0.6).sp,
    )

/** Release page titles. 28 sp semibold, −0.4 sp. */
@Composable
fun musoV5TitleStyle(): TextStyle =
    MaterialTheme.typography.headlineMedium.copy(
        fontSize = 28.sp,
        lineHeight = 34.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = (-0.4).sp,
    )

/** Section headings. 22 sp semibold, −0.2 sp. */
@Composable
fun musoV5SectionStyle(): TextStyle =
    MaterialTheme.typography.titleLarge.copy(
        fontSize = 22.sp,
        lineHeight = 28.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = (-0.2).sp,
    )

/** Track, card and playlist titles. 15 sp medium. */
@Composable
fun musoV5CardTitleStyle(): TextStyle =
    MaterialTheme.typography.titleSmall.copy(
        fontSize = 15.sp,
        lineHeight = 20.sp,
        fontWeight = FontWeight.Medium,
    )

/** Body copy and row labels. 14 sp regular, +0.1 sp. */
@Composable
fun musoV5BodyStyle(): TextStyle =
    MaterialTheme.typography.bodyMedium.copy(
        fontSize = 14.sp,
        lineHeight = 20.sp,
        fontWeight = FontWeight.Normal,
        letterSpacing = 0.1.sp,
    )

/** Artist, subtitle and metadata. 12 sp regular, +0.2 sp. */
@Composable
fun musoV5MetaStyle(): TextStyle =
    MaterialTheme.typography.bodySmall.copy(
        fontSize = 12.sp,
        lineHeight = 16.sp,
        fontWeight = FontWeight.Normal,
        letterSpacing = 0.2.sp,
    )

/** Settings group labels and compact captions. 11 sp medium, +0.8 sp. */
@Composable
fun musoV5LabelStyle(): TextStyle =
    MaterialTheme.typography.labelMedium.copy(
        fontSize = 11.sp,
        lineHeight = 14.sp,
        fontWeight = FontWeight.Medium,
        letterSpacing = 0.8.sp,
    )

/** Bottom navigation labels. 10 sp medium, +0.3 sp. */
@Composable
fun musoV5NavLabelStyle(): TextStyle =
    MaterialTheme.typography.labelSmall.copy(
        fontSize = 10.sp,
        lineHeight = 12.sp,
        fontWeight = FontWeight.Medium,
        letterSpacing = 0.3.sp,
    )
