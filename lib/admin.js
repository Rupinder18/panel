'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const db = require('./db');
const auth = require('./auth');
const activity = require('./activity');
const { clientIp, requestProtocol } = require('./request');
const { listMediaFiles } = require('./media');
const { HttpError, sendJson, sendText, readJson } = require('./http');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const ASSETS = {
  'admin.css': 'text/css; charset=utf-8',
  'admin.js': 'application/javascript; charset=utf-8',
};

// Field types: str | int | num | bool | unix. A trailing "!" marks a required field.
const SCHEMAS = {
  lines: {
    seq: 'line',
    fields: {
      username: 'str!', password: 'str!', exp_date: 'unix', max_connections: 'int',
      status: 'str', is_trial: 'bool', notes: 'str',
    },
  },
  categories: { seq: 'category', fields: { type: 'str!', name: 'str!' } },
  live: {
    seq: 'live',
    categoryType: 'live',
    fields: { name: 'str!', category_id: 'int', source: 'str!', stream_icon: 'str', epg_channel_id: 'str' },
  },
  movies: {
    seq: 'movie',
    categoryType: 'movie',
    fields: {
      name: 'str!', category_id: 'int', source: 'str!', container_extension: 'str', stream_icon: 'str',
      backdrop: 'str', plot: 'str', genre: 'str', cast: 'str', director: 'str', releasedate: 'str',
      rating: 'num', duration: 'str', youtube_trailer: 'str', tmdb_id: 'str',
    },
  },
  series: {
    seq: 'series',
    categoryType: 'series',
    fields: {
      name: 'str!', category_id: 'int', cover: 'str', backdrop: 'str', plot: 'str', genre: 'str',
      cast: 'str', director: 'str', releaseDate: 'str', rating: 'num', youtube_trailer: 'str',
    },
  },
  episodes: {
    seq: 'episode',
    fields: {
      season: 'int', episode_num: 'int', title: 'str!', source: 'str!', container_extension: 'str',
      movie_image: 'str', plot: 'str', duration: 'str',
    },
  },
};

const CATEGORY_TYPES = ['live', 'movie', 'series'];
const COLLECTION_FOR_CATEGORY = { live: 'live', movie: 'movies', series: 'series' };

function coerce(type, value) {
  const empty = value === undefined || value === null || value === '';
  switch (type) {
    case 'str':
      return empty ? '' : String(value).trim();
    case 'int':
    case 'unix': {
      const number = empty ? NaN : parseInt(value, 10);
      return Number.isFinite(number) ? number : null;
    }
    case 'num': {
      const number = empty ? NaN : parseFloat(value);
      return Number.isFinite(number) ? number : null;
    }
    case 'bool':
      return value === true || value === 'true' || value === 1 || value === '1';
    default:
      throw new Error(`Unknown field type ${type}`);
  }
}

function buildRecord(schemaName, input, existing) {
  const record = existing ? { ...existing } : {};
  for (const [key, definition] of Object.entries(SCHEMAS[schemaName].fields)) {
    if (existing && !(key in input)) continue;
    const required = definition.endsWith('!');
    const value = coerce(definition.replace('!', ''), input[key]);
    if (required && (value === '' || value === null)) throw new HttpError(400, `${key} is required`);
    record[key] = value;
  }
  return record;
}

