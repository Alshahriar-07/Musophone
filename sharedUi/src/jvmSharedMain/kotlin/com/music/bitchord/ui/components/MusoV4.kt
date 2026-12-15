package com.music.bitchord.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.MusicNote
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import java.time.LocalTime

/**
 * The v4.0 design language.
 *
 * v4.0 moves MusoPhone from an editorial, card-first page language to the
 * browse-first rhythm of a modern streaming service: artwork carries the page,
 * chrome is text and light rather than boxes, corners are tight, and one accent
 * marks what can be played.
 *
 * The rules this file exists to enforce:
 *
 * - **No border around artwork.** A cover meets the page; the thin rim every
 *   v3 card carried is gone from media.
 * - **One radius ladder.** 4 dp for a tile that is a row, 6 dp for artwork,
 *   8 dp for a panel. No page invents its own corner.
 * - **One horizontal gutter.** Every page, shelf and row starts at the same
 *   edge, so a heading, a cover and a track title line up down the screen.
 * - **One accent action.** A filled circular play control is the loudest thing
 *   on a page; everything structural is ink and quiet grey.
 *
 * Nothing here names a colour of its own: surfaces come from
 * [MaterialTheme.colorScheme], so all eight accent themes keep working and the
 * light theme is not painted over with dark-mode tokens.
 */
object MusoV4 {
    /** The page gutter, shared with [PAGE_GUTTER]. */
    val Gutter: Dp = PAGE_GUTTER

    /** Artwork corners, v5.0 Terra: soft, but never a bubble. */
    val CoverRadius: Dp = 16.dp

    /** A tile that is laid out as a row rather than as a picture. */
    val TileRadius: Dp = 10.dp

    /** Artwork in a list row, at the height streaming apps settle on. */
    val RowArt: Dp = 44.dp

    /** The page's one filled control. */
    val PlayButtonSize: Dp = MusoV5.PlayButton

    /** A filter chip. */
    val ChipHeight: Dp = 34.dp
}

/** The quiet secondary ink of the whole app: subtitles, counts, metadata. */
@Composable
fun musoMuted(): Color = MaterialTheme.colorScheme.onSurfaceVariant

/** The ground a row tile or chip is cut from. */
@Composable
fun musoRaised(): Color = MaterialTheme.colorScheme.surfaceVariant

// ---------------------------------------------------------------------------
// Headings
// ---------------------------------------------------------------------------

/**
 * A section heading, v4.0: one bold line, and "Show all" as a quiet word rather
 * than a button. The v3 overline/rule pair is gone — a title that repeats what
 * the covers beneath it already say is a line the page does not need.
 */
@Composable
fun MusoV4SectionHeader(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    action: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(start = MusoV4.Gutter, end = MusoV4.Gutter, top = 24.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleLarge.copy(
                    fontSize = 22.sp,
                    lineHeight = 28.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = (-0.2).sp,
                ),
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = musoMuted().copy(alpha = 0.85f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (action != null && onAction != null) {
            Text(
                text = action,
                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Medium),
                color = musoMuted(),
                maxLines = 1,
                modifier = Modifier
                    .clip(RoundedCornerShape(MusoV4.TileRadius))
                    .clickable(onClick = onAction)
                    .padding(horizontal = 8.dp, vertical = 6.dp),
            )
        }
    }
}

/**
 * The sleeve behind a cover: a neutral raised tile and the music glyph.
 *
 * Drawn under every async image so a missing URL, a slow network and a failed
 * request all resolve to the same quiet object rather than a blank rectangle.
 */
@Composable
private fun MusoV4ArtworkFallback(modifier: Modifier = Modifier) {
            Box(
            modifier = modifier.background(MusoV5.SurfaceRaised),
            contentAlignment = Alignment.Center,
        ) {
        Icon(
            imageVector = Icons.Rounded.MusicNote,
            contentDescription = null,
            tint = musoMuted().copy(alpha = 0.55f),
            modifier = Modifier.fillMaxSize(0.38f),
        )
    }
}

// ---------------------------------------------------------------------------
// Chips
// ---------------------------------------------------------------------------

/**
 * A filter chip, v4.0. Unselected it is a soft raised capsule; selected it
 * inverts to solid ink, which is the one selected state the whole app uses for
 * a filter — a tab is the nav bar's, a filter is this.
 */
@Composable
fun MusoV4Chip(
    text: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    leadingIcon: ImageVector? = null,
) {
    val shape = RoundedCornerShape(17.dp)
    val ink = if (selected) MusoV5.OnInk else MusoV5.TextSecondary
    Row(
        modifier = modifier
            .height(MusoV4.ChipHeight)
            .clip(shape)
            .background(if (selected) MusoV5.TextPrimary else MusoV5.Surface, shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (leadingIcon != null) {
            Icon(
                imageVector = leadingIcon,
                contentDescription = null,
                tint = ink,
                modifier = Modifier.size(15.dp),
            )
        }
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium.copy(fontSize = 13.sp, fontWeight = FontWeight.Medium),
            color = ink,
            maxLines = 1,
        )
    }
}

