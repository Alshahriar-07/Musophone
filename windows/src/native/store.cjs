'use strict';

const fs = require('node:fs');
const path = require('node:path');

/**
 * A JSON file that survives a corrupt write: reads fall back to `fallback`,
 * writes go through a temp file and a rename.
 */
function createStore(file, fallback = {}) {
  const read = () => {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : { ...fallback };
    } catch {
      return { ...fallback };
    }
  };
  let data = read();

  return {
    file,
    get: () => data,
    reload: () => {
      data = read();
      return data;
    },
    update(patch) {
      data = { ...data, ...patch };
      try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const temp = `${file}.${process.pid}.tmp`;
        fs.writeFileSync(temp, JSON.stringify(data, null, 2), 'utf8');
        fs.renameSync(temp, file);
      } catch {
        /* preferences are best effort; the app keeps running */
      }
      return data;
    },
  };
}

module.exports = { createStore };
