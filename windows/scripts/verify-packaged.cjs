'use strict';

/**
 * Verifies a *packaged* MusoPhone build end to end.
 *
 *   node scripts/verify-packaged.cjs [--port=9223] [--exe=dist/win-unpacked/MusoPhone.exe]
 *
 * Launches the real executable with the DevTools protocol enabled, then asks
 * the running renderer what it actually rendered: the document title, whether
 * React mounted (the boot placeholder gone), whether the preload exposed the
 * desktop API, whether a bridge `ping` round-trips through IPC, whether a
 * client-side route loads, and a screenshot to look at. Nothing is stubbed.
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const portArg = args.find((arg) => arg.startsWith('--port='));
const exeArg = args.find((arg) => arg.startsWith('--exe='));
const port = portArg ? Number(portArg.split('=')[1]) : 9223;
const exe = exeArg
  ? path.resolve(root, exeArg.split('=')[1])
  : path.join(root, 'dist', 'win-unpacked', 'MusoPhone.exe');

const screenshotDir = path.join(root, '.smoke');
const screenshotPath = path.join(screenshotDir, 'packaged-app.png');
const results = [];

function record(name, ok, detail) {
  results.push({ name, ok, detail: detail === undefined ? '' : String(detail) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : ` — ${detail}`}`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function json(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

async function waitUntil(cdp, expression, timeoutMs = 40_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await cdp.evaluate(expression)) === true) return true;
    } catch {
      /* the context is not ready yet */
    }
    await sleep(400);
  }
  return false;
}

