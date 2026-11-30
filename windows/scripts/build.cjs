'use strict';

/**
 * Production build:
 *   1. stage the web player inside the app (scripts/prepare-web.cjs)
 *   2. package with electron-builder (NSIS installer + portable exe)
 *   3. hash the artifacts and write update.json (signed when a key is present)
 *
 * `--dir` builds an unpacked app only, which is what the smoke test uses.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const release = path.join(root, 'release');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const args = process.argv.slice(2);
const unpackedOnly = args.includes('--dir');
const INSTALLER = 'MusoPhone-Setup-x64.exe';
const PORTABLE = 'MusoPhone-winx64.exe';

function log(message) {
  console.log(`[build] ${message}`);
}

function sha256(file) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(file);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function releaseNotes() {
  if (process.env.MUSOPHONE_RELEASE_NOTES) return process.env.MUSOPHONE_RELEASE_NOTES.trim();
  const file = path.join(root, 'release-notes.md');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  return [
    `MusoPhone ${pkg.version} for Windows.`,
    '',
    'The full list of changes is on the release page.',
  ].join('\n');
}

function signingKey() {
  const candidates = [
    process.env.MUSOPHONE_UPDATE_SIGNING_KEY,
    path.join(root, 'update-signing-key.pem'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return fs.readFileSync(candidate, 'utf8');
  }
  return null;
}

function signed(manifest) {
  const key = signingKey();
  if (!key) {
    log('No update signing key found; publishing SHA-256 checksums only.');
    return manifest;
  }
  const signature = crypto.sign(null, Buffer.from(JSON.stringify(manifest), 'utf8'), key);
  log('Signed update.json with the update signing key.');
  return { ...manifest, signature: signature.toString('base64') };
}

async function main() {
  log('Syncing the official icon and logo assets');
  execSync(`node ${JSON.stringify(path.join(root, 'scripts', 'create-icon.cjs'))}`, {
    cwd: root,
    stdio: 'inherit',
  });

  log(`Preparing the web player for MusoPhone ${pkg.version}`);
  execSync(`node ${JSON.stringify(path.join(root, 'scripts', 'prepare-web.cjs'))}`, {
    cwd: root,
    stdio: 'inherit',
  });

  log('Packaging with electron-builder');
  const builderArgs = [
    'electron-builder',
    '--config',
    'config/electron-builder.json',
    '--publish',
    'never',
    ...(unpackedOnly ? ['--dir'] : []),
  ];
  execSync(`npx ${builderArgs.join(' ')}`, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' },
  });

  if (unpackedOnly) {
    log(`Unpacked app ready in ${path.join(dist, 'win-unpacked')}`);
    return;
  }

  const installer = path.join(dist, INSTALLER);
  const portable = path.join(dist, PORTABLE);
  for (const file of [installer, portable]) {
    if (!fs.existsSync(file)) {
      console.error(`[build] Missing artifact: ${file}`);
      process.exit(1);
    }
  }

  const installerHash = await sha256(installer);
  const portableHash = await sha256(portable);
  const installerSize = fs.statSync(installer).size;
  const portableSize = fs.statSync(portable).size;

  const manifest = signed({
    version: pkg.version,
    notes: releaseNotes(),
    publishedAt: new Date().toISOString(),
    installer: { name: INSTALLER, size: installerSize, sha256: installerHash },
    portable: { name: PORTABLE, size: portableSize, sha256: portableHash },
  });

  fs.mkdirSync(release, { recursive: true });
  for (const [from, name] of [
    [installer, INSTALLER],
    [portable, PORTABLE],
  ]) {
    fs.copyFileSync(from, path.join(release, name));
  }
  fs.writeFileSync(path.join(release, 'update.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(dist, 'update.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const buildInfo = [
    '='.repeat(80),
    'MusoPhone Windows Desktop — Build Information',
    '='.repeat(80),
    `Product:        MusoPhone`,
    `Version:        ${pkg.version}`,
    `Architecture:   Windows x64 (64-bit)`,
    `Built:          ${new Date().toISOString()}`,
    `Electron:       ${pkg.devDependencies.electron}`,
    '',
    'Artifacts',
    '-'.repeat(80),
    `${INSTALLER}`,
    `  Size:    ${(installerSize / (1024 * 1024)).toFixed(2)} MB (${installerSize.toLocaleString()} bytes)`,
    `  SHA-256: ${installerHash}`,
    '',
    `${PORTABLE}`,
    `  Size:    ${(portableSize / (1024 * 1024)).toFixed(2)} MB (${portableSize.toLocaleString()} bytes)`,
    `  SHA-256: ${portableHash}`,
    '',
    'update.json (GitHub Releases asset) carries the same hashes and the release notes',
    'the in-app updater shows. Upload it with the two executables for every release.',
    '='.repeat(80),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(release, 'build-info.txt'), buildInfo, 'utf8');

  log(`Installer: ${INSTALLER} (${(installerSize / 1024 / 1024).toFixed(2)} MB)`);
  log(`Portable:  ${PORTABLE} (${(portableSize / 1024 / 1024).toFixed(2)} MB)`);
  log(`Release folder: ${release}`);
}

main().catch((error) => {
  console.error('[build] Failed:', error);
  process.exit(1);
});
