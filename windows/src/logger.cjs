'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MAX_LOG_BYTES = 2 * 1024 * 1024;

function formatArg(value) {
  if (typeof value === 'string') return value;
  if (value instanceof Error) return value.stack || value.message;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * A small rotating log file next to the app's user data, plus the console.
 * Nothing is written outside `dir`; a failure to open the file never stops the
 * app from starting.
 */
function createLogger(dir, name = 'main') {
  const file = path.join(dir, `${name}.log`);
  let stream = null;
  try {
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(file) && fs.statSync(file).size > MAX_LOG_BYTES) {
      fs.rmSync(`${file}.old`, { force: true });
      fs.renameSync(file, `${file}.old`);
    }
    stream = fs.createWriteStream(file, { flags: 'a' });
    stream.on('error', () => {
      stream = null;
    });
  } catch {
    stream = null;
  }

  const write = (level, args) => {
    const line = `[${new Date().toISOString()}] ${level.padEnd(5)} ${args.map(formatArg).join(' ')}`;
    try {
      stream?.write(`${line}\n`);
    } catch {
      /* logging must never throw */
    }
    if (level !== 'DEBUG' || process.env.MUSOPHONE_DEBUG) console.log(line);
  };

  return {
    file,
    info: (...args) => write('INFO', args),
    warn: (...args) => write('WARN', args),
    error: (...args) => write('ERROR', args),
    debug: (...args) => write('DEBUG', args),
    close: () => {
      try {
        stream?.end();
      } catch {
        /* already closed */
      }
      stream = null;
    },
  };
}

module.exports = { createLogger };
