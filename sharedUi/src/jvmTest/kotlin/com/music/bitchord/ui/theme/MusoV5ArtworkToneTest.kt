package com.music.bitchord.ui.theme

import androidx.compose.ui.graphics.Color
import com.music.bitchord.ui.components.MusoV5
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.awt.Color as AwtColor
import kotlin.math.abs
import kotlin.math.pow

class MusoV5ArtworkToneTest {

    private fun hsb(c: Color): FloatArray =
        AwtColor.RGBtoHSB(
            (c.red * 255f + 0.5f).toInt().coerceIn(0, 255),
            (c.green * 255f + 0.5f).toInt().coerceIn(0, 255),
            (c.blue * 255f + 0.5f).toInt().coerceIn(0, 255),
            null,
        )

    private fun hue(c: Color): Float = hsb(c)[0] * 360f
    private fun saturation(c: Color): Float = hsb(c)[1]

    private fun luminance(c: Color): Double {
        fun ch(v: Float): Double {
            val d = v.toDouble()
            return if (d <= 0.03928) d / 12.92 else ((d + 0.055) / 1.055).pow(2.4)
        }
        return 0.2126 * ch(c.red) + 0.7152 * ch(c.green) + 0.0722 * ch(c.blue)
    }

    private fun contrast(a: Color, b: Color): Double {
        val la = luminance(a)
        val lb = luminance(b)
        return (maxOf(la, lb) + 0.05) / (minOf(la, lb) + 0.05)
    }

    @Test
    fun neonIsClamped() {
        val t = mutedArtworkTone(Color(0xFFFF00FF))
        assertTrue("saturation=${saturation(t)}", saturation(t) <= 0.36f)
        assertTrue("contrast=${contrast(t, MusoV5.Ink)}", contrast(t, MusoV5.Ink) >= 4.5)
    }

    @Test
    fun whiteBlackAndTransparentStayReadableOrFallBack() {
        assertEquals(MusoV5.MutedFallback, mutedArtworkTone(Color.Transparent))
        listOf(Color.White, Color.Black, Color(0x00000000)).forEach {
            val t = mutedArtworkTone(it)
            assertTrue("contrast=${contrast(t, MusoV5.Ink)} for $it", contrast(t, MusoV5.Ink) >= 4.5)
        }
    }

    @Test
    fun hueIsPreservedForChromaticInput() {
        val source = Color(0xFF3366CC)
        assertEquals(hue(source), hue(mutedArtworkTone(source)), 14f)
    }

    @Test
    fun darkAccentOnLightBackgroundIsDarkened() {
        val t = mutedArtworkTone(Color(0xFFE8C080), onSurface = Color(0xFFF2F0EA))
        assertTrue(contrast(t, Color(0xFFF2F0EA)) >= 4.5)
    }
}
