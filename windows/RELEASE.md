# MusoPhone for Windows — Engineering & Release Guide

This is the production Windows desktop app for MusoPhone. It runs the **same web player
bundle** as `web/app` on a privileged `app://musophone` origin, inside Electron, with a
native bridge that replaces the companion browser extension.

---

## 1. Why the original build was a black window

Three separate faults, all in the packaging and start-up path:

1. **The web build was never packaged.** `config/electron-builder.json` listed
   `"../web/app/dist/**/*"`. electron-builder only packs files under the app directory, so
   that pattern silently matched nothing. The shipped `app.asar` held 10 files
   (`src/`, `assets/`, `package.json`) and **no `index.html` at all**.
2. **The runtime pointed outside the app.** `main.cjs` resolved the bundle to
   `path.resolve(__dirname, '../../web/app/dist')`, which inside a package is
   `resources/web/app/dist` — a directory that never exists.
3. **Failure was swallowed.** `protocol.handle('app')` fell back to
   `net.fetch(file://…/index.html)` for the missing file. That promise rejected,
   `loadURL` failed, but `ready-to-show` had already fired, so the window appeared with
   only its `#121212` background: a black screen with no error.

A fourth, latent fault would have broken it even with the assets present: `net.fetch` on a
`file://` URL does not guarantee a JavaScript MIME type, and Chromium refuses to execute a
module script served as `text/plain`. The new handler serves every file with an explicit
content type.

### The fix

* `scripts/prepare-web.cjs` builds the web player and stages it at `windows/web-dist`,
  **inside** the app directory. `files` now packs `web-dist/**/*`. The packaged ASAR is
  ~55 MB and contains `web-dist/index.html`, all hash-named assets, `models/*.onnx` and the
  extension downloads.
* `src/app-protocol.cjs` resolves `app.isPackaged ? app.asar/web-dist : web/app/dist`,
  serves with a complete MIME table, supports `Range`/`HEAD`, applies a strict CSP, blocks
  path traversal, and falls back to `index.html` only for document navigations (so
  `/settings` deep links work).
* Every load failure now shows `src/error.html` — a styled, actionable page — instead of an
  empty window. A 20-second watchdog also shows the window rather than leaving it hidden.
* `ERR_ABORTED` on a superseded first navigation is ignored instead of being treated as a
  fatal bundle error (found by the packaged-app test).

---

## 2. Architecture

```
MusoPhone.exe
└─ main process (src/main.cjs)
   ├─ app://musophone  ← packaged web player (web-dist, built from web/app)
   │     preload.cjs: contextBridge API + the bitchord-bridge relay
   ├─ ipc.cjs — validated IPC (sender must be app://musophone)
   ├─ native-bridge.cjs — serves the extension protocol from Node
   │     ├─ native/youtube.cjs   anon + signed InnerTube, SAPISIDHASH, account menu
   │     ├─ native/lyrics.cjs    lyric/addon hosts + persisted allowlist
   │     ├─ native/spotify.cjs   sp_dc session → token → Pathfinder queries
   │     └─ native/discord.cjs   Rich Presence over the Discord IPC pipe
   ├─ updater.cjs — GitHub Releases, SHA-256 + Ed25519, resumable download
   ├─ update-window.cjs / update.html — the MusoPhone-styled update dialog
   └─ mini-player.html — always-on-top mini player (own sandboxed preload)
```

Security posture:

* `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webviewTag: false`.
* The only renderer origin is `app://musophone`; navigation away is blocked and external
  HTTP(S) links open in the default browser; `window.open` is denied.
* Every IPC handler re-checks the sender URL; the bridge only serves a fixed method table.
* All permissions are denied except fullscreen; spellcheck is off.
* `webSecurity` is disabled **only** in the main window: the web player makes its anonymous
  InnerTube/stream requests from the page (in a browser the extension's DNR rules relax CORS
  for it). With no extension in the desktop app, that is what keeps playback and search
  working; navigation, permissions and remote code are locked down separately.

---

## 3. Extension features → native implementations

