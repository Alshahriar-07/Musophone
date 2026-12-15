package com.music.bitchord.ui.theme

import androidx.compose.ui.graphics.Color
import com.music.bitchord.ui.components.MusoV5
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * Turns a raw artwork colour into the one muted tone the player chrome is
 * allowed to show.
 *
 * Hue is kept; HSB saturation is capped at [MaxSaturation] so neon covers stay
 * calm; brightness is then moved the shortest distance needed to reach
 * [MinContrast] against [onSurface]. Transparent input (no artwork colour) and
 * anything that still cannot reach the contrast returns [MusoV5.MutedFallback].
 */
fun mutedArtworkTone(
    source: Color,
    onSurface: Color = MusoV5.Ink,
): Color {
    if (source.alpha < 0.05f) return MusoV5.MutedFallback
    val (h, s, v) = rgbToHsb(source)
    val sat = min(s, MaxSaturation)
    val onLight = luminance(onSurface) >= 0.5

    val start = v.coerceIn(0.05f, 1f)
    val startColor = hsbToColor(h, sat, start)
    if (contrast(startColor, onSurface) >= MinContrast) return startColor

    // Luminance rises with brightness for a fixed hue and saturation, so a
    // bisection finds the closest passing brightness.
    var lo = if (onLight) 0f else start
    var hi = if (onLight) start else 1f
    var best: Float? = null
    repeat(24) {
        val mid = (lo + hi) / 2f
        val passes = contrast(hsbToColor(h, sat, mid), onSurface) >= MinContrast
        if (passes) {
            best = mid
            if (onLight) lo = mid else hi = mid
        } else {
            if (onLight) hi = mid else lo = mid
        }
    }
    val chosen = best ?: return MusoV5.MutedFallback
    return hsbToColor(h, sat, chosen)
}

private const val MaxSaturation = 0.35f
private const val MinContrast = 4.5

private fun channelLuminance(v: Float): Double {
    val d = v.toDouble()
    return if (d <= 0.03928) d / 12.92 else ((d + 0.055) / 1.055).pow(2.4)
}

private fun luminance(c: Color): Double =
    0.2126 * channelLuminance(c.red) +
        0.7152 * channelLuminance(c.green) +
        0.0722 * channelLuminance(c.blue)

private fun contrast(a: Color, b: Color): Double {
    val la = luminance(a)
    val lb = luminance(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
}

/** RGB (0..1) to hue (degrees), HSB saturation and brightness (0..1). */
private fun rgbToHsb(c: Color): Triple<Float, Float, Float> {
    val r = c.red
    val g = c.green
    val b = c.blue
    val maxC = max(r, max(g, b))
    val minC = min(r, min(g, b))
    val d = maxC - minC
    if (maxC == 0f) return Triple(0f, 0f, 0f)
    val s = d / maxC
    val h = if (d == 0f) {
        0f
    } else {
        when (maxC) {
            r -> 60f * (((g - b) / d) % 6f)
            g -> 60f * (((b - r) / d) + 2f)
            else -> 60f * (((r - g) / d) + 4f)
        }.let { if (it < 0f) it + 360f else it }
    }
    return Triple(h, s.coerceIn(0f, 1f), maxC)
}

private fun hsbToColor(h: Float, s: Float, v: Float): Color {
    val c = v * s
    val x = c * (1f - abs(((h / 60f) % 2f) - 1f))
    val m = v - c
    val (r1, g1, b1) = when {
        h < 60f -> Triple(c, x, 0f)
        h < 120f -> Triple(x, c, 0f)
        h < 180f -> Triple(0f, c, x)
        h < 240f -> Triple(0f, x, c)
        h < 300f -> Triple(x, 0f, c)
        else -> Triple(c, 0f, x)
    }
    return Color(
        red = (r1 + m).coerceIn(0f, 1f),
        green = (g1 + m).coerceIn(0f, 1f),
        blue = (b1 + m).coerceIn(0f, 1f),
        alpha = 1f,
    )
}
