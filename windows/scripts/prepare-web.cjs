'use strict';

/**
 * Stages the web player's production build inside `windows/web-dist`.
 *
 * electron-builder only packages files under the app directory, so a `files`
 * entry pointing at `../web/app/dist` is silently dropped — that is exactly
 * how the first Windows build shipped a window with no interface. Building and
 * copying the bundle here makes the packaged app self-contained.
 */

const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const webApp = path.resolve(root, '..', 'web', 'app');
const webDist = path.join(webApp, 'dist');
const stage = path.join(root, 'web-dist');
const force = process.argv.includes('--force');

function log(message) {
  console.log(`[prepare-web] ${message}`);
}

function buildWeb() {
  log(`Building the web player in ${webApp}`);
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execSync(`${npm} run build`, { cwd: webApp, stdio: 'inherit' });
}

if (force || !fs.existsSync(path.join(webDist, 'index.html'))) {
  buildWeb();
} else {
  log('Using the existing web build (pass --force to rebuild).');
}

if (!fs.existsSync(path.join(webDist, 'index.html'))) {
  console.error('[prepare-web] The web build did not produce index.html.');
  process.exit(1);
}

const assets = path.join(webDist, 'assets');
const entry = fs.existsSync(assets)
  ? fs.readdirSync(assets).find((file) => /^index-.*\.js$/.test(file))
  : null;
if (!entry) {
  console.error('[prepare-web] The web build has no assets/index-*.js entry point.');
  process.exit(1);
}

fs.rmSync(stage, { recursive: true, force: true });
fs.cpSync(webDist, stage, { recursive: true });

const size = (directory) => {
  let total = 0;
  const walk = (current) => {
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const target = path.join(current, item.name);
      if (item.isDirectory()) walk(target);
      else total += fs.statSync(target).size;
    }
  };
  walk(directory);
  return total;
};

log(`Staged ${path.relative(root, stage)} (${(size(stage) / (1024 * 1024)).toFixed(1)} MB, entry ${entry})`);

const index = fs.readFileSync(path.join(stage, 'index.html'), 'utf8');
const references = [...index.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((match) => match[1]);
const missing = references.filter((reference) => {
  if (reference.startsWith('//')) return false;
  return !fs.existsSync(path.join(stage, reference.replace(/^\//, '')));
});
if (missing.length) {
  console.error('[prepare-web] index.html references files that are not in the bundle:', missing.join(', '));
  process.exit(1);
}
log(`Verified ${references.length} asset reference(s) in index.html.`);
