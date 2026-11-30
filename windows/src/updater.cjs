'use strict';

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { app } = require('electron');
const { nodeRequest } = require('./native/http.cjs');
const { createStore } = require('./native/store.cjs');
const { cleanVersion, compareVersions } = require('./version.cjs');

/**
 * Updates from GitHub Releases.
 *
 * The check reads the latest release, accepts only a release that is newer,
 * downloads the installer next to the app's own user data, verifies its
 * SHA-256 (and an Ed25519 signature over the release manifest when the build
 * published one), and only then offers to install. Nothing is ever executed
 * without passing those checks, a download is resumed rather than restarted,
 * and user data lives outside the install directory so an upgrade never
 * touches it.
 */

const OWNER = 'Alshahriar-07';
const REPO = 'Musophone';
// The repository's releases are shared with the Android app, so the newest
// release is not necessarily a Windows one. The list is filtered down to
// releases that actually carry a Windows build before versions are compared.
const RELEASES_API = `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=30`;
const INSTALLER_NAME = 'MusoPhone-Setup-x64.exe';
const MANIFEST_NAME = 'update.json';
const POSTPONE_MS = 24 * 60 * 60 * 1000;
const MAX_INSTALLER_BYTES = 400 * 1024 * 1024;

function sha256File(file, onProgress) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    let size = 0;
    const stream = fs.createReadStream(file);
    stream.on('data', (chunk) => {
      hash.update(chunk);
      size += chunk.length;
      onProgress?.(size);
    });
    stream.on('error', reject);
    stream.on('end', () => resolve({ sha256: hash.digest('hex'), size }));
  });
}

function decodeJson(buffer) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    return null;
  }
}

/** A loopback URL is allowed for tests; every real update is HTTPS. */
function isAllowedDownloadUrl(target) {
  if (target.protocol === 'https:') return true;
  return target.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname);
}

/** The installer URL, following GitHub's redirects by hand. */
function download(url, destination, { resumeFrom = 0, onProgress, redirects = 5, userAgent = 'MusoPhone-Desktop-Updater' } = {}) {
  return new Promise((resolve, reject) => {
    let target;
    try {
      target = new URL(url);
    } catch {
      reject(new Error('The update URL is invalid'));
      return;
    }
    if (!isAllowedDownloadUrl(target)) {
      reject(new Error('Updates are only downloaded over HTTPS'));
      return;
    }

    const transport = target.protocol === 'https:' ? https : http;
    const request = transport.get(
      target,
      {
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/octet-stream',
          ...(resumeFrom > 0 ? { Range: `bytes=${resumeFrom}-` } : {}),
        },
        timeout: 30_000,
      },
      (response) => {
        const status = response.statusCode || 0;
        const location = response.headers.location;
        if ([301, 302, 303, 307, 308].includes(status) && location && redirects > 0) {
          response.resume();
          download(new URL(location, target).toString(), destination, {
            resumeFrom,
            onProgress,
            redirects: redirects - 1,
            userAgent,
          }).then(resolve, reject);
          return;
        }
        if (status !== 200 && status !== 206) {
          response.resume();
          reject(new Error(`The update server answered ${status}`));
          return;
        }

        const totalHeader = Number(response.headers['content-length'] || 0);
        const already = status === 206 ? resumeFrom : 0;
        const total = totalHeader > 0 ? already + totalHeader : 0;
        if (total > MAX_INSTALLER_BYTES) {
          response.resume();
          reject(new Error('The update is larger than expected'));
          return;
        }

        const out = fs.createWriteStream(destination, { flags: status === 206 ? 'a' : 'w' });
        let received = already;
        let lastReport = 0;
        response.on('data', (chunk) => {
          received += chunk.length;
          const now = Date.now();
          if (now - lastReport > 250) {
            lastReport = now;
            onProgress?.({ received, total, percent: total ? Math.min(99, Math.round((received / total) * 100)) : 0 });
          }
        });
        response.pipe(out);
        out.on('error', reject);
        out.on('finish', () => {
          onProgress?.({ received, total, percent: 100 });
          resolve({ size: received });
        });
      },
    );
    request.on('timeout', () => request.destroy(new Error('The update download timed out')));
    request.on('error', reject);
  });
}

function publicKey() {
  const candidates = [
    process.env.MUSOPHONE_UPDATE_PUBLIC_KEY,
    path.join(__dirname, '..', 'assets', 'update-public-key.pem'),
  ].filter(Boolean);
  for (const file of candidates) {
    try {
      return fs.readFileSync(file, 'utf8');
    } catch {
      /* try the next location */
    }
  }
  return null;
}

/**
 * Verifies a `signature` field over the manifest with the key the build
 * published. Without a key the SHA-256 check still gates installation; a
 * present-but-invalid signature always refuses.
 */
