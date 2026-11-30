'use strict';

const http = require('node:http');
const https = require('node:https');
const zlib = require('node:zlib');

const DEFAULT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

const REDIRECTS = new Set([301, 302, 303, 307, 308]);

function decode(buffer, encoding) {
  const value = String(encoding || '').toLowerCase().trim();
  try {
    if (value === 'gzip' || value === 'x-gzip') return zlib.gunzipSync(buffer);
    if (value === 'deflate') return zlib.inflateSync(buffer);
    if (value === 'br') return zlib.brotliDecompressSync(buffer);
  } catch {
    // A body that claims to be compressed but isn't: hand it over untouched.
  }
  return buffer;
}

/**
 * One HTTP exchange from the main process. This is what makes the native app
 * independent of the browser extension: requests leave from Node, so no CORS
 * rules, cookies or Origin restrictions apply.
 */
function nodeRequest({
  url,
  method = 'GET',
  headers = {},
  body,
  timeoutMs = 20_000,
  maxRedirects = 5,
  decompress = true,
}) {
  return new Promise((resolve, reject) => {
    let target;
    try {
      target = new URL(url);
    } catch {
      reject(Object.assign(new Error(`Invalid URL: ${url}`), { code: 'protocol' }));
      return;
    }
    if (target.protocol !== 'https:' && target.protocol !== 'http:') {
      reject(Object.assign(new Error(`Unsupported protocol: ${target.protocol}`), { code: 'forbidden' }));
      return;
    }

    const transport = target.protocol === 'https:' ? https : http;
    const requestHeaders = {
      'User-Agent': DEFAULT_UA,
      'Accept-Language': 'en-US,en;q=0.9',
      ...(decompress ? { 'Accept-Encoding': 'gzip, deflate, br' } : {}),
      ...headers,
    };

    const request = transport.request(
      target,
      { method, headers: requestHeaders, timeout: timeoutMs },
      (response) => {
        const status = response.statusCode || 0;
        const location = response.headers.location;

        if (REDIRECTS.has(status) && location && maxRedirects > 0) {
          response.resume();
          const next = new URL(location, target).toString();
          const keepMethod = status === 307 || status === 308;
          nodeRequest({
            url: next,
            method: keepMethod ? method : 'GET',
            headers: keepMethod ? headers : stripBodyHeaders(headers),
            body: keepMethod ? body : undefined,
            timeoutMs,
            maxRedirects: maxRedirects - 1,
            decompress,
          }).then(resolve, reject);
          return;
        }

        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          const raw = Buffer.concat(chunks);
          const headersOut = {};
          for (const [key, value] of Object.entries(response.headers)) {
            headersOut[key] = Array.isArray(value) ? value.join(', ') : String(value ?? '');
          }
          resolve({
            status,
            headers: headersOut,
            body: decompress ? decode(raw, response.headers['content-encoding']) : raw,
            url: target.toString(),
          });
        });
        response.on('error', reject);
      },
    );

    request.on('error', (error) => reject(Object.assign(error, { code: 'network' })));
    request.on('timeout', () => {
      request.destroy(Object.assign(new Error('The request timed out'), { code: 'network' }));
    });

    if (body !== undefined && body !== null) request.write(body);
    request.end();
  });
}

function stripBodyHeaders(headers) {
  const copy = { ...headers };
  for (const key of Object.keys(copy)) {
    if (['content-type', 'content-length', 'content-encoding'].includes(key.toLowerCase())) delete copy[key];
  }
  return copy;
}

function isTextual(contentType) {
  const type = String(contentType || '').toLowerCase();
  if (!type) return true;
  return /json|text|javascript|xml|html|svg/.test(type);
}

/** An `HttpResponse` as the page-side bridge contract defines it. */
function toBridgeResponse(response) {
  const contentType = response.headers['content-type'] || '';
  if (isTextual(contentType)) {
    return {
      status: response.status,
      headers: response.headers,
      body: response.body.toString('utf8'),
      bodyEncoding: 'text',
      url: response.url,
    };
  }
  return {
    status: response.status,
    headers: response.headers,
    body: response.body.toString('base64'),
    bodyEncoding: 'base64',
    url: response.url,
  };
}

module.exports = { nodeRequest, toBridgeResponse, DEFAULT_UA, isTextual };
