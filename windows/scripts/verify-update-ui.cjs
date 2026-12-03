'use strict';

/**
 * Tests the automatic update dialog in the packaged app.
 *
 *   node scripts/verify-update-ui.cjs [--exe=dist/win-unpacked/MusoPhone.exe]
 *
 * Serves a fake GitHub release feed on loopback (a newer version, notes, and a
 * tiny installer with a real SHA-256), launches the app with an isolated
 * profile and `MUSOPHONE_UPDATE_FEED` pointed at it, and then drives the actual
 * update window: it must appear from the startup check, show both versions and
 * the notes, download with progress, and reach "Ready to install" only after
 * the checksum verifies. Nothing is installed.
 */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const os = require('node:os');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const exeArg = args.find((arg) => arg.startsWith('--exe='));
const exe = exeArg ? path.resolve(root, exeArg.split('=')[1]) : path.join(root, 'dist', 'win-unpacked', 'MusoPhone.exe');
const port = 9231;
const installedVersion = require(path.join(root, 'package.json')).version;
const NEW_VERSION = '9.9.9';
const NOTES = 'A verification build.\n\n• Native bridge\n• Update dialog';
const results = [];

function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : ` — ${detail}`}`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(fn, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(500);
  }
  if (lastError) console.log(`[update-ui] last error: ${lastError.message}`);
  return null;
}

class Cdp {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
  }

  open() {
    return new Promise((resolve, reject) => {
      this.socket.addEventListener('open', () => resolve());
      this.socket.addEventListener('error', () => reject(new Error('DevTools socket failed')));
      this.socket.addEventListener('message', (event) => {
        let message;
        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
      });
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression, awaitPromise = false) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }

  close() {
    try {
      this.socket.close();
    } catch {
      /* already closed */
    }
  }
}

async function main() {
  if (!fs.existsSync(exe)) {
    console.error(`Missing app: ${exe}\nRun: npm run build:dir`);
    process.exit(1);
  }

  const installer = crypto.randomBytes(96 * 1024);
  const sha256 = crypto.createHash('sha256').update(installer).digest('hex');
  const manifest = {
    version: NEW_VERSION,
    notes: NOTES,
    publishedAt: new Date().toISOString(),
    installer: { name: 'MusoPhone-Setup-x64.exe', size: installer.length, sha256 },
  };

  let feedPort = 0;
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/releases') {
      response.setHeader('content-type', 'application/json');
      response.end(
        JSON.stringify([
          {
            tag_name: `windows-v${NEW_VERSION}`,
            draft: false,
            prerelease: false,
            html_url: 'https://example.test/release',
            body: NOTES,
            published_at: new Date().toISOString(),
            assets: [
              { name: 'update.json', size: 100, browser_download_url: `http://127.0.0.1:${feedPort}/update.json` },
              {
                name: 'MusoPhone-Setup-x64.exe',
                size: installer.length,
                browser_download_url: `http://127.0.0.1:${feedPort}/setup.exe`,
              },
            ],
          },
        ]),
      );
      return;
    }
    if (url.pathname === '/update.json') {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify(manifest));
      return;
    }
    if (url.pathname === '/setup.exe') {
      response.setHeader('content-type', 'application/octet-stream');
      response.end(installer);
      return;
    }
    response.statusCode = 404;
    response.end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  feedPort = server.address().port;

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'musophone-update-ui-'));
  console.log(`[update-ui] profile: ${profile}`);
  console.log(`[update-ui] feed: http://127.0.0.1:${feedPort}/releases`);
  const appProcess = spawn(exe, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`], {
    env: { ...process.env, MUSOPHONE_UPDATE_FEED: `http://127.0.0.1:${feedPort}/releases` },
    stdio: 'ignore',
  });
  appProcess.on('exit', (code) => console.log(`[update-ui] app exited (code ${code})`));
  appProcess.on('error', (error) => console.log(`[update-ui] app spawn error: ${error.message}`));
  const keepAlive = setInterval(() => undefined, 1_000);

  try {
    const target = await waitFor(async () => {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (!response.ok) return null;
      const targets = await response.json();
      return targets.find((entry) => entry.type === 'page' && /update\.html/.test(entry.url)) || null;
    }, 120_000);
    record('The startup check opened the in-app update dialog', !!target, target ? target.url : 'no update window');
    if (!target) {
      try {
        console.log('[update-ui] app log:\n' + fs.readFileSync(path.join(profile, 'logs', 'main.log'), 'utf8'));
      } catch {
        console.log('[update-ui] no app log was written');
      }
      const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => []);
      console.log('[update-ui] open targets:', targets.map((entry) => entry.url).join(', ') || 'none');
      throw new Error('The update window never opened');
    }

    const cdp = new Cdp(target.webSocketDebuggerUrl);
    await cdp.open();

    const shown = await waitFor(
      () => cdp.evaluate(`/new version/i.test(document.getElementById('title').textContent)`),
      30_000,
    );
    record('The dialog announces the new version', !!shown);

    const details = await cdp.evaluate(`(() => ({
      title: document.getElementById('title').textContent,
      current: document.getElementById('current-version').textContent,
      latest: document.getElementById('new-version').textContent,
      notes: document.getElementById('notes').textContent,
      primary: document.getElementById('primary').textContent,
      status: document.getElementById('status').textContent,
    }))()`);
    record('It shows the installed version', details.current === `v${installedVersion}`, details.current);
    record('It shows the new version', details.latest === `v${NEW_VERSION}`, details.latest);
    record('It shows the release notes', details.notes.includes('Native bridge'), `${details.notes.length} chars`);

    await cdp.evaluate(`document.getElementById('primary').click()`);

    const downloaded = await waitFor(
      () =>
        cdp.evaluate(`(() => {
          const title = document.getElementById('title').textContent;
          const percent = document.getElementById('progress-percent').textContent;
          return /Ready to install/.test(title) && percent === '100%';
        })()`),
      60_000,
    );
    const after = await cdp.evaluate(`(() => ({
      title: document.getElementById('title').textContent,
      percent: document.getElementById('progress-percent').textContent,
      primary: document.getElementById('primary').textContent,
      status: document.getElementById('status').textContent,
    }))()`);
    record('The download completes with progress and verifies (SHA-256)', !!downloaded, `${after.percent} · ${after.title}`);
    record('The dialog offers to install and restart', /Install and restart/.test(after.primary), after.primary);

    fs.mkdirSync(path.join(root, '.smoke'), { recursive: true });
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(root, '.smoke', 'update-dialog.png'), Buffer.from(shot.data, 'base64'));
    record('Captured the update dialog', true, '.smoke/update-dialog.png');

    cdp.close();
  } finally {
    clearInterval(keepAlive);
    try {
      appProcess.kill();
    } catch {
      /* already gone */
    }
    server.close();
  }

  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((error) => {
  console.error('Update UI verification failed:', error);
  process.exit(1);
});
