package com.music.bitchord

import com.music.bitchord.ui.components.MusoV5
import com.music.bitchord.ui.theme.musoV5ColorScheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/**
 * The phone v5 theme values, and the guard that TV keeps the old theme path:
 * TvActivity calls `BitChordTheme(darkTheme = true)` and must still get the
 * v4.3 scheme, which only holds while `musoV5` defaults to false.
 */
class MusoV5ThemeTest {

    @Test
    fun backgroundIsWarmInk() {
        assertEquals(MusoV5.Ink, musoV5ColorScheme().background)
    }

    @Test
    fun surfacesUseTheV5Ladder() {
        val s = musoV5ColorScheme()
        assertEquals(MusoV5.Surface, s.surface)
        assertEquals(MusoV5.SurfaceRaised, s.surfaceVariant)
    }

    @Test
    fun typeRolesUseTheV5Ramp() {
        val s = musoV5ColorScheme()
        assertEquals(MusoV5.TextPrimary, s.onBackground)
        assertEquals(MusoV5.TextPrimary, s.onSurface)
        assertEquals(MusoV5.TextSecondary, s.onSurfaceVariant)
        assertEquals(MusoV5.TextPrimary, s.primary)
        assertEquals(MusoV5.OnInk, s.onPrimary)
        assertEquals(MusoV5.Hairline, s.outlineVariant)
    }

    @Test
    fun tvThemeCallKeepsTheOldSchemeByDefault() {
        val candidates = listOf(
            File("src/main/java/com/music/bitchord/ui/theme/Theme.kt"),
            File("app/src/main/java/com/music/bitchord/ui/theme/Theme.kt"),
        )
        val source = candidates.first { it.exists() }.readText()
        assertTrue(
            "BitChordTheme must keep musoV5 defaulting to false for TV",
            source.contains("musoV5: Boolean = false"),
        )
    }
}