// A freshly downloaded portable has to extract ~110 MB on first run while
// Defender scans it; give that a generous window before calling it a failure.
async function waitForTarget(timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const targets = await json(`http://127.0.0.1:${port}/json/list`);
      const page = targets.find((target) => target.type === 'page' && String(target.url).startsWith('app://'));
      if (page) return page;
    } catch {
      /* the app is still starting */
    }
    await sleep(500);
  }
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
      this.socket.addEventListener('error', (event) => reject(new Error(`CDP socket error: ${event.message || 'unknown'}`)));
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
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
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
    console.error(`The packaged app is missing: ${exe}\nRun: npm run build:dir`);
    process.exit(1);
  }

  const appProcess = spawn(exe, [`--remote-debugging-port=${port}`], {
    detached: false,
    stdio: 'ignore',
  });
  let exited = false;
  appProcess.on('exit', (code) => {
    exited = true;
    console.log(`[verify] The app process exited (code ${code}).`);
  });
  // Keep the event loop alive so a dropped renderer surfaces as a failure
  // instead of a silent early exit.
  const keepAlive = setInterval(() => undefined, 1_000);
  const stopKeepAlive = () => clearInterval(keepAlive);

  try {
    const target = await waitForTarget();
    record('The packaged app exposes a renderer on app://musophone', !!target, target ? target.url : 'no target');
    if (!target) throw new Error('The app did not expose a renderer.');

    const cdp = new Cdp(target.webSocketDebuggerUrl);
    cdp.socket.addEventListener('close', () => console.log('[verify] The DevTools socket closed.'));
    await cdp.open();

    const domReady = await waitUntil(
      cdp,
      `document.readyState !== 'loading' && !!document.body && !!document.getElementById('root')`,
    );
    record('The app document reached readyState complete', domReady);

    // React mounts asynchronously; wait for the boot placeholder to be replaced.
    const rendered = await waitUntil(
      cdp,
      `(() => {
        const root = document.getElementById('root');
        return !!root && root.children.length > 0 && !document.getElementById('boot') &&
          (document.body.innerText || '').trim().length > 50;
      })()`,
      30_000,
    );
    record('React mounted and replaced the boot placeholder', rendered);

    const state = await cdp.evaluate(`(() => {
      const root = document.getElementById('root');
      const text = document.body ? document.body.innerText || '' : '';
      return {
        href: location.href,
        title: document.title,
        bootVisible: !!document.getElementById('boot'),
        rootChildren: root ? root.children.length : 0,
        textLength: text.trim().length,
        desktopMarker: document.documentElement.dataset.musophoneDesktop || null,
        desktopApi: !!window.musophoneDesktop,
        version: window.musophoneDesktop ? window.musophoneDesktop.version : null,
        hasSidebar: !!document.querySelector('aside, nav'),
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        errorPage: text.includes('could not load its interface'),
      };
    })()`);

    record('The app origin is app://musophone', String(state.href).startsWith('app://musophone'), state.href);
    record('The document loaded a title', !!state.title, state.title);
    record('The boot placeholder is gone (React mounted)', !state.bootVisible && state.rootChildren > 0, `root children: ${state.rootChildren}`);
    record('The interface is not blank', state.textLength > 50 && !state.errorPage, `visible text: ${state.textLength} chars`);
    record('The desktop preload is active', state.desktopApi && state.desktopMarker === 'true', `v${state.version}`);
    record('The sidebar/chrome rendered', state.hasSidebar, state.hasSidebar ? 'present' : 'missing');

    // Branding: the loading screen uses logo.png, the running app never does.
    const webIndexHtml = fs.readFileSync(path.join(__dirname, '..', 'web-dist', 'index.html'), 'utf8');
    record(
      'The initial loading screen uses logo.png',
      /src="\/logo\.png"/.test(webIndexHtml),
      (webIndexHtml.match(/<img[^>]*src="[^"]+"[^>]*>/g) || []).join(' '),
    );
    record(
      'The app markup never uses the horizontal logo',
      !/logo\.png/.test(webIndexHtml.replace(/<img[^>]*src="\/logo\.png"[^>]*>/g, '')),
      'only the boot <img> may reference it',
    );
    const logoAsset = await cdp.evaluate(
      `fetch('/logo.png').then(async (response) => ({ status: response.status, type: response.headers.get('content-type'), bytes: (await response.arrayBuffer()).byteLength })).catch((error) => ({ error: String(error) }))`,
      true,
    );
    record(
      'The app protocol serves the loading-screen logo',
      logoAsset && logoAsset.status === 200 && logoAsset.type === 'image/png' && logoAsset.bytes > 100_000,
      logoAsset ? logoAsset.error || `${logoAsset.status} ${logoAsset.type} ${logoAsset.bytes} bytes` : 'no result',
    );
    const asarPath = path.join(path.dirname(exe), 'resources', 'app.asar');
    if (fs.existsSync(asarPath)) {
      record(
        'The packaged app carries the app icon and logo resources',
        (() => {
          try {
            const { listPackage } = require('@electron/asar');
            const normalized = listPackage(asarPath).map((entry) => entry.replace(/\\/g, '/'));
            return (
              normalized.includes('/assets/icon.ico') &&
              normalized.includes('/assets/icon.png') &&
              normalized.includes('/assets/logo.png')
            );
          } catch (error) {
            return false;
          }
        })(),
        'assets/icon.ico, assets/icon.png and assets/logo.png inside app.asar',
      );
    } else {
      console.log('[verify] Single-file build: app.asar is embedded in the executable.');
    }

    const bridge = await cdp.evaluate(
      `new Promise((resolve) => {
        const id = 'verify-' + Date.now();
        const timer = setTimeout(() => resolve({ timeout: true }), 10000);
        const onMessage = (event) => {
          const data = event.data;
          if (data && data.channel === 'bitchord-bridge' && data.direction === 'to-page' && data.id === id) {
            clearTimeout(timer);
            window.removeEventListener('message', onMessage);
            resolve(data);
          }
        };
        window.addEventListener('message', onMessage);
        window.postMessage({ channel: 'bitchord-bridge', protocol: 1, direction: 'to-extension', id, method: 'ping', params: {} }, '*');
      })`,
      true,
    );
    record(
      'The native bridge answers a ping through IPC',
      bridge && bridge.ok === true && Array.isArray(bridge.result?.capabilities),
      bridge && bridge.ok ? `capabilities: ${bridge.result.capabilities.join(', ')}` : JSON.stringify(bridge),
    );

    const auth = await cdp.evaluate(
      `window.musophoneDesktop.bridge.call('yt.authState', {}).then((state) => ({ ok: true, state })).catch((error) => ({ ok: false, message: String(error && error.message) }))`,
      true,
    );
    record('The native YouTube account state is readable', auth && auth.ok === true, auth && auth.ok ? `signedIn: ${auth.state.signedIn}` : auth?.message);

    // The anonymous InnerTube path the web player itself uses: a simple
    // text/plain POST with no credentials. If this fails, nothing can play.
    const innerTube = await cdp.evaluate(
      `fetch('https://music.youtube.com/youtubei/v1/guide?prettyPrint=false', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        credentials: 'omit',
        body: JSON.stringify({ context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20251006.03.00', hl: 'en', gl: 'US' } } }),
      }).then(async (response) => ({
        status: response.status,
        hasContext: !!(await response.json().catch(() => null))?.responseContext,
      })).catch((error) => ({ error: String(error) }))`,
      true,
    );
    record(
      'The renderer can reach YouTube Music (InnerTube + CORS path)',
      !!innerTube && innerTube.status === 200 && innerTube.hasContext === true,
      innerTube ? innerTube.error || `HTTP ${innerTube.status}` : 'no result',
    );

    // A deep link must load the SPA route, not a directory listing.
    await cdp.evaluate(`location.href = 'app://musophone/settings'`);
    await sleep(1_000);
    await waitUntil(cdp, `!!document.body && (document.body.innerText || '').trim().length > 50`, 30_000);
    await sleep(1_500);
    const routed = await cdp.evaluate(`(() => ({
      href: location.href,
      text: (document.body.innerText || '').slice(0, 400),
      desktopApi: !!window.musophoneDesktop,
    }))()`);
    record(
      'A deep link (/settings) loads the app shell',
      String(routed.href).endsWith('/settings') && routed.text.length > 50 && routed.desktopApi,
      `${routed.href} · ${routed.text.length} chars`,
    );

    fs.mkdirSync(screenshotDir, { recursive: true });
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(screenshotPath, Buffer.from(shot.data, 'base64'));
    record('Captured a screenshot of the packaged app', fs.statSync(screenshotPath).size > 10_000, screenshotPath);

    cdp.close();
  } finally {
    if (!exited) {
      try {
        appProcess.kill();
      } catch {
        /* already gone */
      }
    }
  }

  stopKeepAlive();
  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) {
    console.log('Failed checks:');
    for (const failure of failed) console.log(` - ${failure.name}: ${failure.detail}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Verification failed:', error);
  process.exit(1);
});
