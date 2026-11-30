'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { createUpdater } = require('../src/updater.cjs');

const INSTALLER = 'MusoPhone-Setup-x64.exe';

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'musophone-update-'));
}

/** A local stand-in for GitHub's release API and CDN. */
async function feed(releases, files) {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/releases') {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify(releases(server.address().port)));
      return;
    }
    const body = files[url.pathname];
    if (!body) {
      response.statusCode = 404;
      response.end('not found');
      return;
    }
    response.setHeader('content-type', 'application/octet-stream');
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, port: server.address().port };
}

function makeUpdater(port) {
  process.env.MUSOPHONE_UPDATE_FEED = `http://127.0.0.1:${port}/releases`;
  const states = [];
  const directory = tempDir();
  const updater = createUpdater({
    logger: null,
    getParentWindow: () => null,
    onState: (state) => states.push(state),
    openWindow: () => undefined,
    isPackaged: true,
    currentVersion: '2.6.0',
    userDataDir: directory,
    isPortable: false,
    openExternal: () => undefined,
  });
  return { updater, states, directory };
}

test('a newer release downloads, verifies and becomes installable', async (t) => {
  const installer = Buffer.from('musophone installer payload '.repeat(64));
  const sha256 = crypto.createHash('sha256').update(installer).digest('hex');
  const manifest = {
    version: '2.7.0',
    notes: 'Faster library load.',
    publishedAt: '2026-11-30T00:00:00.000Z',
    installer: { name: INSTALLER, size: installer.length, sha256 },
  };

  const { server, port } = await feed(
    (port_) => [
      {
        tag_name: 'v2.7.0',
        draft: false,
        prerelease: false,
        html_url: 'https://example.test/release',
        body: 'Release notes from GitHub',
        published_at: '2026-11-30T00:00:00.000Z',
        assets: [
          { name: 'update.json', size: 100, browser_download_url: `http://127.0.0.1:${port_}/update.json` },
          { name: INSTALLER, size: installer.length, browser_download_url: `http://127.0.0.1:${port_}/setup.exe` },
        ],
      },
    ],
    { '/update.json': Buffer.from(JSON.stringify(manifest)), '/setup.exe': installer },
  );
  t.after(() => server.close());

  const { updater, states, directory } = makeUpdater(port);
  const checked = await updater.check({ manual: true });
  assert.equal(checked.status, 'available');
  assert.equal(checked.latest, '2.7.0');
  assert.equal(checked.notes, 'Faster library load.');

  const downloaded = await updater.download();
  assert.equal(downloaded.status, 'ready');
  assert.equal(downloaded.verified, true);
  assert.equal(downloaded.progress.percent, 100);

  const saved = path.join(directory, 'updates', '2.7.0', INSTALLER);
  assert.ok(fs.existsSync(saved), 'the verified installer should be on disk');
  assert.deepEqual(fs.readFileSync(saved), installer);

  const progressStates = states.filter((state) => state.status === 'downloading');
  assert.ok(progressStates.length > 0, 'download progress should be reported');
});

test('a checksum mismatch deletes the download and refuses to install', async (t) => {
  const installer = Buffer.from('not the published bytes');
  const manifest = {
    version: '2.8.0',
    notes: '',
    installer: { name: INSTALLER, size: installer.length, sha256: 'f'.repeat(64) },
  };
  const { server, port } = await feed(
    (port_) => [
      {
        tag_name: 'v2.8.0',
        draft: false,
        prerelease: false,
        html_url: 'https://example.test/release',
        body: '',
        assets: [
          { name: 'update.json', size: 100, browser_download_url: `http://127.0.0.1:${port_}/update.json` },
          { name: INSTALLER, size: installer.length, browser_download_url: `http://127.0.0.1:${port_}/setup.exe` },
        ],
      },
    ],
    { '/update.json': Buffer.from(JSON.stringify(manifest)), '/setup.exe': installer },
  );
  t.after(() => server.close());

  const { updater } = makeUpdater(port);
  await updater.check({ manual: true });
  await assert.rejects(() => updater.download(), /checksum/i);
  assert.equal(updater.state().status, 'error');
  assert.throws(() => updater.install(), /not been verified/i);
});

test('a newer release for another platform is not offered', async (t) => {
  const { server, port } = await feed(
    () => [
      {
        tag_name: 'v9.9.9',
        draft: false,
        prerelease: false,
        html_url: 'https://example.test/release',
        body: 'Android only',
        assets: [{ name: 'MusoPhone-v9.9.9.apk', browser_download_url: 'https://example.test/app.apk' }],
      },
    ],
    {},
  );
  t.after(() => server.close());

  const { updater } = makeUpdater(port);
  const state = await updater.check({ manual: true });
  assert.equal(state.status, 'current');
});

test('a signed manifest is verified, and a tampered one is refused', async (t) => {
  const installer = Buffer.from('signed installer');
  const sha256 = crypto.createHash('sha256').update(installer).digest('hex');
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const keyFile = path.join(tempDir(), 'update-public-key.pem');
  fs.writeFileSync(keyFile, publicKey.export({ type: 'spki', format: 'pem' }));
  process.env.MUSOPHONE_UPDATE_PUBLIC_KEY = keyFile;

  const unsigned = {
    version: '2.9.0',
    notes: 'signed',
    installer: { name: INSTALLER, size: installer.length, sha256 },
  };
  const signature = crypto.sign(null, Buffer.from(JSON.stringify(unsigned)), privateKey).toString('base64');

  const serveRelease = (manifestText) =>
    feed(
      (port_) => [
        {
          tag_name: 'v2.9.0',
          draft: false,
          prerelease: false,
          html_url: 'https://example.test/release',
          body: '',
          assets: [
            { name: 'update.json', size: 100, browser_download_url: `http://127.0.0.1:${port_}/update.json` },
            { name: INSTALLER, size: installer.length, browser_download_url: `http://127.0.0.1:${port_}/setup.exe` },
          ],
        },
      ],
      { '/update.json': Buffer.from(manifestText), '/setup.exe': installer },
    );

  const good = await serveRelease(JSON.stringify({ ...unsigned, signature }));
  t.after(() => good.server.close());
  const accepted = await makeUpdater(good.port).updater.check({ manual: true });
  assert.equal(accepted.status, 'available');
  assert.equal(accepted.signatureChecked, true);

  const bad = await serveRelease(JSON.stringify({ ...unsigned, notes: 'tampered', signature }));
  t.after(() => bad.server.close());
  const refused = await makeUpdater(bad.port).updater.check({ manual: true });
  assert.equal(refused.status, 'error');
  assert.match(refused.error, /signature/i);

  delete process.env.MUSOPHONE_UPDATE_PUBLIC_KEY;
});
