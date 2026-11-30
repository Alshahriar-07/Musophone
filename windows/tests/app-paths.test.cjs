'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { mimeTypeFor, resolveAppPath } = require('../src/app-paths.cjs');

const root = path.resolve('/bundle');

test('the root path resolves to index.html', () => {
  assert.equal(resolveAppPath(root, '/'), path.join(root, 'index.html'));
});

test('a nested asset resolves inside the bundle', () => {
  assert.equal(resolveAppPath(root, '/assets/index-abc.js'), path.join(root, 'assets', 'index-abc.js'));
});

test('a traversal attempt is refused', () => {
  assert.equal(resolveAppPath(root, '/../../secrets.txt'), null);
  assert.equal(resolveAppPath(root, '/assets/%2e%2e/%2e%2e/secret'), null);
  assert.equal(resolveAppPath(root, '/%00evil'), null);
});

test('module scripts get a JavaScript MIME type', () => {
  assert.match(mimeTypeFor('index-abc.js'), /^text\/javascript/);
  assert.equal(mimeTypeFor('index-abc.css'), 'text/css; charset=utf-8');
  assert.equal(mimeTypeFor('model.onnx'), 'application/octet-stream');
  assert.equal(mimeTypeFor('runtime.wasm'), 'application/wasm');
  assert.equal(mimeTypeFor('unknown.bin'), 'application/octet-stream');
});
