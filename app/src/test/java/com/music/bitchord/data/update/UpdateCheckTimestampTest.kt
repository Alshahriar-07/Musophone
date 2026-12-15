package com.music.bitchord.data.update

import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * P1-2, fixed: a failed update check must never be reported as a successful
 * one.
 *
 * The Settings page labels the last *successful* check from this value. A
 * network failure, an HTTP error or going offline records the attempt (which
 * the six-hour throttle reads) and leaves this timestamp where it was.
 */
class UpdateCheckTimestampTest {

    private val firstSuccess = 1_700_000_000_000L
    private val laterAttempt = firstSuccess + 60_000L

    @Test
    fun `a successful check moves the successful timestamp`() {
        assertEquals(
            laterAttempt,
            nextSuccessfulCheckAt(previous = firstSuccess, atMillis = laterAttempt, failed = false),
        )
    }

    @Test
    fun `a failed check leaves the successful timestamp alone`() {
        assertEquals(
            firstSuccess,
            nextSuccessfulCheckAt(previous = firstSuccess, atMillis = laterAttempt, failed = true),
        )
    }

    @Test
    fun `a failure before any success keeps the never-checked sentinel`() {
        assertEquals(
            0L,
            nextSuccessfulCheckAt(previous = 0L, atMillis = laterAttempt, failed = true),
        )
    }
}
