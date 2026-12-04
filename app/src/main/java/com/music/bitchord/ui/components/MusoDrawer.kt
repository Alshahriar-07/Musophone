package com.music.bitchord.ui.components

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.music.bitchord.R
import com.music.bitchord.data.model.Account
import com.music.bitchord.data.settings.AppSettings
import com.music.bitchord.ui.icons.MusoIcons
import kotlinx.coroutines.launch

/**
 * How wide the panel is allowed to get. On a phone it takes [DRAWER_FRACTION]
 * of the window, which leaves the page showing at the edge (the reference the
 * drawer is modelled on does the same, and it is what makes the gesture
 * discoverable); on a tablet it stops at this width instead of reading as a
 * second page.
 */
private val DRAWER_MAX_WIDTH = 320.dp

/** The share of the window the panel takes when that is narrower than the cap. */
private const val DRAWER_FRACTION = 0.86f

/** How dark the page goes behind an open drawer. */
private const val SCRIM_ALPHA = 0.62f

/**
 * The navigation drawer: the listener, their other accounts, and every place
 * the app keeps that is not one of the bottom bar's destinations.
 *
 * v4.2 keeps v4.1's portrait card — it is both who is listening and the way to
 * their page — and organises the rows under it into four headings: MAIN, YOUR
 * MUSIC, YOUR ACTIVITY and ACCOUNT. Everything a listener needs that is not a
 * bottom-bar destination now lives in exactly one of them, including the three
 * things v4.2 moved off Profile: Open Replay, History and Switch account.
 *
 * The identity chips v4.1 drew under the card are gone: Switch account in the
 * ACCOUNT group opens the same selector (which is where adding a channel lives),
 * so the drawer no longer offered two ways to do one thing.
 *
 * Every row here opens something the app already had. Nothing was invented to
 * fill the column: there is no messaging, no social feed and no update inbox in
 * MusoPhone, so the drawer offers the pages that exist — the library, mixes,
 * downloads, parties, stats, Replay, history, settings — and share for inviting
 * somebody.
 *
 * The animation is driven by [Animatable] rather than by a transition so the
 * drag and the open/close move the same single value; the whole panel and its
 * scrim therefore always agree, and a drag picked up mid-close starts from
 * where the panel visibly is.
 */
