'use strict';

/**
 * Rewrites release/update.json from the artifacts already in release/, so an
 * existing build can be re-published (notes changed, or a key added) without
 * repackaging the app.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const release = path.join(root, 'release');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const INSTALLER = 'MusoPhone-Setup-x64.exe';
const PORTABLE = 'MusoPhone-winx64.exe';

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function notes() {
  if (process.env.MUSOPHONE_RELEASE_NOTES) return process.env.MUSOPHONE_RELEASE_NOTES.trim();
  const file = path.join(root, 'release-notes.md');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  return `MusoPhone ${pkg.version} for Windows.`;
}

function key() {
  const candidates = [process.env.MUSOPHONE_UPDATE_SIGNING_KEY, path.join(root, 'update-signing-key.pem')].filter(Boolean);
  for (const candidate of candidates) if (fs.existsSync(candidate)) return fs.readFileSync(candidate, 'utf8');
  return null;
}

const manifest = {
  version: pkg.version,
  notes: notes(),
  publishedAt: new Date().toISOString(),
  installer: {
    name: INSTALLER,
    size: fs.statSync(path.join(release, INSTALLER)).size,
    sha256: sha256(path.join(release, INSTALLER)),
  },
  portable: {
    name: PORTABLE,
    size: fs.statSync(path.join(release, PORTABLE)).size,
    sha256: sha256(path.join(release, PORTABLE)),
  },
};

const signingKey = key();
const output = signingKey
  ? { ...manifest, signature: crypto.sign(null, Buffer.from(JSON.stringify(manifest), 'utf8'), signingKey).toString('base64') }
  : manifest;

fs.writeFileSync(path.join(release, 'update.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`[update-manifest] Wrote release/update.json for ${pkg.version}${signingKey ? ' (signed)' : ' (unsigned)'}`);
