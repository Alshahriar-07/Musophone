'use strict';

/**
 * Creates the Ed25519 key pair used to sign update.json.
 *
 *   node scripts/generate-update-key.cjs
 *
 * Keep `update-signing-key.pem` secret (it is git-ignored and must also live
 * in the release CI as MUSOPHONE_UPDATE_SIGNING_KEY). Commit
 * `assets/update-public-key.pem`: the app embeds it and refuses a signed
 * manifest it cannot verify.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const privatePath = path.join(root, 'update-signing-key.pem');
const publicPath = path.join(root, 'assets', 'update-public-key.pem');

if (fs.existsSync(privatePath) || fs.existsSync(publicPath)) {
  console.error('A signing key already exists. Remove it first if you intend to rotate keys.');
  process.exit(1);
}

const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
fs.mkdirSync(path.dirname(publicPath), { recursive: true });
fs.writeFileSync(privatePath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
fs.writeFileSync(publicPath, publicKey.export({ type: 'spki', format: 'pem' }), 'utf8');

console.log(`Private key: ${privatePath}  (keep secret, never commit)`);
console.log(`Public key:  ${publicPath}   (commit this)`);
