'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream');
const { sendText } = require('./http');

const MEDIA_DIR = path.resolve(process.env.MEDIA_DIR || path.join(__dirname, '..', 'media'));
const MAX_LISTED_FILES = 1000;

const CONTENT_TYPES = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mkv': 'video/x-matroska',
  '.webm': 'video/webm',
  '.ts': 'video/mp2t',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
  '.mp3': 'audio/mpeg',
  '.aac': 'audio/aac',
};

function resolveMediaPath(relative) {
  const full = path.resolve(MEDIA_DIR, relative);
  if (!full.startsWith(MEDIA_DIR + path.sep)) return null;
  return full;
}

function listMediaFiles() {
  const results = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (results.length >= MAX_LISTED_FILES) return;
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (CONTENT_TYPES[path.extname(entry.name).toLowerCase()]) {
        results.push(path.relative(MEDIA_DIR, full).split(path.sep).join('/'));
      }
    }
  };
  walk(MEDIA_DIR);
  return results.sort();
}

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === '' && match[2] === '')) return null;
  let start;
  let end;
  if (match[1] === '') {
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start > end || start >= size) return null;
  return { start, end };
}

// Streams a file from the media folder with HTTP Range support (needed for seeking).
function serveMediaFile(req, res, relative) {
  const file = resolveMediaPath(relative);
  let stat;
  try {
    stat = file && fs.statSync(file);
  } catch {
    stat = null;
  }
  if (!stat || !stat.isFile()) return sendText(res, 'Media file not found', 404);

  const size = stat.size;
  const headers = {
    'Content-Type': CONTENT_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
  };

  let start = 0;
  let end = size - 1;
  let status = 200;
  if (req.headers.range) {
    const range = parseRange(req.headers.range, size);
    if (!range) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    ({ start, end } = range);
    status = 206;
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = size === 0 ? 0 : end - start + 1;

  res.writeHead(status, headers);
  if (req.method === 'HEAD' || size === 0) return res.end();
  pipeline(fs.createReadStream(file, { start, end }), res, () => {});
}

module.exports = { MEDIA_DIR, listMediaFiles, serveMediaFile };
