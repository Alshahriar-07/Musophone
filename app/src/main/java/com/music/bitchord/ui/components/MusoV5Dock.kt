package com.music.bitchord.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.music.bitchord.data.model.ROW_ART_PX
import com.music.bitchord.data.model.Song
import com.music.bitchord.data.model.artworkAt
import com.music.bitchord.data.settings.AppSettings
import com.music.bitchord.ui.graphics.ColorUtils
import com.music.bitchord.ui.haptics.Haptic
import com.music.bitchord.ui.haptics.rememberHaptics
import com.music.bitchord.ui.player.PlayerDock
import com.music.bitchord.ui.theme.rememberArtworkPalette
import kotlin.math.min

/**
 * The v5.0 dock: the bottom navigation and the mini player are one floating
 * component (`DESIGN.md` section 5).
 *
 * Container: 10 dp from each side, 8 dp from the bottom (plus the system nav
 * inset), radius 30, 1 dp hairline border, tinted shadow. Top row 58 dp with
 * the cover, title, artist and one round Play/Pause button; a 2 dp progress
 * line runs along its bottom edge with 16 dp inset. Bottom row 46 dp with the
 * five tabs: the selected tab is a pill holding icon and label, the others
 * icon only. With nothing playing, only the tab row is drawn.
 *
 * The dock takes its colours from the current cover (dominant/muted swatch
 * converted to HSL), with lightness pinned so it stays dark and legible, and
 * animates colour changes over 300 ms (instantly under Reduce animation). The
 * rest of the screen stays on the fixed slate palette.
 */
