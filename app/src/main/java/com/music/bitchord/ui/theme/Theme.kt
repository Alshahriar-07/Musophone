package com.music.bitchord.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.music.bitchord.R
import com.music.bitchord.data.settings.AppFont
import com.music.bitchord.data.settings.ThemeMode
import com.music.bitchord.ui.components.MusoV5

/*
 * MusoPhone's identity: one accent used with restraint over a deep, tinted
 * glass foundation. The accent is for the one action that matters on a screen
 * (play, the selected tab, a primary button); everything structural is ink,
 * smoke and a hairline of light. The eight palettes that can fill that accent
 * live in [MusoAccentTheme]; screens must read MaterialTheme.colorScheme rather
 * than naming an accent, or switching themes leaves them behind.
 */
/**
 * Whether the app renders dark, v4.3: always.
 *
 * The Appearance selector is gone and the interface is fixed dark. The stored
 * preference is deliberately still read — and deliberately ignored. A value of
 * `light` or `system` from an older install, an unknown value from a future
 * one, or null all arrive at the same answer, so an existing install upgrades
 * without a reset and a rollback build still finds its own preference intact.
 */
fun musoV43DarkTheme(@Suppress("UNUSED_PARAMETER") stored: ThemeMode): Boolean = true

val AccentRed = Color(0xFFFF4D67)
val MusoCoral = Color(0xFFFF4D67)
val MusoApricot = Color(0xFFFFC4A8)
val MusoTeal = Color(0xFF8CE0D4)
val MusoInk = Color(0xFF0B0709)
val MusoPorcelain = Color(0xFFFFF8F3)

/**
 * MusoPhone's geometry: generous but not pill-shaped everywhere. Cards are
 * 22 dp so they read as floating panes rather than list rows; controls stay
 * smaller so they still feel like controls.
 */
private val MusoShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(32.dp),
)

/**
 * SF Pro Display, the face Apple Music itself is set in, drawn one weight
 * lighter than it is asked for.
 *
 * Measured against Apple Music's own screens, every weight here came out a
 * cut heavier than the same text there: its titles are Semibold where these
 * asked for Bold, its metadata Medium where these asked for Semibold. The
 * shift is made once, in the family, so it reaches the type scale and every
 * weight set in place alike and keeps the steps between them: Heavy draws
 * Bold, Bold draws Semibold, Semibold draws Medium, Medium draws Regular.
 * Regular stays Regular — no lighter cut is bundled, and Apple's body text is
 * Regular too. A FontWeight in this app therefore names the step it sits at in
 * the scale, not the cut it draws.
 *
 * Compose synthesises nothing, so a weight outside these falls back to the
 * nearest one listed.
 */
val SFProDisplay = FontFamily(
    Font(R.font.sf_pro_display_regular, FontWeight.W400),
    Font(R.font.sf_pro_display_regular, FontWeight.W500),
    Font(R.font.sf_pro_display_medium, FontWeight.W600),
    Font(R.font.sf_pro_display_semibold, FontWeight.W700),
    Font(R.font.sf_pro_display_bold, FontWeight.W800),
)

/*
 * Letter spacing measured off Apple Music's own screens: the spacing the
 * bundled Display cut needs, at the weight it draws, to set a line to the
 * width Apple sets it. Apple sets text under 20pt in SF Pro Text, which is
 * spaced looser than Display, so the small sizes open up — about +0.25 to
 * +0.4 at 12 to 14 — and the spacing closes as the size grows, to just under
 * nothing for semibold titles at 18 to 24. The large titles had nothing to
 * measure against and follow the same trend.
 */
private val MusoPhoneTypography = Typography(
    displayLarge = TextStyle(fontWeight = FontWeight.W800, fontSize = 38.sp, letterSpacing = (-1).sp),
    displayMedium = TextStyle(fontWeight = FontWeight.W700, fontSize = 32.sp, letterSpacing = (-0.8).sp),
    headlineLarge = TextStyle(fontWeight = FontWeight.W800, fontSize = 30.sp, letterSpacing = (-0.4).sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.W700, fontSize = 22.sp, letterSpacing = (-0.25).sp),
    titleLarge = TextStyle(fontWeight = FontWeight.W700, fontSize = 20.sp, letterSpacing = (-0.2).sp),
    titleMedium = TextStyle(fontWeight = FontWeight.W600, fontSize = 16.sp, letterSpacing = 0.05.sp),
    bodyLarge = TextStyle(fontWeight = FontWeight.W400, fontSize = 16.sp, letterSpacing = 0.2.sp),
    bodyMedium = TextStyle(fontWeight = FontWeight.W400, fontSize = 14.sp, letterSpacing = 0.3.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.W600, fontSize = 12.sp, letterSpacing = 0.25.sp),
    labelSmall = TextStyle(fontWeight = FontWeight.W700, fontSize = 10.sp, letterSpacing = 1.4.sp),
).withFamily(SFProDisplay)

