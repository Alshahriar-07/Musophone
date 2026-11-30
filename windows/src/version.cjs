'use strict';

/**
 * The numeric version inside a release tag or name. Tags in this repository
 * carry prefixes (`v3.2`, `windows-v2.6.1`), so the version is extracted rather
 * than assumed to follow a single `v`.
 */
function cleanVersion(value) {
  const text = String(value || '').trim();
  const match = text.match(/\d+(?:\.\d+)*(?:-[0-9A-Za-z.-]+)?/);
  return match ? match[0] : '';
}

function versionParts(version) {
  const [core, ...pre] = cleanVersion(version).split('-');
  return {
    numbers: core.split('.').map((part) => Number.parseInt(part, 10) || 0),
    pre: pre.join('-'),
  };
}

/** semver-ish comparison: numeric parts, and a pre-release sorts before its release. */
function compareVersions(a, b) {
  const left = versionParts(a);
  const right = versionParts(b);
  const length = Math.max(left.numbers.length, right.numbers.length);
  for (let index = 0; index < length; index += 1) {
    const one = left.numbers[index] || 0;
    const two = right.numbers[index] || 0;
    if (one !== two) return one > two ? 1 : -1;
  }
  if (left.pre && !right.pre) return -1;
  if (!left.pre && right.pre) return 1;
  return left.pre === right.pre ? 0 : left.pre > right.pre ? 1 : -1;
}

module.exports = { cleanVersion, compareVersions, versionParts };