@Composable
fun MusoV5Dock(
    tabs: List<BottomTab>,
    selectedIndex: Int,
    onTabSelected: (Int) -> Unit,
    onActiveTabTap: () -> Unit,
    song: Song?,
    isPlaying: Boolean,
    isLoading: Boolean,
    progress: Float?,
    onPlayPause: () -> Unit,
    onNext: () -> Unit,
    onPrevious: () -> Unit,
    onExpand: () -> Unit,
    modifier: Modifier = Modifier,
    controlsLocked: Boolean = false,
    onBlockedControl: () -> Unit = {},
    dock: PlayerDock? = null,
    pull: MiniPlayerPull? = null,
    animationsActive: Boolean = true,
    autoMixArtwork: (@Composable (String?, Modifier) -> Unit)? = null,
) {
    val reduceAnimation by AppSettings.reduceAnimation.collectAsStateWithLifecycle()
    val haptics = rememberHaptics()

    // Cover tint: H and S from the artwork palette swatch, lightness pinned by part.
    val artworkUrl = remember(song?.thumbnailUrl, song?.videoId) {
        song?.artworkAt(ROW_ART_PX)
    }
    val palette = rememberArtworkPalette(imageUrl = artworkUrl, dark = true, artPx = ROW_ART_PX)
    val raw = palette.accent
    val hsl = remember(raw) {
        FloatArray(3).also { ColorUtils.colorToHSL(raw.toArgb(), it) }
    }
    val hue = hsl[0]
    val sat = hsl[1]
    val tinted = song != null
    fun tint(satCap: Float, lightness: Float, alpha: Float = 1f): Color =
        if (!tinted) {
            when (lightness) {
                0.10f, 0.20f -> MusoV5.Surface
                0.24f -> MusoV5.SurfaceRaised
                0.86f -> MusoV5.Accent
                0.22f -> MusoV5.SurfaceRaised
                else -> MusoV5.Accent
            }
        } else {
            Color.hsl(hue, min(sat, satCap), lightness, alpha)
        }

    val spec = if (reduceAnimation) snap<Color>() else tween(300)
    val dockBg by animateColorAsState(if (tinted) tint(0.38f, 0.10f) else MusoV5.Surface, spec, label = "dockBg")
    val dockLine by animateColorAsState(if (tinted) tint(0.38f, 0.20f) else MusoV5.Hairline, spec, label = "dockLine")
    val pillColor by animateColorAsState(if (tinted) tint(0.42f, 0.24f) else MusoV5.SurfaceRaised, spec, label = "dockPill")
    val playColor by animateColorAsState(if (tinted) tint(0.55f, 0.86f) else MusoV5.Accent, spec, label = "dockPlay")
    val trackColor by animateColorAsState(if (tinted) tint(0.30f, 0.22f) else MusoV5.SurfaceRaised, spec, label = "dockTrack")
    val shadowColor by animateColorAsState(
        if (tinted) tint(0.60f, 0.06f, 0.9f) else Color.Black.copy(alpha = 0.9f),
        spec,
        label = "dockShadow",
    )
    val coverTop by animateColorAsState(if (tinted) tint(0.60f, 0.42f) else MusoV5.SurfaceRaised, spec, label = "dockCoverTop")
    val coverBottom by animateColorAsState(if (tinted) tint(0.60f, 0.22f) else MusoV5.Surface2, spec, label = "dockCoverBottom")

    val shape = RoundedCornerShape(30.dp)
    Column(
        modifier = modifier
            .fillMaxWidth()
            .windowInsetsPadding(WindowInsets.navigationBars)
            .padding(start = 10.dp, end = 10.dp, bottom = 8.dp)
            .shadow(
                elevation = 18.dp,
                shape = shape,
                clip = false,
                ambientColor = shadowColor,
                spotColor = shadowColor,
            )
            .clip(shape)
            .background(dockBg)
            .border(1.dp, dockLine, shape),
    ) {
        if (song != null) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(58.dp)
                    .miniPlayerGestures(
                        pull = pull,
                        onNext = {
                            haptics.play(Haptic.SkipNext)
                            onNext()
                        },
                        onPrevious = {
                            haptics.play(Haptic.SkipPrevious)
                            onPrevious()
                        },
                        locked = controlsLocked,
                        onBlocked = onBlockedControl,
                    )
                    .clickable(onClick = onExpand),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(start = 7.dp, end = 9.dp, top = 7.dp, bottom = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        modifier = Modifier
                            .size(44.dp)
                            .playerDockArt(dock, 13.dp)
                            .clip(RoundedCornerShape(13.dp))
                            .background(Brush.linearGradient(listOf(coverTop, coverBottom))),
                    ) {
                        Box(Modifier.fillMaxSize()) {
                            MiniPlayerArtwork(song, autoMixArtwork)
                        }
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = song.title,
                            style = androidx.compose.material3.MaterialTheme.typography.titleMedium.copy(
                                fontSize = 15.sp,
                                fontWeight = FontWeight.W600,
                            ),
                            color = MusoV5.TextPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            text = song.artist,
                            style = androidx.compose.material3.MaterialTheme.typography.bodySmall.copy(fontSize = 13.sp),
                            color = MusoV5.TextSecondary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    Spacer(Modifier.width(8.dp))
                    if (isLoading) {
                        Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(
                                color = MusoV5.OnAccent,
                                strokeWidth = 2.dp,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    } else {
                        val playLabel = androidx.compose.ui.res.stringResource(
                            if (isPlaying) com.music.bitchord.R.string.pause else com.music.bitchord.R.string.play,
                        )
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(CircleShape)
                                .background(playColor)
                                .clickable(onClick = onPlayPause)
                                .semantics {
                                    contentDescription = playLabel
                                    role = Role.Button
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = if (isPlaying) {
                                    androidx.compose.material.icons.Icons.Rounded.Pause
                                } else {
                                    androidx.compose.material.icons.Icons.Rounded.PlayArrow
                                },
                                contentDescription = null,
                                tint = if (tinted) Color.hsl(hue, 0f, 0.05f) else MusoV5.OnAccent,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                    }
                }
                if (progress != null) {
                    Box(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp)
                            .height(2.dp)
                            .clip(RoundedCornerShape(2.dp))
                            .background(trackColor),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(progress.coerceIn(0f, 1f))
                                .height(2.dp)
                                .background(playColor),
                        )
                    }
                }
            }
        }
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(46.dp)
                .padding(start = 6.dp, end = 6.dp, bottom = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            tabs.forEachIndexed { index, tab ->
                val selected = index == selectedIndex
                val interaction = remember(tab.label) { MutableInteractionSource() }
                val pressed by interaction.collectIsPressedAsState()
                val scale by animateFloatAsState(
                    targetValue = if (pressed) 0.97f else 1f,
                    animationSpec = if (reduceAnimation) snap() else tween(90),
                    label = "dockTabScale",
                )
                Box(
                    modifier = Modifier
                        .weight(if (selected) 2.1f else 1f)
                        .height(42.dp)
                        .graphicsLayer {
                            scaleX = scale
                            scaleY = scale
                        }
                        .clip(CircleShape)
                        .clickable(
                            interactionSource = interaction,
                            indication = null,
                        ) {
                            if (selected) onActiveTabTap()
                            onTabSelected(index)
                        },
                    contentAlignment = Alignment.Center,
                ) {
                    if (selected) {
                        Row(
                            modifier = Modifier
                                .height(38.dp)
                                .clip(CircleShape)
                                .background(pillColor)
                                .padding(horizontal = 16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(
                                imageVector = tab.icon,
                                contentDescription = null,
                                tint = MusoV5.TextPrimary,
                                modifier = Modifier.size(20.dp),
                            )
                            Spacer(Modifier.width(7.dp))
                            Text(
                                text = tab.label,
                                style = androidx.compose.material3.MaterialTheme.typography.labelLarge.copy(
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.W600,
                                ),
                                color = MusoV5.TextPrimary,
                                maxLines = 1,
                            )
                        }
                    } else {
                        Icon(
                            imageVector = tab.icon,
                            contentDescription = tab.label,
                            tint = MusoV5.TextMuted,
                            modifier = Modifier.size(22.dp),
                        )
                    }
                }
            }
        }
    }
}
