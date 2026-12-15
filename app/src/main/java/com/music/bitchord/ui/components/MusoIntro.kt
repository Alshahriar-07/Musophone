package com.music.bitchord.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.music.bitchord.R
import com.music.bitchord.data.settings.AppSettings
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Whether the launch introduction has already played in this process.
 *
 * Held outside composition on purpose: the overlay is added and removed as the
 * window is recreated, and a value remembered inside it would replay the intro
 * on every rotation. Navigating back to Home never touches this, so the
 * introduction belongs to app launch alone.
 */
private object MusoIntroState {
    @Volatile
    var finished: Boolean = false
}

/**
 * The launch introduction, v4.3.
 *
 * The mark fades and settles a few percent, holds for a beat, then the whole
 * veil fades away onto the shell that has been composing underneath it the
 * whole time. It is deliberately short (~1s), never gates audio or the
 * playback service, and is skipped entirely under "Reduce animation".
 *
 * The overlay covers the app rather than delaying it: [com.music.bitchord.MainActivity]
 * composes the real UI first and draws this on top, so the first page is ready
 * the moment the veil clears. A tap dismisses it immediately.
 */
@Composable
fun MusoIntroOverlay(modifier: Modifier = Modifier) {
    if (MusoIntroState.finished) return

    val reduceAnimation by AppSettings.reduceAnimation.collectAsStateWithLifecycle()
    var visible by remember { mutableStateOf(true) }
    val veil = remember { Animatable(0f) }
    val scale = remember { Animatable(0.94f) }

    LaunchedEffect(Unit) {
        if (!reduceAnimation) {
            launch {
                scale.animateTo(
                    targetValue = 1f,
                    animationSpec = spring(dampingRatio = 0.9f, stiffness = 220f),
                )
            }
            veil.animateTo(1f, animationSpec = tween(420, easing = FastOutSlowInEasing))
            delay(240)
        } else {
            veil.snapTo(1f)
            delay(160)
        }
        veil.animateTo(
            targetValue = 0f,
            animationSpec = tween(if (reduceAnimation) 120 else 300, easing = FastOutSlowInEasing),
        )
        MusoIntroState.finished = true
        visible = false
    }

    if (!visible) return

    Box(
        modifier = modifier
            .fillMaxSize()
            .graphicsLayer { alpha = veil.value }
            .background(MusoV43.AppBackground)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = {
                    // A tap is "I have seen this": dismiss without waiting for
                    // the hold to finish. The effect above is cancelled with the
                    // composition, so the veil cannot fade back in.
                    MusoIntroState.finished = true
                    visible = false
                },
            ),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(MusoV43.Gap16),
        ) {
            Image(
                painter = painterResource(R.drawable.musophone_icon),
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(88.dp)
                    .graphicsLayer {
                        scaleX = scale.value
                        scaleY = scale.value
                    }
                    .clip(RoundedCornerShape(22.dp)),
            )
            Text(
                text = "MUSOPHONE",
                style = MaterialTheme.typography.labelMedium.copy(
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 4.sp,
                    fontSize = 12.sp,
                ),
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.72f),
                modifier = Modifier.padding(top = MusoV43.Gap4),
            )
        }
    }
}