function verifyManifestSignature(manifest) {
  if (!manifest || typeof manifest.signature !== 'string') return { ok: true, checked: false };
  const key = publicKey();
  if (!key) return { ok: false, checked: true, reason: 'The update is signed but this build has no signing key.' };
  const unsigned = { ...manifest };
  delete unsigned.signature;
  try {
    const ok = crypto.verify(
      null,
      Buffer.from(JSON.stringify(unsigned), 'utf8'),
      key,
      Buffer.from(manifest.signature, 'base64'),
    );
    return ok
      ? { ok: true, checked: true }
      : { ok: false, checked: true, reason: 'The update signature did not verify.' };
  } catch {
    return { ok: false, checked: true, reason: 'The update signature could not be verified.' };
  }
}

function createUpdater({
  logger,
  getParentWindow,
  onState,
  openWindow,
  isPackaged,
  userDataDir,
  isPortable,
  openExternal,
  currentVersion,
}) {
  const installedVersion =
    currentVersion || (app && typeof app.getVersion === 'function' ? app.getVersion() : '0.0.0');
  const USER_AGENT = `MusoPhone-Desktop-Updater/${installedVersion}`;
  const releasesUrl = () => process.env.MUSOPHONE_UPDATE_FEED || RELEASES_API;

  let store = null;
  function preferences() {
    store ??= createStore(path.join(userDataDir, 'updates.json'), {
      postponedVersion: null,
      postponedAt: 0,
    });
    return store;
  }

  const state = {
    status: 'idle',
    current: installedVersion,
    latest: null,
    notes: null,
    releaseUrl: null,
    publishedAt: null,
    progress: null,
    error: null,
    portable: !!isPortable,
    canInstall: !!isPackaged && !isPortable,
    verified: false,
    signatureChecked: false,
  };

  let checking = null;
  let downloading = null;
  let installerPath = null;
  let disposed = false;

  const emit = () => {
    if (disposed) return;
    const snapshot = { ...state };
    try {
      onState?.(snapshot);
    } catch (error) {
      logger?.warn('Update state listener failed:', error);
    }
  };

  function postponeActive() {
    const prefs = preferences().get();
    if (!prefs.postponedVersion || !state.latest) return false;
    if (prefs.postponedVersion !== state.latest) return false;
    return Date.now() - Number(prefs.postponedAt || 0) < POSTPONE_MS;
  }

  async function readManifest(release) {
    const asset = (release.assets || []).find((item) => item.name === MANIFEST_NAME);
    if (!asset || !asset.browser_download_url) return null;
    try {
      const response = await nodeRequest({
        url: asset.browser_download_url,
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        timeoutMs: 15_000,
      });
      return response.status === 200 ? decodeJson(response.body) : null;
    } catch (error) {
      logger?.warn('Could not read the update manifest:', error);
      return null;
    }
  }

  async function check({ manual = false } = {}) {
    if (downloading) return state;
    if (checking) return checking;

    checking = (async () => {
      state.status = 'checking';
      state.error = null;
      state.progress = null;
      emit();

      let release = null;
      try {
        const response = await nodeRequest({
          url: releasesUrl(),
          headers: {
            'User-Agent': USER_AGENT,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
          timeoutMs: 15_000,
        });
        if (response.status !== 200) {
          throw Object.assign(new Error(`GitHub answered ${response.status}`), { code: 'network' });
        }
        const releases = decodeJson(response.body);
        if (!Array.isArray(releases)) throw new Error('GitHub returned an unreadable release list');
        const candidates = releases.filter(
          (item) =>
            item &&
            !item.draft &&
            !item.prerelease &&
            Array.isArray(item.assets) &&
            item.assets.some((asset) => asset.name === INSTALLER_NAME || asset.name === MANIFEST_NAME),
        );
        release = candidates.reduce(
          (best, item) => (!best || compareVersions(item.tag_name || item.name || '', best.tag_name || best.name || '') > 0 ? item : best),
          null,
        );
        logger?.info(
          release
            ? `Windows update check: newest eligible release is ${release.tag_name}`
            : 'Windows update check: no published release carries a Windows build',
        );
        if (!release) {
          // No Windows build has been published yet: nothing to update to.
          state.status = 'current';
          state.latest = state.current;
          emit();
          if (manual) openWindow?.();
          return state;
        }
      } catch (error) {
        state.status = 'error';
        state.error =
          error instanceof Error && error.code === 'network'
            ? 'Could not reach GitHub. Check the connection and try again.'
            : 'Could not check for updates right now.';
        logger?.warn('Update check failed:', error);
        emit();
        if (manual) openWindow?.();
        return state;
      }

      const latest = cleanVersion(release.tag_name || release.name);
      state.latest = latest || state.current;
      state.notes = typeof release.body === 'string' ? release.body : '';
      state.releaseUrl = release.html_url || `https://github.com/${OWNER}/${REPO}/releases/latest`;
      state.publishedAt = release.published_at || null;

      if (!latest || compareVersions(latest, state.current) <= 0) {
        state.status = 'current';
        state.latest = state.current;
        emit();
        if (manual) openWindow?.();
        return state;
      }

      const manifest = await readManifest(release);
      const signature = verifyManifestSignature(manifest);
      if (!signature.ok) {
        state.status = 'error';
        state.error = signature.reason;
        emit();
        if (manual) openWindow?.();
        return state;
      }

      const installer = (release.assets || []).find((asset) => asset.name === INSTALLER_NAME);
      if (!installer) {
        state.status = 'error';
        state.error = `The release does not include ${INSTALLER_NAME}. Download it from the release page instead.`;
        emit();
        if (manual) openWindow?.();
        return state;
      }

      const digest = typeof installer.digest === 'string' && installer.digest.startsWith('sha256:')
        ? installer.digest.slice('sha256:'.length)
        : null;
      const manifestInstaller = manifest && manifest.installer && manifest.installer.name === INSTALLER_NAME
        ? manifest.installer
        : null;
      const expectedSha = (manifestInstaller && manifestInstaller.sha256) || digest;

      state.latest = latest;
      state.notes = (manifestInstaller && manifest && manifest.notes) || state.notes;
      state.status = 'available';
      state.verified = false;
      state.signatureChecked = signature.checked;
      state.download = {
        url: installer.browser_download_url,
        size: Number(installer.size || (manifestInstaller && manifestInstaller.size) || 0),
        sha256: expectedSha || null,
      };
      emit();

      if (manual || !postponeActive()) openWindow?.();
      return state;
    })().finally(() => {
      checking = null;
    });

    return checking;
  }

  async function downloadUpdate() {
    if (downloading) return downloading;
    if (state.status !== 'available' || !state.download) {
      throw new Error('There is no update to download');
    }
    if (!state.download.sha256) {
      state.status = 'error';
      state.error = 'This release has no published checksum, so it will not be installed automatically.';
      emit();
      throw new Error(state.error);
    }

    downloading = (async () => {
      const directory = path.join(userDataDir, 'updates', cleanVersion(state.latest));
      fs.mkdirSync(directory, { recursive: true });
      const target = path.join(directory, INSTALLER_NAME);
      const partial = `${target}.part`;
      installerPath = target;
      state.status = 'downloading';
      state.progress = { received: 0, total: state.download.size || 0, percent: 0 };
      state.error = null;
      emit();

      let resumeFrom = 0;
      try {
        resumeFrom = fs.statSync(partial).size;
      } catch {
        resumeFrom = 0;
      }

      try {
        await download(state.download.url, partial, {
          resumeFrom,
          userAgent: USER_AGENT,
          onProgress: (progress) => {
            state.progress = progress;
            emit();
          },
        });
        const { sha256, size } = await sha256File(partial);
        if (sha256.toLowerCase() !== String(state.download.sha256).toLowerCase()) {
          fs.rmSync(partial, { force: true });
          throw new Error('The downloaded file did not match its published checksum.');
        }
        if (state.download.size && size !== state.download.size) {
          fs.rmSync(partial, { force: true });
          throw new Error('The downloaded file was not the expected size.');
        }
        fs.renameSync(partial, target);
        state.verified = true;
        state.status = 'ready';
        state.progress = { received: size, total: size, percent: 100 };
        emit();
        logger?.info(`Update ${state.latest} downloaded and verified (${sha256.slice(0, 12)}…)`);
      } catch (error) {
        state.status = 'error';
        state.error = error instanceof Error ? error.message : String(error);
        emit();
        logger?.warn('Update download failed:', error);
        throw error;
      }
      return state;
    })().finally(() => {
      downloading = null;
    });

    return downloading;
  }

  function install() {
    if (!isPackaged) throw new Error('Updates can only be installed from a packaged build.');
    if (isPortable) throw new Error('The portable build cannot install updates; download the installer from the release page.');
    if (state.status !== 'ready' || !state.verified || !installerPath) {
      throw new Error('The update has not been verified yet.');
    }
    if (!fs.existsSync(installerPath)) throw new Error('The downloaded installer is missing.');

    logger?.info(`Launching the verified installer for ${state.latest}`);
    const child = spawn(installerPath, ['/S', '--updated'], {
      detached: true,
      stdio: 'ignore',
      cwd: path.dirname(installerPath),
    });
    child.unref();
    // Give the installer a moment to take over before this process exits.
    setTimeout(() => app.quit(), 800);
    return { installing: true };
  }

  function postpone() {
    preferences().update({ postponedVersion: state.latest, postponedAt: Date.now() });
    emit();
    return state;
  }

  function openNotes() {
    if (state.releaseUrl) openExternal?.(state.releaseUrl);
  }

  return {
    state: () => ({ ...state }),
    check,
    download: downloadUpdate,
    install,
    postpone,
    openNotes,
    isBusy: () => !!downloading,
    dispose() {
      disposed = true;
    },
    cancelPendingWindow() {
      if (getParentWindow) getParentWindow();
    },
    clearPartial() {
      if (!installerPath) return;
      try {
        fs.rmSync(`${installerPath}.part`, { force: true });
      } catch {
        /* nothing to clean */
      }
    },
  };
}

module.exports = { createUpdater };