| Extension capability | Native Windows implementation |
| --- | --- |
| `ping` | `native-bridge.cjs` — reports version, protocol 1 and capabilities; the web app's existing handshake finds it through the `preload.cjs` relay. |
| `yt.fetch` (BotGuard `/api/jnn`) | `native/youtube.cjs` — Node HTTPS with YouTube's headers, no CORS. |
| `yt.fetch` `auth:true` (library, history, premium) | Native sign-in window → session cookies stay in the main process → `SAPISIDHASH` + `X-Goog-AuthUser`/`PageId`; account menu and channel list parsed like the extension. |
| `yt.authState` / `selectChannel` / `setConnected` | Same shapes, persisted in `%APPDATA%/MusoPhone/yt-auth.json`, pushed to the page as bridge events. |
| `yt.stats` play reporting | Signed native GET to `s.youtube.com/api/stats/*`. |
| `lyrics.fetch` / `addon.fetch` | `native/lyrics.cjs` — Node HTTPS with the provider headers (Apple Origin/Referer, Musixmatch cookie) and a persisted host allowlist; refused hosts raise the protocol's `permission` error and can be granted from a native dialog. |
| `lyrics.permissions` / `requestPermissions` | Persisted allowlist; providers ship granted, anything else needs a click. |
| `spotify.*` | `native/spotify.cjs` — a Spotify sign-in window, `sp_dc` read from the app session, the web player's TOTP token mint and Pathfinder queries (library, playlists, liked songs, search, canvas). |
| `discord.state/connect/disconnect/setEnabled/presence` | `native/discord.cjs` — Rich Presence through the local Discord desktop client's RPC pipe. No user token, no gateway, no network. |
| Extension UI (`/extension` page) | Still present and accurate: the page detects the desktop engine and shows "MusoPhone Windows Desktop Engine Active". |

The page is unchanged apart from three small, desktop-guarded additions: the Settings
YouTube row and sidebar account button use the native sign-in when `window.musophoneDesktop`
exists, and Settings › About gains a "Check for Updates" row.

---

## 4. Automatic updates

`src/updater.cjs`, distributed from GitHub Releases.

* **Check** — `GET /repos/Alshahriar-07/Musophone/releases?per_page=30`, filtered to
  non-draft, non-prerelease releases that actually carry a Windows build (the repository
  shares releases with Android). The newest eligible version is compared with
  `app.getVersion()` using a numeric semver comparison.
* **Start-up** — checked 8 s after launch. **Manual** — Settings › About › *Check for Updates*,
  which opens the update dialog immediately.
* **Dialog** — `src/update.html`, frameless, MusoPhone palette and typography. Shows current
  and new version, release notes, a progress bar with bytes and percent, and
  *Update Now* / *Later* / *View Release Notes*.
* **Download** — into `%APPDATA%/MusoPhone/updates/<version>/`, resumable via HTTP `Range`
  after an interrupted transfer, throttled progress events, HTTPS only (loopback allowed for
  the test feed).
