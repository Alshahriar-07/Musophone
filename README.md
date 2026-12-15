<div align="center">

<img src="MusoPhoneIcon.png" alt="MusoPhone app icon" width="168" />

<h1>MusoPhone</h1>

<p><b>An independent, premium Android music player.</b><br/>
True-black AMOLED design · hi-res audio · word-synced lyrics</p>

<p><b>Built by <a href="mailto:eagoxstudio@gmail.com">EAGOX STUDIO TEAM</a></b></p>

[![Latest release](https://img.shields.io/github/v/release/Alshahriar-07/Musophone?style=for-the-badge&labelColor=0d1117&color=8b5cf6)](https://github.com/Alshahriar-07/Musophone/releases)
[![Downloads](https://img.shields.io/github/downloads/Alshahriar-07/Musophone/total?style=for-the-badge&labelColor=0d1117&color=8b5cf6)](https://github.com/Alshahriar-07/Musophone/releases)
[![License](https://img.shields.io/github/license/Alshahriar-07/Musophone?style=for-the-badge&labelColor=0d1117&color=8b5cf6)](LICENSE)

[![Platform](https://img.shields.io/badge/Android-8.0%2B-3ddc84?style=for-the-badge&labelColor=0d1117&logo=android&logoColor=white)](https://developer.android.com)
[![Kotlin](https://img.shields.io/badge/Kotlin-2.3-7f52ff?style=for-the-badge&labelColor=0d1117&logo=kotlin&logoColor=white)](https://kotlinlang.org)
[![Material 3](https://img.shields.io/badge/Material%203-Compose-6750a4?style=for-the-badge&labelColor=0d1117)](https://m3.material.io)
[![Website](https://img.shields.io/badge/Website-musophone.vercel.app-0d1117?style=for-the-badge&logo=vercel&logoColor=white)](https://musophone.vercel.app)

<br/>

[**Download**](#download) &nbsp;·&nbsp; [**What's new**](#whats-new) &nbsp;·&nbsp; [**Features**](#features) &nbsp;·&nbsp; [**Contributing**](#contributing) &nbsp;·&nbsp; [**Disclaimer**](#disclaimer)

</div>

> [!IMPORTANT]
> MusoPhone is not affiliated with, endorsed by, or connected to YouTube or Google in any way. Use it at your own discretion.

<div align="center">
<img src="MusoPhoneBanner.png" alt="MusoPhone banner" width="100%" />
</div>

---

<div align="center">

<h2><a id="whats-new"></a>What's new in 4.3</h2>

<p><sub>Version code <b>57</b> · 9 December 2026 · <a href="CHANGELOG.md">full change record</a></sub></p>

| | Change |
| :-- | :-- |
| **One design foundation** | `MusoV43`: a fixed dark palette, one type ramp (22 sp page titles, 18 sp sections, 14/12 sp rows), the 2/4/8/12/16/20/24/32 spacing scale, one radius ladder and a 48 dp minimum touch target. |
| **One shared shell** | A 56 dp header on the root tabs, an opaque bottom navigation with a hairline instead of a see-through scrim, and a neutral 64 dp mini player with a 2 dp progress line. |
| **Cleaner pages** | Your Library and Explore open with their titles below the header, so the app mark can no longer sit on top of them; Home keeps its greeting; Profile's controls are 48 dp targets. |
| **Fixed dark** | The Appearance theme selector is gone and the interface is fixed dark. An existing light/system preference is ignored, not deleted, so a rollback build still finds it. |
| **Updates tell the truth** | “Last successful check” only moves when GitHub actually answers. A failure shows a clear error and retry, and never claims a completed check. |
| **Smaller fixes** | Missing artwork now falls back to a neutral sleeve with a music glyph, and the launch introduction is a short fade-and-scale veil over an app that has already started. |

<p><sub>The player page itself — layout, artwork, lyrics, queue and controls — is deliberately unchanged, as are playback, downloads, accounts, settings and the GitHub updater.</sub></p>

</div>

---

<div align="center">

<h2><a id="features"></a>Features</h2>

</div>

<table>
  <tr>
    <td width="50%" valign="top">

<h3>Playback</h3>

- **Search, browse and play** anything available on YouTube Music.
- **Hi-Res lossless audio** — FLAC/ALAC from a configured module source, with YouTube Music as fallback.
- **Gapless playback with true crossfade**, adjustable 0–12s.
- **Automix [Beta]** — DJ-style transitions with beat-matching and tempo-stretching.
- **Offline downloads** — save tracks with embedded metadata.
- **Local music library** integration.
- **Background playback** via a proper foreground media session.
- **Apple-like lyrics animation** — credit to [binimum](https://github.com/binimum/am-lyrics).

    </td>
    <td width="50%" valign="top">

<h3>Experience</h3>

- **Animated album canvas** — motion artwork on the now-playing screen.
- **Word-synced lyrics** — word/syllable-level highlighting from multiple sources.
- **Lyrics providers** — credit to [lrc.red](https://lrc.red), [BiniLyrics](https://github.com/binimum), [BetterLyrics](https://github.com/better-lyrics/better-lyrics), [PaxSenix](https://lyrics.paxsenix.org), [LyricsPlus](https://github.com/ibratabian17/YouLyPlus), [SimpMusic](https://github.com/maxrave-dev/SimpMusic), [Unison](https://unison.boidu.dev), [Megalobiz](https://www.megalobiz.com), [KuGou](https://www.kugou.com), [LRCLIB](https://lrclib.net), [Musixmatch](https://www.musixmatch.com) and [Genius](https://genius.com).
- **Dynamic, artwork-driven theming** — Material palette extracted from album art.
- **Premium AMOLED UI** — true-black backdrop, refined charcoal surfaces, compact editorial page headers, artwork-first layouts, one coherent icon and motion language, Material 3 theming with eight accent palettes.

    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">

<h3>Connectivity & Accounts</h3>

- **Sign in with your Google account** for personalized content.
- **Spotify integration** — connect your account to play your playlists and Liked Songs.
- **Discord Rich Presence** — in-app login, live track/artist/album and progress.
- **Scrobbling** to Last.fm and ListenBrainz.
- **Pluggable sources** — add, edit, test and health-check module sources.

    </td>
    <td width="50%" valign="top">

<h3>Controls & Tweaks</h3>

- **Per-network audio quality** — separate quality ceilings for Wi-Fi and mobile data.
- **Playback speed control** (0.5×–2.0×) and **skip silence**.
- **Sleep timer** — fixed presets or "stop after this track".
- **System equalizer** integration.
- **Bit-perfect USB exclusive output** — sends lossless tracks to a USB DAC unchanged, at each track's own rate and bit depth. Thanks to [Mornye](https://github.com/mornyeapp/Mornye) for the reference.
- **Stats for nerds** — codec, bit depth, sample rate, and more on the now-playing screen.

    </td>
  </tr>
</table>

---

<div align="center">

<h2><a id="download"></a>Download</h2>

<a href="https://github.com/Alshahriar-07/Musophone/releases" target="_blank" rel="noopener noreferrer"><img src="https://cdn.jsdelivr.net/gh/JMcrafter26/badges@main/src/assets/supported/android/cozy.svg" alt="Download for Android" height="52"/></a>

<p><sub><b>MusoPhone 3.2</b> · version code 53 · Android 8.0 (API 26) or newer · signed with the same certificate as 2.7</sub></p>

<p><sub>4.0 is cut from this source with the release process in <a href="PLAN.md">PLAN.md</a>; the last published signed build is 3.2, below.</sub></p>

</div>

Grab the latest signed APK from the [Releases](https://github.com/Alshahriar-07/Musophone/releases) page. Sideloading requires enabling "Install unknown apps" for whichever app you download it with.

| APK | Architecture | Size |
| :-- | :-- | --: |
| [`MusoPhone-v3.2.apk`](release/v3.2/MusoPhone-v3.2.apk) | universal (arm64-v8a + armeabi-v7a + x86_64) | 84.4 MB |
| [`MusoPhone-v3.2-arm64-v8a.apk`](release/v3.2/MusoPhone-v3.2-arm64-v8a.apk) | arm64-v8a | 46.9 MB |
| [`MusoPhone-v3.2-armeabi-v7a.apk`](release/v3.2/MusoPhone-v3.2-armeabi-v7a.apk) | armeabi-v7a | 40.2 MB |
| [`MusoPhone-v3.2-x86_64.apk`](release/v3.2/MusoPhone-v3.2-x86_64.apk) | x86_64 | 49.4 MB |

<sub>Sums: [`SHA256SUMS.txt`](release/v3.2/SHA256SUMS.txt) · build details: [`build-info.txt`](release/v3.2/build-info.txt) · notes: [`RELEASE_NOTES.md`](release/v3.2/RELEASE_NOTES.md) · history: [`CHANGELOG.md`](CHANGELOG.md)</sub>

Project website: <https://musophone.vercel.app>

---

<div align="center">

<h2><a id="contributing"></a>Contributing</h2>

We welcome contributions to MusoPhone. Please review the [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before submitting a pull request.

[**Contributing Guide**](CONTRIBUTING.md) &nbsp;·&nbsp; [**Code of Conduct**](CODE_OF_CONDUCT.md) &nbsp;·&nbsp; [**Maintainers**](MAINTAINERS.md) &nbsp;·&nbsp; [**Additional Docs**](ADDITIONAL.md)

<h3>Thanks to all contributors ❤</h3>

**Designed and developed by [EAGOX STUDIO TEAM](mailto:eagoxstudio@gmail.com).**

<sub>Complete credits in [`Credit.md`](Credit.md).</sub>

</div>

---

<div align="center">

<h2><a id="disclaimer"></a>Disclaimer & Legal Notice</h2>

</div>

MusoPhone is an independent, community-driven third-party audio player and client. It is **not** associated with Google LLC, YouTube Music, Deezer, Telegram, or any of their parent companies.

- **No media hosting** — MusoPhone does not host, upload, or store copyrighted music files. It operates strictly as an interface to scan local device storage or stream media directly from public, public-facing, or user-authenticated APIs.
- **Fair use & API usage** — this software is created solely for personal research, educational, and fair-use purposes. The user is entirely responsible for ensuring their usage aligns with their local copyright laws and YouTube Terms of Service.
- **No ad-blocking guarantee** — while MusoPhone focuses on providing a clean listening environment, it does not guarantee permanent bypasses or modifications to commercial third-party platform conditions.
- **Copyleft** — MusoPhone is free software under the GPLv3. The license does not let anyone forbid others from selling or redistributing copies, but any distribution must come with the Corresponding Source under the same license.

---

<div align="center">

<h2><a id="license"></a>License</h2>

This project is licensed under the **GNU General Public License v3.0 (GPLv3)**. See the [LICENSE](LICENSE) file for details.

<sub>© EAGOX STUDIO TEAM · MusoPhone is an independent project.</sub>

</div>
