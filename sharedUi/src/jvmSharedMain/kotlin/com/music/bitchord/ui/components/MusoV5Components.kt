package com.music.bitchord.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage

/**
 * v5.0 shared building blocks: the page title, the generated equalizer cover
 * and its bars, and the plain list row. Kept in one place so Home, Explore,
 * Library, Search and Profile share the same proportions.
 */

/** The 36 sp page title that sits under the root header. */
@Composable
fun MusoV5PageTitle(
    title: String,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .padding(start = MusoV5.Gutter, end = MusoV5.Gutter, top = 12.dp, bottom = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = title,
            style = musoV5TitleStyle(),
            color = MusoV5.TextPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
        if (trailing != null) trailing()
    }
}

/** One rounded equalizer bar pattern standing in for artwork that has none. */
private val DEFAULT_BAR_HEIGHTS = listOf(0.44f, 0.81f, 0.58f, 0.35f, 0.72f)

/**
 * The app's one decorative motif, v5.0: rounded vertical equalizer bars of
 * different heights. Used for generated covers, the Station hero and the
 * Explore feature tile.
 */
@Composable
fun MusoV5EqualizerBars(
    modifier: Modifier = Modifier,
    barCount: Int = 5,
    heights: List<Float> = DEFAULT_BAR_HEIGHTS,
    color: Color = Color(0xFFB9C8D8),
    barAlpha: Float = 0.72f,
) {
    Canvas(modifier) {
        if (barCount <= 0 || size.width <= 0f || size.height <= 0f) return@Canvas
        val gap = size.width * 0.10f
        val barWidth = ((size.width - gap * (barCount - 1)) / barCount).coerceAtLeast(1f)
        val radius = CornerRadius(barWidth / 2f, barWidth / 2f)
        for (i in 0 until barCount) {
            val fraction = if (heights.isEmpty()) {
                0.5f
            } else {
                heights[i % heights.size]
            }.coerceIn(0.08f, 1f)
            val h = size.height * fraction
            val x = i * (barWidth + gap)
            drawRoundRect(
                color = color.copy(alpha = barAlpha.coerceIn(0f, 1f)),
                topLeft = Offset(x, size.height - h),
                size = Size(barWidth, h),
                cornerRadius = radius,
            )
        }
    }
}

/** The generated cover: slate gradient with the equalizer motif, hue 210–224. */
@Composable
fun MusoV5GeneratedCover(
    modifier: Modifier = Modifier,
    shape: Shape = MusoV5.TileShape,
    hue: Int = 210,
) {
    val top = Color.hsl(hue.toFloat(), 0.24f, 0.20f)
    val bottom = Color.hsl(hue.toFloat(), 0.26f, 0.09f)
    Box(
        modifier = modifier
            .clip(shape)
            .background(Brush.linearGradient(listOf(top, bottom))),
    ) {
        MusoV5EqualizerBars(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .fillMaxSize()
                .padding(start = 14.dp, end = 14.dp, top = 30.dp, bottom = 14.dp),
            barCount = 5,
            color = Color(0xFFB9C8D8),
            barAlpha = 0.66f,
        )
    }
}

/**
 * Artwork with the generated equalizer cover behind it, so a missing or slow
 * image never leaves a blank hole.
 */
@Composable
fun MusoV5Cover(
    url: String?,
    modifier: Modifier = Modifier,
    shape: Shape = MusoV5.TileShape,
    hue: Int = 210,
    contentDescription: String? = null,
) {
    Box(modifier.clip(shape)) {
        MusoV5GeneratedCover(modifier = Modifier.matchParentSize(), shape = shape, hue = hue)
        if (!url.isNullOrBlank()) {
            AsyncImage(
                model = url,
                contentDescription = contentDescription,
                contentScale = ContentScale.Crop,
                modifier = Modifier.matchParentSize(),
            )
        }
    }
}

/** Standard 52 dp round tile holding an outline icon, slate surface-2. */
@Composable
fun MusoV5IconTile(
    icon: ImageVector,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    size: Dp = MusoV5.RowArt,
    shape: Shape = MusoV5.TileShape,
) {
    Box(
        modifier = modifier
            .size(size)
            .clip(shape)
            .background(MusoV5.Surface2),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = contentDescription,
            tint = MusoV5.IconTint,
            modifier = Modifier.size(22.dp),
        )
    }
}

/** One 64 dp list row: art or icon tile, title 16/600, caption 13/400. */
@Composable
fun MusoV5ListRow(
    title: String,
    subtitle: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    artworkUrl: String? = null,
    icon: ImageVector? = null,
    roundArt: Boolean = false,
    onLongPress: (() -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .then(
                if (onLongPress != null) {
                    Modifier.longPressMenuClickable(onClick = onClick, onLongClick = onLongPress)
                        .contextClick(onLongPress)
                } else {
                    Modifier.clickable(onClick = onClick)
                },
            ),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        when {
            icon != null -> MusoV5IconTile(icon = icon, contentDescription = null)
            else -> MusoV5Cover(
                url = artworkUrl,
                modifier = Modifier.size(MusoV5.RowArt),
                shape = if (roundArt) CircleShape else MusoV5.TileShape,
            )
        }
        Spacer(Modifier.width(14.dp))
        androidx.compose.foundation.layout.Column(Modifier.weight(1f)) {
            Text(
                text = title,
                style = musoV5CardTitleStyle(),
                color = MusoV5.TextPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = musoV5MetaStyle(),
                    color = MusoV5.TextSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (trailing != null) {
            Spacer(Modifier.width(8.dp))
            trailing()
        }
    }
}

/** The 14 sp section heading with one quiet action on the right. */
@Composable
fun MusoV5SectionTitle(
    title: String,
    modifier: Modifier = Modifier,
    action: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = title,
            style = musoV5SectionStyle(),
            color = MusoV5.TextPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
        if (action != null && onAction != null) {
            Text(
                text = action,
                style = musoV5ChipStyle(),
                color = MusoV5.TextSecondary,
                maxLines = 1,
                modifier = Modifier
                    .clip(CircleShape)
                    .clickable(onClick = onAction)
                    .padding(horizontal = 4.dp, vertical = 8.dp),
            )
        }
    }
}