* **Verification** — size and **SHA-256** from `update.json` (or GitHub's own asset digest)
  must match, or the file is deleted and installation is refused. If the release manifest is
  signed, its **Ed25519** signature is verified against `assets/update-public-key.pem`; a bad
  signature refuses the update.
* **Install** — only a packaged build, only a verified file: the NSIS installer runs with
  `/S --updated`, the app quits, and user data in `%APPDATA%` is untouched.
* **Postpone** — remembered per version for 24 h; manual checks still work.
* **Duplicates** — one in-flight check and one in-flight download; the single-instance lock
  prevents a second app from updating concurrently.

### Signing updates

```bash
cd windows
node scripts/generate-update-key.cjs   # one time: private key + assets/update-public-key.pem
```

Commit the public key. Keep `update-signing-key.pem` secret; in CI put its contents in the
`MUSOPHONE_UPDATE_SIGNING_KEY` repository secret. `npm run build` signs `update.json`
automatically; `npm run update:manifest` re-signs an existing release folder.

---

## 5. Build and release

```bash
cd windows
npm ci
npm test                 # 16 unit/integration tests
npm run build            # web build → stage → NSIS + portable → release/
node scripts/verify-packaged.cjs   # inspects the real packaged app (see below)
```

Artifacts land in `windows/release/`:

| File | Purpose |
| --- | --- |
| `MusoPhone-Setup-x64.exe` | NSIS installer: install directory, Start Menu shortcut, desktop shortcut, uninstaller (`deleteAppDataOnUninstall: false`). |
| `MusoPhone-winx64.exe` | Portable executable (no install, no shortcuts). Cannot self-update. |
| `update.json` | Version, release notes, sizes and SHA-256s (signed when a key is present). |
| `build-info.txt` | Human-readable build record. |

### Branding

One icon, one logo, no exceptions:

| Asset | Source | Used by |
| --- | --- | --- |
| App icon | `assets/icon.png` (1024×1024) | App UI (`web/app/src/assets/musophone-icon.png`), About page, update dialog, window/taskbar identity |
| Windows icon | `assets/icon.ico` (16/32/48/64/128/256) | EXE resource, installer, uninstaller, header, shortcuts |
| Logo | `assets/logo.png` (2172×724) | The initial loading screen only: the web boot overlay (`web/app/public/logo.png`) and the portable splash |

`npm run icons` (`scripts/create-icon.cjs`) copies the official files into `windows/assets/`,
validates that the icon is square and the `.ico` really carries 16–256px images, and derives
`assets/logo-splash.bmp` (600×200, 24-bit) from `logo.png` with `scripts/make-splash.cjs`,
because NSIS loads the portable splash as a bitmap. `npm run build` runs it automatically.

### Publishing a release

1. Bump `version` in `windows/package.json` (the web app's own version lives in
   `web/app/src/config.ts`).
2. Optionally update `windows/release-notes.md` — it becomes `update.json`'s notes.
3. Tag and push:

   ```bash
   git tag windows-v2.6.1
   git push origin windows-v2.6.1
   ```

   `.github/workflows/windows.yml` builds on `windows-latest`, runs the tests, and publishes
   the two executables, `update.json` and `build-info.txt` to the GitHub release named after
   the tag. `gh release create windows-v2.6.1 windows/release/*` works as a manual
   equivalent.

   The tag/version **must** be newer than the installed one; the app compares versions, not
   release dates. Publish `update.json` under exactly that name — without it, GitHub's asset
   digest is the only checksum and the updater will refuse to install automatically if
   neither exists.

---

## 6. Mini player, live lyrics and sign-in

**Why its buttons were dead.** The mini player loads `mini-player.html` from the package, so its
`file://` origin failed the IPC sender check that guards `app://musophone`. Every `mini:action`
was dropped before it reached the renderer — while `player:sync` (main → mini) kept flowing, so
the window looked alive. The mini player is now trusted by `webContents` identity, exactly like
the update dialog, and the controls are exercised with real mouse events in verification.

**Lyrics.** The renderer sends the playing track's synchronized lines (`useLyrics`, the same
engine the lyrics panel uses) over `player:lyrics`; the main process forwards them to the
floating window and caches the last set for reopen. The window positions itself with a binary
search over the timestamps and interpolates between the ~4 Hz playback updates, so the active
line changes without polling and stays correct after a seek or a track change. Lines that a
provider does not have are never invented: the section reads "Lyrics unavailable".

**Design.** The window grew from 340×104 to 372×208: artwork, title, artist and transport share
the top row, expand/close sit with the title, and a bordered lyrics area below shows previous,
current and next lines. The active line fades and lifts into place; `prefers-reduced-motion`
disables that. Glass is a single translucent layer with `backdrop-filter`, no gradients.

**Google sign-in.** Google refuses clients whose user agent carries an `Electron/…` token, which
is what made sign-in fail. The whole app now sets `app.userAgentFallback` from its real Chromium
version, and the sign-in window passes the same UA to `webPreferences` before the first request
(a post-creation `setUserAgent` can race the first navigation). Cookie handling is unchanged:
the session lives in the main process, never in the renderer, and the app never sees a password.

## 7. Verification performed

