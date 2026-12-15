package com.music.bitchord

import com.music.bitchord.data.settings.ThemeMode
import com.music.bitchord.ui.theme.musoV43DarkTheme
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The v4.3 appearance migration rule.
 *
 * An install that saved `light` or `system` in an earlier release must launch
 * into the one fixed dark interface without its preference being cleared, and
 * a rollback build must still find that preference. The decision function is
 * the same one MainActivity uses, so this is a test of the shipped rule rather
 * than a copy of it.
 */
class MusoV43ThemeTest {

    @Test
    fun `every stored appearance renders the fixed dark interface`() {
        ThemeMode.entries.forEach { stored ->
            assertTrue(
                "stored=$stored must still render dark",
                musoV43DarkTheme(stored),
            )
        }
    }

    @Test
    fun `a light preference from an older install renders dark`() {
        assertTrue(musoV43DarkTheme(ThemeMode.LIGHT))
    }

    @Test
    fun `a system preference renders dark even in a light system theme`() {
        assertTrue(musoV43DarkTheme(ThemeMode.SYSTEM))
    }
}
