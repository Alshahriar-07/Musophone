package com.music.bitchord.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.music.bitchord.R
import com.music.bitchord.data.model.Account
import com.music.bitchord.data.model.Song
import com.music.bitchord.data.model.UiState
import com.music.bitchord.data.model.artworkAt
import com.music.bitchord.data.model.ROW_ART_PX
import com.music.bitchord.data.stats.ListeningStats
import com.music.bitchord.data.stats.ReplayPeriod
import com.music.bitchord.data.stats.ReplaySummary
import com.music.bitchord.ui.components.MusoAvatar
import com.music.bitchord.ui.components.MusoEmptyState
import com.music.bitchord.ui.components.MusoLoadingState
import com.music.bitchord.ui.components.MusoV5
import com.music.bitchord.ui.components.MusoV5ListRow
import com.music.bitchord.ui.components.MusoV5SectionTitle
import com.music.bitchord.ui.components.PillSegmentedControl
import com.music.bitchord.ui.components.musoV5ChipStyle
import com.music.bitchord.ui.components.musoV5HeroStyle
import com.music.bitchord.ui.components.musoV5MetaStyle
import com.music.bitchord.ui.components.musoV5ProfileNameStyle
import com.music.bitchord.ui.components.musoV5SectionStyle
import com.music.bitchord.ui.icons.MusoIcons
import java.util.Locale

/**
 * The listener's own page, v5.0: identity, a real listening total from
 * [ListeningStats], the songs/artists/albums counts, the listening-rhythm bars
 * and the server's recently played rows. Nothing here is a demo statistic.
 */
@Composable
fun ProfileScreen(
    account: Account?,
    signedIn: Boolean,
    history: UiState<List<Song>>,
    onSignIn: () -> Unit,
    onLoadHistory: () -> Unit,
    onAppSettings: () -> Unit,
    onAccountSettings: () -> Unit,
    onSongClick: (Song) -> Unit,
    contentPadding: PaddingValues,
    modifier: Modifier = Modifier,
) {
    var period by rememberSaveable { mutableStateOf(ReplayPeriod.ALL_TIME) }
    var summary by remember { mutableStateOf<ReplaySummary?>(null) }
    var loading by remember { mutableStateOf(true) }

    LaunchedEffect(period) {
        loading = true
        summary = runCatching { ListeningStats.summary(period) }.getOrNull()
        loading = false
    }
    LaunchedEffect(signedIn) {
        if (signedIn && history !is UiState.Success) onLoadHistory()
    }

    val periods = ReplayPeriod.entries
    val selectedPeriod = periods.indexOf(period).coerceAtLeast(0)

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = contentPadding,
    ) {
        item(key = "profile:header") {
            ProfileHeader(
                account = account,
                signedIn = signedIn,
                onAppSettings = onAppSettings,
            )
        }

        item(key = "profile:period") {
            PillSegmentedControl(
                options = listOf("Week", "Month", "Year", "All time"),
                selectedIndex = selectedPeriod,
                onSelect = { index -> periods.getOrNull(index)?.let { period = it } },
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(start = MusoV5.Gutter, end = MusoV5.Gutter, top = 4.dp, bottom = 20.dp),
            )
        }

        if (!signedIn) {
            item(key = "profile:signin") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = MusoV5.Gutter, vertical = 8.dp)
                        .clip(MusoV5.CardShape)
                        .background(MusoV5.Surface)
                        .clickable(onClick = onSignIn)
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.profile_sign_in_title),
                            style = MaterialTheme.typography.titleMedium,
                            color = MusoV5.TextPrimary,
                        )
                        Text(
                            text = stringResource(R.string.profile_sign_in_body),
                            style = musoV5MetaStyle(),
                            color = MusoV5.TextSecondary,
                        )
                    }
                }
            }
        }

        when {
            loading -> item(key = "profile:loading") {
                MusoLoadingState()
            }

            summary == null || summary?.isEmpty == true -> item(key = "profile:empty") {
                MusoEmptyState(
                    icon = MusoIcons.Equalizer,
                    title = stringResource(R.string.profile_empty_title),
                    body = stringResource(R.string.profile_empty_body),
                )
            }

            else -> {
                val stats = summary ?: return@LazyColumn

                item(key = "profile:stats") {
                    Column(
                        modifier = Modifier.padding(horizontal = MusoV5.Gutter),
                    ) {
                        Text(
                            text = formatListeningTime(stats.totalMs),
                            style = musoV5HeroStyle(),
                            color = MusoV5.TextPrimary,
                            maxLines = 1,
                        )
                        Text(
                            text = "${stringResource(R.string.profile_listened)} ${
                                stringResource(R.string.profile_plays, stats.totalPlays)
                            }",
                            style = musoV5MetaStyle(),
                            color = MusoV5.TextSecondary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Spacer(Modifier.height(20.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                            ProfileStat(
                                value = stats.distinctSongs.toString(),
                                label = stringResource(R.string.profile_songs),
                            )
                            ProfileStat(
                                value = stats.distinctArtists.toString(),
                                label = stringResource(R.string.profile_artists),
                            )
                            ProfileStat(
                                value = stats.distinctAlbums.toString(),
                                label = stringResource(R.string.profile_albums),
                            )
                        }
                    }
                }

                if (stats.hourOfDay.any { it > 0 }) {
                    item(key = "profile:activity") {
                        ListeningActivity(
                            hours = stats.hourOfDay,
                            peak = stats.peakHour,
                        )
                    }
                }

                if (history is UiState.Success && history.data.isNotEmpty()) {
                    item(key = "profile:recent-heading") {
                        MusoV5SectionTitle(
                            title = stringResource(R.string.profile_recently_played),
                            modifier = Modifier
                                .padding(start = MusoV5.Gutter, end = MusoV5.Gutter)
                                .padding(top = 28.dp, bottom = 6.dp),
                        )
                    }
                    val recent = history.data.distinctBy { it.videoId }.take(5)
                    recent.forEach { song ->
                        item(key = "profile:recent:${song.videoId}") {
                            MusoV5ListRow(
                                title = song.title,
                                subtitle = song.artist,
                                artworkUrl = song.thumbnailUrl?.artworkAt(ROW_ART_PX),
                                onClick = { onSongClick(song) },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(64.dp)
                                    .padding(horizontal = MusoV5.Gutter),
                            )
                        }
                    }
                }
            }
        }

        item(key = "profile:account-settings") {
            MusoV5ListRow(
                title = stringResource(R.string.profile_account_settings),
                subtitle = null,
                icon = MusoIcons.Settings,
                onClick = onAccountSettings,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(64.dp)
                    .padding(horizontal = MusoV5.Gutter)
                    .padding(top = 16.dp, bottom = 24.dp),
            )
        }
    }
}

