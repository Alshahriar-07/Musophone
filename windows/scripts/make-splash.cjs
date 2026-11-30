'use strict';

/**
 * Derives the portable build's splash bitmap from the official logo.
 *
 * electron-builder hands the `portable.splashImage` file to NSIS as
 * `splash.bmp` and loads it with BgImage, so it must really be a BMP. This
 * script decodes `assets/logo.png` with Electron's nativeImage, scales it to
 * 600px wide (keeping the lockup's aspect ratio) and writes a 24-bit,
 * bottom-up BMP with transparent pixels composited over the app's black.
 *
 * Run through Electron: `electron scripts/make-splash.cjs`.
 */

const fs = require('node:fs');
const path = require('node:path');
const { app, nativeImage } = require('electron');

const windowsDir = path.resolve(__dirname, '..');
const source = path.resolve(windowsDir, '..', 'assets', 'logo.png');
const dest = path.join(windowsDir, 'assets', 'logo-splash.bmp');
const TARGET_WIDTH = 600;

function fail(message) {
  console.error(`[splash] ${message}`);
  app.exit(1);
}

const image = nativeImage.createFromPath(source);
if (image.isEmpty()) fail(`could not decode ${source}`);

const scaled = image.resize({ width: TARGET_WIDTH, quality: 'best' });
const { width, height } = scaled.getSize();
const bgra = scaled.toBitmap();
if (bgra.length < width * height * 4) fail(`unexpected bitmap size for ${width}×${height}`);

// 24-bit BMP rows are padded to a multiple of 4 bytes and stored bottom-up.
const rowSize = Math.ceil((width * 3) / 4) * 4;
const pixels = Buffer.alloc(rowSize * height);
for (let y = 0; y < height; y += 1) {
  const sourceRow = (height - 1 - y) * width * 4;
  let offset = y * rowSize;
  for (let x = 0; x < width; x += 1) {
    const index = sourceRow + x * 4;
    const alpha = bgra[index + 3] / 255;
    pixels[offset] = Math.round(bgra[index] * alpha);
    pixels[offset + 1] = Math.round(bgra[index + 1] * alpha);
    pixels[offset + 2] = Math.round(bgra[index + 2] * alpha);
    offset += 3;
  }
}

const header = Buffer.alloc(54);
header.write('BM', 0, 'ascii');
header.writeUInt32LE(54 + pixels.length, 2);
header.writeUInt32LE(54, 10);
header.writeUInt32LE(40, 14);
header.writeInt32LE(width, 18);
header.writeInt32LE(height, 22);
header.writeUInt16LE(1, 26);
header.writeUInt16LE(24, 28);
header.writeUInt32LE(0, 30); // BI_RGB
header.writeUInt32LE(pixels.length, 34);
header.writeInt32LE(2835, 38);
header.writeInt32LE(2835, 42);

fs.writeFileSync(dest, Buffer.concat([header, pixels]));
console.log(`[splash] ${path.basename(dest)} ${width}×${height} 24-bit BMP from assets/logo.png`);
app.exit(0);
