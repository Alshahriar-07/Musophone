package com.music.bitchord.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import com.music.bitchord.R
import com.music.bitchord.data.model.Account
import com.music.bitchord.ui.theme.stableStatusBarInsets

/**
 * The v5 root header on every root screen: the official MusoPhone mark and
 * lowercase `musophone` wordmark on the left, the profile avatar on the right.
 *
 * v5.1: the branding area is its own control and toggles the navigation drawer;
 * the avatar is a separate control that opens the Profile page and never
 * touches the drawer.
 */
@Composable
fun RootTabHeader(
    account: Account?,
    menuOpen: Boolean,
    onToggleMenu: () -> Unit,
    onProfileClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val menuDescription = stringResource(
        if (menuOpen) R.string.drawer_close else R.string.drawer_open,
    )
    Row(
        modifier = modifier
            .fillMaxWidth()
            .background(MusoV5.Bg)
            .windowInsetsPadding(stableStatusBarInsets())
            .height(56.dp)
            .padding(horizontal = 20.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        BrandButton(
            description = menuDescription,
            onClick = onToggleMenu,
            modifier = Modifier.weight(1f),
        )
        Spacer(Modifier.width(8.dp))
        ProfileAvatarButton(
            account = account,
            onClick = onProfileClick,
        )
    }
}

/**
 * The logo and wordmark as one tap target that toggles the drawer. The logo is
 * the real bundled MusoPhone icon, drawn square with its own proportions.
 */
@Composable
private fun BrandButton(
    description: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.94f else 1f,
        animationSpec = tween(90),
        label = "rootBrandPress",
    )
    Row(
        modifier = modifier
            .height(44.dp)
            .clip(RoundedCornerShape(12.dp))
            .clickable(
                interactionSource = interaction,
                indication = null,
                onClick = onClick,
            )
            .semantics {
                contentDescription = description
                role = Role.Button
            },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .size(32.dp)
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .clip(RoundedCornerShape(9.dp)),
        ) {
            Image(
                painter = painterResource(R.drawable.musophone_icon),
                contentDescription = null,
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxSize(),
            )
        }
        Spacer(Modifier.width(9.dp))
        Text(
            text = "musophone",
            style = MaterialTheme.typography.titleMedium.copy(
                fontSize = 18.sp,
                fontWeight = FontWeight.W600,
                letterSpacing = (-0.4).sp,
            ),
            color = MusoV5.TextPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

/**
 * The profile avatar: the account's real photo when available, and a premium
 * two-letter initials fallback otherwise. The photo is drawn over the fallback,
 * so a failed load degrades to the same initials instead of an empty circle.
 */
@Composable
private fun ProfileAvatarButton(
    account: Account?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.92f else 1f,
        animationSpec = tween(90),
        label = "rootAvatarPress",
    )
    val profileDescription = stringResource(R.string.profile_title)
    val shape = CircleShape
    Box(
        modifier = modifier
            .size(44.dp)
            .clickable(
                interactionSource = interaction,
                indication = null,
                onClick = onClick,
            )
            .semantics {
                contentDescription = profileDescription
                role = Role.Button
            },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .size(38.dp)
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .clip(shape)
                .background(
                    Brush.linearGradient(
                        listOf(
                            Color(0xFF2A3038),
                            Color(0xFF171B20),
                        ),
                    ),
                )
                .border(
                    width = 1.dp,
                    color = MusoV5.Accent.copy(alpha = 0.22f),
                    shape = shape,
                ),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = initialsOf(account?.name),
                style = MaterialTheme.typography.labelLarge.copy(
                    fontSize = 13.sp,
                    fontWeight = FontWeight.W700,
                    letterSpacing = 0.4.sp,
                ),
                color = MusoV5.Accent,
                maxLines = 1,
            )
            val imageUrl = account?.thumbnailUrl?.takeIf { it.isNotBlank() }
            if (imageUrl != null) {
                AsyncImage(
                    model = imageUrl,
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxSize()
                        .clip(shape),
                )
            }
        }
    }
}

private fun initialsOf(name: String?): String {
    val parts = name?.trim()?.split(Regex("\\s+"))?.filter { it.isNotBlank() }.orEmpty()
    if (parts.isEmpty()) return "MP"
    if (parts.size == 1) {
        return parts.first().take(2).uppercase()
    }
    return (parts.first().first().toString() + parts.last().first().toString()).uppercase()
}
