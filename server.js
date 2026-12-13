'use strict';

require('./lib/env').loadEnvFile(); // must run before modules read process.env

const http = require('node:http');
const db = require('./lib/db');
const rtdb = require('./lib/firebase-rtdb');
const xtream = require('./lib/xtream');
const { MEDIA_DIR } = require('./lib/media');
const { handleAdmin } = require('./lib/admin');
const { ADMIN_USER, ADMIN_PASS_SET } = require('./lib/auth');
const { setCors, sendText, sendJson } = require('./lib/http');
const { TRUST_PROXY, PUBLIC_URL } = require('./lib/request');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '127.0.0.1';
const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '::1'];

if (!ADMIN_PASS_SET && !LOOPBACK_HOSTS.includes(HOST)) {
  console.error(`Refusing to start: HOST=${HOST} makes the panel reachable from other machines, but ADMIN_PASS is not set.`);
  console.error('Set ADMIN_PASS (in .env or the environment) to a strong password.');
  process.exit(1);
}

// /live/user/pass/1.ts, /movie/user/pass/2.mp4, /series/user/pass/3.mkv and the short live form /user/pass/1
const STREAM_PATH = /^\/(live|movie|series)\/([^/]+)\/([^/]+)\/(\d+)(?:\.[A-Za-z0-9]+)?$/;
const SHORT_LIVE_PATH = /^\/([^/]+)\/([^/]+)\/(\d+)(?:\.[A-Za-z0-9]+)?$/;

async function route(req, res) {
  // Collapse repeated slashes in the path ("//player_api.php" from a server URL with a trailing slash).
  const queryStart = req.url.indexOf('?');
  const rawPath = queryStart < 0 ? req.url : req.url.slice(0, queryStart);
  const query = queryStart < 0 ? '' : req.url.slice(queryStart);
  const url = new URL(rawPath.replace(/\/{2,}/g, '/') + query, 'http://localhost');
  const pathname = url.pathname;

  if (pathname === '/admin' || pathname.startsWith('/admin/')) return handleAdmin(req, res, url);
  if (pathname === '/health') return sendJson(res, { ok: true, uptime: Math.round(process.uptime()) });

  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendText(res, 'Method not allowed', 405);
  }

  if (pathname === '/') {
    res.writeHead(302, { Location: '/admin' });
    return res.end();
  }
  if (pathname === '/player_api.php') return xtream.playerApi(req, res, url);
  if (pathname === '/get.php') return xtream.m3uPlaylist(req, res, url);
  if (pathname === '/xmltv.php') return xtream.xmltv(req, res, url);

  const decode = (value) => {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  };
  let match = STREAM_PATH.exec(pathname);
  if (match) return xtream.stream(req, res, match[1], decode(match[2]), decode(match[3]), Number(match[4]));
  match = SHORT_LIVE_PATH.exec(pathname);
  if (match) return xtream.stream(req, res, 'live', decode(match[1]), decode(match[2]), Number(match[3]));

  return sendText(res, 'Not found', 404);
}

function logRequest(req, res) {
  const started = Date.now();
  res.on('finish', () => {
    const path = (req.url || '').replace(/(password=)[^&]*/i, '$1***');
    const location = res.getHeader('Location') ? ` -> ${res.getHeader('Location')}` : '';
    console.log(`${new Date().toISOString()} ${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms${location}`);
  });
}

const server = http.createServer((req, res) => {
  if (!req.url.startsWith('/admin') && req.url !== '/health') logRequest(req, res);
  route(req, res).catch((error) => {
    console.error(error);
    if (!res.headersSent) sendText(res, 'Internal server error', 500);
    else res.destroy();
  });
});

async function start() {
  await db.load();
  server.listen(PORT, HOST, () => {
    const shownHost = HOST === '0.0.0.0' || HOST === '::' ? 'localhost' : HOST;
    const base = PUBLIC_URL || `http://${shownHost}:${PORT}`;
    console.log('Xtream panel running');
    console.log(`  Listening   : ${HOST}:${PORT}${TRUST_PROXY ? ' (behind reverse proxy)' : ''}`);
    console.log(`  Admin panel : ${base}/admin  (user ${ADMIN_USER})`);
    console.log(`  Server URL  : ${base}   (use this in the player)`);
    console.log(`  Data file   : ${db.DB_FILE}`);
    if (rtdb.isEnabled()) {
      console.log(`  Firebase    : ${rtdb.getEndpointDescription()} (${rtdb.authMode()})`);
      if (rtdb.authMode() === 'unauthenticated') {
        console.log('  Warning: Firebase RTDB has no FIREBASE_SERVICE_ACCOUNT set; only open test rules will work.');
      }
    }
    console.log(`  Media folder: ${MEDIA_DIR}`);
    if (!ADMIN_PASS_SET) console.log('  Warning: default admin password "admin". Set ADMIN_PASS before exposing this panel.');
  });
}

start().catch((error) => {
  console.error('Failed to start Xtream panel:', error);
  process.exit(1);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
