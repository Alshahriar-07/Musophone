/**
 * Plain answers shown on the About page and mirrored in FAQPage structured
 * data, so search and answer engines read the same facts visitors see.
 */
export const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: 'What is MusoPhone?',
    answer:
      'MusoPhone is a free, independent music player for the web, Android and desktop. It brings your library, playlists, synced and translated lyrics, and lossless playback into one quiet, ad-free interface.',
  },
  {
    question: 'Is MusoPhone free to use?',
    answer:
      'Yes. MusoPhone is free and open source under the GPL-3.0 licence. There is no subscription for the player. To stream from YouTube Music, you sign in with your own YouTube Music account.',
  },
  {
    question: 'Does MusoPhone need a browser extension?',
    answer:
      'Addons and lyrics work without it. Playback, YouTube Music sign-in, Spotify and Discord need the MusoPhone browser extension, or you can use the Android app instead.',
  },
  {
    question: 'Which platforms does MusoPhone support?',
    answer:
      'MusoPhone runs in Chromium and Firefox browsers with the MusoPhone extension, on Android 8.0 and newer, and as a Windows desktop app. The Android app is distributed as a signed APK on GitHub Releases.',
  },
  {
    question: 'Does MusoPhone show synced and translated lyrics?',
    answer:
      'Yes. MusoPhone shows time-synced lyrics from multiple providers and can translate them into your language while the track plays.',
  },
  {
    question: 'Who makes MusoPhone?',
    answer:
      'MusoPhone is designed and developed by Al Shahriar Sowan at Eagox Studio. The source code is public on GitHub, and you can contact the team at eagoxstudio@gmail.com.',
  },
];