@Composable
private fun ProfileHeader(
    account: Account?,
    signedIn: Boolean,
    onAppSettings: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = MusoV5.Gutter)
            .padding(top = 12.dp, bottom = 16.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            MusoAvatar(
                name = account?.name,
                imageUrl = account?.thumbnailUrl?.takeIf { signedIn },
                size = 68.dp,
            )
            Spacer(Modifier.weight(1f))
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .clickable(onClick = onAppSettings),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = MusoIcons.Settings,
                    contentDescription = stringResource(R.string.settings),
                    tint = MusoV5.TextSecondary,
                    modifier = Modifier.size(22.dp),
                )
            }
        }
        Spacer(Modifier.height(14.dp))
        Text(
            text = account?.name?.takeIf { signedIn } ?: stringResource(R.string.profile_guest),
            style = musoV5ProfileNameStyle(),
            color = MusoV5.TextPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Text(
            text = account?.email?.takeIf { signedIn && it.isNotBlank() }
                ?: stringResource(if (signedIn) R.string.signed_in else R.string.not_signed_in),
            style = musoV5MetaStyle(),
            color = MusoV5.TextSecondary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Text(
            text = "${stringResource(R.string.profile_local_stats)}, ${stringResource(R.string.profile_private)}",
            style = musoV5MetaStyle(),
            color = MusoV5.TextSecondary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun ProfileStat(
    value: String,
    label: String,
    modifier: Modifier = Modifier,
) {
    Column(modifier) {
        Text(
            text = value,
            style = MaterialTheme.typography.titleLarge.copy(
                fontSize = 17.sp,
                fontWeight = FontWeight.W600,
            ),
            color = MusoV5.TextPrimary,
            maxLines = 1,
        )
        Text(
            text = label,
            style = musoV5MetaStyle(),
            color = MusoV5.TextSecondary,
            maxLines = 1,
        )
    }
}

@Composable
private fun ListeningActivity(
    hours: List<Long>,
    peak: Int?,
) {
    val max = (hours.maxOrNull() ?: 0L).coerceAtLeast(1L)
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(start = MusoV5.Gutter, end = MusoV5.Gutter)
            .padding(top = 28.dp),
    ) {
        MusoV5SectionTitle(title = stringResource(R.string.profile_activity))
        val peakSubtitle = peak?.let { stringResource(R.string.profile_peak_hour, hourLabel(it)) }
            ?: stringResource(R.string.profile_activity_body)
        Text(
            text = peakSubtitle,
            style = musoV5MetaStyle(),
            color = MusoV5.TextSecondary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Spacer(Modifier.height(14.dp))
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(72.dp)
                .drawBehind {
                    if (hours.isEmpty()) return@drawBehind
                    val gap = 3.dp.toPx()
                    val width = ((size.width - gap * (hours.size - 1)) / hours.size).coerceAtLeast(1f)
                    val range = size.height
                    val radius = CornerRadius(4.dp.toPx())
                    hours.forEachIndexed { index, ms ->
                        val target = (ms.toFloat() / max.toFloat()).coerceIn(0.05f, 1f)
                        val height = (range * target).coerceAtLeast(3.dp.toPx())
                        drawRoundRect(
                            color = if (index == peak) {
                                MusoV5.Accent
                            } else {
                                MusoV5.TextMuted.copy(alpha = 0.28f + target * 0.34f)
                            },
                            topLeft = Offset(index * (width + gap), size.height - height),
                            size = Size(width, height),
                            cornerRadius = radius,
                        )
                    }
                },
        ) {}
        Spacer(Modifier.height(8.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            listOf("12a", "6a", "12p", "6p").forEach { label ->
                Text(
                    text = label,
                    style = musoV5MetaStyle().copy(fontSize = 12.sp),
                    color = MusoV5.TextMuted,
                )
            }
        }
    }
}

private fun formatListeningTime(ms: Long): String {
    val minutes = ms / 60_000
    return when {
        minutes >= 60 -> {
            val hours = minutes / 60
            val rest = minutes % 60
            if (rest == 0L) "${hours}h" else "${hours}h ${rest}m"
        }
        minutes > 0 -> "${minutes}m"
        else -> "0m"
    }
}

private fun hourLabel(hour: Int): String {
    val normalized = ((hour % 24) + 24) % 24
    val suffix = if (normalized < 12) "AM" else "PM"
    val display = when (val h = normalized % 12) {
        0 -> 12
        else -> h
    }
    return String.format(Locale.ROOT, "%d %s", display, suffix)
}