function extensionOf(source) {
  const match = /\.([a-z0-9]{2,5})(?:[?#].*)?$/i.exec(source || '');
  return match ? match[1].toLowerCase() : '';
}

function validate(collection, record) {
  const store = db.data();
  const schema = SCHEMAS[collection];

  if (collection === 'lines') {
    if (!['Active', 'Disabled'].includes(record.status)) record.status = 'Active';
    if (!record.max_connections || record.max_connections < 1) record.max_connections = 1;
    const taken = store.lines.some((line) => line.username === record.username && line.id !== record.id);
    if (taken) throw new HttpError(409, `Username "${record.username}" already exists`);
  }

  if (collection === 'categories' && !CATEGORY_TYPES.includes(record.type)) {
    throw new HttpError(400, 'type must be live, movie or series');
  }

  if (schema.categoryType && record.category_id !== null) {
    const category = store.categories.find((item) => item.id === record.category_id);
    if (!category || category.type !== schema.categoryType) throw new HttpError(400, 'Invalid category');
  }

  if (collection === 'movies' || collection === 'episodes') {
    record.container_extension = (record.container_extension || extensionOf(record.source) || 'mp4').replace(/^\./, '');
  }

  if (collection === 'episodes') {
    if (!record.season || record.season < 1) record.season = 1;
    if (!record.episode_num || record.episode_num < 1) record.episode_num = 1;
  }
}

function findOrThrow(list, id, label) {
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) throw new HttpError(404, `${label} not found`);
  return index;
}

async function persist() {
  try {
    await db.save();
  } catch (error) {
    console.error('Database save error:', error);
    throw new HttpError(502, `Database save failed: ${error.message}`);
  }
}

async function createRecord(collection, input, list) {
  const now = Math.floor(Date.now() / 1000);
  const record = buildRecord(collection, input);
  validate(collection, record);
  const seqKey = SCHEMAS[collection].seq;
  const prevSeq = db.data().seq[seqKey] || 0;
  record.id = db.nextId(seqKey);
  if (collection === 'lines') record.created_at = now;
  else if (collection !== 'categories') record.added = now;
  if (collection === 'series') record.episodes = [];
  list.push(record);
  try {
    await persist();
  } catch (error) {
    list.pop();
    db.data().seq[seqKey] = prevSeq;
    throw error;
  }
  return record;
}

async function updateRecord(collection, list, id, input, label) {
  const index = findOrThrow(list, id, label);
  const previous = list[index];
  const record = buildRecord(collection, input, previous);
  if (collection === 'categories' && record.type !== previous.type) {
    throw new HttpError(400, 'Category type cannot be changed');
  }
  validate(collection, record);
  list[index] = record;
  try {
    await persist();
  } catch (error) {
    list[index] = previous;
    throw error;
  }
  return record;
}

async function deleteRecord(collection, list, id, label) {
  const index = findOrThrow(list, id, label);
  if (collection === 'categories') {
    const category = list[index];
    const used = db.data()[COLLECTION_FOR_CATEGORY[category.type]].some((item) => item.category_id === id);
    if (used) throw new HttpError(409, 'Category still has content. Move or delete it first.');
  }
  const [removed] = list.splice(index, 1);
  try {
    await persist();
  } catch (error) {
    list.splice(index, 0, removed);
    throw error;
  }
}

function randomString(length, alphabet) {
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

async function generateTestLine(input) {
  const hours = Math.min(Math.max(parseInt(input.hours, 10) || 24, 1), 24 * 365);
  const existing = new Set(db.data().lines.map((line) => line.username));
  let username;
  do {
    username = `test${randomString(6, '0123456789')}`;
  } while (existing.has(username));

  return createRecord('lines', {
    username,
    password: randomString(10, 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'),
    exp_date: Math.floor(Date.now() / 1000) + hours * 3600,
    max_connections: parseInt(input.max_connections, 10) || 1,
    status: 'Active',
    is_trial: true,
    notes: `Generated test line (${hours}h)`,
  }, db.data().lines);
}

async function handleApi(req, res, segments) {
  const [resource, rawId, subResource, rawSubId] = segments;
  const method = req.method;
  const store = db.data();
  const id = rawId === undefined ? undefined : Number(rawId);
  const subId = rawSubId === undefined ? undefined : Number(rawSubId);

  if (resource === 'state' && method === 'GET') {
    return sendJson(res, { ...store, media: listMediaFiles() });
  }

  if (resource === 'activity' && method === 'GET') {
    return sendJson(res, activity.snapshot());
  }

  if (resource === 'logout' && method === 'POST') {
    auth.logout(req);
    res.setHeader('Set-Cookie', auth.clearedSessionCookie());
    return sendJson(res, { ok: true });
  }

  if (resource === 'lines' && rawId === 'generate' && method === 'POST') {
    return sendJson(res, await generateTestLine(await readJson(req)), 201);
  }

  if (resource === 'series' && subResource === 'episodes' && rawId !== undefined) {
    const series = store.series[findOrThrow(store.series, id, 'Series')];
    if (method === 'POST' && rawSubId === undefined) {
      return sendJson(res, await createRecord('episodes', await readJson(req), series.episodes), 201);
    }
    if (method === 'PUT' && rawSubId !== undefined) {
      return sendJson(res, await updateRecord('episodes', series.episodes, subId, await readJson(req), 'Episode'));
    }
    if (method === 'DELETE' && rawSubId !== undefined) {
      await deleteRecord('episodes', series.episodes, subId, 'Episode');
      return sendJson(res, { ok: true });
    }
  }

  if (SCHEMAS[resource] && resource !== 'episodes' && subResource === undefined) {
    const list = store[resource];
    if (method === 'POST' && rawId === undefined) {
      return sendJson(res, await createRecord(resource, await readJson(req), list), 201);
    }
    if (method === 'PUT' && rawId !== undefined) {
      return sendJson(res, await updateRecord(resource, list, id, await readJson(req), 'Item'));
    }
    if (method === 'DELETE' && rawId !== undefined) {
      await deleteRecord(resource, list, id, 'Item');
      return sendJson(res, { ok: true });
    }
  }

  throw new HttpError(404, 'Not found');
}

function redirect(res, location) {
  res.writeHead(302, { Location: location, 'Cache-Control': 'no-store' });
  res.end();
}

function sendPublicFile(res, name, contentType) {
  return sendText(res, fs.readFileSync(path.join(PUBLIC_DIR, name), 'utf8'), 200, contentType);
}

async function handleLogin(req, res) {
  const body = await readJson(req);
  const result = auth.login(clientIp(req), body.username, body.password);
  if (!result.ok) return sendJson(res, { error: result.error }, result.status);
  res.setHeader('Set-Cookie', auth.sessionCookie(result.token, requestProtocol(req) === 'https'));
  return sendJson(res, { ok: true });
}

async function handleAdmin(req, res, url) {
  const segments = url.pathname.split('/').filter(Boolean).slice(1); // drop "admin"
  const [first, second] = segments;

  try {
    if (first === 'login' && segments.length === 1 && req.method === 'GET') {
      return auth.isLoggedIn(req) ? redirect(res, '/admin') : sendPublicFile(res, 'login.html', 'text/html; charset=utf-8');
    }
    if (first === 'api' && second === 'login' && req.method === 'POST') return await handleLogin(req, res);

    if (!auth.isLoggedIn(req)) {
      if (first === 'api') return sendJson(res, { error: 'Session expired. Please sign in again.' }, 401);
      return redirect(res, '/admin/login');
    }

    if (segments.length === 0 && req.method === 'GET') return sendPublicFile(res, 'admin.html', 'text/html; charset=utf-8');
    if (first === 'assets' && ASSETS[second] && segments.length === 2) return sendPublicFile(res, second, ASSETS[second]);
    if (first !== 'api') return sendText(res, 'Not found', 404);

    return await handleApi(req, res, segments.slice(1));
  } catch (error) {
    if (error instanceof HttpError) return sendJson(res, { error: error.message }, error.status);
    throw error;
  }
}

module.exports = { handleAdmin };
