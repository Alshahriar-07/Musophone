'use strict';

/**
 * Syncs the Windows assets from the project's canonical brand folder.
 *
 *   windows/assets/icon.png  ← assets/icon.png   (1024×1024, the app icon)
 *   windows/assets/icon.ico  ← assets/icon.ico   (multi-size, built from icon.png)
 *   windows/assets/logo.png  ← assets/logo.png   (2172×724 lockup, splash only)
 *
 * The executable, installer, shortcuts and windows all use `icon.ico`; the
 * horizontal logo is used only by the portable build's loading splash. Nothing
 * is redrawn or renamed: the files are the official artwork, byte for byte.
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const windowsDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(windowsDir, '..');
const brandDir = path.join(repoDir, 'assets');
const outDir = path.join(windowsDir, 'assets');

function fail(message) {
  console.error(`[icons] ${message}`);
  process.exit(1);
}

function readPngSize(file) {
  const buffer = fs.readFileSync(file);
  if (buffer.slice(1, 4).toString() !== 'PNG') fail(`${file} is not a PNG`);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function readIcoEntries(file) {
  const buffer = fs.readFileSync(file);
  if (buffer.readUInt16LE(0) !== 0 || buffer.readUInt16LE(2) !== 1) fail(`${file} is not an ICO file`);
  const count = buffer.readUInt16LE(4);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    const offset = 6 + index * 16;
    entries.push({
      width: buffer[offset] || 256,
      height: buffer[offset + 1] || 256,
      bytes: buffer.readUInt32LE(offset + 8),
    });
  }
  return entries;
}

const sources = {
  icon: path.join(brandDir, 'icon.png'),
  ico: path.join(brandDir, 'icon.ico'),
  logo: path.join(brandDir, 'logo.png'),
};

for (const [name, file] of Object.entries(sources)) {
  if (!fs.existsSync(file)) fail(`The official ${name} is missing: ${file}`);
}

const icon = readPngSize(sources.icon);
if (icon.width !== icon.height) fail(`assets/icon.png must be square, found ${icon.width}×${icon.height}`);
const logo = readPngSize(sources.logo);
if (logo.width <= logo.height) fail('assets/logo.png should be the horizontal lockup');

const entries = readIcoEntries(sources.ico);
const largest = Math.max(...entries.map((entry) => entry.width));
if (largest < 256) fail(`assets/icon.ico has no 256px image (found up to ${largest}px)`);
if (entries.some((entry) => entry.width !== entry.height)) fail('assets/icon.ico contains a non-square image');

fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(sources.icon, path.join(outDir, 'icon.png'));
fs.copyFileSync(sources.ico, path.join(outDir, 'icon.ico'));
fs.copyFileSync(sources.logo, path.join(outDir, 'logo.png'));

// The old splash was a copy of the logo under a different name and was never
// a real bitmap.
fs.rmSync(path.join(outDir, 'splash.png'), { force: true });

// NSIS loads the portable splash as a BMP, so derive one from logo.png.
if (process.versions.electron) {
  execFileSync(process.execPath, [path.join(__dirname, 'make-splash.cjs')], {
    cwd: windowsDir,
    stdio: 'inherit',
  });
} else {
  // `require('electron')` from plain Node resolves to the Electron binary.
  const electronBinary = require('electron');
  execFileSync(electronBinary, [path.join(__dirname, 'make-splash.cjs')], {
    cwd: windowsDir,
    stdio: 'inherit',
  });
}

const splash = fs.statSync(path.join(outDir, 'logo-splash.bmp')).size;
if (splash < 10_000) fail('the generated splash bitmap looks empty');

console.log(
  `[icons] icon.png ${icon.width}×${icon.height}, logo.png ${logo.width}×${logo.height}, ` +
    `icon.ico ${entries.length} sizes (${entries.map((entry) => entry.width).join('/')})`,
);
