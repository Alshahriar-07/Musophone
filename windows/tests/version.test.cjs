'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanVersion, compareVersions } = require('../src/version.cjs');

test('cleanVersion reads the version out of a release tag', () => {
  assert.equal(cleanVersion(' v2.6.0 '), '2.6.0');
  assert.equal(cleanVersion('V3.0.1'), '3.0.1');
  assert.equal(cleanVersion('windows-v2.6.1'), '2.6.1');
  assert.equal(cleanVersion('MusoPhone v2.7'), '2.7');
  assert.equal(cleanVersion('windows-v2.6.1-rc.1'), '2.6.1-rc.1');
  assert.equal(cleanVersion(undefined), '');
});

test('a windows- prefixed tag is newer than the installed version', () => {
  assert.equal(compareVersions(cleanVersion('windows-v2.6.1'), '2.6.0'), 1);
});

test('compareVersions orders by numeric parts, not strings', () => {
  assert.equal(compareVersions('2.10.0', '2.9.9'), 1);
  assert.equal(compareVersions('2.6', '2.6.0'), 0);
  assert.equal(compareVersions('1.9.9', '2.0.0'), -1);
});

test('compareVersions treats a pre-release as older than the release', () => {
  assert.equal(compareVersions('2.6.0-beta.1', '2.6.0'), -1);
  assert.equal(compareVersions('2.6.0', '2.6.0-rc.1'), 1);
});

test('an equal version is not an update', () => {
  assert.equal(compareVersions('v2.6.0', '2.6.0') <= 0, true);
});
