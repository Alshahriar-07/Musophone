'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { toBridgeResponse, isTextual } = require('../src/native/http.cjs');

test('JSON bodies stay text', () => {
  const response = toBridgeResponse({
    status: 200,
    headers: { 'content-type': 'application/json' },
    body: Buffer.from('{"ok":true}'),
    url: 'https://example.test/api',
  });
  assert.equal(response.bodyEncoding, 'text');
  assert.equal(response.body, '{"ok":true}');
  assert.equal(response.url, 'https://example.test/api');
});

test('binary bodies are base64 encoded', () => {
  const response = toBridgeResponse({
    status: 200,
    headers: { 'content-type': 'application/octet-stream' },
    body: Buffer.from([1, 2, 3, 4]),
    url: 'https://example.test/blob',
  });
  assert.equal(response.bodyEncoding, 'base64');
  assert.deepEqual(Buffer.from(response.body, 'base64'), Buffer.from([1, 2, 3, 4]));
});

test('a missing content type is treated as text', () => {
  assert.equal(isTextual(''), true);
  assert.equal(isTextual('application/vnd.yt-ump'), false);
});
