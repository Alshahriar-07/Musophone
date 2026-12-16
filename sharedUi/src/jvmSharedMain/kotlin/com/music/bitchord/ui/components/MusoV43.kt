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
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * The v4.3 design foundation.
 *
 * v4.3 is a consolidation pass, not a new direction: the app is fixed dark, one
 * type ramp, one spacing scale, one radius ladder and one 48dp touch target,
 * and every primary screen reads them from here rather than from a local
 * constant. Nothing in this file is a second design system — [MusoV26],
 * [MusoV4] and [MusoTokens] are the same language at different vintages, and
 * where they disagree with this file this file is what a screen should now
 * follow.
 *
 * Colour note: the values below mirror the fixed dark palette the theme already
 * produces (true-black ground, graphite surfaces, a quiet neutral text ramp).
 * They are named so a page can state an intent — "this is the elevated sheet" —
 * instead of reaching for a scheme slot and hoping it means the same thing on
 * the next screen. The player's artwork-derived accent is deliberately absent:
 * purple belongs to Now Playing and to nothing else.
 */
object MusoV43 {

    // ---- Colour -------------------------------------------------------------

    /** The page's ground, v5.0: warm ink (aliases [MusoV5]). */
    val AppBackground = MusoV5.Ink

    /** Cards, grouped content. */
    val Surface = MusoV5.Surface

    /** Dialogs, menus, elevated sheets. */
    val SurfaceElevated = MusoV5.SurfaceRaised

    /** Pressed and selected controls. */
    val SurfacePressed = MusoV5.SurfacePressed

    val TextPrimary = MusoV5.TextPrimary
    val TextSecondary = MusoV5.TextSecondary
    val TextMuted = MusoV5.TextMuted

    /** Subtle separators — group dividers, the navigation bar's top edge. */
    val Divider = MusoV5.Hairline

    // ---- Spacing ------------------------------------------------------------
    // The scale is the only one a page should use: 2, 4, 8, 12, 16, 20, 24, 32.

    val Gap2: Dp = 2.dp
    val Gap4: Dp = 4.dp
    val Gap8: Dp = 8.dp
    val Gap12: Dp = 12.dp
    val Gap16: Dp = 16.dp
    val Gap20: Dp = 20.dp
    val Gap24: Dp = 24.dp
    val Gap32: Dp = 32.dp
    val Gap40: Dp = 40.dp

    /**
     * The page gutter.
     *
     * The app settled on 16dp in v2.6 and every page, row and bar has been cut
     * to it since; it is kept here as the single value so a new screen cannot
     * introduce a nineteenth gutter. Dense search and list content shares it.
     */
    val Gutter: Dp = PAGE_GUTTER

    /** Between two sections of a page. */
    val SectionGap: Dp = 32.dp

    /** Between a section title and the content it names. */
    val TitleGap: Dp = 12.dp

    // ---- Shapes -------------------------------------------------------------

    val IconButtonShape = MusoV5.IconButtonShape
    val SearchShape = MusoV5.SearchShape
    val CardShape = MusoV5.CardShape
    val FeatureShape = MusoV5.FeatureShape
    val DialogShape = MusoV5.DialogShape
    val SheetShape = MusoV5.SheetShape
    val SmallArtShape = MusoV5.SmallArtShape
    val LargeArtShape = MusoV5.LargeArtShape

    // ---- Metrics ------------------------------------------------------------

    /** A primary page's header row, excluding the status-bar inset. */
    val HeaderHeight: Dp = 56.dp

    /** The minimum hit area of anything interactive. The icon inside may be 18–24dp. */
    val TouchTarget: Dp = 48.dp

    /** The visible glyph inside a [TouchTarget]. */
    val IconSize: Dp = 22.dp

    /** The bottom navigation's container, excluding the system navigation inset. */
    val NavHeight: Dp = MusoV5.NavHeight

    /** The mini player's bar height. */
    val MiniPlayerHeight: Dp = MusoV5.MiniPlayerHeight

    /** The mini player's distance from either screen edge. */
    val MiniPlayerInset: Dp = 12.dp

    /** A standard list row. Grows with content; never shrinks below this. */
    val RowHeight: Dp = MusoV5.RowHeight

    /** The artwork inside a standard list row. */
    val RowArt: Dp = MusoV5.RowArt

    /** A filter chip. */
    val ChipHeight: Dp = 32.dp

    /** Section titles, v5.0: 19 sp semibold, −0.4 sp. */
    val HeaderHeightV5: Dp = MusoV5.HeaderHeight

    /** The thin line along the mini player's foot. */
    val ProgressThickness: Dp = 2.dp
}

// ---------------------------------------------------------------------------
// Type ramp, v4.3
// ---------------------------------------------------------------------------
// One size per role. The 22/26 question the earlier plans argued about is
// settled here: primary page titles are 22sp, a standalone large title (the
// Settings page, a Home greeting, which is content rather than a header) is
// 26sp, and nothing invents a 27sp in between.

/** Explore / Your Library / Profile: a primary page's title. 22sp semibold. */
@Composable
fun musoV43HeaderTitleStyle(): TextStyle =
    MaterialTheme.typography.headlineLarge.copy(
        fontSize = 36.sp,
        lineHeight = 38.sp,
        fontWeight = FontWeight.W700,
        letterSpacing = (-1.4).sp,
    )

