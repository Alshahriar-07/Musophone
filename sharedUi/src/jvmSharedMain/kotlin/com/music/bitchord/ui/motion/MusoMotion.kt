package com.music.bitchord.ui.motion

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.SpringSpec
import androidx.compose.animation.core.spring

/**
 * The v5.0 motion language.
 *
 * One set of durations, easings and springs for the whole phone app, so a
 * sheet, a page push and a mini-player expansion feel like the same hand
 * moved them. Every caller honours the app's "Reduce animation" setting by
 * substituting [ReduceDurationMs] / a cut where a spec is required.
 */
object MusoMotion {

    /** Touch feedback (press, ripple): 120 ms. */
    const val TouchMs = 120

    /** Small state changes (chip, icon swap): 200 ms. */
    const val SmallMs = 200

    /** Page and tab transitions: 300 ms. */
    const val ScreenMs = 300

    /** Bottom sheets and dialogs: 320 ms. */
    const val SheetMs = 320

    /** Artwork crossfade between tracks: 240 ms. */
    const val ArtworkFadeMs = 240

    /** Artwork accent tone crossfade: 400 ms. */
    const val AccentFadeMs = 400

    /** Duration used anywhere a transition must be a cut. */
    const val ReduceDurationMs = 0

    /** Decelerating enter curve; no overshoot, no bounce. */
    val enterEasing = CubicBezierEasing(0.2f, 0f, 0f, 1f)

    /** Decelerating exit curve; short, so leaving never feels slow. */
    val exitEasing = CubicBezierEasing(0.4f, 0f, 1f, 1f)

    /** Expansion (mini player, indicator, thumb): crisp spring with a little life. */
    fun <T> expandSpring(): SpringSpec<T> =
        spring(dampingRatio = 0.8f, stiffness = 700f)

    /** Sheets and dialogs: critically damped, no bounce. */
    fun <T> sheetSpring(): SpringSpec<T> =
        spring(dampingRatio = 1.0f, stiffness = 400f)

    /** Calm settle for layout changes that should not draw attention. */
    fun <T> gentleSpring(): SpringSpec<T> =
        spring(dampingRatio = 1.0f, stiffness = Spring.StiffnessMediumLow)
}
