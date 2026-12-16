package com.music.bitchord.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.music.bitchord.R
import com.music.bitchord.data.model.Account
import com.music.bitchord.ui.theme.stableStatusBarInsets

/**
 * The v5.0 root header on every root screen: the M mark and lowercase
 * `musophone` wordmark on the left, the avatar button on the right. The avatar
 * opens the drawer; there is no hamburger.
 */
@Composable
fun RootTabHeader(
    account: Account?,
    onMenu: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val openMenu = stringResource(R.string.drawer_open)
    Row(
        modifier = modifier
            .fillMaxWidth()
            .background(MusoV5.Bg)
            .windowInsetsPadding(stableStatusBarInsets())
            .height(56.dp)
            .padding(horizontal = 20.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MMatchMark()
        Spacer(Modifier.width(9.dp))
        Text(
            text = "musophone",
            style = androidx.compose.material3.MaterialTheme.typography.titleMedium.copy(
                fontSize = 18.sp,
                fontWeight = FontWeight.W600,
                letterSpacing = (-0.4).sp,
            ),
            color = MusoV5.TextPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
        val interaction = remember { MutableInteractionSource() }
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .clickable(
                    interactionSource = interaction,
                    indication = null,
                    onClick = onMenu,
                )
                .semantics {
                    contentDescription = openMenu
                    role = Role.Button
                },
            contentAlignment = Alignment.Center,
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(MusoV5.SurfaceRaised),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = initialsOf(account?.name),
                    style = androidx.compose.material3.MaterialTheme.typography.labelLarge.copy(
                        fontSize = 14.sp,
                        fontWeight = FontWeight.W600,
                    ),
                    color = Color(0xFFDCE6F0),
                    maxLines = 1,
                )
            }
        }
    }
}

/** The rounded-square accent tile with the black M mark. */
@Composable
private fun MMatchMark(modifier: Modifier = Modifier) {
    Canvas(modifier.size(30.dp)) {
        val w = size.width
        val h = size.height
        drawRoundRect(
            color = MusoV5.Accent,
            topLeft = Offset(w * 1f / 30f, h * 1f / 30f),
            size = Size(w * 28f / 30f, h * 28f / 30f),
            cornerRadius = CornerRadius(w * 9f / 30f, h * 9f / 30f),
        )
        val path = Path().apply {
            moveTo(w * 7.5f / 30f, h * 21f / 30f)
            lineTo(w * 7.5f / 30f, h * 9.5f / 30f)
            lineTo(w * 15f / 30f, h * 17.5f / 30f)
            lineTo(w * 22.5f / 30f, h * 9.5f / 30f)
            lineTo(w * 22.5f / 30f, h * 21f / 30f)
        }
        drawPath(
            path = path,
            color = MusoV5.OnAccent,
            style = Stroke(
                width = 2.6.dp.toPx(),
                cap = StrokeCap.Round,
                join = StrokeJoin.Round,
            ),
        )
    }
}

private fun initialsOf(name: String?): String {
    val parts = name?.trim()?.split(Regex("\\s+"))?.filter { it.isNotBlank() }.orEmpty()
    if (parts.isEmpty()) return "M"
    return parts.take(2).joinToString("") { it.first().uppercase() }
}