@Composable
fun MusoDrawerHost(
    open: Boolean,
    onDismiss: () -> Unit,
    account: Account?,
    signedIn: Boolean,
    onViewProfile: () -> Unit,
    onSignIn: () -> Unit,
    onSwitchAccount: () -> Unit,
    onLibrary: () -> Unit,
    onListeningStats: () -> Unit,
    onOpenReplay: () -> Unit,
    onHistory: () -> Unit,
    onDownloads: () -> Unit,
    onMixes: () -> Unit,
    onListenTogether: () -> Unit,
    onSettings: () -> Unit,
    onInviteFriends: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val progress = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val reduceAnimation by AppSettings.reduceAnimation.collectAsStateWithLifecycle()
    // Reduce animation keeps the drawer itself and drops its travel: the panel
    // arrives and leaves in a frame, which is exactly what the setting offers.
    val spec: AnimationSpec<Float> =
        if (reduceAnimation) tween(0) else tween(280, easing = FastOutSlowInEasing)

    LaunchedEffect(open) { progress.animateTo(if (open) 1f else 0f, spec) }

    // Out of the composition entirely once it is shut and settled: an unopened
    // drawer should cost the page nothing, not sit there at zero translation.
    if (!open && progress.value <= 0f) return

    // The reference closes on back before the page underneath can act on it.
    BackHandler(enabled = open) { onDismiss() }

    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val panelWidth = min(maxWidth * DRAWER_FRACTION, DRAWER_MAX_WIDTH)
        val panelWidthPx = with(LocalDensity.current) { panelWidth.toPx() }
        // One interaction source for the scrim: no ripple on a full-screen
        // dim, and no touch handling while the drawer is on its way out.
        val scrimSource = remember { MutableInteractionSource() }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = SCRIM_ALPHA * progress.value))
                .then(
                    if (open) {
                        Modifier.clickable(
                            interactionSource = scrimSource,
                            indication = null,
                            onClick = onDismiss,
                        )
                    } else {
                        Modifier
                    },
                ),
        )

        val dragState = rememberDraggableState { delta ->
            scope.launch {
                progress.snapTo((progress.value + delta / panelWidthPx).coerceIn(0f, 1f))
            }
        }

        Column(
            modifier = Modifier
                .align(Alignment.CenterStart)
                .width(panelWidth)
                .fillMaxHeight()
                // Off-screen to the left at rest, flush at open. The panel is
                // the thing that moves; the page behind it only dims.
                .graphicsLayer { translationX = -panelWidthPx * (1f - progress.value) }
                .background(
                    Brush.verticalGradient(
                        listOf(
                            MaterialTheme.colorScheme.surface,
                            MaterialTheme.colorScheme.background,
                        ),
                    ),
                )
                .border(
                    width = 0.7.dp,
                    color = MaterialTheme.colorScheme.outline.copy(alpha = 0.18f),
                )
                .draggable(
                    state = dragState,
                    orientation = Orientation.Horizontal,
                    onDragStopped = { velocity ->
                        if (progress.value < 0.65f || velocity < -900f) {
                            onDismiss()
                        } else {
                            progress.animateTo(1f, spec)
                        }
                    },
                ),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .windowInsetsPadding(
                        WindowInsets.statusBars.union(WindowInsets.navigationBars),
                    )
                    .verticalScroll(rememberScrollState())
                    .padding(start = 12.dp, end = 12.dp, bottom = 18.dp),
            ) {
                Spacer(Modifier.height(14.dp))
                DrawerProfileCard(
                    account = account,
                    signedIn = signedIn,
                    onOpen = {
                        onDismiss()
                        if (signedIn) onViewProfile() else onSignIn()
                    },
                )
                Spacer(Modifier.height(12.dp))
                // v4.2 groups the drawer into four headed columns. The groups
                // are the page's information architecture, not decoration: a
                // listener looking for their history looks under activity, and
                // the account's own doors are together at the bottom.
                DrawerGroupLabel(stringResource(R.string.drawer_group_main))
                DrawerRow(
                    icon = MusoIcons.Library,
                    label = stringResource(R.string.drawer_your_library),
                    onClick = { onDismiss(); onLibrary() },
                )

                DrawerGroupLabel(stringResource(R.string.drawer_group_your_music))
                DrawerRow(
                    icon = MusoIcons.Album,
                    label = stringResource(R.string.drawer_mixes),
                    onClick = { onDismiss(); onMixes() },
                )
                DrawerRow(
                    icon = MusoIcons.Download,
                    label = stringResource(R.string.downloads),
                    onClick = { onDismiss(); onDownloads() },
                )
                DrawerRow(
                    icon = MusoIcons.Person,
                    label = stringResource(R.string.drawer_listen_together),
                    onClick = { onDismiss(); onListenTogether() },
                )

                // The three things v4.2 took off Profile. They live here — one
                // home each — and each opens the page the app already had.
                DrawerGroupLabel(stringResource(R.string.drawer_group_your_activity))
                DrawerRow(
                    icon = MusoIcons.Equalizer,
                    label = stringResource(R.string.drawer_listening_stats),
                    onClick = { onDismiss(); onListeningStats() },
                )
                DrawerRow(
                    icon = MusoIcons.Rewind,
                    label = stringResource(R.string.profile_open_replay),
                    onClick = { onDismiss(); onOpenReplay() },
                )
                DrawerRow(
                    icon = MusoIcons.Clock,
                    label = stringResource(R.string.history),
                    onClick = { onDismiss(); onHistory() },
                )

                DrawerGroupLabel(stringResource(R.string.drawer_group_account))
                DrawerRow(
                    icon = MusoIcons.SwitchAccount,
                    label = stringResource(R.string.switch_account),
                    onClick = { onDismiss(); onSwitchAccount() },
                )
                DrawerRow(
                    icon = MusoIcons.Settings,
                    label = stringResource(R.string.drawer_settings_privacy),
                    onClick = { onDismiss(); onSettings() },
                )
                DrawerRow(
                    icon = MusoIcons.Plus,
                    label = stringResource(R.string.drawer_invite_friends),
                    onClick = { onDismiss(); onInviteFriends() },
                )
            }
        }
    }
}

