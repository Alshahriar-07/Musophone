'use strict';

/**
 * Checks what Google actually serves the app's sign-in window.
 *
 *   node scripts/verify-google-signin.cjs [--port=9233]
 *
 * Google refuses sign-in inside clients that present an `Electron/…` user
 * agent. This launches the packaged app, opens the real sign-in window through
 * the same IPC the Settings button uses, and inspects the page Google returns:
 * the normal account form, or the "this browser or app may not be secure"
 * roadblock. It cannot enter credentials, so a completed login is still a
 * manual step.
 */

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const portArg = args.find((arg) => arg.startsWith('--port='));
const exeArg = args.find((arg) => arg.startsWith('--exe='));
const port = portArg ? Number(portArg.split('=')[1]) : 9233;
const exe = exeArg ? path.resolve(root, exeArg.split('=')[1]) : path.join(root, 'dist', 'win-unpacked', 'MusoPhone.exe');

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : ` — ${detail}`}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Cdp {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
  }

  open() {
    return new Promise((resolve, reject) => {
      this.socket.addEventListener('open', () => resolve());
      this.socket.addEventListener('error', () => reject(new Error('CDP socket error')));
      this.socket.addEventListener('message', (event) => {
        const message = JSON.parse(event.data);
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
}

async function waitFor(check, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch {
      /* not ready */
    }
    await sleep(400);
  }
  return null;
}

async function targets() {
  return (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
}

async function main() {
  if (!fs.existsSync(exe)) {
    console.error(`The packaged app is missing: ${exe}\nRun: npm run build:dir`);
    process.exit(1);
  }

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'musophone-auth-'));
  const appProcess = spawn(exe, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`], { stdio: 'ignore' });

  try {
    const mainTarget = await waitFor(
      async () => (await targets()).find((target) => target.type === 'page' && String(target.url).startsWith('app://')),
      90_000,
    );
    if (!mainTarget) throw new Error('The app did not expose a renderer.');

    const main = new Cdp(mainTarget.webSocketDebuggerUrl);
    await main.open();
    const rendererUa = await waitFor(
      () => main.evaluate(`window.musophoneDesktop ? navigator.userAgent : null`),
      40_000,
    );
    record('The app runs with a Chrome user agent', typeof rendererUa === 'string' && !/Electron/i.test(rendererUa), rendererUa);

    // Fire the same IPC the Settings "Sign in" row uses; the flow resolves only
    // after the window closes, so it is deliberately not awaited.
    await main.evaluate(`window.musophoneDesktop.accounts.signIn(); true`);

    const loginTarget = await waitFor(
      async () =>
        (await targets()).find(
          (target) => target.type === 'page' && /accounts\.google\.com|music\.youtube\.com/.test(String(target.url)),
        ),
      30_000,
    );
    record('Sign in opens a real Google page', !!loginTarget, loginTarget?.url);
    if (!loginTarget) throw new Error('No sign-in window.');

    const login = new Cdp(loginTarget.webSocketDebuggerUrl);
    await login.open();
    const page = await waitFor(
      async () => {
        const value = await login.evaluate(`(() => {
          const text = (document.body && document.body.innerText) || '';
          return {
            url: location.href,
            title: document.title,
            ready: document.readyState,
            text: text.replace(/\\s+/g, ' ').slice(0, 600),
            hasForm: /Email or phone|Use your Google Account|Sign in|Choose an account/i.test(text),
            blocked: /couldn.t sign you in|browser or app may not be secure|This browser or app may not be secure|disallowed_useragent/i.test(text),
          };
        })()`);
        return value && value.text.length > 40 ? value : null;
      },
      40_000,
    );

    record('The sign-in page finished loading', !!page, page ? `${page.ready} · ${page.title}` : 'no page');
    if (page) {
      record('Google shows its account form, not a browser block', page.hasForm && !page.blocked, page.blocked ? 'blocked' : page.text.slice(0, 140));
      record('The window is not sent to a disallowed-user-agent page', !/disallowed_useragent/i.test(page.url), page.url);
    }

    const shot = await login.send('Page.captureScreenshot', { format: 'png' }).catch(() => null);
    if (shot) {
      const shotPath = path.join(root, '.smoke', 'google-signin.png');
      fs.mkdirSync(path.dirname(shotPath), { recursive: true });
      fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
      record('Captured the sign-in window', fs.statSync(shotPath).size > 5_000, shotPath);
    }

    login.socket.close();
    main.socket.close();
  } finally {
    try {
      appProcess.kill();
    } catch {
      /* already gone */
    }
  }

  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error('Verification failed:', error);
  process.exitCode = 1;
});