/**
 * SF Pro Display as the app first shipped it, before [SFProDisplay] moved every
 * weight a cut lighter: each weight draws its own cut, Heavy included. Kept for
 * [AppFont.LEGACY].
 */
val SFProDisplayLegacy = FontFamily(
    Font(R.font.sf_pro_display_regular, FontWeight.W400),
    Font(R.font.sf_pro_display_medium, FontWeight.W500),
    Font(R.font.sf_pro_display_semibold, FontWeight.W600),
    Font(R.font.sf_pro_display_bold, FontWeight.W700),
    Font(R.font.sf_pro_display_heavy, FontWeight.W800),
)

// Heavy, tight typography — the original scale [AppFont.LEGACY] restores.
private val LegacyTypography = Typography(
    displayLarge = TextStyle(fontWeight = FontWeight.W800, fontSize = 34.sp, letterSpacing = (-0.8).sp),
    headlineLarge = TextStyle(fontWeight = FontWeight.W800, fontSize = 30.sp, letterSpacing = (-0.7).sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.W700, fontSize = 22.sp, letterSpacing = (-0.4).sp),
    titleLarge = TextStyle(fontWeight = FontWeight.W700, fontSize = 20.sp, letterSpacing = (-0.3).sp),
    titleMedium = TextStyle(fontWeight = FontWeight.W600, fontSize = 16.sp, letterSpacing = (-0.2).sp),
    bodyLarge = TextStyle(fontWeight = FontWeight.W400, fontSize = 16.sp),
    bodyMedium = TextStyle(fontWeight = FontWeight.W400, fontSize = 14.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.W600, fontSize = 12.sp),
    labelSmall = TextStyle(fontWeight = FontWeight.W600, fontSize = 11.sp),
).withFamily(SFProDisplayLegacy)

/** Applies [family] to every style in the scale, so nothing is left on Roboto. */
private fun Typography.withFamily(family: FontFamily) = Typography(
    displayLarge = displayLarge.copy(fontFamily = family),
    displayMedium = displayMedium.copy(fontFamily = family),
    displaySmall = displaySmall.copy(fontFamily = family),
    headlineLarge = headlineLarge.copy(fontFamily = family),
    headlineMedium = headlineMedium.copy(fontFamily = family),
    headlineSmall = headlineSmall.copy(fontFamily = family),
    titleLarge = titleLarge.copy(fontFamily = family),
    titleMedium = titleMedium.copy(fontFamily = family),
    titleSmall = titleSmall.copy(fontFamily = family),
    bodyLarge = bodyLarge.copy(fontFamily = family),
    bodyMedium = bodyMedium.copy(fontFamily = family),
    bodySmall = bodySmall.copy(fontFamily = family),
    labelLarge = labelLarge.copy(fontFamily = family),
    labelMedium = labelMedium.copy(fontFamily = family),
    labelSmall = labelSmall.copy(fontFamily = family),
)

/**
 * The v5.0 phone colour scheme: Gallery's warm ink ground with Terra's warm
 * graphite steps. There is no fixed accent — the chrome is monochrome and the
 * artwork supplies the only colour, on the player surfaces.
 */
fun musoV5ColorScheme(): ColorScheme = darkColorScheme(
    primary = MusoV5.TextPrimary,
    onPrimary = MusoV5.OnInk,
    primaryContainer = MusoV5.Surface,
    onPrimaryContainer = MusoV5.TextPrimary,
    secondary = MusoV5.TextSecondary,
    onSecondary = MusoV5.OnInk,
    secondaryContainer = MusoV5.SurfaceRaised,
    onSecondaryContainer = MusoV5.TextPrimary,
    tertiary = MusoV5.TextSecondary,
    onTertiary = MusoV5.OnInk,
    background = MusoV5.Ink,
    onBackground = MusoV5.TextPrimary,
    surface = MusoV5.Surface,
    onSurface = MusoV5.TextPrimary,
    surfaceVariant = MusoV5.SurfaceRaised,
    onSurfaceVariant = MusoV5.TextSecondary,
    surfaceTint = MusoV5.TextPrimary,
    inverseSurface = MusoV5.TextPrimary,
    inverseOnSurface = MusoV5.OnInk,
    outline = MusoV5.TextMuted,
    outlineVariant = MusoV5.Hairline,
    scrim = Color.Black,
    error = Color(0xFFFF6B6B),
    onError = Color(0xFF2A0505),
    errorContainer = Color(0xFF3E1114),
    onErrorContainer = Color(0xFFFFDAD7),
)

