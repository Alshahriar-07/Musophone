package com.music.bitchord.ui.theme

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.music.bitchord.ui.components.MusoV5
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.pow

class MusoV5Test {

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
        val hi = maxOf(la, lb)
        val lo = minOf(la, lb)
        return (hi + 0.05) / (lo + 0.05)
    }

    @Test
    fun inkIsWarmNotBrown() {
        val ink = MusoV5.Ink
        assertTrue(ink.red >= ink.green && ink.green >= ink.blue)
        assertTrue(ink.red - ink.blue < 0.03f)
    }

    @Test
    fun textContrastOnInkIsReadable() {
        assertTrue(contrast(MusoV5.TextPrimary, MusoV5.Ink) >= 7.0)
        assertTrue(contrast(MusoV5.TextSecondary, MusoV5.Ink) >= 4.5)
        assertTrue(contrast(MusoV5.TextMuted, MusoV5.Ink) >= 3.0)
    }

    @Test
    fun shapesFollowTheLadder() {
        assertEquals(20.dp, MusoV5.Gutter)
        assertEquals(48.dp, MusoV5.TouchTarget)
        assertEquals(60.dp, MusoV5.NavHeight)
        assertEquals(64.dp, MusoV5.PlayButton)
    }

    @Test
    fun motionDurationsAreTheSpecifiedValues() {
        assertEquals(120, com.music.bitchord.ui.motion.MusoMotion.TouchMs)
        assertEquals(300, com.music.bitchord.ui.motion.MusoMotion.ScreenMs)
        assertEquals(320, com.music.bitchord.ui.motion.MusoMotion.SheetMs)
    }
}
