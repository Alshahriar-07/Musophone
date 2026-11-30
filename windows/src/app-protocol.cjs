'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { protocol } = require('electron');
const { mimeTypeFor, resolveAppPath } = require('./app-paths.cjs');

/** The single origin the renderer runs on, and the only origin it may talk to. */
const APP_SCHEME = 'app';
const APP_HOST = 'musophone';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const APP_INDEX_URL = `${APP_ORIGIN}/index.html`;

/**
 * The Content-Security-Policy for the app document. `'unsafe-eval'` is
 * required by youtubei.js (it runs YouTube's signature and n-parameter player
 * scripts), and `'wasm-unsafe-eval'` by onnxruntime-web; everything else stays
 * limited to the local bundle plus the HTTPS hosts the player streams from.
 */
const APP_CSP = [
  "default-src 'self' app:",
  "base-uri 'none'",
  "object-src 'none'",
  "script-src 'self' app: 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'",
  "style-src 'self' app: 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' app: data: https://fonts.gstatic.com",
  "img-src 'self' app: data: blob: https:",
  "media-src 'self' app: data: blob: https:",
  "connect-src 'self' app: https: wss: http://localhost:* http://127.0.0.1:* ws://localhost:*",
  "worker-src 'self' app: blob:",
  "child-src 'self' app: blob:",
  "frame-src 'self' app: blob: https:",
  "form-action 'none'",
].join('; ');

function isFile(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  if (rawStart === '' && rawEnd === '') return null;
  let start;
  let end;
  if (rawStart === '') {
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === '' ? size - 1 : Number(rawEnd);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return null;
  return { start, end: Math.min(end, size - 1) };
}

function streamBody(filePath, options) {
  return Readable.toWeb(fs.createReadStream(filePath, options));
}

function serveFile(request, filePath) {
  const stat = fs.statSync(filePath);
  const type = mimeTypeFor(filePath);
  const isHtml = type.startsWith('text/html');
  const headers = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    // Hashed assets never change; the document must always be re-read.
    'Cache-Control': isHtml ? 'no-store' : 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  };
  if (isHtml) {
    headers['Content-Security-Policy'] = APP_CSP;
    headers['Referrer-Policy'] = 'no-referrer';
  }

  const range = parseRange(request.headers.get('range'), stat.size);
  if (range) {
    headers['Content-Length'] = String(range.end - range.start + 1);
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${stat.size}`;
    return new Response(request.method === 'HEAD' ? null : streamBody(filePath, { start: range.start, end: range.end }), {
      status: 206,
      headers,
    });
  }

  headers['Content-Length'] = String(stat.size);
  return new Response(request.method === 'HEAD' ? null : streamBody(filePath), { status: 200, headers });
}

function wantsDocument(request) {
  return String(request.headers.get('accept') || '').includes('text/html');
}

/**
 * Registers the `app://` handler. Must run after the scheme has been declared
 * privileged (see registerAppSchemes) and after `app.whenReady()`.
 */
function registerAppProtocol({ root, errorPage, logger }) {
  protocol.handle(APP_SCHEME, async (request) => {
    let url;
    try {
      url = new URL(request.url);
    } catch {
      return new Response('Bad request', { status: 400 });
    }
    if (url.host !== APP_HOST) return new Response('Not found', { status: 404 });

    try {
      // The crash/error document lives outside the web build, in this package.
      if (url.pathname === '/__musophone/error.html') {
        if (!isFile(errorPage)) return new Response('Not found', { status: 404 });
        return serveFile(request, errorPage);
      }

      const filePath = resolveAppPath(root, url.pathname);
      if (!filePath) {
        logger?.warn(`Blocked a path outside the app bundle: ${url.pathname}`);
        return new Response('Forbidden', { status: 403 });
      }
      if (isFile(filePath)) return serveFile(request, filePath);

      // Client-side routes (/settings, /album/…) reload as the app document.
      if (wantsDocument(request) && isFile(path.join(root, 'index.html'))) {
        return serveFile(request, path.join(root, 'index.html'));
      }

      return new Response('Not found', { status: 404 });
    } catch (error) {
      logger?.error(`Failed to serve ${request.url}:`, error);
      return new Response('The MusoPhone app bundle could not be read.', { status: 500 });
    }
  });
}

/** Declared before app-ready so the scheme is treated as a secure standard origin. */
function registerAppSchemes(schemes) {
  schemes.registerSchemesAsPrivileged([
    {
      scheme: APP_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
        codeCache: true,
      },
    },
  ]);
}

module.exports = {
  APP_ORIGIN,
  APP_INDEX_URL,
  APP_SCHEME,
  APP_CSP,
  mimeTypeFor,
  resolveAppPath,
  registerAppProtocol,
  registerAppSchemes,
};