/** A sideways row of [MusoV4Chip]s, one selected. */
@Composable
fun MusoV4FilterRow(
    labels: List<String>,
    selectedIndex: Int,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
    icons: List<ImageVector?> = emptyList(),
) {
    LazyRow(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(horizontal = MusoV4.Gutter, vertical = 2.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        itemsIndexed(labels) { index, label ->
            MusoV4Chip(
                text = label,
                selected = index == selectedIndex,
                onClick = { onSelect(index) },
                leadingIcon = icons.getOrNull(index),
            )
        }
    }
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------

/**
 * The one action a media page leads with: a filled circle in the theme's
 * accent. It gives under the finger and springs back, which is the whole of
 * the feedback — a media control does not need a ripple.
 */
@Composable
fun MusoV4PlayButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    size: Dp = MusoV4.PlayButtonSize,
    contentDescription: String? = null,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.92f else 1f,
        animationSpec = tween(durationMillis = if (pressed) 90 else 180),
        label = "muso-v4-play",
    )
    Box(
        modifier = modifier
            .size(size)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clip(CircleShape)
            .background(MaterialTheme.colorScheme.primary)
            .clickable(interactionSource = interaction, indication = null, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = Icons.Rounded.PlayArrow,
            contentDescription = contentDescription,
            tint = MaterialTheme.colorScheme.onPrimary,
            modifier = Modifier.size(size * 0.46f),
        )
    }
}

/**
 * One quick-access tile: the top of a listen-again grid. A row rather than a
 * card — artwork on the left, the title beside it — so six of them fit on the
 * first screen and a listener can start something without scrolling.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun MusoV4QuickAccessTile(
    title: String,
    artworkUrl: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    onLongPress: (() -> Unit)? = null,
    isPlaying: Boolean = false,
) {
    val shape = RoundedCornerShape(MusoV4.TileRadius)
    Row(
        modifier = modifier
            .fillMaxWidth()
            .height(MusoV4.RowArt)
            .clip(shape)
            .background(musoRaised(), shape)
            .combinedClickable(onClick = onClick, onLongClick = onLongPress),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .size(MusoV4.RowArt)
                .background(MaterialTheme.colorScheme.surface),
            contentAlignment = Alignment.Center,
        ) {
            // v4.3: a sleeve that is absent or still loading is a neutral tile
            // with the music glyph, never an empty block of surface.
            MusoV4ArtworkFallback(Modifier.fillMaxSize())
            if (artworkUrl != null) {
                AsyncImage(
                    model = artworkUrl,
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
            if (isPlaying) SearchPlayingBars()
        }
        Spacer(Modifier.width(10.dp))
        Column(
            modifier = Modifier
                .weight(1f)
                .padding(end = 8.dp),
        ) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall.copy(
                    fontSize = 13.sp,
                    fontWeight = FontWeight.W600,
                ),
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = musoMuted(),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

/**
 * A collection in a list: playlists, albums and artists in Your Library.
 *
 * A row rather than a tile because a library is scanned by name more often
 * than by cover — the artwork is there to recognise, not to be the content.
 * An artist's face is a circle, everything else is a sleeve.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun MusoV4LibraryRow(
    title: String,
    artworkUrl: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    onLongPress: (() -> Unit)? = null,
    round: Boolean = false,
    pinnedLabel: String? = null,
) {
    val shape = if (round) CircleShape else RoundedCornerShape(MusoV4.CoverRadius)
    Row(
        modifier = modifier
            .fillMaxWidth()
            .combinedClickable(onClick = onClick, onLongClick = onLongPress)
            .heightIn(min = MusoV4.RowArt + 12.dp)
            .padding(horizontal = MusoV4.Gutter, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .size(MusoV4.RowArt)
                .clip(shape)
                .background(musoRaised()),
            contentAlignment = Alignment.Center,
        ) {
            MusoV4ArtworkFallback(Modifier.fillMaxSize())
            if (artworkUrl != null) {
                AsyncImage(
                    model = artworkUrl,
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium.copy(
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Medium,
                ),
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = musoMuted(),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (pinnedLabel != null) {
            Text(
                text = pinnedLabel,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
            )
        }
    }
}

// ---------------------------------------------------------------------------
// Greeting
// ---------------------------------------------------------------------------

/**
 * Home's greeting, from the device clock.
 *
 * Read once per composition of the header rather than ticking: a greeting that
 * changes while somebody is looking at the page would be a page that redraws
 * itself at midnight. The three bands are the same the app's welcome copy uses.
 */
@Composable
fun rememberMusoGreeting(morning: String, afternoon: String, evening: String): String = remember {
    when (LocalTime.now().hour) {
        in 5..11 -> morning
        in 12..17 -> afternoon
        else -> evening
    }
}
