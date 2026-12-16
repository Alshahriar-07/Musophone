@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)

package com.music.bitchord.ui.theme

import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.font.FontVariation
import com.music.bitchord.R

/**
 * Bricolage Grotesque (variable, SIL OFL), bundled in `res/font`, the single
 * typeface of the v5.0 interface. Optical size is pinned to the display end
 * (36) so every role shares the same drawn letterforms; weight is the axis the
 * type scale varies.
 */
val BricolageGrotesque = FontFamily(
    Font(
        resId = R.font.bricolage_grotesque,
        weight = FontWeight.W400,
        variationSettings = FontVariation.Settings(
            FontVariation.weight(400),
            FontVariation.Setting("opsz", 36f),
        ),
    ),
    Font(
        resId = R.font.bricolage_grotesque,
        weight = FontWeight.W500,
        variationSettings = FontVariation.Settings(
            FontVariation.weight(500),
            FontVariation.Setting("opsz", 36f),
        ),
    ),
    Font(
        resId = R.font.bricolage_grotesque,
        weight = FontWeight.W600,
        variationSettings = FontVariation.Settings(
            FontVariation.weight(600),
            FontVariation.Setting("opsz", 36f),
        ),
    ),
    Font(
        resId = R.font.bricolage_grotesque,
        weight = FontWeight.W700,
        variationSettings = FontVariation.Settings(
            FontVariation.weight(700),
            FontVariation.Setting("opsz", 36f),
        ),
    ),
    Font(
        resId = R.font.bricolage_grotesque,
        weight = FontWeight.W800,
        variationSettings = FontVariation.Settings(
            FontVariation.weight(800),
            FontVariation.Setting("opsz", 36f),
        ),
    ),
)