/** A standalone page's title and Home's greeting. 26sp semibold. */
@Composable
fun musoV43LargeTitleStyle(): TextStyle =
    MaterialTheme.typography.headlineLarge.copy(
        fontSize = 36.sp,
        lineHeight = 38.sp,
        fontWeight = FontWeight.W700,
        letterSpacing = (-1.4).sp,
    )

/** Sources, Playlists, Top Picks. 18sp semibold. */
@Composable
fun musoV43SectionTitleStyle(): TextStyle =
    MaterialTheme.typography.titleLarge.copy(
        fontSize = 19.sp,
        lineHeight = 24.sp,
        fontWeight = FontWeight.W600,
        letterSpacing = (-0.4).sp,
    )

/** A track, artist, playlist or card title. 14sp medium. */
@Composable
fun musoV43CardTitleStyle(): TextStyle =
    MaterialTheme.typography.titleMedium.copy(
        fontSize = 16.sp,
        lineHeight = 22.sp,
        fontWeight = FontWeight.W600,
        letterSpacing = (-0.2).sp,
    )

/** Body copy and row labels. 14sp regular. */
@Composable
fun musoV43BodyStyle(): TextStyle =
    MaterialTheme.typography.bodyMedium.copy(fontSize = 14.sp)

/** Artist, subtitle and metadata. 12sp. */
@Composable
fun musoV43SecondaryStyle(): TextStyle =
    MaterialTheme.typography.bodySmall.copy(fontSize = 13.sp)

/** Group labels such as PROFILE / UPDATES. 11sp semibold. */
@Composable
fun musoV43EyebrowStyle(): TextStyle =
    MaterialTheme.typography.labelSmall.copy(
        fontSize = 11.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 1.sp,
    )

/** Bottom navigation labels. 10sp medium. */
@Composable
fun musoV43NavLabelStyle(): TextStyle =
    MaterialTheme.typography.labelSmall.copy(
        fontSize = 10.sp,
        fontWeight = FontWeight.Medium,
        letterSpacing = 0.4.sp,
    )

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

/**
 * A primary page's header, v4.3.
 *
 * One 56dp row on the page's ground: an optional leading control (the drawer's
 * handle), the title at [musoV43HeaderTitleStyle], and at most a short row of
 * trailing controls. Every control owns a 48dp hit area, so the row's height is
 * the same whether an action is a glyph or a word.
 *
 * This is the component that replaces the old floating mark over a page title:
 * the mark is the leading slot, the title is the title slot, and nothing is
 * drawn on top of either.
 */
@Composable
fun MusoV43Header(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    leading: (@Composable () -> Unit)? = null,
    actions: (@Composable () -> Unit)? = null,
) {
    Column(modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = MusoV43.HeaderHeight)
                .padding(horizontal = MusoV43.Gutter),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (leading != null) {
                leading()
                Spacer(Modifier.width(MusoV43.Gap8))
            }
            Text(
                text = title,
                style = musoV43HeaderTitleStyle(),
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f),
            )
            if (actions != null) {
                Spacer(Modifier.width(MusoV43.Gap4))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(MusoV43.Gap4),
                ) { actions() }
            }
        }
        if (!subtitle.isNullOrBlank()) {
            Text(
                text = subtitle,
                style = musoV43SecondaryStyle(),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(
                    start = MusoV43.Gutter + if (leading != null) 56.dp else 0.dp,
                    end = MusoV43.Gutter,
                    bottom = MusoV43.Gap8,
                ),
            )
        }
    }
}

/** A section heading: 18sp semibold, one quiet action. */
@Composable
fun MusoV43SectionHeader(
    title: String,
    modifier: Modifier = Modifier,
    action: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(
                start = MusoV43.Gutter,
                end = MusoV43.Gutter,
                top = MusoV43.Gap8,
                bottom = MusoV43.Gap12,
            ),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = title,
            style = musoV43SectionTitleStyle(),
            color = MaterialTheme.colorScheme.onBackground,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
        if (action != null && onAction != null) {
            Text(
                text = action,
                style = musoV43CardTitleStyle(),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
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
 * An icon-only control with the app's one hit area.
 *
 * The visible glyph is [MusoV43.IconSize]; the target is [MusoV43.TouchTarget]
 * whether or not the screen has room to draw it. A caller that wants a filled
 * or tinted control passes [background] and [tint].
 */
@Composable
fun MusoV43IconButton(
    icon: ImageVector,
    contentDescription: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    tint: Color = MaterialTheme.colorScheme.onBackground,
    enabled: Boolean = true,
    background: Color? = null,
) {
    Box(
        modifier = modifier
            .size(MusoV43.TouchTarget)
            .clip(MusoV43.IconButtonShape)
            .then(
                if (background != null) {
                    Modifier.background(background, MusoV43.IconButtonShape)
                } else {
                    Modifier
                },
            )
            .clickable(enabled = enabled, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = contentDescription,
            tint = if (enabled) tint else tint.copy(alpha = 0.38f),
            modifier = Modifier.size(MusoV43.IconSize),
        )
    }
}

/**
 * A hairline between grouped rows, inset to the text column rather than to the
 * card's edge — the one divider the app's grouped surfaces use.
 */
@Composable
fun MusoV43Divider(startInset: Dp = 0.dp) {
    Box(
        Modifier
            .fillMaxWidth()
            .padding(start = startInset)
            .heightIn(min = 0.5.dp)
            .background(MusoV43.Divider),
    )
}
