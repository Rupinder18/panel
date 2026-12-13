'use strict';

// In-memory activity tracking (cleared on restart).
//
// Streams are handed off with a redirect, so the panel only sees when playback STARTS.
// "Watching now" is therefore an estimate: a movie/episode counts as playing for its
// duration (plus a grace period), a live channel for LIVE_WINDOW_MS, and a new play from
// the same device replaces the previous one.

const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const LIVE_WINDOW_MS = 60 * 60 * 1000;
const VOD_GRACE_MS = 5 * 60 * 1000;
const UNKNOWN_DURATION_MS = 2 * 60 * 60 * 1000;
const CLIENT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const HISTORY_LIMIT = 1000;
const HOUR_MS = 60 * 60 * 1000;

const watchSessions = new Map(); // device key -> session
const clients = new Map(); // `${lineId}|${ip}|${userAgent}` -> client
const history = [];

const { clientIp } = require('./request');

function deviceName(userAgent = '') {
  const ua = userAgent.toLowerCase();
  if (!ua) return 'Unknown device';
  if (ua.includes('vlc') || ua.includes('libvlc')) return 'VLC';
  if (ua.includes('web0s') || ua.includes('webos')) return 'LG webOS TV';
  if (ua.includes('tizen')) return 'Samsung Tizen TV';
  if (ua.includes('electron')) return 'Desktop app (Electron)';
  if (ua.includes('okhttp') || ua.includes('exoplayer')) return 'Android app';
  if (ua.includes('curl')) return 'curl';

  const browser = ua.includes('edg/') ? 'Edge'
    : ua.includes('opr/') ? 'Opera'
      : ua.includes('firefox') ? 'Firefox'
        : ua.includes('chrome') ? 'Chrome'
          : ua.includes('safari') ? 'Safari' : '';
  const os = ua.includes('android') ? 'Android'
    : ua.includes('iphone') || ua.includes('ipad') ? 'iOS'
      : ua.includes('mac os') ? 'macOS'
        : ua.includes('windows') ? 'Windows'
          : ua.includes('linux') ? 'Linux' : '';
  return [browser, os].filter(Boolean).join(' · ') || userAgent.slice(0, 40);
}

function describeClient(req) {
  const userAgent = req.headers['user-agent'] || '';
  return { ip: clientIp(req), userAgent, device: deviceName(userAgent) };
}

function addHistory(event) {
  history.unshift({ time: Date.now(), ...event });
  if (history.length > HISTORY_LIMIT) history.length = HISTORY_LIMIT;
}

function touchClient(line, client) {
  const key = `${line.id}|${client.ip}|${client.userAgent}`;
  clients.set(key, { lineId: line.id, username: line.username, ip: client.ip, device: client.device, lastSeen: Date.now() });
  return key;
}

function recordLogin(username, line, status, req) {
  const client = describeClient(req);
  if (!line) {
    addHistory({ type: 'login_failed', username: username || '', ip: client.ip, device: client.device });
    return;
  }
  touchClient(line, client);
  addHistory({ type: 'login', username: line.username, status, ip: client.ip, device: client.device });
}

function recordApi(line, req) {
  touchClient(line, describeClient(req));
}

// item: { kind, id, title, image, durationSecs, extension }
function recordPlay(line, item, req) {
  const client = describeClient(req);
  const key = touchClient(line, client);
  const now = Date.now();
  const previous = watchSessions.get(key);

  if (previous && previous.kind === item.kind && previous.itemId === item.id && previous.expiresAt > now) {
    // Players often re-request the same URL (probing, seeking): keep the existing session.
    previous.lastSeen = now;
    previous.expiresAt = Math.max(previous.expiresAt, now + (item.kind === 'live' ? LIVE_WINDOW_MS : VOD_GRACE_MS));
    return;
  }

  let windowMs = LIVE_WINDOW_MS;
  if (item.kind !== 'live') windowMs = item.durationSecs ? item.durationSecs * 1000 + VOD_GRACE_MS : UNKNOWN_DURATION_MS;

  watchSessions.set(key, {
    lineId: line.id,
    username: line.username,
    ip: client.ip,
    device: client.device,
    kind: item.kind,
    itemId: item.id,
    title: item.title,
    image: item.image,
    extension: item.extension,
    durationSecs: item.durationSecs || 0,
    startedAt: now,
    lastSeen: now,
    expiresAt: now + windowMs,
  });
  addHistory({ type: 'play', username: line.username, kind: item.kind, itemId: item.id, title: item.title, ip: client.ip, device: client.device });
}

function prune(now) {
  for (const [key, session] of watchSessions) if (session.expiresAt <= now) watchSessions.delete(key);
  for (const [key, client] of clients) if (now - client.lastSeen > CLIENT_RETENTION_MS) clients.delete(key);
}

function snapshot() {
  const now = Date.now();
  prune(now);

  const watching = [...watchSessions.values()].sort((a, b) => b.startedAt - a.startedAt);
  const online = [...clients.values()].filter((client) => now - client.lastSeen < ONLINE_WINDOW_MS)
    .sort((a, b) => b.lastSeen - a.lastSeen);

  const lines = {};
  for (const client of clients.values()) {
    const entry = (lines[client.lineId] ||= { lastSeen: 0, device: '', ip: '', online: false, watching: 0 });
    if (client.lastSeen > entry.lastSeen) Object.assign(entry, { lastSeen: client.lastSeen, device: client.device, ip: client.ip });
    if (now - client.lastSeen < ONLINE_WINDOW_MS) entry.online = true;
  }
  for (const session of watching) {
    const entry = (lines[session.lineId] ||= { lastSeen: session.lastSeen, device: session.device, ip: session.ip, online: true, watching: 0 });
    entry.watching += 1;
    entry.nowPlaying ||= session.title; // sessions are newest first
  }

  const dayAgo = now - 24 * HOUR_MS;
  const recent = history.filter((event) => event.time >= dayAgo);
  const playsByHour = Array.from({ length: 24 }, () => 0);
  const plays = new Map();
  for (const event of recent) {
    if (event.type !== 'play') continue;
    const bucket = 23 - Math.floor((now - event.time) / HOUR_MS);
    if (bucket >= 0) playsByHour[bucket] += 1;
    const key = `${event.kind}:${event.itemId}`;
    const entry = plays.get(key) || { kind: event.kind, itemId: event.itemId, title: event.title, plays: 0 };
    entry.plays += 1;
    plays.set(key, entry);
  }

  return {
    now,
    watching,
    online,
    lines,
    history: history.slice(0, 300),
    topContent: [...plays.values()].sort((a, b) => b.plays - a.plays).slice(0, 5),
    totals: {
      plays24h: recent.filter((event) => event.type === 'play').length,
      logins24h: recent.filter((event) => event.type === 'login').length,
      failedLogins24h: recent.filter((event) => event.type === 'login_failed').length,
      playsByHour,
    },
  };
}

module.exports = { recordLogin, recordApi, recordPlay, snapshot, clientIp };