/**
 * The portrait card at the top: who is listening, and the way to their page.
 *
 * The reference makes this the most substantial object in the drawer — a
 * rounded panel, larger type than anything under it, and "View profile" as the
 * only subtitle — because it is both an identity and a destination. Signed
 * out, it is the sign-in door instead, which is the same card doing the one
 * thing a signed-out listener would want from it.
 */
@Composable
private fun DrawerProfileCard(
    account: Account?,
    signedIn: Boolean,
    onOpen: () -> Unit,
) {
    val shape = RoundedCornerShape(16.dp)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.98f else 1f,
        animationSpec = tween(if (pressed) 90 else 180),
        label = "drawer-profile-press",
    )
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .musoGlassSurface(shape, depth = 0.9f)
            .clickable(
                interactionSource = interaction,
                indication = null,
                onClick = onOpen,
            )
            .padding(horizontal = 12.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MusoAvatar(
            name = account?.name,
            imageUrl = account?.thumbnailUrl,
            size = 48.dp,
        )
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                text = account?.name?.takeIf { it.isNotBlank() && signedIn }
                    ?: stringResource(
                        if (signedIn) R.string.drawer_signed_in else R.string.drawer_not_signed_in,
                    ),
                style = MaterialTheme.typography.titleLarge.copy(
                    fontSize = 19.sp,
                    fontWeight = FontWeight.W700,
                    letterSpacing = (-0.2).sp,
                ),
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = stringResource(
                    if (signedIn) R.string.drawer_view_profile else R.string.drawer_sign_in_prompt,
                ),
                style = MaterialTheme.typography.bodyMedium.copy(fontSize = 13.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        Icon(
            imageVector = MusoIcons.ChevronRight,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
            modifier = Modifier.size(18.dp),
        )
    }
}

/**
 * A heading for one of the drawer's four groups.
 *
 * Small, tracked and muted, so it names the column without competing with the
 * rows under it. A group label is the only thing in the drawer that is not a
 * destination, which is what makes the grouping legible at a glance.
 */
@Composable
private fun DrawerGroupLabel(text: String) {
    Text(
        text = text.uppercase(),
        style = MaterialTheme.typography.labelSmall.copy(
            fontSize = 10.sp,
            letterSpacing = 1.3.sp,
            fontWeight = FontWeight.W700,
        ),
        color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.72f),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
        modifier = Modifier.padding(start = 12.dp, top = 14.dp, bottom = 2.dp),
    )
}

/**
 * One destination: a bare glyph, a large label, and the whole row as the tap
 * target.
 *
 * Deliberately without a plate or a divider between rows. The reference's
 * drawer is a column of words on the panel's own surface — the glyphs line up,
 * nothing is boxed, and the eye can run down it in one pass.
 */
@Composable
private fun DrawerRow(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    Row(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .background(
                color = if (pressed) {
                    MaterialTheme.colorScheme.onSurface.copy(alpha = 0.06f)
                } else {
                    Color.Transparent
                },
                shape = RoundedCornerShape(10.dp),
            )
            .clickable(
                interactionSource = interaction,
                indication = null,
                onClick = onClick,
            )
            .padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(22.dp),
        )
        Spacer(Modifier.width(18.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.bodyLarge.copy(
                fontSize = 15.sp,
                fontWeight = FontWeight.W500,
            ),
            color = MaterialTheme.colorScheme.onSurface,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
        if (trailing != null) {
            Spacer(Modifier.width(8.dp))
            trailing()
        }
    }
}