* `npm test` — 16 tests: MIME/path-traversal, bridge body serialisation, version ordering
  (including prefixed tags such as `windows-v9.9.9`), and a local release feed exercising
  check → progress → download → SHA-256 → ready, a checksum mismatch, Android-only releases,
  and valid/tampered Ed25519 signatures.
* `node scripts/verify-packaged.cjs` — launches `dist/win-unpacked/MusoPhone.exe` with the
  DevTools protocol and asserts, in the real packaged app:
  app origin, document ready, React mounted over the boot placeholder, non-blank interface,
  preload API present, sidebar rendered, native bridge `ping` over IPC with all capabilities,
  `yt.authState`, a live InnerTube request returning HTTP 200, a `/settings` deep link, and
  a screenshot (`.smoke/packaged-app.png`).
* `node scripts/verify-update-ui.cjs` — runs the packaged app against a loopback release feed
  and asserts the in-app dialog shows installed/new versions, release notes, download
  progress to 100%, the verified SHA-256 state and "Install and restart" (8/8 checks).
* Branding: the same packaged run confirms the boot screen's only image is `/logo.png`, that
  the protocol serves it as `image/png`, and that `app.asar` carries `icon.ico`, `icon.png`
  and `logo.png`. The icons embedded in `MusoPhone.exe`, `MusoPhone-Setup-x64.exe` and
  `MusoPhone-winx64.exe` were extracted with `System.Drawing.Icon` and match the square app
  icon. `assets/logo-splash.bmp` was rendered back to PNG and inspected.
* `node scripts/verify-mini-player.cjs` — opens the real floating window and checks, in order:
  track paint, previous/current/next lyrics, seeking, time interpolation between updates, the
  entrance animation, the unavailable state, the renderer streaming its own lyrics channel,
  and real CDP mouse clicks on play/next/previous reaching the renderer. It then minimizes the
  app (window stays visible), clicks Expand (window hides, main window visible and focused) and
  Close (window hides). 20/20.
* `node scripts/verify-google-signin.cjs` — opens the real sign-in window through the Settings
  IPC and confirms Google serves its account form ("Sign in to continue to YouTube") with a
  Chrome UA and no `disallowed_useragent` redirect. 6/6. Entering credentials is manual.
* Web build (`tsc` + Vite) and the desktop's own modules both pass; the Android and backend
  projects were not touched.

### Not verified here

* No Windows 10 machine was available; only Windows 11 (10.0.26300) was tested.
* Google sign-in was verified up to Google's account form; no real Google password was entered,
  so the post-login cookie read and account chip were not observed in this environment.
* Live lyrics were verified with synthetic lines and real timing behaviour, not against a live
  provider response for a specific song; provider availability depends on the network.
* No real GitHub Windows release existed yet, so "download and install a published update,
  then restart" was exercised against a local feed (everything except running the installer
  and relaunching). Post-upgrade settings persistence was not observed on a real upgrade.
* Native YouTube sign-in and Spotify sign-in need real Google/Spotify accounts; the code is a
  port of the extension's proven flow, but those two pop-up windows and the account reads
  were not exercised end-to-end here. Google can also refuse embedded sign-in; if that
  happens the app reports it in Settings rather than failing silently.
* Music playback was validated at the transport level (InnerTube reachable, bridge and
  decoder bundles load) — not by listening through a full track in this environment.
* The installer is **not Authenticode-signed** (no certificate configured). Windows
  SmartScreen will warn on first run. Update authenticity rests on SHA-256 plus the optional
  Ed25519 manifest signature.

---

## 8. Known limitations

* Portable builds cannot self-install updates; they link to the release page instead.
* Discord presence requires the Discord desktop client to be running.
* Spotify depends on the public web player's internal token/hash scheme and can break when
  Spotify changes it; the failure is surfaced in Settings and never blocks playback.
* The app plays anonymously unless signed in, so age-restricted and premium-only tracks
  need the native sign-in.
* `webSecurity` is off in the main window for the reason described in §2; the app never
  loads remote HTML or runs remote code, and navigation is restricted to the bundle.