/** The v5.0 shape ladder, mapped onto Material's five slots. */
private val MusoV5Shapes = Shapes(
    extraSmall = RoundedCornerShape(10.dp),
    small = RoundedCornerShape(14.dp),
    medium = RoundedCornerShape(20.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

/** The v5.0 phone typography, family retained (SF Pro Display). */
private val MusoPhoneV5Typography = Typography(
    displayLarge = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 34.sp, lineHeight = 40.sp, letterSpacing = (-0.6).sp),
    displayMedium = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 34.sp, lineHeight = 40.sp, letterSpacing = (-0.6).sp),
    headlineLarge = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 28.sp, lineHeight = 34.sp, letterSpacing = (-0.4).sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 22.sp, lineHeight = 28.sp, letterSpacing = (-0.2).sp),
    headlineSmall = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 20.sp, lineHeight = 26.sp, letterSpacing = (-0.1).sp),
    titleLarge = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 22.sp, lineHeight = 28.sp, letterSpacing = (-0.2).sp),
    titleMedium = TextStyle(fontWeight = FontWeight.Medium, fontSize = 15.sp, lineHeight = 20.sp),
    titleSmall = TextStyle(fontWeight = FontWeight.Medium, fontSize = 15.sp, lineHeight = 20.sp),
    bodyLarge = TextStyle(fontWeight = FontWeight.Normal, fontSize = 16.sp, lineHeight = 22.sp, letterSpacing = 0.1.sp),
    bodyMedium = TextStyle(fontWeight = FontWeight.Normal, fontSize = 14.sp, lineHeight = 20.sp, letterSpacing = 0.1.sp),
    bodySmall = TextStyle(fontWeight = FontWeight.Normal, fontSize = 12.sp, lineHeight = 16.sp, letterSpacing = 0.2.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.Medium, fontSize = 14.sp, lineHeight = 18.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.Medium, fontSize = 11.sp, lineHeight = 14.sp, letterSpacing = 0.8.sp),
    labelSmall = TextStyle(fontWeight = FontWeight.Medium, fontSize = 10.sp, lineHeight = 12.sp, letterSpacing = 0.3.sp),
).withFamily(SFProDisplay)

/** The neutral accent palette v5 hands to glass surfaces that still read it. */
private val MusoV5NeutralPalette = MusoAccentPalette(
    accent = MusoV5.TextPrimary,
    accentSecondary = MusoV5.TextSecondary,
    onAccent = MusoV5.OnInk,
    backdropTop = MusoV5.Ink,
    backdropBottom = MusoV5.DeepGround,
    glassTint = Color.White.copy(alpha = 0.07f),
    glassBorder = MusoV5.Hairline,
    navGlow = MusoV5.TextPrimary.copy(alpha = 0.10f),
)

/**
 * The app theme.
 *
 * `musoV5` defaults to false so the TV app's `BitChordTheme(darkTheme = true)`
 * call keeps the old scheme untouched; the phone's MainActivity opts in.
 */
@Composable
fun BitChordTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    font: AppFont = AppFont.DEFAULT,
    accentTheme: MusoAccentTheme = MusoAccentTheme.CRIMSON_RED,
    musoV5: Boolean = false,
    content: @Composable () -> Unit,
) {
    if (musoV5) {
        CompositionLocalProvider(LocalMusoAccentPalette provides MusoV5NeutralPalette) {
            MaterialTheme(
                colorScheme = musoV5ColorScheme(),
                shapes = MusoV5Shapes,
                typography = when (font) {
                    AppFont.DEFAULT -> MusoPhoneV5Typography
                    AppFont.LEGACY -> LegacyTypography
                },
                content = content,
            )
        }
        return
    }
    val palette = accentTheme.palette(darkTheme)
    CompositionLocalProvider(LocalMusoAccentPalette provides palette) {
        MaterialTheme(
            colorScheme = accentTheme.colorScheme(darkTheme),
            shapes = MusoShapes,
            typography = when (font) {
                AppFont.DEFAULT -> MusoPhoneTypography
                AppFont.LEGACY -> LegacyTypography
            },
            content = content,
        )
    }
}

/**
 * Draws the status and navigation bar glyphs dark or light.
 *
 * `enableEdgeToEdge()` decides this from the *system* dark-mode setting, which
 * is the wrong input the moment the in-app theme disagrees with it: Light theme
 * on a phone in dark mode left white icons on a white bar, invisible. The bars
 * have to follow the content the app is actually painting. The player supplies
 * its own stable light-icon value and paints contrast behind it; every other
 * surface follows the theme. Hence a parameter rather than reading it here.
 */
@Composable
fun SystemBarIcons(dark: Boolean) {
    val view = LocalView.current
    if (view.isInEditMode) return
    val window = findWindow(view) ?: return
    SideEffect {
        WindowCompat.getInsetsController(window, view).apply {
            isAppearanceLightStatusBars = dark
            isAppearanceLightNavigationBars = dark
        }
    }
}

