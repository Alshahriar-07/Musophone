package com.music.bitchord.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * The page rhythm, v4.3.
 *
 * v2.6 introduced the compact opening line and the tighter section rhythm; v4.3
 * keeps it but reads every value from the [MusoV43] foundation, so a page
 * header is one 56dp row at the app's 22sp title size rather than whatever size
 * a screen felt like that release. The three callers that draw their own page
 * title — Explore, Your Library, Mixes — therefore arrive at the same geometry
 * as the shared shell, without a second header component.
 */
object MusoV26 {
    /** The page gutter, shared with [MusoV43]. */
    val Gutter: Dp = MusoV43.Gutter

    /** Room above a page's opening line, under the status bar. */
    val HeaderTop: Dp = 4.dp

    /** Room between a page's opening line and its first section. */
    val HeaderBottom: Dp = 10.dp

    /** Room between two sections of a page. */
    val SectionGap: Dp = MusoV43.SectionGap

    /** The corner of any artwork: a sleeve, a cover, a video still. */
    val CoverRadius: Dp = 16.dp

    /** The corner of a raised surface that is not artwork. */
    val CardRadius: Dp = 20.dp

    /** The corner of a large grouped surface — a settings card, a sheet panel. */
    val GroupRadius: Dp = 24.dp
}

/**
 * A page's opening line, v4.3.
 *
 * One 56dp row: an optional overline, the page name at the app's 22sp title, and
 * at most one control on the trailing edge. The row's minimum height is the
 * shared header height, so a page that keeps its title in the list starts at the
 * same line as one whose title is in the bar.
 */
@Composable
fun MusoV26Header(
    title: String,
    modifier: Modifier = Modifier,
    overline: String? = null,
    subtitle: String? = null,
    trailing: (@Composable () -> Unit)? = null,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(
                start = MusoV26.Gutter,
                end = MusoV26.Gutter,
                top = MusoV26.HeaderTop,
                bottom = MusoV26.HeaderBottom,
            ),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.heightIn(min = MusoV43.HeaderHeight),
        ) {
            Column(Modifier.weight(1f)) {
                if (!overline.isNullOrBlank()) {
                    Text(
                        text = overline.uppercase(),
                        style = musoV43EyebrowStyle(),
                        color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Spacer(Modifier.size(MusoV43.Gap2))
                }
                Text(
                    text = title,
                    style = musoV43HeaderTitleStyle(),
                    color = MaterialTheme.colorScheme.onBackground,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (trailing != null) {
                Spacer(Modifier.width(MusoV43.Gap8))
                trailing()
            }
        }
        if (!subtitle.isNullOrBlank()) {
            Spacer(Modifier.size(MusoV43.Gap4))
            Text(
                text = subtitle,
                style = musoV43SecondaryStyle(),
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.8f),
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

/**
 * A section's heading, v4.3: 18sp semibold, one quiet trailing action, and no
 * decorative rule. The 24dp section gap above and the 12dp gap below come from
 * the shared scale, so every page's sections breathe the same amount.
 */
@Composable
fun MusoV26SectionHeader(
    title: String,
    modifier: Modifier = Modifier,
    overline: String? = null,
    trailingText: String? = null,
    action: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(
                start = MusoV26.Gutter,
                end = MusoV26.Gutter,
                top = MusoV26.SectionGap,
                bottom = MusoV43.TitleGap,
            ),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            if (!overline.isNullOrBlank()) {
                Text(
                    text = overline.uppercase(),
                    style = musoV43EyebrowStyle(),
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.62f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Text(
                text = title,
                style = musoV43SectionTitleStyle(),
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        if (!trailingText.isNullOrBlank()) {
            Text(
                text = trailingText,
                style = musoV43SecondaryStyle(),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
            )
        }
        if (action != null && onAction != null) {
            Spacer(Modifier.width(MusoV43.Gap8))
            Text(
                text = action,
                style = musoV43CardTitleStyle(),
                color = MaterialTheme.colorScheme.primary,
                maxLines = 1,
                modifier = Modifier
                    .clip(CircleShape)
                    .clickable(onClick = onAction)
                    .padding(horizontal = MusoV43.Gap12, vertical = MusoV43.Gap12),
            )
        }
    }
}

/**
 * One figure from a listener's own history: the number, then what it counts.
 * Small enough that four of them can sit in a row, which is what keeps the
 * profile's identity at the top of its own page.
 */
@Composable
fun MusoV26Stat(
    value: String,
    label: String,
    modifier: Modifier = Modifier,
) {
    Column(modifier) {
        Text(
            text = value,
            style = MaterialTheme.typography.titleLarge.copy(
                fontSize = 20.sp,
                fontWeight = FontWeight.SemiBold,
            ),
            color = MaterialTheme.colorScheme.onBackground,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Text(
            text = label.uppercase(),
            style = musoV43EyebrowStyle(),
            color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

/**
 * A hairline between grouped rows, inset to clear the row's glyph box.
 * The one divider style the app uses, so a settings card and a profile card
 * separate their rows the same way.
 */
@Composable
fun MusoV26RowDivider(startInset: Dp = 52.dp) {
    MusoV43Divider(startInset = startInset)
}

/** A compact chip's shape — a small rounded rectangle, not a capsule everywhere. */
val MusoV26ChipShape = RoundedCornerShape(10.dp)

/** A one-line fact row used under a compact header. */
@Composable
fun MusoV26Facts(facts: List<String>, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(MusoV43.Gap8),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        facts.forEachIndexed { _, fact ->
            Text(
                text = fact,
                style = musoV43SecondaryStyle(),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}
