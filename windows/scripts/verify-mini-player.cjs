'use strict';

/**
 * Drives the packaged Windows mini player end to end.
 *
 *   node scripts/verify-mini-player.cjs [--port=9231] [--exe=dist/win-unpacked/MusoPhone.exe]
 *
 * It opens the real floating window, feeds it a track, synchronized lyrics and
 * playback positions, and checks what the window actually renders. Then it
 * clicks the controls with real CDP mouse events (not element.click()) and
 * asserts that the main renderer received each command — the exact path that
 * used to be silently blocked by the IPC sender check.
 */

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const portArg = args.find((arg) => arg.startsWith('--port='));
const exeArg = args.find((arg) => arg.startsWith('--exe='));
const port = portArg ? Number(portArg.split('=')[1]) : 9231;
const exe = exeArg ? path.resolve(root, exeArg.split('=')[1]) : path.join(root, 'dist', 'win-unpacked', 'MusoPhone.exe');

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : ` — ${detail}`}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function list() {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`);
  return response.json();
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

async function waitFor(check, timeoutMs = 30_000, interval = 300) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch {
      /* not ready */
    }
    await sleep(interval);
  }
  return null;
}

/** A real press/release at the element's centre, so app-region hit-testing counts. */
async function clickSelector(cdp, selector) {
  const point = await cdp.evaluate(
    `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    })()`,
  );
  if (!point) throw new Error(`No element for ${selector}`);
  const base = { x: point.x, y: point.y, button: 'left', clickCount: 1 };
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base });
}

function send(main, expression) {
  return main.evaluate(expression);
}

async function main() {
  if (!fs.existsSync(exe)) {
    console.error(`The packaged app is missing: ${exe}\nRun: npm run build:dir`);
    process.exit(1);
  }

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'musophone-mini-'));
  const appProcess = spawn(exe, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`], {
    stdio: 'ignore',
  });
  const keepAlive = setInterval(() => undefined, 1_000);

  try {
    const mainTarget = await waitFor(async () => {
      const targets = await list();
      return targets.find((target) => target.type === 'page' && String(target.url).startsWith('app://'));
    }, 90_000);

    record('The desktop app exposes its renderer', !!mainTarget, mainTarget?.url);
    if (!mainTarget) throw new Error('No renderer.');

    const mainCdp = new Cdp(mainTarget.webSocketDebuggerUrl);
    await mainCdp.open();
    await waitFor(() => mainCdp.evaluate(`!!window.musophoneDesktop && document.getElementById('root')?.children.length > 0`), 40_000);

    const hasLyricsApi = await mainCdp.evaluate(`typeof window.musophoneDesktop.sendLyrics === 'function'`);
    record('The preload exposes the lyrics channel', hasLyricsApi);

    await mainCdp.evaluate(`(() => {
      window.__miniActions = [];
      window.musophoneDesktop.onPlayerAction((action) => window.__miniActions.push(action));
      window.musophoneDesktop.openMiniPlayer();
      return true;
    })()`);

    const miniTarget = await waitFor(async () => {
      const targets = await list();
      return targets.find((target) => target.type === 'page' && String(target.url).includes('mini-player.html'));
    }, 20_000);
    record('The floating mini player window opens', !!miniTarget, miniTarget?.url);
    if (!miniTarget) throw new Error('No mini player.');

    const mini = new Cdp(miniTarget.webSocketDebuggerUrl);
    await mini.open();
    await waitFor(() => mini.evaluate(`document.readyState === 'complete' && !!document.getElementById('lyric-current')`), 20_000);

    const size = await mini.evaluate(`({ w: innerWidth, h: innerHeight })`);
    record('The window has room for the lyrics section', size.w >= 360 && size.h >= 200, `${size.w}×${size.h}`);

    // The app itself must populate the section: `empty` is only set by a
    // lyrics payload from the renderer, never by the starting HTML.
    const streamed = await waitFor(
      () => mini.evaluate(`document.getElementById('lyrics').classList.contains('empty')`),
      20_000,
    );
    record('The renderer streams the lyrics channel into the window', !!streamed);

    const sendState = (state) =>
      send(mainCdp, `window.musophoneDesktop.sendPlayerState(${JSON.stringify(state)}); true`);
    const sendLyrics = (payload) =>
      send(mainCdp, `window.musophoneDesktop.sendLyrics(${JSON.stringify(payload)}); true`);

    await sendLyrics({
      trackId: 'verify-track',
      synced: true,
      lines: [
        { t: 0, text: 'The first line' },
        { t: 5_000, text: 'The second line' },
        { t: 12_000, text: 'The third line' },
        { t: 30_000, text: 'The last line' },
      ],
    });
    await sendState({
      title: 'Verification Song',
      artist: 'Verification Artist',
      artwork: '',
      duration: 200,
      progress: 10,
      isPlaying: false,
    });

    const painted = await waitFor(
      () =>
        mini.evaluate(`document.getElementById('track-title').textContent === 'Verification Song' &&
          !!document.getElementById('lyric-current').textContent`),
      5_000,
    );
    record('The mini player paints the track it is given', !!painted);

    await waitFor(() => mini.evaluate(`document.getElementById('lyric-current').textContent === 'The second line'`), 5_000);
    const lyricsView = await mini.evaluate(`({
      prev: document.getElementById('lyric-prev').textContent,
      current: document.getElementById('lyric-current').textContent,
      next: document.getElementById('lyric-next').textContent,
      height: Math.round(document.getElementById('lyrics').getBoundingClientRect().height),
    })`);
    record(
      'Synchronized lyrics show previous, current and next lines',
      lyricsView.prev === 'The first line' &&
        lyricsView.current === 'The second line' &&
        lyricsView.next === 'The third line',
      `${lyricsView.prev} / ${lyricsView.current} / ${lyricsView.next}`,
    );
    record('The lyrics section is visible below the controls', lyricsView.height >= 60, `${lyricsView.height}px`);

    // Seeking forward: the active line follows the new position.
    await sendState({ title: 'Verification Song', artist: 'Verification Artist', duration: 200, progress: 13, isPlaying: false });
    const seeked = await waitFor(
      () => mini.evaluate(`document.getElementById('lyric-current').textContent === 'The third line'`),
      5_000,
    );
    record('Seeking moves the active lyric line', !!seeked);

    // Playing between position updates: the local clock advances the line even
    // though no new state has arrived.
    await sendState({ title: 'Verification Song', artist: 'Verification Artist', duration: 200, progress: 4.6, isPlaying: true });
    const advanced = await waitFor(
      () => mini.evaluate(`document.getElementById('lyric-current').textContent === 'The second line'`),
      4_000,
      100,
    );
    record('Lyrics advance with playback time between updates', !!advanced);
    await sendState({ title: 'Verification Song', artist: 'Verification Artist', duration: 200, progress: 12.5, isPlaying: false });

    const entering = await mini.evaluate(
      `document.getElementById('lyric-current').classList.contains('entering')`,
    );
    record('The active line animates when it changes', entering === true);

    await sendLyrics({ trackId: 'quiet-track', synced: false, lines: [] });
    const unavailable = await waitFor(
      () =>
        mini.evaluate(`document.getElementById('lyric-current').textContent === 'Lyrics unavailable' &&
          document.getElementById('lyrics').classList.contains('empty')`),
      5_000,
    );
    record('Missing lyrics show a clean unavailable state', !!unavailable);

    await sendLyrics({
      trackId: 'verify-track',
      synced: true,
      lines: [
        { t: 0, text: 'The first line' },
        { t: 5_000, text: 'The second line' },
        { t: 12_000, text: 'The third line' },
        { t: 30_000, text: 'The last line' },
      ],
    });
    await sendState({ title: 'Verification Song', artist: 'Verification Artist', duration: 200, progress: 13, isPlaying: false });
    await sleep(500);

    // Real mouse clicks through the translucent, always-on-top window.
    await clickSelector(mini, '#btn-play');
    await sleep(250);
    await clickSelector(mini, '#btn-next');
    await sleep(250);
    await clickSelector(mini, '#btn-prev');
    await sleep(600);

    const actions = await mainCdp.evaluate(`window.__miniActions || []`);
    record(
      'Play, next and previous reach the real playback engine',
      Array.isArray(actions) && ['play', 'next', 'prev'].every((action) => actions.includes(action)),
      JSON.stringify(actions),
    );

    await sendState({ title: 'Verification Song', artist: 'Verification Artist', duration: 200, progress: 13, isPlaying: true });
    const playingIcons = await mini.evaluate(`({
      play: getComputedStyle(document.getElementById('icon-play')).display,
      pause: getComputedStyle(document.getElementById('icon-pause')).display,
    })`);
    record(
      'The transport icon shows pause while playing',
      playingIcons.play === 'none' && playingIcons.pause === 'block',
      JSON.stringify(playingIcons),
    );

    await sendState({ title: 'Verification Song', artist: 'Verification Artist', duration: 200, progress: 13, isPlaying: false });
    const pausedIcons = await mini.evaluate(`({
      play: getComputedStyle(document.getElementById('icon-play')).display,
      pause: getComputedStyle(document.getElementById('icon-pause')).display,
    })`);
    record(
      'The transport icon shows play while paused',
      pausedIcons.play === 'block' && pausedIcons.pause === 'none',
      JSON.stringify(pausedIcons),
    );

    const shot = await mini.send('Page.captureScreenshot', { format: 'png' });
    const shotPath = path.join(root, '.smoke', 'mini-player.png');
    fs.mkdirSync(path.dirname(shotPath), { recursive: true });
    fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
    record('Captured the mini player', fs.statSync(shotPath).size > 5_000, shotPath);

    await mainCdp.evaluate(`window.musophoneDesktop.minimize(); true`);
    await sleep(1_000);
    const minimizedState = await mini.evaluate(`document.visibilityState`);
    record('The floating window stays visible while the app is minimized', minimizedState === 'visible', minimizedState);
    const focusedWhileMinimized = await mainCdp.evaluate(`document.hasFocus()`);
    record('The minimized app does not hold focus', focusedWhileMinimized === false);

    await clickSelector(mini, '#btn-restore');
    await sleep(1_200);
    const afterRestore = await mini.evaluate(`document.visibilityState`);
    record('Expand hides the floating window', afterRestore === 'hidden', afterRestore);
    const mainRestored = await mainCdp.evaluate(`({ visible: document.visibilityState, focused: document.hasFocus() })`);
    record('Expand restores and focuses the main window', mainRestored.visible === 'visible' && mainRestored.focused === true, JSON.stringify(mainRestored));

    await mainCdp.evaluate(`window.musophoneDesktop.openMiniPlayer(); true`);
    await sleep(900);
    await clickSelector(mini, '#btn-close');
    await sleep(700);
    const afterClose = await mini.evaluate(`document.visibilityState`);
    record('Close hides the floating window', afterClose === 'hidden', afterClose);

    mini.close();
    mainCdp.close();
  } finally {
    clearInterval(keepAlive);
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
